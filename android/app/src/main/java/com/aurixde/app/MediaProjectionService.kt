package com.aurixde.app

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Color
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.DisplayMetrics
import android.view.WindowManager
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

class MediaProjectionService : Service() {
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var reader: ImageReader? = null
    private val handler = Handler(Looper.getMainLooper())
    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
    private var lastOcrAt = 0L

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) { stopSelf(); return START_NOT_STICKY }
        val code = intent?.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED) ?: Activity.RESULT_CANCELED
        val data = if (Build.VERSION.SDK_INT >= 33) intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_RESULT_DATA)
        }
        if (code != Activity.RESULT_OK || data == null) { stopSelf(); return START_NOT_STICKY }
        makeNotification()
        try {
            val mgr = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = mgr.getMediaProjection(code, data)
            startCapture()
        } catch (_: Exception) { stopSelf() }
        return START_NOT_STICKY
    }

    private fun makeNotification() {
        val id = "aurixde_screen_analysis"
        if (Build.VERSION.SDK_INT >= 26) {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
                NotificationChannel(id, getString(R.string.projection_channel), NotificationManager.IMPORTANCE_LOW)
            )
        }
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, id) else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        val note = builder.setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("AURIXDE screen analysis active")
            .setContentText("Visible game text is analysed on this device.")
            .setOngoing(true).build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(41, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        else startForeground(41, note)
    }

    private fun startCapture() {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        (getSystemService(WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(metrics)
        val w = metrics.widthPixels.coerceAtLeast(1)
        val h = metrics.heightPixels.coerceAtLeast(1)
        reader = ImageReader.newInstance(w, h, android.graphics.PixelFormat.RGBA_8888, 2)
        reader?.setOnImageAvailableListener({ src -> analyseFrame(src) }, handler)
        display = projection?.createVirtualDisplay(
            "AURIXDE-screen", w, h, metrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader?.surface, null, handler
        )
        getSharedPreferences("aurixde", MODE_PRIVATE).edit()
            .putBoolean("screen_capture_active", true).putString("screen_capture_state", "Screen OCR active").apply()
        projection?.registerCallback(object : MediaProjection.Callback() {
            override fun onStop() { stopSelf() }
        }, handler)
    }

    private fun analyseFrame(src: ImageReader) {
        val now = System.currentTimeMillis()
        if (now - lastOcrAt < 1200L) return
        val image = try { src.acquireLatestImage() } catch (_: Exception) { null } ?: return
        lastOcrAt = now
        val bitmap = try { toBitmap(image) } catch (_: Exception) { null } finally { image.close() } ?: return
        try {
            recognizer.process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener { result ->
                    getSharedPreferences("aurixde", MODE_PRIVATE).edit()
                        .putString("screen_text", result.text.take(8000))
                        .putLong("last_frame_ms", System.currentTimeMillis())
                        .putString("screen_capture_state", "On-device OCR running").apply()
                }
                .addOnFailureListener {
                    getSharedPreferences("aurixde", MODE_PRIVATE).edit()
                        .putString("screen_capture_state", "Capture active; OCR retrying").apply()
                }
                .addOnCompleteListener { bitmap.recycle() }
        } catch (_: Exception) { bitmap.recycle() }
    }

    private fun toBitmap(image: Image): Bitmap {
        val plane = image.planes[0]
        val buffer = plane.buffer
        val bytes = ByteArray(buffer.remaining())
        buffer.get(bytes)
        val w = image.width
        val h = image.height
        val pixels = IntArray(w * h)
        for (y in 0 until h) for (x in 0 until w) {
            val i = y * plane.rowStride + x * plane.pixelStride
            if (i + 3 < bytes.size) {
                val r = bytes[i].toInt() and 255
                val g = bytes[i + 1].toInt() and 255
                val b = bytes[i + 2].toInt() and 255
                val a = bytes[i + 3].toInt() and 255
                pixels[y * w + x] = Color.argb(a, r, g, b)
            }
        }
        return Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply { setPixels(pixels, 0, w, 0, 0, w, h) }
    }

    override fun onDestroy() {
        getSharedPreferences("aurixde", MODE_PRIVATE).edit()
            .putBoolean("screen_capture_active", false).putString("screen_capture_state", "Screen analysis stopped").apply()
        try { display?.release() } catch (_: Exception) { }
        try { projection?.stop() } catch (_: Exception) { }
        try { reader?.close() } catch (_: Exception) { }
        try { recognizer.close() } catch (_: Exception) { }
        super.onDestroy()
    }

    companion object {
        const val ACTION_START = "com.aurixde.app.START_CAPTURE"
        const val ACTION_STOP = "com.aurixde.app.STOP_CAPTURE"
        const val EXTRA_RESULT_CODE = "projection_result_code"
        const val EXTRA_RESULT_DATA = "projection_result_data"
    }
}
