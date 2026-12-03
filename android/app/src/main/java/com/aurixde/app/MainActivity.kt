package com.aurixde.app

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.InputType
import android.view.View
import android.widget.*

class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("aurixde", Context.MODE_PRIVATE) }
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var status: TextView
    private lateinit var game: TextView
    private lateinit var progress: TextView
    private lateinit var state: TextView
    private lateinit var stopMode: Spinner
    private lateinit var targetLevel: EditText
    private lateinit var duration: EditText
    private lateinit var cursorCount: SeekBar
    private lateinit var cursorValue: TextView
    private lateinit var brainStatus: TextView
    private var brainDownloadActive = false
    private var brainLoading = false

    private val refresh = object : Runnable {
        override fun run() { renderStatus(); handler.postDelayed(this, 1000L) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(8, 13, 22)
        window.navigationBarColor = Color.rgb(8, 13, 22)
        buildDashboard()
        handler.post(refresh)
    }

    override fun onResume() {
        super.onResume()
        if (::cursorCount.isInitialized) {
            val gamePackage = prefs.getString("current_package", "").orEmpty()
            val gameName = prefs.getString("current_game", "").orEmpty()
            val defaultCount = prefs.getInt("default_cursor_count", 1).coerceIn(1, 5)
            val savedCount = if (gamePackage.isNotBlank() && gameName != "waiting for a game")
                prefs.getInt("cursor_profile_" + gamePackage, defaultCount).coerceIn(1, 5)
            else defaultCount
            cursorCount.progress = savedCount - 1
            cursorValue.text = "Active touch pointers: " + savedCount
        }
        if (::status.isInitialized) renderStatus()
    }

    private fun buildDashboard() {
        val scroll = ScrollView(this).apply { setBackgroundColor(Color.rgb(8, 13, 22)) }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(22), dp(20), dp(28))
        }
        scroll.addView(root)
        setContentView(scroll)
        root.addView(label("AURIXDE", 30f, Color.WHITE, true))
        root.addView(label("VISION-ASSISTED ANDROID GAME AUTOMATION", 11f, Color.rgb(34, 211, 238), true))
        root.addView(space(18))
        status = label("SYSTEM READY", 15f, Color.rgb(34, 211, 238), true)
        root.addView(panel(status))
        game = label("Detected game: waiting for a game", 15f, Color.WHITE, true)
        root.addView(panel(game))
        progress = label("Levels: waiting for visible level information", 14f, Color.LTGRAY, false)
        root.addView(panel(progress))
        state = label("Agent: enable Accessibility to detect games", 13f, Color.rgb(175, 190, 210), false)
        root.addView(panel(state))
        root.addView(space(18))
        root.addView(section("AUTOMATION"))
        root.addView(button("START AUTOPLAY", Color.rgb(8, 145, 178)) { startAutomation() })
        root.addView(button("STOP NOW", Color.rgb(190, 54, 65)) { stopAutomation() })
        root.addView(space(12))
        root.addView(section("STOP CONDITIONS"))
        stopMode = Spinner(this)
        val modes = listOf(
            "Stop at the game start screen", "Stop at a selected level",
            "Stop when the game is complete", "Stop after a time limit", "Manual stop only"
        )
        stopMode.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, modes)
        stopMode.setSelection(2)
        root.addView(stopMode)
        targetLevel = edit("Target level (default 10)", "10", InputType.TYPE_CLASS_NUMBER)
        root.addView(targetLevel)
        duration = edit("Session minutes (default 30)", "30", InputType.TYPE_CLASS_NUMBER)
        root.addView(duration)
        root.addView(space(12))
        root.addView(section("MULTI-TOUCH POINTERS"))
        cursorValue = label(
            "Active touch pointers: " + prefs.getInt("default_cursor_count", 1).coerceIn(1, 5),
            13f, Color.WHITE, true
        )
        root.addView(cursorValue)
        cursorCount = SeekBar(this).apply {
            max = 4
            progress = (prefs.getInt("default_cursor_count", 1) - 1).coerceIn(0, 4)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, value: Int, fromUser: Boolean) {
                    cursorValue.text = "Active touch pointers: " + (value + 1)
                    if (fromUser) prefs.edit().putInt("default_cursor_count", value + 1).apply()
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {
                    val selected = (seekBar?.progress ?: cursorCount.progress) + 1
                    val gamePackage = prefs.getString("current_package", "").orEmpty()
                    val currentGame = prefs.getString("current_game", "").orEmpty()
                    val edit = prefs.edit().putInt("default_cursor_count", selected)
                    if (gamePackage.isNotBlank() && currentGame != "waiting for a game") {
                        edit.putInt("cursor_profile_" + gamePackage, selected)
                    }
                    edit.apply()
                }
            })
        }
        root.addView(cursorCount)
        root.addView(label("AURIXDE remembers a pointer limit for each game. Vision mode can control up to five separate screen positions at once; offline menu navigation may use several touches around the same button.", 11f, Color.GRAY, false))
        root.addView(space(12))
        root.addView(section("GAME APPROVAL"))
        root.addView(button("APPROVE LAST DETECTED APP AS A GAME", Color.rgb(31, 48, 70)) {
            approveLastDetectedGame()
        })
        root.addView(space(8))
        root.addView(section("PERMISSIONS & SCREEN ANALYSIS"))
        root.addView(button("ENABLE ACCESSIBILITY CONTROL", Color.rgb(31, 48, 70)) {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        })
        root.addView(button("ALLOW VIRTUAL CURSOR OVERLAY", Color.rgb(31, 48, 70)) {
            if (!Settings.canDrawOverlays(this)) {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + packageName)))
            } else Toast.makeText(this, "Overlay permission already enabled", Toast.LENGTH_SHORT).show()
        })
        root.addView(button("START SCREEN ANALYSIS", Color.rgb(31, 48, 70)) { requestScreenCapture() })
        root.addView(button("STOP SCREEN ANALYSIS", Color.rgb(31, 48, 70)) {
            startService(Intent(this, MediaProjectionService::class.java).setAction(MediaProjectionService.ACTION_STOP))
        })
        root.addView(space(12))
        root.addView(section("LOCAL OFFLINE GAME BRAIN"))
        brainStatus = label(localBrainStatusText(), 12f, Color.WHITE, true)
        root.addView(panel(brainStatus))
        root.addView(label(
            "Gemma 4 E2B is a real visual AI model that runs on this phone. Download: 2.59 GB. Allow about 4.1 GB free storage and at least 8 GB physical RAM. The download is checksum-verified; the game screenshot stays on-device.",
            11f, Color.GRAY, false
        ))
        root.addView(button("DOWNLOAD LOCAL BRAIN (2.59 GB)", Color.rgb(31, 48, 70)) {
            confirmLocalBrainDownload()
        })
        root.addView(button("LOAD / CHECK LOCAL BRAIN", Color.rgb(31, 48, 70)) {
            loadLocalBrain()
        })
        root.addView(space(12))
        root.addView(section("OPTIONAL ONLINE AI FALLBACK"))
        root.addView(label("Offline mode recognises supported text buttons. Optional vision mode can inspect screenshots and suggest bounded taps/swipes through your configured HTTPS model. Screenshot sharing requires separate consent.", 11f, Color.GRAY, false))
        root.addView(button("CONFIGURE ONLINE AI", Color.rgb(31, 48, 70)) { showOnlineSettings() })
        root.addView(space(18))
        root.addView(label("Offline mode handles supported menu controls. Optional vision mode can issue up to five independent touch paths, but waits when the next move is unclear. Keep the game foregrounded and the display awake.", 11f, Color.rgb(150, 165, 185), false))
    }

    private fun startAutomation() {
        if (!isAccessibilityServiceEnabled()) {
            Toast.makeText(this, "Enable AURIXDE Game Control before starting autoplay.", Toast.LENGTH_LONG).show()
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            return
        }
        if (!prefs.getBoolean("screen_capture_active", false)) {
            Toast.makeText(this, "Start Screen Analysis and approve Android's capture prompt first.", Toast.LENGTH_LONG).show()
            return
        }
        val localBrainReady = GameBrainModelInstaller.isInstalled(this) && LocalGameBrain.isLoaded()
        if (!localBrainReady) {
            Toast.makeText(
                this,
                "Basic mode will use supported on-screen game controls. Download and load Gemma later for visual AI decisions.",
                Toast.LENGTH_LONG
            ).show()
            if (::brainStatus.isInitialized) brainStatus.text = localBrainStatusText()
        }
        val mode = when (stopMode.selectedItemPosition) {
            0 -> "AT_START"
            1 -> "TARGET_LEVEL"
            2 -> "GAME_COMPLETE"
            3 -> "TIMER"
            else -> "MANUAL"
        }
        val level = targetLevel.text.toString().toIntOrNull()?.coerceAtLeast(1) ?: 10
        val minutes = duration.text.toString().toLongOrNull()?.coerceIn(1, 720) ?: 30L
        val count = cursorCount.progress + 1
        prefs.edit().putBoolean("auto_play", true)
            .putLong("started_at", System.currentTimeMillis())
            .putString("stop_mode", mode).putInt("target_level", level)
            .putLong("duration_minutes", minutes).putInt("cursor_count", count)
            .putInt("default_cursor_count", count)
            .putInt("current_level", 0).putInt("levels_completed", 0).putInt("levels_total", 0)
            .putString("current_game", "waiting for a game")
            .putString("last_action", "")
            .putString(
                "agent_state",
                if (localBrainReady) "Armed — local visual AI ready; open a supported game"
                else "Basic mode armed — supported accessible controls only; local visual AI not loaded"
            ).apply()
        if (Settings.canDrawOverlays(this)) startService(
            Intent(this, CursorOverlayService::class.java).putExtra(CursorOverlayService.EXTRA_COUNT, count)
        )
        Toast.makeText(
            this,
            if (localBrainReady)
                "AURIXDE armed with local visual AI. Open a supported game."
            else
                "AURIXDE basic mode armed. It can use supported accessible controls; load Gemma for visual AI gameplay.",
            Toast.LENGTH_LONG
        ).show()
        renderStatus()
    }

    private fun localBrainStatusText(): String = when {
        LocalGameBrain.isLoaded() -> "LOCAL BRAIN: LOADED AND READY — Gemma 4 E2B"
        brainLoading -> "LOCAL BRAIN: LOADING GEMMA 4 E2B..."
        brainDownloadActive -> "LOCAL BRAIN: DOWNLOADING"
        GameBrainModelInstaller.isInstalled(this) -> "LOCAL BRAIN: DOWNLOADED AND VERIFIED — tap LOAD"
        else -> "LOCAL BRAIN: NOT INSTALLED"
    }

    private fun confirmLocalBrainDownload() {
        if (GameBrainModelInstaller.isInstalled(this)) {
            brainStatus.text = localBrainStatusText()
            Toast.makeText(this, "The verified local brain is already installed.", Toast.LENGTH_SHORT).show()
            return
        }
        if (brainDownloadActive) {
            Toast.makeText(this, "The model download is already running.", Toast.LENGTH_SHORT).show()
            return
        }
        GameBrainModelInstaller.compatibilityIssue(this)?.let { problem ->
            brainStatus.text = problem
            Toast.makeText(this, problem, Toast.LENGTH_LONG).show()
            return
        }
        android.app.AlertDialog.Builder(this)
            .setTitle("Download Gemma 4 E2B?")
            .setMessage(
                "This downloads a 2.59 GB AI model from Google's LiteRT Community. " +
                    "Use Wi-Fi if possible. It is saved in AURIXDE's private storage and verified " +
                    "with SHA-256 before it can be loaded. Keep AURIXDE open while it downloads."
            )
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Download") { _, _ -> downloadLocalBrain() }
            .show()
    }

    private fun downloadLocalBrain() {
        if (brainDownloadActive) return
        val problem = GameBrainModelInstaller.compatibilityIssue(this)
        if (problem != null) {
            brainStatus.text = problem
            Toast.makeText(this, problem, Toast.LENGTH_LONG).show()
            return
        }
        brainDownloadActive = true
        brainStatus.text = "LOCAL BRAIN: STARTING DOWNLOAD..."
        GameBrainModelInstaller.download(this, object : GameBrainModelInstaller.Listener {
            override fun onProgress(downloadedBytes: Long, totalBytes: Long) {
                val percent = ((downloadedBytes * 100L) / totalBytes).coerceIn(0L, 100L)
                brainStatus.text =
                    "DOWNLOADING GEMMA 4 E2B: $percent%  •  " +
                        GameBrainModelInstaller.humanSize(downloadedBytes) + " / " +
                        GameBrainModelInstaller.humanSize(totalBytes)
            }

            override fun onComplete(modelFile: java.io.File) {
                brainDownloadActive = false
                brainStatus.text = "LOCAL BRAIN: DOWNLOADED AND SHA-256 VERIFIED. Tap LOAD."
                Toast.makeText(this@MainActivity, "Gemma 4 E2B downloaded and verified.", Toast.LENGTH_LONG).show()
            }

            override fun onError(message: String) {
                brainDownloadActive = false
                brainStatus.text = "DOWNLOAD PAUSED / ERROR: $message"
                Toast.makeText(this@MainActivity, message, Toast.LENGTH_LONG).show()
            }
        })
    }

    private fun loadLocalBrain() {
        if (LocalGameBrain.isLoaded()) {
            brainStatus.text = localBrainStatusText()
            Toast.makeText(this, "Gemma 4 E2B is already loaded.", Toast.LENGTH_SHORT).show()
            return
        }
        if (brainLoading) {
            Toast.makeText(this, "The local brain is already loading.", Toast.LENGTH_SHORT).show()
            return
        }
        if (!GameBrainModelInstaller.isInstalled(this)) {
            brainStatus.text = "LOCAL BRAIN: Download the model first."
            Toast.makeText(this, "Download and verify Gemma 4 E2B first.", Toast.LENGTH_LONG).show()
            return
        }
        brainLoading = true
        brainStatus.text = "LOCAL BRAIN: CHECKING MEMORY AND LOADING GEMMA 4 E2B..."
        LocalGameBrain.warmUp(this) { success, message ->
            brainLoading = false
            brainStatus.text = if (success) "LOCAL BRAIN: LOADED AND READY — Gemma 4 E2B"
                else "LOCAL BRAIN: NOT READY — $message"
            Toast.makeText(this, message, Toast.LENGTH_LONG).show()
            renderStatus()
        }
    }

    private fun approveLastDetectedGame() {
        val gamePackage = prefs.getString("current_package", "").orEmpty()
        val gameName = prefs.getString("current_game", "").orEmpty()
        if (gamePackage.isBlank() || gamePackage == packageName ||
            gameName.isBlank() || gameName == "waiting for a game"
        ) {
            Toast.makeText(this, "Open the game first, then return here to approve it.", Toast.LENGTH_LONG).show()
            return
        }
        prefs.edit().putBoolean("approved_game_" + gamePackage, true).apply()
        Toast.makeText(this, gameName + " approved for AURIXDE automation.", Toast.LENGTH_LONG).show()
    }

    private fun isAccessibilityServiceEnabled(): Boolean {
        val enabled = Settings.Secure.getString(
            contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ).orEmpty()
        val expected = ComponentName(this, AutomationAccessibilityService::class.java)
        return enabled.split(':').mapNotNull { ComponentName.unflattenFromString(it) }
            .any { it == expected }
    }

    private fun stopAutomation() {
        prefs.edit().putBoolean("auto_play", false).putString("agent_state", "Stopped by user").apply()
        stopService(Intent(this, CursorOverlayService::class.java))
        stopService(Intent(this, MediaProjectionService::class.java))
        renderStatus()
    }

    private fun requestScreenCapture() {
        val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        @Suppress("DEPRECATION")
        startActivityForResult(manager.createScreenCaptureIntent(), REQUEST_CAPTURE)
    }

    @Deprecated("Uses activity result callback for broad Android compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_CAPTURE && resultCode == RESULT_OK && data != null) {
            val service = Intent(this, MediaProjectionService::class.java)
                .setAction(MediaProjectionService.ACTION_START)
                .putExtra(MediaProjectionService.EXTRA_RESULT_CODE, resultCode)
                .putExtra(MediaProjectionService.EXTRA_RESULT_DATA, data)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(service) else startService(service)
        }
    }

    private fun showOnlineSettings() {
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(8), dp(18), 0) }
        val endpoint = EditText(this).apply {
            hint = "HTTPS endpoint, e.g. https://host/v1"; setSingleLine(true)
            setText(prefs.getString("online_endpoint", ""))
        }
        val model = EditText(this).apply {
            hint = "Model name"; setSingleLine(true); setText(prefs.getString("online_model", ""))
        }
        val token = EditText(this).apply {
            hint = "API key — encrypted on this device"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            setSingleLine(true)
        }
        val allowScreenshots = CheckBox(this).apply {
            text = "Allow current game screenshots to be sent to this online AI"
            setTextColor(Color.WHITE)
            isChecked = prefs.getBoolean("allow_vision_upload", false)
        }
        box.addView(endpoint); box.addView(model); box.addView(token); box.addView(allowScreenshots)
        android.app.AlertDialog.Builder(this).setTitle("Online AI settings")
            .setMessage("Online AI is optional. Screenshot sharing is off by default. When enabled, the full visible screen image and OCR text are sent to your HTTPS provider while a game is active; notifications or overlays may also be visible. Dismiss private content first. Use a vision-capable model.")
            .setView(box).setNegativeButton("Cancel", null)
            .setNeutralButton("Disable") { _, _ ->
                 prefs.edit().putBoolean("online_enabled", false).putBoolean("allow_vision_upload", false).apply()
                SecretStore.put(this, "")
            }.setPositiveButton("Save") { _, _ ->
                val url = endpoint.text.toString().trim()
                val modelName = model.text.toString().trim()
                val key = token.text.toString().trim().ifBlank { SecretStore.get(this) }
                if (token.text.isNotBlank()) SecretStore.put(this, key)
                val enabled = url.startsWith("https://", true) && modelName.isNotBlank() && key.isNotBlank()
                prefs.edit().putString("online_endpoint", url).putString("online_model", modelName)
                    .putBoolean("online_enabled", enabled).putBoolean("allow_vision_upload", enabled && allowScreenshots.isChecked).apply()
                Toast.makeText(this, if (enabled) "Online AI enabled" else "Check the HTTPS endpoint, model and key", Toast.LENGTH_LONG).show()
            }.show()
    }

    private fun renderStatus() {
        val running = prefs.getBoolean("auto_play", false)
        status.text = if (running) "AUTOPLAY ARMED" else "SYSTEM READY / STOPPED"
        game.text = "Detected game: " + prefs.getString("current_game", "waiting for a game")
        val completed = prefs.getInt("levels_completed", 0)
        val current = prefs.getInt("current_level", 0)
        val total = prefs.getInt("levels_total", 0)
        val remaining = if (total > 0) (total - completed).coerceAtLeast(0).toString() else "unknown"
        progress.text = if (current > 0) "Level " + current + "  •  " + completed +
            " completed  •  " + remaining + " remaining" else "Levels: waiting for visible level information"
        state.text = "Agent: " + prefs.getString("agent_state", "Enable Accessibility to detect games") +
            "\nScreen: " + prefs.getString("screen_capture_state", "Not started")
        if (::brainStatus.isInitialized && !brainDownloadActive) {
            brainStatus.text = localBrainStatusText()
        }
    }

    private fun section(value: String) = label(value, 12f, Color.rgb(34, 211, 238), true)
        .apply { setPadding(0, dp(4), 0, dp(8)) }

    private fun label(value: String, size: Float, color: Int, bold: Boolean) = TextView(this).apply {
        text = value; textSize = size; setTextColor(color); setPadding(0, dp(5), 0, dp(5))
        if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
    }

    private fun panel(child: View): View {
        val wrapper = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(14), dp(9), dp(14), dp(9))
            setBackgroundColor(Color.rgb(18, 29, 45)); addView(child)
        }
        wrapper.layoutParams = LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) }
        return wrapper
    }

    private fun button(value: String, color: Int, action: () -> Unit) = Button(this).apply {
        text = value; isAllCaps = false; setTextColor(Color.WHITE); setBackgroundColor(color)
        setOnClickListener { action() }
        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) }
    }

    private fun edit(hintText: String, value: String, type: Int) = EditText(this).apply {
        hint = hintText; setText(value); inputType = type; setSingleLine(true)
        setTextColor(Color.WHITE); setHintTextColor(Color.GRAY)
    }

    private fun space(value: Int) = View(this).apply { layoutParams = LinearLayout.LayoutParams(1, dp(value)) }
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() { handler.removeCallbacks(refresh); super.onDestroy() }

    companion object { private const val REQUEST_CAPTURE = 77 }
}
