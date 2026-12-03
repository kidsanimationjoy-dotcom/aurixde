package com.aurixde.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

data class GameBrainDecision(
    val status: String,
    val memory: String,
    val actions: List<PlannedGameAction>
)

/**
 * On-device screenshot reasoning using Gemma 4 E2B through LiteRT-LM.
 * All engine creation, inference and shutdown use one background executor.
 */
object LocalGameBrain {
    private val worker = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "aurixde-local-game-brain")
    }
    private val main = Handler(Looper.getMainLooper())

    @Volatile private var loaded = false
    @Volatile private var lastError = ""
    private var engine: Engine? = null
    private var loadedModelPath: String? = null

    fun isLoaded(): Boolean = loaded
    fun lastError(): String = lastError

    fun warmUp(context: Context, callback: (Boolean, String) -> Unit) {
        val appContext = context.applicationContext
        worker.execute {
            try {
                ensureEngine(appContext)
                main.post { callback(true, "Gemma 4 E2B is loaded on this device.") }
            } catch (error: Exception) {
                val reason = error.message?.take(240) ?: "The local model could not be loaded."
                lastError = reason
                main.post { callback(false, reason) }
            }
        }
    }

    fun requestDecision(
        context: Context,
        screenshot: File,
        gameName: String,
        visibleText: String,
        pointerLimit: Int,
        previousMemory: String,
        previousAction: String,
        callback: (GameBrainDecision?, String?) -> Unit
    ) {
        val appContext = context.applicationContext
        val maxPointers = pointerLimit.coerceIn(1, 5)
        worker.execute {
            try {
                if (!screenshot.isFile || screenshot.length() <= 0L) {
                    throw IllegalStateException("The latest game screenshot is not available.")
                }
                val activeEngine = ensureEngine(appContext)
                val prompt = buildPrompt(
                    gameName = gameName,
                    visibleText = visibleText,
                    pointerLimit = maxPointers,
                    previousMemory = previousMemory,
                    previousAction = previousAction
                )

                val conversation = activeEngine.createConversation()
                val rawResponse = try {
                    conversation.sendMessage(
                        Contents.of(
                            Content.ImageFile(screenshot.absolutePath),
                            Content.Text(prompt)
                        )
                    ).text.orEmpty()
                } finally {
                    conversation.close()
                }

                val decision = parseDecision(rawResponse, maxPointers, previousMemory)
                    ?: throw IllegalStateException("The local brain returned an invalid action plan; no touch was sent.")
                lastError = ""
                main.post { callback(decision, null) }
            } catch (error: Exception) {
                val reason = error.message?.take(300) ?: "Local game reasoning failed."
                lastError = reason
                main.post { callback(null, reason) }
            }
        }
    }

    private fun ensureEngine(context: Context): Engine {
        val file = GameBrainModelInstaller.modelFile(context)
        if (!GameBrainModelInstaller.isInstalled(context)) {
            throw IllegalStateException("Download and verify the Gemma 4 E2B local brain before starting visual autoplay.")
        }
        if (engine != null && loadedModelPath == file.absolutePath) return engine!!
        GameBrainModelInstaller.runtimeMemoryIssue(context)?.let { issue ->
            throw IllegalStateException(issue)
        }

        // CPU is chosen for broad Android GPU compatibility and to reduce interference
        // with the game's renderer. Inference runs on this dedicated background thread.
        val candidate = Engine(
            EngineConfig(
                modelPath = file.absolutePath,
                backend = Backend.CPU(),
                visionBackend = Backend.CPU(),
                cacheDir = File(context.cacheDir, "litertlm-cache").apply { mkdirs() }.absolutePath
            )
        )
        candidate.initialize()
        engine = candidate
        loadedModelPath = file.absolutePath
        loaded = true
        return candidate
    }

    private fun buildPrompt(
        gameName: String,
        visibleText: String,
        pointerLimit: Int,
        previousMemory: String,
        previousAction: String
    ): String = """
        You are AURIXDE, a cautious autonomous game-playing agent. You can inspect the supplied
        screenshot and visible text. You must decide a useful next move in the GAME itself.

        GAME: ${gameName.take(100)}
        MAXIMUM SIMULTANEOUS POINTERS: $pointerLimit
        ACCESSIBILITY/OCR TEXT: ${visibleText.take(5000)}
        YOUR SAVED GAME MEMORY: ${previousMemory.take(1400).ifBlank { "No prior game memory yet." }}
        PREVIOUS ACTION: ${previousAction.take(160)}

        REASONING LOOP:
        1. Manager: identify the game's objective, current screen, important objects, hazards,
           progress, and a short next-step plan. Keep the plan in memory.
        2. Reflector: compare this screenshot with the previous action and memory. Decide whether
           the last action worked, failed, or changed the game state. Do not repeat a failed action
           blindly; update the plan.
        3. Executor: choose the next safe, useful gameplay action. You may return up to
           $pointerLimit separate simultaneous actions at different screen coordinates.
        4. Notetaker: update compact memory with the game objective, discovered controls, progress,
           failed moves to avoid, and the next intended step.

        OUTPUT RULES:
        Return exactly one JSON object and no markdown or surrounding explanation.
        The object must contain:
        {
          "status": "PLAYING",
          "memory": "short persistent game-specific notes, maximum about 800 characters",
          "actions": [
            {"action":"tap","x":0.50,"y":0.65,"duration_ms":120}
          ]
        }
        Allowed action types are "tap", "swipe", "wait", and "stop".
        Coordinates are normalised screen positions between 0.05 and 0.95.
        A swipe also requires "end_x" and "end_y". Durations must be sensible.
        For no clear safe move, return one action: {"action":"wait"}.
        For the clearly finished WHOLE GAME, set status to "GAME_COMPLETE" and return
        one action: {"action":"stop"}. A completed level is not the same as a completed game;
        continue to the next level when an obvious next/continue control exists.
        Never claim a level or game is complete without clear visual evidence.

        SAFETY / CONTROL RULES:
        Only operate gameplay areas in this foreground game. Never tap purchases, shops, ads,
        rewarded-video buttons, subscriptions, payment screens, external links, account controls,
        private messages, social/chat controls, permissions, or Android system settings.
        Do not make purchases, spend currency, accept subscriptions, or open external pages.
        If any screen element or action is ambiguous, wait instead of guessing.
        Do not send more than $pointerLimit actions. Each action must be one independent pointer.
        Use the screenshot as the coordinate reference. Do not assume that the game has the same
        layout as another game or that coordinates stay fixed after a screen transition.
    """.trimIndent()

    private fun parseDecision(
        raw: String,
        pointerLimit: Int,
        previousMemory: String
    ): GameBrainDecision? {
        val text = raw.trim()
        val start = text.indexOf('{')
        val end = text.lastIndexOf('}')
        if (start < 0 || end <= start) return null
        val jsonText = text.substring(start, end + 1)
        val root = try { JSONObject(jsonText) } catch (_: Exception) { return null }
        val status = root.optString("status", "PLAYING").uppercase()
        if (status !in setOf("PLAYING", "LEVEL_COMPLETE", "GAME_COMPLETE", "WAITING")) return null
        val memory = root.optString("memory", previousMemory).take(1600)
        val actions = GameActionParser.parseAll(jsonText, pointerLimit) ?: return null
        if (actions.isEmpty()) return null
        return GameBrainDecision(status, memory, actions)
    }

    fun close() {
        worker.execute {
            try {
                engine?.close()
            } catch (_: Exception) { }
            engine = null
            loadedModelPath = null
            loaded = false
        }
    }
}
