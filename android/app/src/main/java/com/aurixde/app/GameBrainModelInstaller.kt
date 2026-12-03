package com.aurixde.app

import android.app.ActivityManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

object GameBrainModelInstaller {
    const val MODEL_NAME = "Gemma 4 E2B"
    const val MODEL_FILE_NAME = "gemma-4-E2B-it.litertlm"
    const val MODEL_SIZE_BYTES = 2_588_147_712L
    private const val MIN_RAM_BYTES = 7_000_000_000L
    private const val EXTRA_STORAGE_BYTES = 1_500_000_000L
    private const val MODEL_URL =
        "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/main/gemma-4-E2B-it.litertlm?download=true"

    interface Listener {
        fun onProgress(downloadedBytes: Long, totalBytes: Long)
        fun onComplete(modelFile: File)
        fun onError(message: String)
    }

    fun modelFile(context: Context): File =
        File(File(context.filesDir, "models"), MODEL_FILE_NAME)

    fun isInstalled(context: Context): Boolean {
        val file = modelFile(context)
        return file.isFile && file.length() == MODEL_SIZE_BYTES
    }

    fun compatibilityIssue(context: Context): String? {
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memory = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memory)
        if (memory.totalMem < MIN_RAM_BYTES) {
            val reported = String.format(Locale.US, "%.1f GB", memory.totalMem / 1_000_000_000.0)
            return "$MODEL_NAME is designed for phones with 8 GB RAM. Android reports $reported on this device, so the full model may not fit safely."
        }

        val modelsDir = File(context.filesDir, "models")
        if (!modelsDir.exists() && !modelsDir.mkdirs()) {
            return "AURIXDE could not create its private model folder."
        }
        val available = StatFs(modelsDir.absolutePath).availableBytes
        val required = MODEL_SIZE_BYTES + EXTRA_STORAGE_BYTES
        if (available < required) {
            val freeGb = String.format(Locale.US, "%.1f GB", available / 1_000_000_000.0)
            return "AURIXDE needs about 4.1 GB free storage for this model and its runtime cache. Available: $freeGb."
        }
        return null
    }

    fun download(context: Context, listener: Listener) {
        val appContext = context.applicationContext
        val main = Handler(Looper.getMainLooper())
        Thread({
            var connection: HttpURLConnection? = null
            try {
                compatibilityIssue(appContext)?.let { problem ->
                    main.post { listener.onError(problem) }
                    return@Thread
                }

                val directory = File(appContext.filesDir, "models")
                if (!directory.exists() && !directory.mkdirs()) {
                    throw IOException("Could not create the model folder.")
                }
                val target = File(directory, MODEL_FILE_NAME)
                if (target.isFile && target.length() == MODEL_SIZE_BYTES) {
                    main.post { listener.onComplete(target) }
                    return@Thread
                }
                if (target.exists()) target.delete()

                val partial = File(directory, "$MODEL_FILE_NAME.part")
                var existingBytes = if (partial.isFile) partial.length() else 0L
                if (existingBytes >= MODEL_SIZE_BYTES) {
                    if (existingBytes == MODEL_SIZE_BYTES && partial.renameTo(target)) {
                        main.post { listener.onComplete(target) }
                        return@Thread
                    }
                    partial.delete()
                    existingBytes = 0L
                }

                connection = (URL(MODEL_URL).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 25_000
                    readTimeout = 90_000
                    instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "AURIXDE-Android/0.5")
                    setRequestProperty("Accept", "application/octet-stream")
                    if (existingBytes > 0L) setRequestProperty("Range", "bytes=$existingBytes-")
                }

                val responseCode = connection.responseCode
                if (responseCode != HttpURLConnection.HTTP_OK &&
                    responseCode != HttpURLConnection.HTTP_PARTIAL
                ) {
                    throw IOException("Model host returned HTTP $responseCode. Retry the download.")
                }
                val append = existingBytes > 0L && responseCode == HttpURLConnection.HTTP_PARTIAL
                if (existingBytes > 0L && !append) {
                    // The server ignored the range request. Its HTTP 200 body starts at byte zero.
                    existingBytes = 0L
                }
                val totalBytes = MODEL_SIZE_BYTES
                var downloaded = if (append) existingBytes else 0L
                var lastProgressAt = 0L

                connection.inputStream.use { input ->
                    FileOutputStream(partial, append).use { output ->
                        val buffer = ByteArray(1024 * 1024)
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            output.write(buffer, 0, read)
                            downloaded += read
                            if (downloaded > MODEL_SIZE_BYTES) {
                                throw IOException("Downloaded file exceeded the expected model size.")
                            }
                            val now = System.currentTimeMillis()
                            if (now - lastProgressAt >= 500L) {
                                lastProgressAt = now
                                val current = downloaded
                                main.post { listener.onProgress(current, totalBytes) }
                            }
                        }
                        output.fd.sync()
                    }
                }

                if (partial.length() != MODEL_SIZE_BYTES) {
                    throw IOException(
                        "Download paused at " + partial.length() + " bytes. Press Download again to resume."
                    )
                }
                if (!partial.renameTo(target)) {
                    partial.copyTo(target, overwrite = true)
                    partial.delete()
                }
                main.post { listener.onComplete(target) }
            } catch (error: Exception) {
                val message = error.message?.takeIf { it.isNotBlank() }
                    ?: "The local model download failed. Check the internet connection and retry."
                main.post { listener.onError(message) }
            } finally {
                connection?.disconnect()
            }
        }, "aurixde-model-download").start()
    }

    fun humanSize(bytes: Long): String =
        String.format(Locale.US, "%.2f GB", bytes / 1_000_000_000.0)
}
