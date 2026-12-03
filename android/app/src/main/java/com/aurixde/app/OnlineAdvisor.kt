package com.aurixde.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

object OnlineAdvisor {
    private val main = Handler(Looper.getMainLooper())
    fun requestAction(context: Context, game: String, visibleText: String, callback: (String?) -> Unit) {
        val prefs = context.getSharedPreferences("aurixde", Context.MODE_PRIVATE)
        val endpoint = prefs.getString("online_endpoint", "")?.trim().orEmpty()
        val model = prefs.getString("online_model", "")?.trim().orEmpty()
        val token = SecretStore.get(context)
        if (!prefs.getBoolean("online_enabled", false) || !endpoint.startsWith("https://", true) ||
            model.isBlank() || token.isBlank()) {
            callback(null)
            return
        }
        thread(name = "aurixde-online-advisor") {
            var answer: String? = null
            var conn: HttpURLConnection? = null
            try {
                val target = if (endpoint.trimEnd('/').endsWith("/chat/completions")) endpoint
                    else endpoint.trimEnd('/') + "/chat/completions"
                conn = URL(target).openConnection() as HttpURLConnection
                conn.requestMethod = "POST"
                conn.connectTimeout = 8000
                conn.readTimeout = 12000
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.setRequestProperty("Authorization", "Bearer " + token)
                val messages = JSONArray()
                    .put(JSONObject().put("role", "system").put("content",
                        "You are a cautious game UI advisor. Return exactly one token: PLAY, CONTINUE, NEXT, RETRY, WAIT, or STOP. Never recommend purchases, ads, links, payments, or account changes. If unsure return WAIT."))
                    .put(JSONObject().put("role", "user").put("content",
                        "Game: " + game + "\nVisible UI text: " + visibleText.take(6000) + "\nReturn one allowed token."))
                val body = JSONObject().put("model", model).put("temperature", 0.1).put("messages", messages)
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val response = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (code in 200..299) {
                    val text = JSONObject(response).optJSONArray("choices")?.optJSONObject(0)
                        ?.optJSONObject("message")?.optString("content").orEmpty().trim().uppercase()
                    if (text in setOf("PLAY", "CONTINUE", "NEXT", "RETRY", "WAIT", "STOP")) answer = text
                }
            } catch (_: Exception) {
                answer = null
            } finally { conn?.disconnect() }
            main.post { callback(answer) }
        }
    }

/**
 * Vision mode is opt-in. It sends one compressed current game frame plus OCR text
 * to the configured HTTPS-compatible chat-completions endpoint, then validates
 * the returned JSON action before the automation service can execute it.
 */
fun requestVisionAction(
    context: Context,
    game: String,
    visibleText: String,
    pointerLimit: Int,
    callback: (List<PlannedGameAction>?) -> Unit
) {
    val prefs = context.getSharedPreferences("aurixde", Context.MODE_PRIVATE)
    val endpoint = prefs.getString("online_endpoint", "")?.trim().orEmpty()
    val model = prefs.getString("online_model", "")?.trim().orEmpty()
    val token = SecretStore.get(context)
    val frame = java.io.File(context.cacheDir, MediaProjectionService.LATEST_FRAME_FILE)

    if (!prefs.getBoolean("online_enabled", false) ||
        !prefs.getBoolean("allow_vision_upload", false) ||
        !prefs.getBoolean("screen_capture_active", false) ||
        !prefs.getBoolean("vision_frame_available", false) ||
        System.currentTimeMillis() - prefs.getLong("vision_frame_saved_at", 0L) > 5_000L ||
        !frame.isFile || frame.length() !in 1L..1_500_000L ||
        !endpoint.startsWith("https://", true) || model.isBlank() || token.isBlank()
    ) {
        callback(null)
        return
    }

    val maxPointers = pointerLimit.coerceIn(1, 5)
    thread(name = "aurixde-vision-advisor") {
        var answer: List<PlannedGameAction>? = null
        var conn: HttpURLConnection? = null
        try {
            val encoded = Base64.encodeToString(frame.readBytes(), Base64.NO_WRAP)
            val target = if (endpoint.trimEnd('/').endsWith("/chat/completions")) endpoint
                else endpoint.trimEnd('/') + "/chat/completions"
            conn = URL(target).openConnection() as HttpURLConnection
            conn.requestMethod = "POST"
            conn.connectTimeout = 9000
            conn.readTimeout = 18000
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json")
            conn.setRequestProperty("Authorization", "Bearer " + token)

            val instruction = """
                You are a cautious visual game assistant. Inspect the supplied game screenshot and OCR text.
                Reply with exactly one JSON object, no markdown. For one pointer use:
                {"action":"tap","x":0.5,"y":0.5,"duration_ms":120}
                or {"action":"swipe","x":0.5,"y":0.8,"end_x":0.5,"end_y":0.2,"duration_ms":350}
                For multiple independent pointers use:
                {"actions":[{"action":"tap","x":0.2,"y":0.4},{"action":"swipe","x":0.8,"y":0.8,"end_x":0.8,"end_y":0.3}]}
                You may return at most $maxPointers independent actions, one per simultaneous touch pointer.
                If the right move is unclear, return {"action":"wait"}; if the game is finished, return {"action":"stop"}.
                Coordinates are normalised from 0.0 to 1.0 relative to the full screen.
                Choose only obvious, low-risk gameplay actions.
                Never interact with purchases, shops, adverts, subscriptions, payment, account, privacy,
                permission, external-link, chat or social UI. Do not change game or device settings.
                Do not claim a level is complete unless the screen clearly shows it.
                Game: $game
                Visible text: ${visibleText.take(4000)}
            """.trimIndent()

            val contentParts = JSONArray()
                .put(JSONObject().put("type", "text").put("text", instruction))
                .put(JSONObject().put("type", "image_url").put(
                    "image_url", JSONObject().put("url", "data:image/jpeg;base64," + encoded)
                ))
            val messages = JSONArray().put(
                JSONObject().put("role", "user").put("content", contentParts)
            )
            val body = JSONObject()
                .put("model", model)
                .put("temperature", 0.1)
                .put("max_tokens", 160)
                .put("messages", messages)
            conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = conn.responseCode
            val stream = if (status in 200..299) conn.inputStream else conn.errorStream
            val response = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (status in 200..299) {
                val raw = JSONObject(response).optJSONArray("choices")
                    ?.optJSONObject(0)?.optJSONObject("message")
                    ?.optString("content").orEmpty().trim()
                answer = GameActionParser.parseAll(raw, maxPointers)
            }
        } catch (_: Exception) {
            answer = null
        } finally {
            conn?.disconnect()
        }
        main.post { callback(answer) }
    }
}
}
