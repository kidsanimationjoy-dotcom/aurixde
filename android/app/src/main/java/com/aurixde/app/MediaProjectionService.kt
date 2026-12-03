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
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.util.DisplayMetrics
import android.view.WindowManager
import java.io.File
import java.io.FileOutputStream
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class MediaProjectionService : Service() {
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var reader: ImageReader? = null
    private val handler = Handler(Looper.getMainLooper())
    private val imageThread = HandlerThread("aurixde-screen-analysis").apply { start() }
    private val imageHandler = Handler(imageThread.looper)
    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
    private var lastOcrAt = 0L

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            clearCaptureState()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }
        val code = intent?.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
            ?: Activity.RESULT_CANCELED
        val data = if (Build.VERSION.SDK_INT >= 33) {
            intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_RESULT_DATA)
        }
        if (code != Activity.RESULT_OK || data == null) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                .putBoolean("screen_capture_active", false)
                .putString("screen_capture_state", "Screen capture permission not granted").apply()
            stopSelf()
            return START_NOT_STICKY
        }
        makeNotification()
        try {
            val mgr = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = mgr.getMediaProjection(code, data)
            val activeProjection = projection ?: throw IllegalStateException("Projection unavailable")
            // Android requires the callback to be registered before creating a virtual display.
            activeProjection.registerCallback(object : MediaProjection.Callback() {
                override fun onStop() {
                    clearCaptureState()
                    stopSelf()
                }
            }, handler)
            startCapture(activeProjection)
        } catch (_: Exception) {
            clearCaptureState("Screen capture could not start on this device")
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
        }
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
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(41, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        } else {
            startForeground(41, note)
        }
    }

    private fun startCapture(activeProjection: MediaProjection) {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        (getSystemService(WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(metrics)
        val width = metrics.widthPixels.coerceAtLeast(1)
        val height = metrics.heightPixels.coerceAtLeast(1)
        reader = ImageReader.newInstance(width, height, android.graphics.PixelFormat.RGBA_8888, 2)
        reader?.setOnImageAvailableListener({ src -> analyseFrame(src) }, imageHandler)
        display = activeProjection.createVirtualDisplay(
            "AURIXDE-screen", width, height, metrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader?.surface, null, handler
        )
        try { File(cacheDir, LATEST_FRAME_FILE).delete() } catch (_: Exception) { }
        getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putBoolean("vision_frame_available", false)
            .putLong("vision_frame_saved_at", 0L)
            .putBoolean("screen_capture_active", true)
            .putString("screen_capture_state", "Screen OCR active")
            .putInt("screen_width", width)
            .putInt("screen_height", height)
            .putLong("last_frame_ms", 0L)
            .putString("screen_text", "")
            .putString("ocr_items_json", "[]")
            .apply()
    }

    private fun analyseFrame(src: ImageReader) {
        val image = try { src.acquireLatestImage() } catch (_: Exception) { null } ?: return
        val now = System.currentTimeMillis()
        if (now - lastOcrAt < OCR_INTERVAL_MS) {
            image.close()
            return
        }
        lastOcrAt = now
        val original = try { toBitmap(image) } catch (_: Exception) { null } finally { image.close() } ?: return

        // OCR a scaled frame to reduce CPU and memory use on mid-range phones.
        val scale = min(1f, MAX_OCR_DIMENSION.toFloat() / max(original.width, original.height))
        val bitmap = if (scale < 1f) {
            Bitmap.createScaledBitmap(
                original,
                (original.width * scale).roundToInt().coerceAtLeast(1),
                (original.height * scale).roundToInt().coerceAtLeast(1),
                true
            ).also { original.recycle() }
        } else original
        val scaleX = originalWidth(bitmap, scale) / bitmap.width.toFloat()
        val scaleY = originalHeight(bitmap, scale) / bitmap.height.toFloat()
        saveLatestFrame(bitmap)

        try {
            recognizer.process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener { result ->
                    val items = JSONArray()
                    for (block in result.textBlocks) {
                        for (line in block.lines) {
                            val rect = line.boundingBox ?: continue
                            items.put(JSONObject()
                                .put("text", line.text.take(120))
                                .put("left", (rect.left * scaleX).roundToInt())
                                .put("top", (rect.top * scaleY).roundToInt())
                                .put("right", (rect.right * scaleX).roundToInt())
                                .put("bottom", (rect.bottom * scaleY).roundToInt()))
                        }
                    }
                    getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                        .putString("screen_text", result.text.take(8000))
                        .putString("ocr_items_json", items.toString())
                        .putLong("last_frame_ms", System.currentTimeMillis())
                        .putString("screen_capture_state", "On-device OCR running").apply()
                }
                .addOnFailureListener {
                    getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                        .putString("screen_capture_state", "Capture active; OCR retrying").apply()
                }
                .addOnCompleteListener { bitmap.recycle() }
        } catch (_: Exception) {
            bitmap.recycle()
        }
    }

    // The original display dimensions are held in preferences for the OCR coordinate conversion.
    private fun originalWidth(bitmap: Bitmap, scale: Float): Float =
        getSharedPreferences(PREFS, MODE_PRIVATE).getInt("screen_width", bitmap.width).toFloat()

    private fun originalHeight(bitmap: Bitmap, scale: Float): Float =
        getSharedPreferences(PREFS, MODE_PRIVATE).getInt("screen_height", bitmap.height).toFloat()

    private fun saveLatestFrame(bitmap: Bitmap) {
        val target = File(cacheDir, LATEST_FRAME_FILE)
        val temporary = File(cacheDir, "$LATEST_FRAME_FILE.tmp")
        try {
            FileOutputStream(temporary).use { output ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, 62, output)
                output.flush()
            }
            if (target.exists()) target.delete()
            if (!temporary.renameTo(target)) {
                temporary.copyTo(target, overwrite = true)
                temporary.delete()
            }
            getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                .putBoolean("vision_frame_available", true)
                .putLong("vision_frame_saved_at", System.currentTimeMillis())
                .apply()
        } catch (_: Exception) {
            temporary.delete()
            getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                .putBoolean("vision_frame_available", false).apply()
        }
    }

    private fun toBitmap(image: Image): Bitmap {
        val plane = image.planes[0]
        val buffer = plane.buffer
        val bytes = ByteArray(buffer.remaining())
        buffer.get(bytes)
        val width = image.width
        val height = image.height
        val pixels = IntArray(width * height)
        for (y in 0 until height) for (x in 0 until width) {
            val index = y * plane.rowStride + x * plane.pixelStride
            if (index + 3 < bytes.size) {
                val red = bytes[index].toInt() and 255
                val green = bytes[index + 1].toInt() and 255
                val blue = bytes[index + 2].toInt() and 255
                val alpha = bytes[index + 3].toInt() and 255
                pixels[y * width + x] = Color.argb(alpha, red, green, blue)
            }
        }
        return Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).apply {
            setPixels(pixels, 0, width, 0, 0, width, height)
        }
    }

    private fun clearCaptureState(message: String = "Screen analysis stopped") {
        try { File(cacheDir, LATEST_FRAME_FILE).delete() } catch (_: Exception) { }
        try { File(cacheDir, "$LATEST_FRAME_FILE.tmp").delete() } catch (_: Exception) { }
        getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putBoolean("screen_capture_active", false)
            .putString("screen_capture_state", message)
            .putString("screen_text", "")
            .putString("ocr_items_json", "[]")
            .putBoolean("vision_frame_available", false)
            .putLong("last_frame_ms", 0L)
            .apply()
    }

    override fun onDestroy() {
        clearCaptureState()
        try { display?.release() } catch (_: Exception) { }
        display = null
        try { reader?.setOnImageAvailableListener(null, null); reader?.close() } catch (_: Exception) { }
        reader = null
        try { projection?.stop() } catch (_: Exception) { }
        projection = null
        try { recognizer.close() } catch (_: Exception) { }
        imageThread.quitSafely()
        super.onDestroy()
    }

    companion object {
        private const val PREFS = "aurixde"
        private const val OCR_INTERVAL_MS = 1_200L
        private const val MAX_OCR_DIMENSION = 1280
        const val LATEST_FRAME_FILE = "aurixde_latest_frame.jpg"
        const val ACTION_START = "com.aurixde.app.START_CAPTURE"
        const val ACTION_STOP = "com.aurixde.app.STOP_CAPTURE"
        const val EXTRA_RESULT_CODE = "projection_result_code"
        const val EXTRA_RESULT_DATA = "projection_result_data"
    }
}
