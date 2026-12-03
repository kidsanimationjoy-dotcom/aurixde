package com.aurixde.app

import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MainActivitySmokeTest {
    @Test
    fun dashboardLaunchesAndShowsPrimaryControls() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                val content = activity.findViewById<View>(android.R.id.content)
                assertNotNull(content)
                val visibleText = collectText(content)
                assertTrue("Dashboard title missing", visibleText.contains("AURIXDE"))
                assertTrue("Autoplay button missing", visibleText.contains("START AUTOPLAY"))
                assertTrue("Emergency stop button missing", visibleText.contains("STOP NOW"))
                assertTrue("Screen analysis control missing", visibleText.contains("START SCREEN ANALYSIS"))
            }
        }
    }

    private fun collectText(view: View): String {
        val parts = ArrayList<String>()
        if (view is TextView) parts.add(view.text?.toString().orEmpty())
        if (view is ViewGroup) {
            for (index in 0 until view.childCount) parts.add(collectText(view.getChildAt(index)))
        }
        return parts.joinToString(" ")
    }
}
