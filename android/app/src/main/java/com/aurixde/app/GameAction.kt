package com.aurixde.app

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
 * Pure Kotlin validation for a vision model's proposed game action.
 * Coordinates are normalised and constrained before Accessibility can execute them.
 */
object GameActionParser {
    private val actionPattern = Regex("\"action\"\\s*:\\s*\"([^\"]+)\"", RegexOption.IGNORE_CASE)

    fun parse(raw: String): PlannedGameAction? {
        val text = raw.trim()
        val start = text.indexOf('{')
        val end = text.lastIndexOf('}')
        if (start < 0 || end <= start) return null
        val json = text.substring(start, end + 1)
        val action = actionPattern.find(json)?.groupValues?.getOrNull(1)?.lowercase() ?: return null

        return when (action) {
            "wait" -> PlannedGameAction(GameActionType.WAIT)
            "stop" -> PlannedGameAction(GameActionType.STOP)
            "tap" -> {
                val x = coordinate(json, "x") ?: return null
                val y = coordinate(json, "y") ?: return null
                val duration = integer(json, "duration_ms")?.coerceIn(60L, 500L) ?: 120L
                PlannedGameAction(GameActionType.TAP, x, y, x, y, duration)
            }
            "swipe" -> {
                val x = coordinate(json, "x") ?: return null
                val y = coordinate(json, "y") ?: return null
                val endX = coordinate(json, "end_x") ?: return null
                val endY = coordinate(json, "end_y") ?: return null
                val duration = integer(json, "duration_ms")?.coerceIn(120L, 1_200L) ?: 350L
                if (kotlin.math.abs(x - endX) + kotlin.math.abs(y - endY) < 0.04f) return null
                PlannedGameAction(GameActionType.SWIPE, x, y, endX, endY, duration)
            }
            else -> null
        }
    }

    fun parseAll(raw: String, maxPointers: Int): List<PlannedGameAction>? {
        val limit = maxPointers.coerceIn(1, 5)
        val text = raw.trim()
        val actionsIndex = text.indexOf("\"actions\"")
        if (actionsIndex < 0) return parse(raw)?.let { listOf(it) }

        val arrayStart = text.indexOf('[', actionsIndex)
        if (arrayStart < 0) return null
        val arrayEnd = text.indexOf(']', arrayStart + 1)
        if (arrayEnd < 0) return null
        val arrayText = text.substring(arrayStart + 1, arrayEnd)
        val matches = Regex("\\{[^{}]*\\}").findAll(arrayText).toList()
        if (matches.isEmpty() || matches.size > limit) return null
        val actions = matches.map { match -> parse(match.value) ?: return null }
        if (actions.size > 1 && actions.any { it.type == GameActionType.WAIT || it.type == GameActionType.STOP }) return null
        return actions
    }

    private fun coordinate(json: String, key: String): Float? {
        val number = numberField(json, key) ?: return null
        if (!number.isFinite() || number < 0.05 || number > 0.95) return null
        return number.toFloat()
    }

    private fun integer(json: String, key: String): Long? =
        numberField(json, key)?.takeIf { it.isFinite() }?.toLong()

    private fun numberField(json: String, key: String): Double? {
        val pattern = Regex(
            "\"" + Regex.escape(key) + "\"\\s*:\\s*(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?)"
        )
        return pattern.find(json)?.groupValues?.getOrNull(1)?.toDoubleOrNull()
    }
}
