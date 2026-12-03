package com.aurixde.app

import org.json.JSONObject

enum class GameActionType { TAP, SWIPE, WAIT, STOP }

data class PlannedGameAction(
    val type: GameActionType,
    val x: Float = 0f,
    val y: Float = 0f,
    val endX: Float = 0f,
    val endY: Float = 0f,
    val durationMs: Long = 120L
)

/**
 * Validates a vision model's proposed action before it can reach Android's
 * Accessibility gesture dispatcher. Coordinates are normalised to 0..1.
 */
object GameActionParser {
    fun parse(raw: String): PlannedGameAction? {
        val json = try {
            val cleaned = raw.trim()
                .removePrefix("```json").removePrefix("```")
                .removeSuffix("```").trim()
            JSONObject(cleaned)
        } catch (_: Exception) { return null }

        return when (json.optString("action").lowercase()) {
            "wait" -> PlannedGameAction(GameActionType.WAIT)
            "stop" -> PlannedGameAction(GameActionType.STOP)
            "tap" -> {
                val x = coordinate(json, "x") ?: return null
                val y = coordinate(json, "y") ?: return null
                val duration = json.optLong("duration_ms", 120L).coerceIn(60L, 500L)
                PlannedGameAction(GameActionType.TAP, x, y, x, y, duration)
            }
            "swipe" -> {
                val x = coordinate(json, "x") ?: return null
                val y = coordinate(json, "y") ?: return null
                val endX = coordinate(json, "end_x") ?: return null
                val endY = coordinate(json, "end_y") ?: return null
                val duration = json.optLong("duration_ms", 350L).coerceIn(120L, 1_200L)
                if (kotlin.math.abs(x - endX) + kotlin.math.abs(y - endY) < 0.04f) return null
                PlannedGameAction(GameActionType.SWIPE, x, y, endX, endY, duration)
            }
            else -> null
        }
    }

    private fun coordinate(json: JSONObject, key: String): Float? {
        if (!json.has(key) || json.isNull(key)) return null
        val value = json.optDouble(key, Double.NaN)
        if (!value.isFinite() || value < 0.05 || value > 0.95) return null
        return value.toFloat()
    }
}
