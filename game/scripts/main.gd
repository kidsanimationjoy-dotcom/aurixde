extends Node3D

const PLAYER_SCRIPT = preload("res://scripts/player.gd")
var player: CharacterBody3D
var hud: CanvasLayer
var match_time := 600.0
var safe_radius := 115.0
var zone_mesh: MeshInstance3D
var status_label: Label
var network_bridge: Node
var server_url_field: LineEdit
var room_code_field: LineEdit
var network_status: Label
var room_code := ""
var local_player_id := ""
var match_live := false
var movement_sync_timer := 0.0
var local_health := 100
var remote_players: Dictionary = {}

func _ready() -> void:
	_build_world()
	_build_player()
	_build_hud()
	_setup_network_bridge()
	_build_zone()
	_add_training_targets()
	_update_status()

func _process(delta: float) -> void:
	match_time = maxf(0.0, match_time - delta)
	if match_time < 540.0:
		safe_radius = maxf(18.0, safe_radius - delta * 0.16)
	if zone_mesh:
		zone_mesh.scale = Vector3(safe_radius / 115.0, 1.0, safe_radius / 115.0)
	_update_status()

func _build_world() -> void:
	var world := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_material := ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color(0.025, 0.08, 0.16)
	sky_material.sky_horizon_color = Color(0.18, 0.35, 0.43)
	sky.sky_material = sky_material
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.55, 0.66, 0.78)
	environment.ambient_light_energy = 0.8
	world.environment = environment
	add_child(world)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.light_energy = 1.3
	add_child(sun)

	var ground := StaticBody3D.new()
	var ground_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(300, 300)
	ground_mesh.mesh = plane
	var ground_mat := StandardMaterial3D.new()
	ground_mat.albedo_color = Color(0.12, 0.24, 0.19)
	ground_mat.roughness = 1.0
	ground_mesh.material_override = ground_mat
	ground.add_child(ground_mesh)
	var floor_shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(300, 1, 300)
	floor_shape.shape = box
	floor_shape.position.y = -0.55
	ground.add_child(floor_shape)
	add_child(ground)

	var rng := RandomNumberGenerator.new()
	rng.seed = 7319
	for i in range(45):
		var x := rng.randf_range(-105, 105)
		var z := rng.randf_range(-105, 105)
		if Vector2(x, z).length() < 16:
			continue
		var width := rng.randf_range(5, 12)
		var depth := rng.randf_range(5, 12)
		var height := rng.randf_range(3, 14)
		_add_building(Vector3(x, height / 2.0, z), Vector3(width, height, depth), rng)

func _add_building(position: Vector3, size: Vector3, rng: RandomNumberGenerator) -> void:
	var body := StaticBody3D.new()
	body.position = position
	var mesh_node := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh_node.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.12 + rng.randf() * 0.12, 0.18 + rng.randf() * 0.12, 0.26 + rng.randf() * 0.16)
	mat.roughness = 0.85
	mesh_node.material_override = mat
	body.add_child(mesh_node)
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collision.shape = shape
	body.add_child(collision)
	add_child(body)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.set_script(PLAYER_SCRIPT)
	player.position = Vector3(0, 0.2, 8)
	add_child(player)

func _build_zone() -> void:
	zone_mesh = MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 113.5
	torus.outer_radius = 115.0
	zone_mesh.mesh = torus
	zone_mesh.position.y = 0.08
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.05, 0.8, 1.0, 0.65)
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	zone_mesh.material_override = mat
	add_child(zone_mesh)

func _add_training_targets() -> void:
	for i in range(8):
		var target := MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius = 0.45
		mesh.height = 1.8
		target.mesh = mesh
		target.position = Vector3(cos(i * TAU / 8.0) * 25, 0.9, sin(i * TAU / 8.0) * 25)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.92, 0.35, 0.18)
		target.material_override = mat
		add_child(target)

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud.add_child(root)

	var title := Label.new()
	title.text = "HACKATHON  /  BATTLE ROYALE PROTOTYPE"
	title.position = Vector2(24, 18)
	title.add_theme_font_size_override("font_size", 19)
	title.add_theme_color_override("font_color", Color(0.25, 0.9, 1))
	root.add_child(title)

	status_label = Label.new()
	status_label.position = Vector2(24, 54)
	status_label.add_theme_font_size_override("font_size", 15)
	root.add_child(status_label)

	var help := Label.new()
	help.text = "PC: WASD move • Mouse look • Space jump • Esc release mouse"
	help.position = Vector2(24, 84)
	help.add_theme_color_override("font_color", Color(0.78, 0.86, 0.94))
	root.add_child(help)

	var chat_button := Button.new()
	chat_button.text = "AI CHAT"
	chat_button.position = Vector2(24, 128)
	chat_button.size = Vector2(112, 42)
	root.add_child(chat_button)

	var chat_panel := PanelContainer.new()
	chat_panel.position = Vector2(24, 180)
	chat_panel.size = Vector2(340, 300)
	root.add_child(chat_panel)
	var chat_column := VBoxContainer.new()
	chat_panel.add_child(chat_column)
	var chat_title := Label.new()
	chat_title.text = "ONE HACKATHON AI CHAT"
	chat_column.add_child(chat_title)
	var chat_hint := Label.new()
	chat_hint.text = "Describe what you want to create or code. This local prototype shows the interface; AI provider connection is a later integration."
	chat_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(chat_hint)
	var prompt := TextEdit.new()
	prompt.placeholder_text = "Create a neon shield ability..."
	prompt.custom_minimum_size = Vector2(300, 110)
	chat_column.add_child(prompt)
	var send := Button.new()
	send.text = "SEND PROMPT"
	chat_column.add_child(send)
	var chat_visible := true
	chat_button.pressed.connect(func():
		chat_visible = not chat_visible
		chat_panel.visible = chat_visible
		chat_button.text = "HIDE CHAT" if chat_visible else "AI CHAT"
	)
	chat_button.text = "HIDE CHAT"

	var network_panel := PanelContainer.new()
	network_panel.position = Vector2(390, 128)
	network_panel.size = Vector2(300, 190)
	root.add_child(network_panel)
	var network_column := VBoxContainer.new()
	network_panel.add_child(network_column)
	var network_title := Label.new()
	network_title.text = "MULTIPLAYER CONNECTION"
	network_column.add_child(network_title)
	server_url_field = LineEdit.new()
	server_url_field.placeholder_text = "ws://127.0.0.1:3001"
	server_url_field.text = "http://127.0.0.1:3001"
	network_column.add_child(server_url_field)
	var connect_button := Button.new()
	connect_button.text = "CONNECT"
	connect_button.pressed.connect(_connect_game_server)
	network_column.add_child(connect_button)
	network_status = Label.new()
	network_status.text = "OFFLINE — local training world"
	network_column.add_child(network_status)
	var create_room_button := Button.new()
	create_room_button.text = "CREATE ROOM"
	create_room_button.pressed.connect(_create_room)
	network_column.add_child(create_room_button)
	room_code_field = LineEdit.new()
	room_code_field.placeholder_text = "Room code"
	network_column.add_child(room_code_field)
	var join_room_button := Button.new()
	join_room_button.text = "JOIN ROOM"
	join_room_button.pressed.connect(_join_room)
	network_column.add_child(join_room_button)
	var ready_button := Button.new()
	ready_button.text = "READY"
	ready_button.pressed.connect(func():
		if network_bridge and network_bridge.is_socket_connected:
			network_bridge.emit_event("player:ready", true)
	)
	network_column.add_child(ready_button)
	var start_button := Button.new()
	start_button.text = "HOST: START MATCH"
	start_button.pressed.connect(func():
		if network_bridge and network_bridge.is_socket_connected:
			network_bridge.emit_event("match:start")
	)
	network_column.add_child(start_button)
	var evolve_button := Button.new()
	evolve_button.text = "EVOLVE AI (LIVE)"
	evolve_button.pressed.connect(func():
		if network_bridge and network_bridge.is_socket_connected:
			network_bridge.emit_event("ai:task:start", {"kind": "evolving"})
	)
	network_column.add_child(evolve_button)
	var repair_button := Button.new()
	repair_button.text = "REPAIR AI (LIVE)"
	repair_button.pressed.connect(func():
		if network_bridge and network_bridge.is_socket_connected:
			network_bridge.emit_event("ai:task:start", {"kind": "repairing"})
	)
	network_column.add_child(repair_button)

	if OS.has_feature("mobile"):
		_build_touch_controls(root)

func _build_touch_controls(root: Control) -> void:
	var pad := GridContainer.new()
	pad.columns = 3
	pad.position = Vector2(24, 500)
	pad.size = Vector2(190, 150)
	root.add_child(pad)
	var blank := Control.new()
	pad.add_child(blank)
	_add_touch_button(pad, "↑", "move_forward")
	pad.add_child(Control.new())
	_add_touch_button(pad, "←", "move_left")
	_add_touch_button(pad, "↓", "move_back")
	_add_touch_button(pad, "→", "move_right")
	var jump := Button.new()
	jump.text = "JUMP"
	jump.position = Vector2(230, 560)
	jump.size = Vector2(100, 58)
	root.add_child(jump)
	jump.button_down.connect(func(): Input.action_press("jump"))
	jump.button_up.connect(func(): Input.action_release("jump"))

func _add_touch_button(parent: GridContainer, label: String, action: String) -> void:
	var button := Button.new()
	button.text = label
	button.custom_minimum_size = Vector2(58, 48)
	parent.add_child(button)
	button.button_down.connect(func(): Input.action_press(action))
	button.button_up.connect(func(): Input.action_release(action))

func _update_status() -> void:
	if not status_label:
		return
	status_label.text = "HEALTH %d  |  SAFE ZONE %.0fm  |  TIME %03d:%02d" % [local_health, safe_radius, int(match_time) / 60, int(match_time) % 60]


func _setup_network_bridge() -> void:
	network_bridge = Node.new()
	network_bridge.set_script(load("res://scripts/socketio_bridge.gd"))
	add_child(network_bridge)
	network_bridge.connected.connect(func():
		if network_status:
			network_status.text = "CONNECTED — realtime server ready"
	)
	network_bridge.disconnected.connect(func():
		if network_status:
			network_status.text = "DISCONNECTED"
	)
	network_bridge.socket_event.connect(_on_server_event)
	network_bridge.request_result.connect(_on_server_ack)

func _connect_game_server() -> void:
	if not network_bridge:
		return
	var address := server_url_field.text.strip_edges()
	if address.is_empty():
		network_status.text = "Enter your game server address."
		return
	var result: int = network_bridge.connect_to_server(address)
	network_status.text = "CONNECTING…" if result == OK else "Could not start connection (%s)." % result

func _create_room() -> void:
	if not network_bridge or not network_bridge.is_socket_connected:
		network_status.text = "Connect to the server first."
		return
	var request_id: int = network_bridge.emit_with_ack("room:create", {"displayName": "Player"})
	if request_id < 0:
		network_status.text = "Room request failed to send."
	else:
		network_status.text = "Creating room…"

func _join_room() -> void:
	if not network_bridge or not network_bridge.is_socket_connected:
		network_status.text = "Connect to the server first."
		return
	var code := room_code_field.text.strip_edges().to_upper()
	if code.length() != 6:
		network_status.text = "Enter a six-character room code."
		return
	var request_id: int = network_bridge.emit_with_ack("room:join", {"code": code, "displayName": "Player"})
	if request_id < 0:
		network_status.text = "Join request failed to send."
	else:
		network_status.text = "Joining room…"

func _on_server_ack(_request_id: int, result: Variant) -> void:
	if not network_status:
		return
	if result is Array and result.size() > 0 and result[0] is Dictionary:
		var response: Dictionary = result[0]
		if response.get("ok", false):
			var room: Dictionary = response.get("room", {})
			room_code = str(room.get("code", ""))
			room_code_field.text = room_code
			network_status.text = "ROOM READY — share code %s" % room_code
		else:
			network_status.text = str(response.get("error", "Server rejected the request."))
	else:
		network_status.text = "Server returned an unreadable response."

func _on_server_event(event_name: String, payload: Variant) -> void:
	if event_name == "room:state" and payload is Dictionary:
		var status := str(payload.get("status", ""))
		var players: Array = payload.get("players", [])
		if network_status:
			network_status.text = "ROOM %s • %s • %d PLAYERS" % [str(payload.get("code", "")), status.to_upper(), players.size()]
	elif event_name == "match:countdown":
		if network_status:
			network_status.text = "MATCH STARTING…"
	elif event_name == "match:started":
		if network_status:
			network_status.text = "MATCH LIVE — multiplayer connected"
	elif event_name == "match:finished":
		if network_status:
			network_status.text = "MATCH FINISHED"
	elif event_name == "player:moved" and payload is Dictionary:\n\t\tvar id := str(payload.get("playerId", ""))\n\t\tif id != local_player_id:\n\t\t\t_upsert_remote_player(id, float(payload.get("x", 0.0)), float(payload.get("z", 0.0)))\n\telif event_name == "zone:state" and payload is Dictionary:\n\t\tsafe_radius = float(payload.get("radius", safe_radius))\n\telif event_name == "zone:damage" and payload is Dictionary:\n\t\tif local_player_id in payload.get("playerIds", []):\n\t\t\tlocal_health = max(0, local_health - int(payload.get("damage", 0)))\n\telif event_name == "ai:task:progress":
		if payload is Dictionary and str(payload.get("playerId", "")) != "":
			if network_status:
				network_status.text = "AI %s • %d%% • GAME CONTINUES" % [str(payload.get("kind", "")).to_upper(), int(payload.get("progress", 0))]
	elif event_name == "game:error":
		if network_status:
			network_status.text = str(payload.get("message", "Game server error.")) if payload is Dictionary else "Game server error."


func _upsert_remote_player(player_id: String, x: float, z: float) -> void:
	if player_id.is_empty():
		return
	var avatar: MeshInstance3D = remote_players.get(player_id)
	if not avatar:
		avatar = MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius = 0.45
		mesh.height = 1.8
		avatar.mesh = mesh
		var material := StandardMaterial3D.new()
		material.albedo_color = Color(0.95, 0.45, 0.18)
		avatar.material_override = material
		add_child(avatar)
		remote_players[player_id] = avatar
	avatar.position = Vector3(x, 0.9, z)
