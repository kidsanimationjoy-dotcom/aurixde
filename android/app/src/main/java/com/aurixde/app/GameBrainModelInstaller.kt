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
import java.security.MessageDigest
import java.util.Locale

object GameBrainModelInstaller {
    const val MODEL_NAME = "Gemma 4 E2B"
    const val MODEL_FILE_NAME = "gemma-4-E2B-it.litertlm"
    const val MODEL_SIZE_BYTES = 2_588_147_712L
    const val MODEL_SHA256 = "181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c"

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

    private fun verificationFile(context: Context): File =
        File(modelFile(context).parentFile, "$MODEL_FILE_NAME.verified")

    fun isInstalled(context: Context): Boolean {
        val file = modelFile(context)
        val marker = verificationFile(context)
        return file.isFile &&
            file.length() == MODEL_SIZE_BYTES &&
            marker.isFile &&
            marker.readText().trim() == MODEL_SHA256
    }

    fun compatibilityIssue(context: Context): String? {
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memory = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memory)
        if (memory.totalMem < MIN_RAM_BYTES) {
            val reported = String.format(Locale.US, "%.1f GB", memory.totalMem / 1_000_000_000.0)
            return "$MODEL_NAME is designed for phones with at least 8 GB physical RAM. Android reports $reported on this device, so it may not fit safely."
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

    fun runtimeMemoryIssue(context: Context): String? {
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memory = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memory)
        val minimumFree = 2_200_000_000L
        if (memory.availMem < minimumFree) {
            val availableGb = String.format(Locale.US, "%.1f GB", memory.availMem / 1_000_000_000.0)
            return "Close other apps before loading Gemma. Android currently reports $availableGb available RAM; AURIXDE needs about 2.2 GB free to start safely."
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
                val marker = File(directory, "$MODEL_FILE_NAME.verified")
                if (isInstalled(appContext)) {
                    main.post { listener.onComplete(target) }
                    return@Thread
                }
                marker.delete()
                if (target.exists()) target.delete()

                val partial = File(directory, "$MODEL_FILE_NAME.part")
                var existingBytes = if (partial.isFile) partial.length() else 0L
                if (existingBytes == MODEL_SIZE_BYTES) {
                    promoteVerifiedFile(partial, target, marker)
                    main.post { listener.onComplete(target) }
                    return@Thread
                }
                if (existingBytes > MODEL_SIZE_BYTES) {
                    partial.delete()
                    existingBytes = 0L
                }

                connection = (URL(MODEL_URL).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 25_000
                    readTimeout = 90_000
                    instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "AURIXDE-Android/0.5.0")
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
                        "Download paused at " + partial.length() +
                            " bytes. Press Download again to resume."
                    )
                }

                promoteVerifiedFile(partial, target, marker)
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

    private fun promoteVerifiedFile(partial: File, target: File, marker: File) {
        if (!partial.isFile || partial.length() != MODEL_SIZE_BYTES) {
            throw IOException("The model file is incomplete. Download it again.")
        }
        val digest = MessageDigest.getInstance("SHA-256")
        partial.inputStream().buffered().use { input ->
            val buffer = ByteArray(1024 * 1024)
            while (true) {
                val read = input.read(buffer)
                if (read < 0) break
                digest.update(buffer, 0, read)
            }
        }
        val actualHash = digest.digest().joinToString("") { (it.toInt() and 0xff).toString(16).padStart(2, '0') }
        if (!actualHash.equals(MODEL_SHA256, ignoreCase = true)) {
            partial.delete()
            marker.delete()
            throw IOException("Model checksum verification failed. The incomplete download was removed; retry on a stable connection.")
        }

        if (!partial.renameTo(target)) {
            partial.copyTo(target, overwrite = true)
            partial.delete()
        }
        val markerTemp = File(marker.parentFile, marker.name + ".tmp")
        markerTemp.writeText(MODEL_SHA256)
        if (!markerTemp.renameTo(marker)) {
            markerTemp.copyTo(marker, overwrite = true)
            markerTemp.delete()
        }
    }

    fun humanSize(bytes: Long): String =
        String.format(Locale.US, "%.2f GB", bytes / 1_000_000_000.0)
}
