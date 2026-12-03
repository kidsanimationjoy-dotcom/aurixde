package com.aurixde.app

import android.content.Context
import android.os.Handler
import android.os.Looper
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
}
