package com.aurixde.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertNotNull
import org.junit.Test

class GameActionParserTest {
    @Test fun acceptsBoundedTap() {
        val action = GameActionParser.parse("""{"action":"tap","x":0.4,"y":0.7}""")
        assertEquals(GameActionType.TAP, action?.type)
        assertEquals(0.4f, action?.x ?: 0f, 0.001f)
    }

    @Test fun acceptsSwipeAndBoundsItsDuration() {
        val action = GameActionParser.parse(
            """{"action":"swipe","x":0.3,"y":0.8,"end_x":0.7,"end_y":0.2,"duration_ms":9000}"""
        )
        assertEquals(GameActionType.SWIPE, action?.type)
        assertEquals(1200L, action?.durationMs)
    }

    @Test fun parsesIndependentMultiPointerActions() {
        val actions = GameActionParser.parseAll(
            """{"actions":[
                {"action":"tap","x":0.2,"y":0.3},
                {"action":"swipe","x":0.7,"y":0.8,"end_x":0.7,"end_y":0.3}
            ]}""",
            2
        )
        assertNotNull(actions)
        assertEquals(2, actions?.size)
        assertEquals(GameActionType.TAP, actions?.get(0)?.type)
        assertEquals(GameActionType.SWIPE, actions?.get(1)?.type)
        assertEquals(0.2f, actions?.get(0)?.x ?: 0f, 0.001f)
        assertEquals(0.7f, actions?.get(1)?.x ?: 0f, 0.001f)
    }

    @Test fun rejectsMorePointersThanConfigured() {
        val actions = GameActionParser.parseAll(
            """{"actions":[
                {"action":"tap","x":0.2,"y":0.3},
                {"action":"tap","x":0.7,"y":0.8}
            ]}""",
            1
        )
        assertNull(actions)
    }

    @Test fun rejectsOutOfBoundsAndMalformedActions() {
        assertNull(GameActionParser.parse("""{"action":"tap","x":1.4,"y":0.5}"""))
        assertNull(GameActionParser.parse("""{"action":"swipe","x":0.5,"y":0.5,"end_x":0.51,"end_y":0.5}"""))
        assertNull(GameActionParser.parse("""{"action":"delete_account"}"""))
        assertNull(GameActionParser.parse("not json"))
    }

    @Test fun supportsWaitAndStop() {
        assertEquals(GameActionType.WAIT, GameActionParser.parse("""{"action":"wait"}""")?.type)
        assertEquals(GameActionType.STOP, GameActionParser.parse("""{"action":"stop"}""")?.type)
        assertEquals(null, GameActionParser.parseAll(
            """{"actions":[{"action":"tap","x":0.5,"y":0.5},{"action":"wait"}]}""", 2
        ))
    }
}
