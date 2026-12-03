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
        showHud(count)
        return START_NOT_STICKY
    }
    private fun showHud(count: Int) {
        if (!Settings.canDrawOverlays(this)) return
        if (hud == null) {
            manager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
            hud = CursorHud(this)
            val params = WindowManager.LayoutParams(
                34 + count * 23, 52, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            ).apply { gravity = Gravity.TOP or Gravity.END; x = 14; y = 100 }
            try { manager?.addView(hud, params) } catch (_: Exception) { hud = null }
        }
        hud?.pointerCount = count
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
    }
}
private class CursorHud(context: Context) : View(context) {
    var pointerCount = 1
    private val ring = Paint(3).apply { color = Color.rgb(34, 211, 238); style = Paint.Style.STROKE; strokeWidth = 3.5f }
    private val fill = Paint(3).apply { color = Color.rgb(9, 22, 36) }
    private val label = Paint(3).apply {
        color = Color.WHITE; textSize = 12f; typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        textAlign = Paint.Align.CENTER
    }
    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        for (i in 0 until pointerCount.coerceIn(1, 5)) {
            val x = 17f + i * 23f
            canvas.drawCircle(x, 22f, 9f, fill)
            canvas.drawCircle(x, 22f, 9f, ring)
            canvas.drawText((i + 1).toString(), x, 26f, label)
        }
    }
}
