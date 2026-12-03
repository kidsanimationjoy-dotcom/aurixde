package com.aurixde.app

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Path
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.util.Locale

/**
 * Conservative foreground-game agent. It identifies the active game, reads visible labels,
 * tracks visible level counters, honours stop rules and only clicks recognised navigation UI.
 * It does not invent game moves when no safe, supported action is exposed.
 */
class AutomationAccessibilityService : AccessibilityService() {
    private val handler = Handler(Looper.getMainLooper())
    private var lastActionAt = 0L
    private var lastOnlineAt = 0L
    private val scanLoop = object : Runnable {
        override fun run() {
            scanGame()
            handler.postDelayed(this, 900L)
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        handler.removeCallbacks(scanLoop)
        handler.post(scanLoop)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        handler.removeCallbacks(scanLoop)
        handler.post(scanLoop)
    }

    override fun onInterrupt() {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putString("agent_state", "Accessibility interrupted").apply()
    }

    override fun onDestroy() {
        handler.removeCallbacks(scanLoop)
        super.onDestroy()
    }

    private fun scanGame() {
        val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
        if (!prefs.getBoolean("auto_play", false)) return
        val root = rootInActiveWindow ?: return
        val activePackage = root.packageName?.toString() ?: return
        if (activePackage == packageName) return

        val gameName = try {
            packageManager.getApplicationLabel(packageManager.getApplicationInfo(activePackage, 0)).toString()
        } catch (_: Exception) { activePackage }
        prefs.edit().putString("current_game", gameName)
            .putString("current_package", activePackage)
            .putString("agent_state", "Analysing " + gameName).apply()

        val labels = ArrayList<String>()
        collectLabels(root, labels, 0)
        val screenText = prefs.getString("screen_text", "").orEmpty()
        val combined = (labels.joinToString(" ") + " " + screenText).take(12000)
        val levelMatch = LEVEL_REGEX.find(combined)
        val currentLevel = levelMatch?.groupValues?.getOrNull(1)?.toIntOrNull()
            ?: levelMatch?.groupValues?.getOrNull(2)?.toIntOrNull()
        val totalMatch = TOTAL_REGEX.find(combined)
        val total = totalMatch?.groupValues?.getOrNull(2)?.toIntOrNull()
        if (currentLevel != null) {
            prefs.edit().putInt("current_level", currentLevel)
                .putInt("levels_completed", (currentLevel - 1).coerceAtLeast(0)).apply()
        }
        if (total != null) prefs.edit().putInt("levels_total", total).apply()

        val lower = combined.lowercase(Locale.ROOT)
        val mode = prefs.getString("stop_mode", "GAME_COMPLETE").orEmpty()
        val target = prefs.getInt("target_level", 1)
        val reason = when {
            mode == "AT_START" && hasAny(lower, listOf("tap to start", "start game", "play")) ->
                "Stopped at the game start screen"
            mode == "TARGET_LEVEL" && currentLevel != null && currentLevel >= target ->
                "Reached target level " + target
            mode == "GAME_COMPLETE" && hasAny(lower, listOf(
                "level complete", "level completed", "you win", "victory",
                "congratulations", "game completed", "all levels complete"
            )) -> "Game completion detected"
            mode == "TIMER" && System.currentTimeMillis() - prefs.getLong("started_at", 0L) >=
                prefs.getLong("duration_minutes", 30L) * 60_000L -> "Session timer finished"
            else -> null
        }
        if (reason != null) {
            stopAutomation(reason)
            return
        }

        val candidate = findSafeAction(root, lower)
        if (candidate != null && System.currentTimeMillis() - lastActionAt > 1800L) {
            performNodeAction(candidate)
            lastActionAt = System.currentTimeMillis()
            prefs.edit().putString("last_action", candidate.text?.toString().orEmpty())
                .putString("agent_state", "Recognised action: " + candidate.text).apply()
            return
        }

        if (prefs.getBoolean("online_enabled", false) &&
            System.currentTimeMillis() - lastOnlineAt > 15_000L && combined.isNotBlank()
        ) {
            lastOnlineAt = System.currentTimeMillis()
            OnlineAdvisor.requestAction(this, gameName, combined) { action ->
                if (!prefs.getBoolean("auto_play", false)) return@requestAction
                if (action == "STOP") {
                    stopAutomation("Online advisor requested a safe pause")
                } else if (action != null && action != "WAIT") {
                    val freshRoot = rootInActiveWindow ?: return@requestAction
                    val freshNode = findActionByToken(freshRoot, action)
                    if (freshNode != null && System.currentTimeMillis() - lastActionAt > 1800L) {
                        performNodeAction(freshNode)
                        lastActionAt = System.currentTimeMillis()
                        prefs.edit().putString("last_action", action)
                            .putString("agent_state", "Online suggestion: " + action).apply()
                    }
                }
            }
        } else if (candidate == null) {
            prefs.edit().putString("agent_state", "No supported action found — waiting, not guessing").apply()
        }
    }

    private fun collectLabels(node: AccessibilityNodeInfo, output: MutableList<String>, depth: Int) {
        if (depth > 14 || output.size >= 250) return
        node.text?.toString()?.takeIf { it.isNotBlank() }?.let { output.add(it.take(120)) }
        node.contentDescription?.toString()?.takeIf { it.isNotBlank() }?.let { output.add(it.take(120)) }
        for (i in 0 until node.childCount) {
            val child = try { node.getChild(i) } catch (_: Exception) { null } ?: continue
            collectLabels(child, output, depth + 1)
        }
    }

    private fun findSafeAction(root: AccessibilityNodeInfo, combined: String): AccessibilityNodeInfo? {
        val preferred = when {
            hasAny(combined, listOf("level complete", "you win", "victory", "congratulations")) ->
                listOf("next level", "next", "continue")
            hasAny(combined, listOf("game over", "try again", "failed")) ->
                listOf("retry", "try again")
            else -> listOf("continue", "resume", "play", "start game", "start", "next level", "next")
        }
        for (label in preferred) findNodeByExactLabel(root, label)?.let { return it }
        return null
    }

    private fun findActionByToken(root: AccessibilityNodeInfo, token: String): AccessibilityNodeInfo? {
        val labels = when (token) {
            "PLAY" -> listOf("play", "start", "start game")
            "CONTINUE" -> listOf("continue", "resume")
            "NEXT" -> listOf("next", "next level")
            "RETRY" -> listOf("retry", "try again")
            else -> emptyList()
        }
        for (label in labels) findNodeByExactLabel(root, label)?.let { return it }
        return null
    }

    private fun findNodeByExactLabel(node: AccessibilityNodeInfo, label: String): AccessibilityNodeInfo? {
        val value = (node.text?.toString() ?: node.contentDescription?.toString()).orEmpty()
            .trim().lowercase(Locale.ROOT)
        val forbidden = listOf("buy", "purchase", "shop", "premium", "watch ad", "remove ads", "subscribe")
        if (forbidden.any { value.contains(it) }) return null
        if (value == label && (node.isClickable || node.parent?.isClickable == true)) return node
        for (i in 0 until node.childCount) {
            val child = try { node.getChild(i) } catch (_: Exception) { null } ?: continue
            val found = findNodeByExactLabel(child, label)
            if (found != null) return found
        }
        return null
    }

    private fun performNodeAction(node: AccessibilityNodeInfo) {
        val count = getSharedPreferences(PREFS, MODE_PRIVATE).getInt("cursor_count", 1).coerceIn(1, 5)
        if (count == 1) {
            var current: AccessibilityNodeInfo? = node
            while (current != null) {
                if (current.isClickable && current.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return
                current = current.parent
            }
        }
        val bounds = Rect()
        node.getBoundsInScreen(bounds)
        if (bounds.isEmpty) return
        dispatchMultiPointerTap(bounds, count)
    }

    private fun dispatchMultiPointerTap(bounds: Rect, count: Int) {
        val x = bounds.centerX().toFloat()
        val y = bounds.centerY().toFloat()
        val builder = GestureDescription.Builder()
        val radius = 3.5f
        for (i in 0 until count.coerceIn(1, 5)) {
            val angle = Math.PI * 2.0 * i / count.coerceAtLeast(1)
            val px = x + kotlin.math.cos(angle).toFloat() * radius
            val py = y + kotlin.math.sin(angle).toFloat() * radius
            val path = Path().apply { moveTo(px, py); lineTo(px + 0.5f, py + 0.5f) }
            builder.addStroke(GestureDescription.StrokeDescription(path, 0L, 90L))
        }
        dispatchGesture(builder.build(), null, null)
        try {
            startService(Intent(this, CursorOverlayService::class.java)
                .putExtra(CursorOverlayService.EXTRA_COUNT, count))
        } catch (_: Exception) { }
    }

    private fun stopAutomation(reason: String) {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putBoolean("auto_play", false).putString("agent_state", reason).apply()
        try {
            startService(Intent(this, CursorOverlayService::class.java)
                .setAction(CursorOverlayService.ACTION_HIDE))
        } catch (_: Exception) { }
    }

    private fun hasAny(text: String, phrases: List<String>): Boolean = phrases.any { text.contains(it) }

    companion object {
        private const val PREFS = "aurixde"
        private val LEVEL_REGEX = Regex("(?i)\\b(?:level|stage)\\s*[:#-]?\\s*(\\d+)\\b")
        private val TOTAL_REGEX = Regex("(?i)\\b(\\d+)\\s*/\\s*(\\d+)\\b")
    }
}
