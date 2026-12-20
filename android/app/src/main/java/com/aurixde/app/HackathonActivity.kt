package com.aurixde.app

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import io.socket.client.Ack
import io.socket.client.IO
import io.socket.client.Socket
import org.json.JSONObject

class HackathonActivity : Activity() {
    private var gameSocket: Socket? = null
    private lateinit var serverAddress: EditText
    private lateinit var playerName: EditText
    private lateinit var roomCode: EditText
    private lateinit var status: TextView
    private lateinit var roomDetails: TextView
    private var currentRoomCode: String? = null

    private val bg = Color.rgb(8, 13, 22)
    private val panel = Color.rgb(17, 27, 43)
    private val cyan = Color.rgb(34, 211, 238)
    private val white = Color.WHITE
    private val muted = Color.rgb(155, 174, 197)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = bg
        window.navigationBarColor = bg
        buildScreen()
    }

    private fun buildScreen() {
        val scroll = ScrollView(this).apply { setBackgroundColor(bg) }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(24), dp(20), dp(32))
        }
        scroll.addView(root)
        setContentView(scroll)

        root.addView(text("HACKATHON", 32f, white, true))
        root.addView(text("CREATE YOUR FIGHTER. BUILD YOUR ARENA. ENTER THE FIGHT.", 10f, cyan, true))
        root.addView(space(22))
        root.addView(section("MULTIPLAYER CONNECTION"))
        serverAddress = field("Game server URL (e.g. http://192.168.1.5:3001)")
        root.addView(serverAddress)
        playerName = field("Your player name")
        root.addView(playerName)
        root.addView(actionButton("CONNECT TO GAME SERVER", cyan) { connectToServer() })
        status = text("OFFLINE  •  Add your server URL and connect.", 13f, muted, true)
        root.addView(card(status))
        root.addView(space(18))

        root.addView(section("PLAY WITH FRIENDS"))
        root.addView(actionButton("CREATE MULTIPLAYER ROOM", Color.rgb(25, 68, 91)) { createRoom() })
        roomCode = field("Enter a 6-character room code")
        root.addView(roomCode)
        root.addView(actionButton("JOIN ROOM", Color.rgb(39, 54, 86)) { joinRoom() })
        roomDetails = text("No room joined yet. Create a room or enter a friend's code.", 13f, muted, false)
        root.addView(card(roomDetails))
        root.addView(actionButton("I'M READY", Color.rgb(30, 88, 79)) { setReady() })
        root.addView(actionButton("HOST: START MATCH", Color.rgb(111, 54, 143)) { startMatch() })
        root.addView(space(18))

        root.addView(section("WHAT WE'RE BUILDING"))
        root.addView(feature("01  FIGHTER STUDIO", "Describe an original fighter, abilities and visual style. AI chat and a professional code editor are planned for the creator workspace."))
        root.addView(feature("02  ARENA STUDIO", "The host will design the arena and set match rules before players are locked in."))
        root.addView(feature("03  FAIR MULTIPLAYER", "Server-owned health, damage, repair cooldowns and match results."))
        root.addView(feature("04  TOURNAMENTS", "Timed creative challenges, creator credit, ranks and H-Coins are planned game modes."))
        root.addView(space(12))
        root.addView(text("EARLY DEVELOPMENT BUILD  •  Multiplayer lobby connection only. 3D combat and AI creation are not yet in this Android build.", 11f, muted, false))
    }

    private fun connectToServer() {
        val address = serverAddress.text.toString().trim().trimEnd('/')
        if (!address.startsWith("http://") && !address.startsWith("https://")) {
            showStatus("Enter a valid server URL beginning with http:// or https://")
            return
        }
        try {
            gameSocket?.disconnect()
            gameSocket?.off()
            gameSocket = IO.socket(address)
            gameSocket?.on(Socket.EVENT_CONNECT) {
                runOnUiThread { showStatus("CONNECTED  •  Realtime server is ready.") }
            }
            gameSocket?.on(Socket.EVENT_CONNECT_ERROR) { args ->
                runOnUiThread { showStatus("Connection error: " + (args.firstOrNull()?.toString() ?: "Unknown error")) }
            }
            gameSocket?.on("room:state") { args ->
                val snapshot = args.firstOrNull()?.toString() ?: return@on
                runOnUiThread { roomDetails.text = snapshot }
            }
            gameSocket?.on("game:error") { args ->
                runOnUiThread { showStatus(args.firstOrNull()?.toString() ?: "The server rejected that action.") }
            }
            gameSocket?.on("match:countdown") { args ->
                runOnUiThread { showStatus("MATCH COUNTDOWN  •  " + (args.firstOrNull()?.toString() ?: "")) }
            }
            gameSocket?.on("match:started") {
                runOnUiThread { showStatus("MATCH STARTED  •  The server now controls the match timer.") }
            }
            gameSocket?.on("match:finished") { args ->
                runOnUiThread { showStatus("MATCH FINISHED  •  " + (args.firstOrNull()?.toString() ?: "")) }
            }
            gameSocket?.connect()
            showStatus("CONNECTING…")
        } catch (error: Exception) {
            showStatus("Could not start connection: " + (error.message ?: "Check the URL."))
        }
    }

    private fun createRoom() {
        val socket = gameSocket
        if (socket == null || !socket.connected()) return showStatus("Connect to your game server first.")
        val payload = JSONObject().put("displayName", playerName.text.toString().ifBlank { "Player" })
        socket.emit("room:create", payload, Ack { args ->
            runOnUiThread {
                val response = args.firstOrNull() as? JSONObject
                if (response?.optBoolean("ok") == true) {
                    currentRoomCode = response.optJSONObject("room")?.optString("code")
                    roomCode.setText(currentRoomCode ?: "")
                    showStatus("ROOM CREATED  •  Share this code with your friends.")
                    roomDetails.text = response.optJSONObject("room")?.toString(2) ?: "Room created."
                } else showStatus(response?.optString("error") ?: "Room creation failed.")
            }
        })
    }

    private fun joinRoom() {
        val socket = gameSocket
        if (socket == null || !socket.connected()) return showStatus("Connect to your game server first.")
        val payload = JSONObject()
            .put("code", roomCode.text.toString().trim().uppercase())
            .put("displayName", playerName.text.toString().ifBlank { "Player" })
        socket.emit("room:join", payload, Ack { args ->
            runOnUiThread {
                val response = args.firstOrNull() as? JSONObject
                if (response?.optBoolean("ok") == true) {
                    currentRoomCode = response.optJSONObject("room")?.optString("code")
                    showStatus("JOINED ROOM  •  Customize your fighter in the next creator milestone.")
                    roomDetails.text = response.optJSONObject("room")?.toString(2) ?: "Joined room."
                } else showStatus(response?.optString("error") ?: "Could not join room.")
            }
        })
    }

    private fun setReady() {
        val socket = gameSocket
        if (socket == null || !socket.connected() || currentRoomCode == null) return showStatus("Create or join a room first.")
        socket.emit("player:ready", true)
        showStatus("READY  •  Waiting for the host to start.")
    }

    private fun startMatch() {
        val socket = gameSocket
        if (socket == null || !socket.connected() || currentRoomCode == null) return showStatus("Create a room first.")
        socket.emit("match:start")
        showStatus("START REQUEST SENT  •  The server checks player readiness.")
    }

    private fun showStatus(message: String) {
        if (::status.isInitialized) status.text = message
    }

    private fun feature(title: String, description: String) {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            setBackgroundColor(panel)
        }
        box.addView(text(title, 13f, cyan, true))
        box.addView(text(description, 12f, muted, false))
        val params = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        params.bottomMargin = dp(9)
        rootAdd(box, params)
    }

    private fun rootAdd(view: android.view.View, params: LinearLayout.LayoutParams) {
        (findViewById<ScrollView>(android.R.id.content).getChildAt(0) as? LinearLayout)?.addView(view, params)
    }

    private fun section(value: String) = text(value, 12f, cyan, true)
    private fun text(value: String, size: Float, color: Int, bold: Boolean) = TextView(this).apply {
        text = value
        textSize = size
        setTextColor(color)
        if (bold) typeface = Typeface.DEFAULT_BOLD
        setPadding(0, dp(5), 0, dp(7))
    }
    private fun field(hintText: String) = EditText(this).apply {
        hint = hintText
        setHintTextColor(muted)
        setTextColor(white)
        textSize = 14f
        setSingleLine(true)
        setPadding(dp(12), dp(11), dp(12), dp(11))
        setBackgroundColor(panel)
        val params = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        params.bottomMargin = dp(9)
        layoutParams = params
    }
    private fun actionButton(label: String, color: Int, action: () -> Unit) = Button(this).apply {
        text = label
        textSize = 12f
        setTextColor(white)
        setBackgroundColor(color)
        setOnClickListener { action() }
        val params = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        params.bottomMargin = dp(9)
        layoutParams = params
    }
    private fun card(view: TextView): LinearLayout = LinearLayout(this).apply {
        setPadding(dp(12), dp(10), dp(12), dp(10))
        setBackgroundColor(panel)
        addView(view)
        val params = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        params.bottomMargin = dp(12)
        layoutParams = params
    }
    private fun space(height: Int) = android.view.View(this).apply {
        layoutParams = LinearLayout.LayoutParams(1, dp(height))
    }
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        gameSocket?.disconnect()
        gameSocket?.off()
        gameSocket = null
        super.onDestroy()
    }
}
