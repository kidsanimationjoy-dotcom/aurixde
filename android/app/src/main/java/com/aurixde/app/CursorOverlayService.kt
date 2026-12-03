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
        val x = intent?.getIntExtra(EXTRA_X, -1) ?: -1
        val y = intent?.getIntExtra(EXTRA_Y, -1) ?: -1
        showHud(count, x, y)
        return START_NOT_STICKY
    }

    private fun showHud(count: Int, screenX: Int, screenY: Int) {
        if (!Settings.canDrawOverlays(this)) return
        val wm = manager ?: (getSystemService(Context.WINDOW_SERVICE) as WindowManager).also { manager = it }
        val size = 72
        if (hud == null) {
            hud = CursorHud(this)
            val params = WindowManager.LayoutParams(
                size, size, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            ).apply {
                gravity = Gravity.TOP or Gravity.END
                x = 14
                y = 100
            }
            try { wm.addView(hud, params) } catch (_: Exception) { hud = null; return }
        }
        hud?.pointerCount = count
        hud?.invalidate()
        if (screenX >= 0 && screenY >= 0) {
            try {
                val params = hud?.layoutParams as? WindowManager.LayoutParams ?: return
                params.width = size
                params.height = size
                params.gravity = Gravity.TOP or Gravity.START
                val maxX = (resources.displayMetrics.widthPixels - size).coerceAtLeast(0)
                val maxY = (resources.displayMetrics.heightPixels - size).coerceAtLeast(0)
                params.x = (screenX - size / 2).coerceIn(0, maxX)
                params.y = (screenY - size / 2).coerceIn(0, maxY)
                wm.updateViewLayout(hud, params)
            } catch (_: Exception) { }
        }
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
    }
}

private class CursorHud(context: Context) : View(context) {
    var pointerCount = 1
    private val ring = Paint(3).apply {
        color = Color.rgb(34, 211, 238)
        style = Paint.Style.STROKE
        strokeWidth = 3.5f
    }
    private val fill = Paint(3).apply { color = Color.rgb(9, 22, 36) }
    private val label = Paint(3).apply {
        color = Color.WHITE
        textSize = 12f
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        textAlign = Paint.Align.CENTER
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val count = pointerCount.coerceIn(1, 5)
        val radius = if (count == 1) 0f else 15f
        for (i in 0 until count) {
            val angle = Math.PI * 2.0 * i / count
            val x = 36f + cos(angle).toFloat() * radius
            val y = 36f + sin(angle).toFloat() * radius
            canvas.drawCircle(x, y, 9f, fill)
            canvas.drawCircle(x, y, 9f, ring)
            canvas.drawText((i + 1).toString(), x, y + 4f, label)
        }
    }
}
