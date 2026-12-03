package com.aurixde.app

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import kotlin.math.cos
import kotlin.math.sin

class CursorOverlayService : Service() {
    private var manager: WindowManager? = null
    private var hud: CursorHud? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_HIDE) {
            removeHud()
            stopSelf()
            return START_NOT_STICKY
        }
        val count = intent?.getIntExtra(EXTRA_COUNT, 1)?.coerceIn(1, 5) ?: 1
        val positions = intent?.getIntArrayExtra(EXTRA_POSITIONS)
        showHud(count, positions)
        return START_NOT_STICKY
    }

    private fun showHud(count: Int, positions: IntArray?) {
        if (!Settings.canDrawOverlays(this)) return
        val wm = manager ?: (getSystemService(Context.WINDOW_SERVICE) as WindowManager).also { manager = it }
        if (hud == null) {
            hud = CursorHud(this)
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            ).apply {
                gravity = Gravity.TOP or Gravity.START
                x = 0
                y = 0
            }
            try { wm.addView(hud, params) } catch (_: Exception) { hud = null; return }
        }
        hud?.pointerCount = count
        hud?.screenPositions = positions?.copyOf()
        hud?.invalidate()
    }

    private fun removeHud() {
        try { hud?.let { manager?.removeView(it) } } catch (_: Exception) { }
        hud = null
    }

    override fun onDestroy() { removeHud(); super.onDestroy() }

    companion object {
        const val ACTION_HIDE = "com.aurixde.app.HIDE_CURSORS"
        const val EXTRA_COUNT = "cursor_count"
        const val EXTRA_X = "cursor_x"
        const val EXTRA_Y = "cursor_y"
        const val EXTRA_POSITIONS = "cursor_positions"
    }
}

private class CursorHud(context: Context) : View(context) {
    var pointerCount = 1
    var screenPositions: IntArray? = null

    private val density = resources.displayMetrics.density
    private val dotRadius = 9f * density
    private val defaultRadius = 16f * density
    private val ring = Paint(3).apply {
        color = Color.rgb(34, 211, 238)
        style = Paint.Style.STROKE
        strokeWidth = 3.5f * density
    }
    private val fill = Paint(3).apply { color = Color.rgb(9, 22, 36) }
    private val label = Paint(3).apply {
        color = Color.WHITE
        textSize = 12f * density
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        textAlign = Paint.Align.CENTER
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val count = pointerCount.coerceIn(1, 5)
        val positions = screenPositions
        val fallbackCenterX = width - 58f * density
        val fallbackCenterY = 110f * density

        for (index in 0 until count) {
            val hasPoint = positions != null && positions.size >= (index + 1) * 2
            val x: Float
            val y: Float
            if (hasPoint) {
                val points = positions ?: return
                x = points[index * 2].toFloat()
                y = points[index * 2 + 1].toFloat()
            } else {
                val angle = Math.PI * 2.0 * index / count
                x = fallbackCenterX + cos(angle).toFloat() * defaultRadius
                y = fallbackCenterY + sin(angle).toFloat() * defaultRadius
            }
            canvas.drawCircle(x, y, dotRadius, fill)
            canvas.drawCircle(x, y, dotRadius, ring)
            canvas.drawText((index + 1).toString(), x, y + 4f * density, label)
        }
    }
}
