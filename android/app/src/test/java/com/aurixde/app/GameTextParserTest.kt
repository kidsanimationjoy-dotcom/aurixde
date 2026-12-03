package com.aurixde.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GameTextParserTest {
    @Test fun parsesLevelAndStageCounters() {
        assertEquals(12, GameTextParser.currentLevel("LEVEL 12"))
        assertEquals(4, GameTextParser.currentLevel("Stage: 4"))
        assertEquals(80, GameTextParser.totalLevels("12 / 80"))
    }

    @Test fun distinguishesLevelCompletionFromWholeGameCompletion() {
        assertFalse(GameTextParser.isGameComplete("Congratulations! Level complete"))
        assertTrue(GameTextParser.isGameComplete("All levels complete"))
        assertTrue(GameTextParser.isGameComplete("Game finished"))
        assertEquals(listOf("next level", "next", "continue"),
            GameTextParser.preferredNavigationActions("Level complete"))
        assertEquals(listOf("retry", "try again"),
            GameTextParser.preferredNavigationActions("Game over"))
    }

    @Test fun filtersPurchaseRelatedActions() {
        assertTrue(GameTextParser.isForbiddenAction("Watch ad to continue"))
        assertTrue(GameTextParser.isForbiddenAction("Upgrade to premium"))
        assertFalse(GameTextParser.isForbiddenAction("Next level"))
    }

    @Test fun onlyRecognisesClearStartScreenPhrases() {
        assertTrue(GameTextParser.isAtStartScreen("Tap to start"))
        assertFalse(GameTextParser.isAtStartScreen("Play your next level"))
    }
}
