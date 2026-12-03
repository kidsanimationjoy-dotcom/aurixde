package com.aurixde.app

import java.util.Locale

/**
 * Small, deterministic parser shared by the offline game agent and unit tests.
 * It deliberately recognises only visible, explicit UI text.
 */
object GameTextParser {
    private val levelRegex = Regex("(?i)\\b(?:level|stage)\\s*[:#-]?\\s*(\\d+)\\b")
    private val totalRegex = Regex("(?i)\\b(\\d+)\\s*/\\s*(\\d+)\\b")
    private val gameCompletionPhrases = listOf(
        "all levels complete", "game completed", "game complete",
        "game finished", "end of game", "campaign complete", "you completed the game"
    )
    private val levelCompletionPhrases = listOf(
        "level complete", "level completed", "you win", "victory", "congratulations"
    )
    private val failurePhrases = listOf("game over", "try again", "failed")

    fun currentLevel(text: String): Int? =
        levelRegex.find(text)?.groupValues?.getOrNull(1)?.toIntOrNull()

    fun totalLevels(text: String): Int? =
        totalRegex.find(text)?.groupValues?.getOrNull(2)?.toIntOrNull()

    fun isGameComplete(text: String): Boolean {
        val lower = text.lowercase(Locale.ROOT)
        return gameCompletionPhrases.any(lower::contains)
    }

    fun isAtStartScreen(text: String): Boolean {
        val lower = text.lowercase(Locale.ROOT)
        return listOf("tap to start", "press to start", "start game", "main menu").any(lower::contains)
    }

    fun preferredNavigationActions(text: String): List<String> {
        val lower = text.lowercase(Locale.ROOT)
        return when {
            levelCompletionPhrases.any(lower::contains) -> listOf("next level", "next", "continue")
            failurePhrases.any(lower::contains) -> listOf("retry", "try again")
            else -> listOf("continue", "resume", "play", "start game", "start", "next level", "next")
        }
    }

    fun isForbiddenAction(text: String): Boolean {
        val lower = text.lowercase(Locale.ROOT)
        return listOf(
            "buy", "purchase", "shop", "premium", "watch ad",
            "remove ads", "subscribe", "payment", "upgrade"
        ).any(lower::contains)
    }

    fun normalizeLabel(text: String): String =
        text.lowercase(Locale.ROOT).replace(Regex("[^a-z0-9 ]"), " ")
            .replace(Regex("\\s+"), " ").trim()
}
