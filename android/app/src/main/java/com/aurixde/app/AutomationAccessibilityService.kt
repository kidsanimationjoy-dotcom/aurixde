package com.aurixde.app

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Path
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import java.io.File
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import java.util.Locale
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Conservative foreground-game agent.
 *
 * It acts only while the user has armed autoplay and the foreground package is
 * categorised by Android as a game. It can navigate explicit accessible controls
 * and OCR-recognised canvas buttons; it does not invent real-time game moves.
 */
class AutomationAccessibilityService : AccessibilityService() {
    private val handler = Handler(Looper.getMainLooper())
    private var lastActionAt = 0L
    private var lastOnlineAt = 0L
    private var onlineRequestInFlight = false
    private var selectedGamePackage: String? = null
    private var lastScanAt = 0L
    private val scanLoop = object : Runnable {
        override fun run() {
            lastScanAt = System.currentTimeMillis()
            scanGame()
            handler.postDelayed(this, SCAN_INTERVAL_MS)
        }
    }

    private data class OcrAction(val label: String, val bounds: Rect)

    override fun onServiceConnected() {
        super.onServiceConnected()
        handler.removeCallbacks(scanLoop)
        handler.post(scanLoop)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        // Game UIs can emit many content-change events per frame. Coalesce them so
        // accessibility scanning does not compete with the game's renderer.
        if (System.currentTimeMillis() - lastScanAt < EVENT_SCAN_THROTTLE_MS) return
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
        val automationArmed = prefs.getBoolean("auto_play", false)
        if (automationArmed && prefs.getString("stop_mode", "GAME_COMPLETE") == "TIMER") {
            val elapsed = System.currentTimeMillis() - prefs.getLong("started_at", 0L)
            if (elapsed >= prefs.getLong("duration_minutes", 30L) * 60_000L) {
                stopAutomation("Session timer finished")
                return
            }
        }
        val root = rootInActiveWindow ?: return
        val activePackage = root.packageName?.toString() ?: return
        if (activePackage == packageName) return

        val appInfo = try {
            packageManager.getApplicationInfo(activePackage, 0)
        } catch (_: Exception) { null }
        val gameName = try {
            if (appInfo != null) packageManager.getApplicationLabel(appInfo).toString()
            else activePackage
        } catch (_: Exception) { activePackage }

        // Keep foreground-app detection alive while idle so the user can approve
        // a game before arming automation. No actions are dispatched in this state.
        prefs.edit().putString("current_game", gameName)
            .putString("current_package", activePackage).apply()
        if (!automationArmed) {
            prefs.edit().putString("agent_state", "Foreground app detected. Approve it if it is a game, then start autoplay.")
                .apply()
            return
        }

        // Never click in browsers, launchers, payment apps or other unrelated apps.
        val explicitlyApproved = prefs.getBoolean("approved_game_" + activePackage, false)
        if (appInfo == null ||
            (appInfo.category != ApplicationInfo.CATEGORY_GAME && !explicitlyApproved)
        ) {
            prefs.edit().putString("current_game", gameName)
                .putString("current_package", activePackage)
                .putString(
                    "agent_state",
                    "Android does not classify this app as a game. Return to AURIXDE and approve it before automation."
                )
                .apply()
            return
        }

        if (selectedGamePackage != activePackage) {
            selectedGamePackage = activePackage
            val savedProfile = prefs.getInt("cursor_profile_" + activePackage, 0)
            val selectedPointers = if (savedProfile in 1..5) savedProfile
                else prefs.getInt("default_cursor_count", prefs.getInt("cursor_count", 1)).coerceIn(1, 5)
            prefs.edit().putInt("cursor_count", selectedPointers)
                .putString("agent_state", "Loaded " + selectedPointers + "-pointer profile for " + gameName)
                .apply()
        }
        prefs.edit().putString("current_game", gameName)
            .putString("current_package", activePackage)
            .putString("agent_state", "Analysing " + gameName).apply()

        val labels = ArrayList<String>()
        collectLabels(root, labels, 0)
        val now = System.currentTimeMillis()
        val freshOcr = prefs.getBoolean("screen_capture_active", false) &&
            now - prefs.getLong("last_frame_ms", 0L) < 8_000L
        val screenText = if (freshOcr) prefs.getString("screen_text", "").orEmpty() else ""
        val combined = (labels.joinToString(" ") + " " + screenText).take(12000)

        val currentLevel = GameTextParser.currentLevel(combined)
        val total = GameTextParser.totalLevels(combined)
        if (currentLevel != null) {
            prefs.edit().putInt("current_level", currentLevel)
                .putInt("levels_completed", (currentLevel - 1).coerceAtLeast(0)).apply()
        }
        if (total != null) prefs.edit().putInt("levels_total", total).apply()

        val mode = prefs.getString("stop_mode", "GAME_COMPLETE").orEmpty()
        val target = prefs.getInt("target_level", 1)
        val reason = when {
            mode == "AT_START" &&
                (GameTextParser.isAtStartScreen(combined) ||
                    findNodeByExactLabel(root, "play") != null ||
                    findOcrAction(prefs, "play") != null) ->
                "Stopped at the game start screen"
            mode == "TARGET_LEVEL" && currentLevel != null && currentLevel >= target ->
                "Reached target level " + target
            mode == "GAME_COMPLETE" && GameTextParser.isGameComplete(combined) ->
                "Game completion detected"
            mode == "TIMER" && now - prefs.getLong("started_at", 0L) >=
                prefs.getLong("duration_minutes", 30L) * 60_000L ->
                "Session timer finished"
            else -> null
        }
        if (reason != null) {
            stopAutomation(reason)
            return
        }

        val candidate = findSafeAction(root, combined)
        if (candidate != null && now - lastActionAt > ACTION_COOLDOWN_MS) {
            performNodeAction(candidate)
            lastActionAt = now
            prefs.edit().putString("last_action", candidate.text?.toString()
                ?: candidate.contentDescription?.toString().orEmpty())
                .putString("agent_state", "Recognised game control activated").apply()
            return
        }

        // OCR-only fallback supports simple buttons drawn inside non-accessible game canvases.
        if (freshOcr && now - lastActionAt > ACTION_COOLDOWN_MS) {
            val ocrAction = findOcrSafeAction(prefs, combined)
            if (ocrAction != null) {
                performOcrAction(ocrAction, prefs.getInt("cursor_count", 1).coerceIn(1, 5))
                lastActionAt = now
                prefs.edit().putString("last_action", ocrAction.label)
                    .putString("agent_state", "OCR recognised and activated: " + ocrAction.label).apply()
                return
            }
        }

        if (GameBrainModelInstaller.isInstalled(this) &&
            prefs.getBoolean("screen_capture_active", false) &&
            now - prefs.getLong("last_frame_ms", 0L) < 5_000L &&
            !GameTextParser.isForbiddenAction(combined) &&
            !onlineRequestInFlight && now - lastOnlineAt > BRAIN_REQUEST_INTERVAL_MS
        ) {
            lastOnlineAt = now
            onlineRequestInFlight = true
            val gameMemoryKey = "game_memory_" + activePackage
            val previousActionKey = "game_previous_action_" + activePackage
            val previousMemory = prefs.getString(gameMemoryKey, "").orEmpty()
            val previousAction = prefs.getString(previousActionKey, "").orEmpty()
            val frame = File(cacheDir, MediaProjectionService.LATEST_FRAME_FILE)
            LocalGameBrain.requestDecision(
                this,
                frame,
                gameName,
                combined,
                prefs.getInt("cursor_count", 1).coerceIn(1, 5),
                previousMemory,
                previousAction
            ) { decision, error ->
                onlineRequestInFlight = false
                if (!prefs.getBoolean("auto_play", false)) return@requestDecision
                if (error != null || decision == null) {
                    prefs.edit().putString(
                        "agent_state",
                        "Local game brain paused safely: " + (error ?: "No valid decision")
                    ).apply()
                    return@requestDecision
                }

                prefs.edit().putString(gameMemoryKey, decision.memory).apply()
                if (decision.status == "GAME_COMPLETE" ||
                    decision.actions.any { it.type == GameActionType.STOP }
                ) {
                    stopAutomation("Local AI recognised that the whole game is complete")
                    return@requestDecision
                }
                if (decision.actions.isEmpty() ||
                    decision.actions.any { it.type == GameActionType.WAIT }
                ) {
                    prefs.edit().putString("agent_state", "Local brain is watching and waiting for a clear move").apply()
                    return@requestDecision
                }

                val current = rootInActiveWindow
                if (current?.packageName?.toString() != activePackage) {
                    prefs.edit().putString("agent_state", "Foreground game changed; local AI actions discarded").apply()
                    return@requestDecision
                }
                if (System.currentTimeMillis() - lastActionAt > ACTION_COOLDOWN_MS) {
                    performVisionActions(decision.actions, prefs)
                    lastActionAt = System.currentTimeMillis()
                    val summary = decision.actions.joinToString(", ") { it.type.name }.take(160)
                    prefs.edit().putString(previousActionKey, summary)
                        .putString("last_action", summary)
                        .putString("agent_state", "Gemma local brain executed " + decision.actions.size + " pointer action(s)")
                        .apply()
                }
            }
        } else if (prefs.getBoolean("online_enabled", false) &&
            prefs.getBoolean("allow_vision_upload", false) &&
            prefs.getBoolean("screen_capture_active", false) &&
            !GameTextParser.isForbiddenAction(combined) &&
            !onlineRequestInFlight && now - lastOnlineAt > 6_000L
        ) {
            lastOnlineAt = now
            onlineRequestInFlight = true
            OnlineAdvisor.requestVisionAction(
                this, gameName, combined, prefs.getInt("cursor_count", 1).coerceIn(1, 5)
            ) { actions ->
                onlineRequestInFlight = false
                if (!prefs.getBoolean("auto_play", false)) return@requestVisionAction
                val visionActions = actions.orEmpty()
                when {
                    visionActions.isEmpty() ||
                        visionActions.any { it.type == GameActionType.WAIT } -> {
                        prefs.edit().putString("agent_state", "Vision advisor waiting for a clear move").apply()
                    }
                    visionActions.any { it.type == GameActionType.STOP } -> {
                        stopAutomation("Vision advisor detected a completed game or requested stop")
                    }
                    else -> {
                        val current = rootInActiveWindow
                        if (current?.packageName?.toString() != activePackage) {
                            prefs.edit().putString("agent_state", "Foreground game changed; actions discarded").apply()
                            return@requestVisionAction
                        }
                        if (System.currentTimeMillis() - lastActionAt > ACTION_COOLDOWN_MS) {
                            performVisionActions(visionActions, prefs)
                            lastActionAt = System.currentTimeMillis()
                            prefs.edit().putString("last_action", visionActions.size.toString() + " pointer action(s)")
                                .putString("agent_state", "Vision actions executed").apply()
                        }
                    }
                }
            }
        } else if (candidate == null) {
            val state = if (freshOcr) "No supported move found — waiting, not guessing"
                else "Waiting for a supported move; enable Screen Analysis for canvas buttons"
            prefs.edit().putString("agent_state", state).apply()
        }
    }

    private fun collectLabels(node: AccessibilityNodeInfo, output: MutableList<String>, depth: Int) {
        if (depth > 14 || output.size >= 250) return
        node.text?.toString()?.takeIf { it.isNotBlank() }?.let { output.add(it.take(120)) }
        node.contentDescription?.toString()?.takeIf { it.isNotBlank() }?.let { output.add(it.take(120)) }
        for (i in 0 until node.childCount) {
            val child = try { node.getChild(i) } catch (_: Exception) { null } ?: continue
            collectLabels(child, output, depth + 1)
            try { child.recycle() } catch (_: Exception) { }
        }
    }

    private fun findSafeAction(root: AccessibilityNodeInfo, combined: String): AccessibilityNodeInfo? {
        for (label in GameTextParser.preferredNavigationActions(combined)) {
            findNodeByExactLabel(root, label)?.let { return it }
        }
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
        val raw = (node.text?.toString() ?: node.contentDescription?.toString()).orEmpty()
        if (GameTextParser.isForbiddenAction(raw)) return null
        val value = GameTextParser.normalizeLabel(raw)
        if (value == GameTextParser.normalizeLabel(label) &&
            (node.isClickable || node.parent?.isClickable == true)) return node
        for (i in 0 until node.childCount) {
            val child = try { node.getChild(i) } catch (_: Exception) { null } ?: continue
            val found = findNodeByExactLabel(child, label)
            if (found != null) return found
            try { child.recycle() } catch (_: Exception) { }
        }
        return null
    }

    private fun findOcrSafeAction(prefs: android.content.SharedPreferences, combined: String): OcrAction? {
        for (label in GameTextParser.preferredNavigationActions(combined)) {
            findOcrAction(prefs, label)?.let { return it }
        }
        return null
    }

    private fun findOcrAction(prefs: android.content.SharedPreferences, label: String): OcrAction? {
        val rawItems = prefs.getString("ocr_items_json", "[]") ?: "[]"
        val items = try { JSONArray(rawItems) } catch (_: Exception) { JSONArray() }
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: continue
            val rawText = item.optString("text")
            if (GameTextParser.isForbiddenAction(rawText)) continue
            if (GameTextParser.normalizeLabel(rawText) != GameTextParser.normalizeLabel(label)) continue
            val bounds = Rect(
                item.optInt("left", -1), item.optInt("top", -1),
                item.optInt("right", -1), item.optInt("bottom", -1)
            )
            if (!bounds.isEmpty) return OcrAction(label, bounds)
        }
        return null
    }

    private fun labelsForToken(token: String): List<String> = when (token) {
        "PLAY" -> listOf("play", "start", "start game")
        "CONTINUE" -> listOf("continue", "resume")
        "NEXT" -> listOf("next", "next level")
        "RETRY" -> listOf("retry", "try again")
        else -> emptyList()
    }

    private fun performVisionActions(
        actions: List<PlannedGameAction>,
        prefs: android.content.SharedPreferences
    ) {
        val width = prefs.getInt("screen_width", 0)
        val height = prefs.getInt("screen_height", 0)
        if (width <= 0 || height <= 0) {
            prefs.edit().putString("agent_state", "Vision actions cancelled: screen dimensions unavailable").apply()
            return
        }
        val builder = GestureDescription.Builder()
        val pointerPositions = ArrayList<Pair<Int, Int>>()
        val boundedActions = actions.take(5).filter {
            it.type == GameActionType.TAP || it.type == GameActionType.SWIPE
        }
        if (boundedActions.isEmpty()) return

        for (action in boundedActions) {
            val startX = (action.x * width).coerceIn(1f, (width - 1).coerceAtLeast(1).toFloat())
            val startY = (action.y * height).coerceIn(1f, (height - 1).coerceAtLeast(1).toFloat())
            val endX = (action.endX * width).coerceIn(1f, (width - 1).coerceAtLeast(1).toFloat())
            val endY = (action.endY * height).coerceIn(1f, (height - 1).coerceAtLeast(1).toFloat())
            val path = Path().apply {
                moveTo(startX, startY)
                if (action.type == GameActionType.SWIPE) {
                    lineTo(endX, endY)
                } else {
                    lineTo(startX + 0.5f, startY + 0.5f)
                }
            }
            builder.addStroke(GestureDescription.StrokeDescription(path, 0L, action.durationMs))
            pointerPositions.add(Pair(startX.toInt(), startY.toInt()))
        }
        if (dispatchGesture(builder.build(), null, null)) {
            showCursorHud(pointerPositions)
        }
    }

    private fun performNodeAction(node: AccessibilityNodeInfo) {
        val count = getSharedPreferences(PREFS, MODE_PRIVATE).getInt("cursor_count", 1).coerceIn(1, 5)
        val bounds = Rect()
        node.getBoundsInScreen(bounds)
        if (count == 1) {
            var current: AccessibilityNodeInfo? = node
            while (current != null) {
                if (current.isClickable && current.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                    showCursorHud(bounds.centerX(), bounds.centerY(), count)
                    return
                }
                current = current.parent
            }
        }
        if (!bounds.isEmpty) dispatchMultiPointerTap(bounds, count)
    }

    private fun performOcrAction(action: OcrAction, count: Int) {
        dispatchMultiPointerTap(action.bounds, count)
    }

    private fun dispatchMultiPointerTap(bounds: Rect, count: Int) {
        val safeCount = count.coerceIn(1, 5)
        val x = bounds.centerX().toFloat()
        val y = bounds.centerY().toFloat()
        val radius = (min(bounds.width(), bounds.height()) * 0.20f).coerceIn(2f, 16f)
        val builder = GestureDescription.Builder()
        for (i in 0 until safeCount) {
            val angle = Math.PI * 2.0 * i / safeCount
            val px = if (safeCount == 1) x else x + cos(angle).toFloat() * radius
            val py = if (safeCount == 1) y else y + sin(angle).toFloat() * radius
            val path = Path().apply { moveTo(px, py); lineTo(px + 0.5f, py + 0.5f) }
            builder.addStroke(GestureDescription.StrokeDescription(path, 0L, 90L))
        }
        dispatchGesture(builder.build(), null, null)
        showCursorHud(x.toInt(), y.toInt(), safeCount)
    }

    private fun showCursorHud(x: Int, y: Int, count: Int) {
        val safeCount = count.coerceIn(1, 5)
        val positions = ArrayList<Pair<Int, Int>>()
        val radius = 8f
        for (index in 0 until safeCount) {
            val angle = Math.PI * 2.0 * index / safeCount
            positions.add(
                Pair(
                    x + kotlin.math.cos(angle).toFloat().times(radius).toInt(),
                    y + kotlin.math.sin(angle).toFloat().times(radius).toInt()
                )
            )
        }
        showCursorHud(positions)
    }

    private fun showCursorHud(positions: List<Pair<Int, Int>>) {
        try {
            val flatPositions = IntArray(positions.size * 2)
            positions.forEachIndexed { index, point ->
                flatPositions[index * 2] = point.first
                flatPositions[index * 2 + 1] = point.second
            }
            startService(Intent(this, CursorOverlayService::class.java)
                .putExtra(CursorOverlayService.EXTRA_COUNT, positions.size.coerceIn(1, 5))
                .putExtra(CursorOverlayService.EXTRA_POSITIONS, flatPositions))
        } catch (_: Exception) { }
    }

    private fun stopAutomation(reason: String) {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putBoolean("auto_play", false).putString("agent_state", reason).apply()
        try { stopService(Intent(this, CursorOverlayService::class.java)) } catch (_: Exception) { }
        try { stopService(Intent(this, MediaProjectionService::class.java)) } catch (_: Exception) { }
    }

    companion object {
        private const val PREFS = "aurixde"
        private const val SCAN_INTERVAL_MS = 800L
        private const val EVENT_SCAN_THROTTLE_MS = 350L
        private const val ACTION_COOLDOWN_MS = 1_100L
        private const val BRAIN_REQUEST_INTERVAL_MS = 10_000L
    }
}
