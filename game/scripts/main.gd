extends Node3D

const PLAYER_SCRIPT = preload("res://scripts/player.gd")
const AURIX_PREVIEW_SCRIPT = preload("res://scripts/aurix_preview.gd")
const AURIX_WORKSPACE_RUNTIME_SCRIPT = preload("res://scripts/aurix_generated_workspace.gd")
const AURIX_CODE_REQUEST_ROUTER_SCRIPT = preload("res://scripts/aurix_code_request_router.gd")
const BRAND_LOGO_PATH := "res://assets/branding/hackathon-emblem.svg"
const BRAND_NAVY := Color("#080D20")
const BRAND_PANEL := Color("#111A35")
const BRAND_VIOLET := Color("#6547D9")
const BRAND_CYAN := Color("#43E6F5")
const BRAND_GOLD := Color("#E9BD62")
var player: CharacterBody3D
var hud: CanvasLayer
var gameplay_root: Control
var startup_layer: CanvasLayer
var startup_panel: PanelContainer
var startup_heading: Label
var startup_description: Label
var startup_username: LineEdit
var startup_password: LineEdit
var startup_server: LineEdit
var startup_auth_toggle: Button
var startup_page := "splash"
var startup_overlay_mode := true
var startup_nav_grid: GridContainer
var startup_section_status: Label
var settings_controls: VBoxContainer
var settings_sensitivity_slider: HSlider
var settings_invert_look: CheckBox
var settings_fullscreen: CheckBox
var saved_look_sensitivity := 0.0025
var saved_invert_look := false
var saved_fullscreen := false
var startup_profile_name := ""
var account_player_id := ""
var startup_name_cards := 1
var startup_hacoins := 0
var profile_return_to_home := false
var profile_change_request: HTTPRequest
var name_card_purchase_request: HTTPRequest
var aurix_evolution_request: HTTPRequest
var aurix_rank_level := 1
var aurix_rank_label: Label
var aurix_evolution_status: Label
var aurix_evolution_button: Button
var match_time := 600.0
var safe_radius := 115.0
var zone_mesh: MeshInstance3D
var status_label: Label
var profile_label: Label
var network_bridge: Node
var server_url_field: LineEdit
var room_code_field: LineEdit
var network_status: Label
var username_field: LineEdit
var password_field: LineEdit
var auth_mode_button: Button
var auth_request: HTTPRequest
var auth_register_mode := false
var access_token := ""
var pending_join_room_code := ""
var connected_server_url := ""
var connected_server_instance_id := ""
var pending_match_ticket_id := ""
var region_select: OptionButton
var region_status_label: Label
var region_request: HTTPRequest
var region_probe_request: HTTPRequest
var region_options: Array[Dictionary] = []
var region_latencies: Dictionary = {}
var region_probe_index := 0
var region_probe_started_ms := 0
var social_request: HTTPRequest
var social_action := ""
var social_status_label: Label
var friend_username_field: LineEdit
var friend_list: ItemList
var friend_usernames: Array[String] = []
var friend_ids: Array[String] = []
var selected_friend_id := ""
var pending_friend_requests: Array[Dictionary] = []
var pending_room_invites: Array[Dictionary] = []
var game_mode_select: OptionButton
var room_code := ""
var local_player_id := ""
var match_live := false
var movement_sync_timer := 0.0
var local_health := 100
var remote_players: Dictionary = {}
var remote_player_health: Dictionary = {}
var spectator_status: Label
var spectator_cycle_button: Button
var spectator_target_id := ""
var prompt_editor: TextEdit
var code_editor: CodeEdit
var tournament_request: HTTPRequest
var tournament_list: ItemList
var leaderboard_list: ItemList
var tournament_details: Label
var tournament_panel: PanelContainer
var store_panel: PanelContainer
var store_request: HTTPRequest
var store_list: ItemList
var store_details: Label
var store_status: Label
var store_cards_data: Array[Dictionary] = []
var selected_store_card_id := ""
var store_request_action := ""
var missions_controls: VBoxContainer
var missions_list: ItemList
var missions_details: Label
var missions_status: Label
var missions_request: HTTPRequest
var mission_action := ""
var missions_data: Array[Dictionary] = []
var profile_stats_controls: VBoxContainer
var profile_stats_label: Label
var profile_stats_status: Label
var profile_transactions_list: ItemList
var profile_stats_request: HTTPRequest
var profile_stats_action := ""
var selected_mission_id := ""
var network_panel: PanelContainer
var chat_panel: PanelContainer
var tournament_team_id_field: LineEdit
var tournament_ids: Array[String] = []
var selected_tournament_id := ""
var pending_request_kind: Dictionary = {}
var chat_output: Label
var ai_status_label: Label
var ai_status_request: HTTPRequest
var specialist_select: OptionButton
var creation_kind_select: OptionButton
var ai_creation_status: Label
var aurix_care_status: Label
var aurix_schedule_delay: SpinBox
var aurix_schedule_message: LineEdit
var aurix_schedule_list: ItemList
var aurix_schedule_ids: Array[String] = []
var aurix_auto_care_enabled := false
var last_ai_draft_id := ""
var last_ai_draft_kind := ""
var last_ai_pull_request_number := 0
var last_ai_pull_request_draft_id := ""
var aurix_ci_poll_timer: Timer
var aurix_ci_poll_attempts := 0
var aurix_ci_check_pending := false
var aurix_ci_check_requested_at_ms := 0
var aurix_ci_auto_repair_enabled := true
var aurix_ci_auto_repair_attempts := 0
const AURIX_CI_POLL_INTERVAL := 10.0
const AURIX_CI_POLL_MAX_ATTEMPTS := 24
var code_toggle_button: Button
var chat_send_button: Button
var aurix_memory_list: ItemList
var aurix_memory_ids: Array[String] = []
var aurix_draft_history_list: ItemList
var aurix_draft_history_ids: Array[String] = []
var aurix_draft_history_kinds: Array[String] = []
var aurix_draft_history_data: Array[Dictionary] = []
var aurix_draft_history_keys: Array[String] = []
var aurix_draft_history_versions: Array[int] = []
var aurix_draft_history_pull_request_numbers: Array[int] = []
var aurix_draft_history_pull_request_draft_ids: Array[String] = []
var aurix_compare_preview: Control
var aurix_compare_status: Label
var aurix_compare_previous_id := ""
var aurix_preview: Control
var aurix_workspace_runtime: Node
var aurix_workspace_features_list: ItemList
var aurix_workspace_preview_container: VBoxContainer
var aurix_home_features_controls: VBoxContainer
var aurix_home_features_list: ItemList
var aurix_home_features_status: Label
var aurix_home_features_preview: VBoxContainer
var aurix_home_feature_names: Array[String] = []
var aurix_home_feature_titles: Array[String] = []
var aurix_home_feature_descriptions: Array[String] = []
var chat_history: Array[Dictionary] = []
var energy_bursts := 0
var training_targets_remaining := 0
var local_training_mode := true
var local_zone_damage_timer := 0.0
var local_match_finished := false
var health_bar: ProgressBar
var safe_zone_alert: Label
var pickup_nodes: Array[Area3D] = []
var match_results_panel: PanelContainer
var match_results_label: Label
var world_elapsed := 0.0

func _ready() -> void:
	_load_local_settings()
	_build_world()
	_build_player()
	aurix_workspace_runtime = AURIX_WORKSPACE_RUNTIME_SCRIPT.new()
	add_child(aurix_workspace_runtime)
	aurix_ci_poll_timer = Timer.new()
	aurix_ci_poll_timer.wait_time = AURIX_CI_POLL_INTERVAL
	aurix_ci_poll_timer.one_shot = false
	aurix_ci_poll_timer.timeout.connect(_on_aurix_ci_poll_timeout)
	add_child(aurix_ci_poll_timer)
	_build_hud()
	_build_startup_flow()
	_refresh_aurix_workspace_features()
	_setup_network_bridge()
	_build_zone()
	_add_training_targets()
	_update_status()

func _process(delta: float) -> void:
	world_elapsed += delta
	for i in range(pickup_nodes.size()):
		var pickup := pickup_nodes[i]
		if is_instance_valid(pickup):
			pickup.rotation.y += delta * 1.25
			pickup.position.y = 0.65 + sin(world_elapsed * 2.1 + float(i)) * 0.12
	if match_live and network_bridge and bool(network_bridge.get("is_socket_connected")) and player:
		movement_sync_timer += delta
		if movement_sync_timer >= 0.12:
			movement_sync_timer = 0.0
			network_bridge.call("emit_event", "player:move", {"x": player.global_position.x, "z": player.global_position.z})
	elif local_training_mode and not local_match_finished:
		match_time = maxf(0.0, match_time - delta)
		if match_time <= 510.0:
			safe_radius = maxf(18.0, 115.0 - (600.0 - match_time) * 0.16)
		if player and Vector2(player.global_position.x, player.global_position.z).length() > safe_radius:
			local_zone_damage_timer += delta
			if local_zone_damage_timer >= 1.5:
				local_zone_damage_timer = 0.0
				local_health = maxi(0, local_health - 5)
				if local_health == 0:
					local_match_finished = true
		elif local_zone_damage_timer > 0.0:
			local_zone_damage_timer = 0.0
		if match_time <= 0.0:
			local_match_finished = true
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
	var floor_box := BoxShape3D.new()
	floor_box.size = Vector3(300, 1, 300)
	floor_shape.shape = floor_box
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
	player.set("look_sensitivity", saved_look_sensitivity)
	player.set("invert_look_y", saved_invert_look)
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
		var target := StaticBody3D.new()
		target.set_meta("target_health", 50)
		var mesh_node := MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius = 0.45
		mesh.height = 1.8
		mesh_node.mesh = mesh
		mesh_node.position.y = 0.9
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.92, 0.35, 0.18)
		mesh_node.material_override = mat
		target.add_child(mesh_node)
		var collision := CollisionShape3D.new()
		var capsule := CapsuleShape3D.new()
		capsule.radius = 0.48
		capsule.height = 1.9
		collision.shape = capsule
		collision.position.y = 0.9
		target.add_child(collision)
		target.position = Vector3(cos(i * TAU / 8.0) * 25, 0, sin(i * TAU / 8.0) * 25)
		add_child(target)
	training_targets_remaining = 8
	_add_energy_pickups()

func _add_energy_pickups() -> void:
	for i in range(6):
		var pickup := Area3D.new()
		pickup.set_meta("pickup_type", "repair_cell")
		var mesh_node := MeshInstance3D.new()
		var mesh := SphereMesh.new()
		mesh.radius = 0.42
		mesh.height = 0.84
		mesh_node.mesh = mesh
		var material := StandardMaterial3D.new()
		material.albedo_color = Color(0.12, 0.95, 0.68)
		material.emission_enabled = true
		material.emission = Color(0.05, 0.8, 0.48)
		mesh_node.material_override = material
		pickup.add_child(mesh_node)
		var shape_node := CollisionShape3D.new()
		var sphere := SphereShape3D.new()
		sphere.radius = 1.25
		shape_node.shape = sphere
		pickup.add_child(shape_node)
		pickup.position = Vector3(-35 + i * 13, 0.65, 18 if i % 2 == 0 else -18)
		pickup.body_entered.connect(_on_pickup_body_entered.bind(pickup))
		add_child(pickup)
		pickup_nodes.append(pickup)

func _on_pickup_body_entered(body: Node3D, pickup: Area3D) -> void:
	if body != player or not is_instance_valid(pickup):
		return
	if str(pickup.get_meta("pickup_type", "")) == "repair_cell":
		local_health = mini(100, local_health + 25)
		pickup.queue_free()
		_update_status()

func _fire_energy_burst() -> void:
	if not player:
		return
	var camera := player.get("camera") as Camera3D
	if not camera:
		return
	var origin := camera.global_position
	var direction := -camera.global_transform.basis.z
	var query := PhysicsRayQueryParameters3D.create(origin, origin + direction * 65.0)
	query.exclude = [player.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	energy_bursts += 1
	if not hit.is_empty():
		var collider: Object = hit.get("collider")
		if match_live and collider is Node3D and collider.is_in_group("remote_players"):
			var target_id := str(collider.get_meta("player_id", ""))
			if not target_id.is_empty() and network_bridge:
				network_bridge.call("emit_event", "combat:attack", target_id)
		elif not match_live and collider is StaticBody3D and collider.has_meta("target_health"):
			var health := int(collider.get_meta("target_health")) - 25
			if health <= 0:
				collider.queue_free()
				training_targets_remaining = maxi(0, training_targets_remaining - 1)
			else:
				collider.set_meta("target_health", health)
				for child in collider.get_children():
					if child is MeshInstance3D:
						var damaged_material := StandardMaterial3D.new()
						damaged_material.albedo_color = Color(1.0, 0.72, 0.16)
						child.material_override = damaged_material
	_update_status()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT and not OS.has_feature("mobile"):
		if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
			_fire_energy_burst()


func _build_hackathon_theme() -> Theme:
	var theme := Theme.new()
	var text_color := Color("#E8EEFF")
	var muted_color := Color("#A8B6D8")
	theme.set_color("font_color", "Label", text_color)
	theme.set_color("font_color", "Button", text_color)
	theme.set_color("font_hover_color", "Button", Color.WHITE)
	theme.set_color("font_pressed_color", "Button", Color.WHITE)
	theme.set_color("font_disabled_color", "Button", Color("#6F7892"))
	theme.set_color("font_color", "LineEdit", text_color)
	theme.set_color("font_placeholder_color", "LineEdit", muted_color)
	theme.set_color("font_color", "TextEdit", text_color)
	theme.set_color("font_placeholder_color", "TextEdit", muted_color)
	theme.set_color("font_color", "ItemList", text_color)
	theme.set_color("font_selected_color", "ItemList", Color.WHITE)
	theme.set_color("font_hovered_color", "ItemList", BRAND_CYAN)
	var panel := StyleBoxFlat.new()
	panel.bg_color = BRAND_PANEL
	panel.border_color = Color("#29385F")
	panel.set_border_width_all(1)
	panel.set_corner_radius_all(12)
	panel.content_margin_left = 12
	panel.content_margin_right = 12
	panel.content_margin_top = 10
	panel.content_margin_bottom = 10
	theme.set_stylebox("panel", "PanelContainer", panel)
	var button_normal := StyleBoxFlat.new()
	button_normal.bg_color = Color("#202B50")
	button_normal.border_color = Color("#40558A")
	button_normal.set_border_width_all(1)
	button_normal.set_corner_radius_all(8)
	button_normal.content_margin_left = 12
	button_normal.content_margin_right = 12
	button_normal.content_margin_top = 8
	button_normal.content_margin_bottom = 8
	var button_hover := button_normal.duplicate() as StyleBoxFlat
	button_hover.bg_color = Color("#303D70")
	button_hover.border_color = BRAND_CYAN
	var button_pressed := button_normal.duplicate() as StyleBoxFlat
	button_pressed.bg_color = Color("#46378D")
	button_pressed.border_color = BRAND_VIOLET
	var button_disabled := button_normal.duplicate() as StyleBoxFlat
	button_disabled.bg_color = Color("#171E35")
	button_disabled.border_color = Color("#29324D")
	theme.set_stylebox("normal", "Button", button_normal)
	theme.set_stylebox("hover", "Button", button_hover)
	theme.set_stylebox("pressed", "Button", button_pressed)
	theme.set_stylebox("focus", "Button", button_hover)
	theme.set_stylebox("disabled", "Button", button_disabled)
	var field := StyleBoxFlat.new()
	field.bg_color = Color("#0A1229")
	field.border_color = Color("#34456F")
	field.set_border_width_all(1)
	field.set_corner_radius_all(7)
	field.content_margin_left = 9
	field.content_margin_right = 9
	field.content_margin_top = 7
	field.content_margin_bottom = 7
	theme.set_stylebox("normal", "LineEdit", field)
	theme.set_stylebox("focus", "LineEdit", button_hover)
	theme.set_stylebox("read_only", "LineEdit", field)
	theme.set_stylebox("normal", "TextEdit", field)
	theme.set_stylebox("focus", "TextEdit", button_hover)
	var list_bg := StyleBoxFlat.new()
	list_bg.bg_color = Color("#0B142B")
	list_bg.border_color = Color("#27375E")
	list_bg.set_border_width_all(1)
	list_bg.set_corner_radius_all(7)
	theme.set_stylebox("panel", "ItemList", list_bg)
	theme.set_color("default_color", "CodeEdit", text_color)
	return theme

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	gameplay_root = root
	hud.add_child(root)

	root.theme = _build_hackathon_theme()
	var hud_logo := TextureRect.new()
	hud_logo.texture = load(BRAND_LOGO_PATH) as Texture2D
	hud_logo.position = Vector2(22, 10)
	hud_logo.size = Vector2(42, 42)
	hud_logo.expand_mode = TextureRect.EXPAND_FIT_WIDTH_PROPORTIONAL
	hud_logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hud_logo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hud_logo)
	var title := Label.new()
	title.text = "HACKATHON  /  BATTLE ROYALE"
	title.position = Vector2(72, 18)
	title.add_theme_font_size_override("font_size", 19)
	title.add_theme_color_override("font_color", BRAND_CYAN)
	root.add_child(title)

	status_label = Label.new()
	status_label.position = Vector2(24, 54)
	status_label.add_theme_font_size_override("font_size", 15)
	root.add_child(status_label)

	health_bar = ProgressBar.new()
	health_bar.min_value = 0
	health_bar.max_value = 100
	health_bar.value = 100
	health_bar.show_percentage = false
	health_bar.custom_minimum_size = Vector2(260, 18)
	health_bar.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	health_bar.offset_left = -130
	health_bar.offset_right = 130
	health_bar.offset_top = -42
	health_bar.offset_bottom = -24
	root.add_child(health_bar)

	var health_caption := Label.new()
	health_caption.text = "VITALITY"
	health_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	health_caption.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	health_caption.offset_left = -130
	health_caption.offset_right = 130
	health_caption.offset_top = -66
	health_caption.offset_bottom = -46
	health_caption.add_theme_color_override("font_color", BRAND_CYAN)
	root.add_child(health_caption)

	safe_zone_alert = Label.new()
	safe_zone_alert.text = "RETURN TO THE SAFE ZONE"
	safe_zone_alert.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	safe_zone_alert.set_anchors_preset(Control.PRESET_CENTER_TOP)
	safe_zone_alert.offset_left = -190
	safe_zone_alert.offset_right = 190
	safe_zone_alert.offset_top = 62
	safe_zone_alert.offset_bottom = 94
	safe_zone_alert.add_theme_font_size_override("font_size", 20)
	safe_zone_alert.add_theme_color_override("font_color", Color("#FFB86B"))
	safe_zone_alert.visible = false
	root.add_child(safe_zone_alert)
	spectator_status = Label.new()
	spectator_status.text = "SPECTATING"
	spectator_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	spectator_status.set_anchors_preset(Control.PRESET_CENTER_TOP)
	spectator_status.offset_left = -220
	spectator_status.offset_right = 220
	spectator_status.offset_top = 104
	spectator_status.offset_bottom = 134
	spectator_status.add_theme_font_size_override("font_size", 18)
	spectator_status.add_theme_color_override("font_color", BRAND_CYAN)
	spectator_status.visible = false
	root.add_child(spectator_status)
	spectator_cycle_button = Button.new()
	spectator_cycle_button.text = "NEXT PLAYER"
	spectator_cycle_button.set_anchors_preset(Control.PRESET_CENTER_TOP)
	spectator_cycle_button.offset_left = -85
	spectator_cycle_button.offset_right = 85
	spectator_cycle_button.offset_top = 138
	spectator_cycle_button.offset_bottom = 178
	spectator_cycle_button.visible = false
	spectator_cycle_button.pressed.connect(_cycle_spectator_target)
	root.add_child(spectator_cycle_button)
	match_results_panel = PanelContainer.new()
	match_results_panel.set_anchors_preset(Control.PRESET_CENTER)
	match_results_panel.offset_left = -280
	match_results_panel.offset_right = 280
	match_results_panel.offset_top = -190
	match_results_panel.offset_bottom = 190
	match_results_panel.visible = false
	root.add_child(match_results_panel)
	var results_column := VBoxContainer.new()
	match_results_panel.add_child(results_column)
	var results_heading := Label.new()
	results_heading.text = "MATCH RESULTS"
	results_heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	results_heading.add_theme_font_size_override("font_size", 24)
	results_heading.add_theme_color_override("font_color", BRAND_CYAN)
	results_column.add_child(results_heading)
	match_results_label = Label.new()
	match_results_label.text = "Your match standings will appear here."
	match_results_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	match_results_label.custom_minimum_size = Vector2(500, 245)
	results_column.add_child(match_results_label)
	var close_results_button := Button.new()
	close_results_button.text = "CONTINUE"
	close_results_button.pressed.connect(_hide_match_results)
	results_column.add_child(close_results_button)

	profile_label = Label.new()
	profile_label.position = Vector2(24, 78)
	profile_label.add_theme_font_size_override("font_size", 13)
	profile_label.text = "RANK: BRONZE  |  XP: 0  |  HACKACOINS: 0"
	root.add_child(profile_label)

	var help := Label.new()
	help.text = "PC: WASD move • Mouse look • Space jump • Esc release mouse"
	help.position = Vector2(24, 104)
	help.add_theme_color_override("font_color", Color(0.78, 0.86, 0.94))
	root.add_child(help)

	var chat_button := Button.new()
	chat_button.text = "HIDE CHAT"
	chat_button.position = Vector2(24, 128)
	chat_button.size = Vector2(112, 42)
	root.add_child(chat_button)
	chat_panel = PanelContainer.new()
	chat_panel.position = Vector2(24, 180)
	chat_panel.size = Vector2(360, 390)
	root.add_child(chat_panel)
	var chat_scroll := ScrollContainer.new()
	chat_scroll.custom_minimum_size = Vector2(340, 360)
	chat_panel.add_child(chat_scroll)
	var chat_column := VBoxContainer.new()
	chat_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	chat_scroll.add_child(chat_column)
	var chat_title := Label.new()
	chat_title.text = "AURIX — YOUR IN-GAME AI"
	chat_column.add_child(chat_title)
	var close_aurix_home_button := Button.new()
	close_aurix_home_button.text = "BACK TO HOME / CLOSE"
	close_aurix_home_button.pressed.connect(_close_aurix_home_panel)
	chat_column.add_child(close_aurix_home_button)
	ai_status_label = Label.new()
	ai_status_label.text = "LOCAL AI: connect to check llama.cpp."
	ai_status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(ai_status_label)
	ai_status_request = HTTPRequest.new()
	add_child(ai_status_request)
	ai_status_request.request_completed.connect(_on_ai_status_completed)
	specialist_select = OptionButton.new()
	for specialist_name in ["General", "Code", "Visual", "World"]:
		specialist_select.add_item(specialist_name)
	chat_column.add_child(specialist_select)
	chat_output = Label.new()
	chat_output.text = "Type what you want to create or code. Hide this chat while playing; your match keeps running."
	chat_output.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(chat_output)
	aurix_preview = Control.new()
	aurix_preview.set_script(AURIX_PREVIEW_SCRIPT)
	aurix_preview.custom_minimum_size = Vector2(320, 176)
	aurix_preview.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	chat_column.add_child(aurix_preview)
	aurix_compare_status = Label.new()
	aurix_compare_status.text = "Version comparison is available from saved draft history."
	aurix_compare_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(aurix_compare_status)
	aurix_compare_preview = Control.new()
	aurix_compare_preview.set_script(AURIX_PREVIEW_SCRIPT)
	aurix_compare_preview.custom_minimum_size = Vector2(320, 176)
	aurix_compare_preview.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	aurix_compare_preview.visible = false
	chat_column.add_child(aurix_compare_preview)
	prompt_editor = TextEdit.new()
	prompt_editor.placeholder_text = "Tell AURIX what to build, change, debug or create..."
	prompt_editor.custom_minimum_size = Vector2(320, 90)
	chat_column.add_child(prompt_editor)
	code_toggle_button = Button.new()
	code_toggle_button.text = "OPEN CODE EDITOR"
	chat_column.add_child(code_toggle_button)
	code_editor = CodeEdit.new()
	code_editor.custom_minimum_size = Vector2(320, 90)
	code_editor.gutters_draw_line_numbers = true
	code_editor.auto_indent_enabled = true
	code_editor.indent_size = 4
	code_editor.visible = false
	code_editor.placeholder_text = "# Code preview lives inside the same AI chat."
	chat_column.add_child(code_editor)
	var workspace_features_heading := Label.new()
	workspace_features_heading.text = "MERGED AURIX WORKSPACE FEATURES"
	chat_column.add_child(workspace_features_heading)
	aurix_workspace_features_list = ItemList.new()
	aurix_workspace_features_list.custom_minimum_size = Vector2(320, 90)
	aurix_workspace_features_list.select_mode = ItemList.SELECT_SINGLE
	chat_column.add_child(aurix_workspace_features_list)
	var refresh_workspace_features_button := Button.new()
	refresh_workspace_features_button.text = "REFRESH MERGED FEATURES"
	refresh_workspace_features_button.pressed.connect(_refresh_aurix_workspace_features)
	chat_column.add_child(refresh_workspace_features_button)
	var preview_workspace_feature_button := Button.new()
	preview_workspace_feature_button.text = "PREVIEW SELECTED FEATURE"
	preview_workspace_feature_button.pressed.connect(_preview_selected_aurix_workspace_feature)
	chat_column.add_child(preview_workspace_feature_button)
	aurix_workspace_preview_container = VBoxContainer.new()
	aurix_workspace_preview_container.custom_minimum_size = Vector2(300, 100)
	chat_column.add_child(aurix_workspace_preview_container)
	creation_kind_select = OptionButton.new()
	creation_kind_select.add_item("CHARACTER APPEARANCE")
	creation_kind_select.set_item_metadata(0, "character_appearance")
	creation_kind_select.add_item("PEACEFUL ENVIRONMENT")
	creation_kind_select.set_item_metadata(1, "peaceful_environment")
	creation_kind_select.add_item("UI COMPONENT — DEVELOPER+")
	creation_kind_select.set_item_metadata(2, "ui_component")
	creation_kind_select.add_item("NON-COMBAT INTERACTION — DEVELOPER+")
	creation_kind_select.set_item_metadata(3, "noncombat_interaction")
	creation_kind_select.add_item("GRAPHICS PROFILE — ARCHITECT+")
	creation_kind_select.set_item_metadata(4, "graphics_profile")
	creation_kind_select.add_item("CODE PREVIEW — ARCHITECT+")
	creation_kind_select.set_item_metadata(5, "code_preview")
	chat_column.add_child(creation_kind_select)
	ai_creation_status = Label.new()
	ai_creation_status.text = "VIBE CODING: start an online match, then create a room-only draft with AURIX."
	ai_creation_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(ai_creation_status)
	var create_draft_button := Button.new()
	create_draft_button.text = "CREATE ROOM DRAFT"
	create_draft_button.pressed.connect(_create_ai_draft)
	chat_column.add_child(create_draft_button)
	var approve_draft_button := Button.new()
	approve_draft_button.text = "APPROVE & SAVE TO ROOM"
	approve_draft_button.pressed.connect(_approve_ai_draft)
	chat_column.add_child(approve_draft_button)
	var github_workspace_button := Button.new()
	github_workspace_button.text = "SEND APPROVED CODE TO GITHUB"
	github_workspace_button.pressed.connect(_publish_aurix_workspace)
	chat_column.add_child(github_workspace_button)
	var check_workspace_ci_button := Button.new()
	check_workspace_ci_button.text = "CHECK GITHUB CI"
	check_workspace_ci_button.pressed.connect(_check_aurix_workspace_ci)
	chat_column.add_child(check_workspace_ci_button)
	var repair_workspace_ci_button := Button.new()
	repair_workspace_ci_button.text = "FIX FAILED CI WITH AURIX"
	repair_workspace_ci_button.pressed.connect(func(): _request_aurix_ci_repair(false))
	chat_column.add_child(repair_workspace_ci_button)
	var auto_repair_workspace_ci_button := Button.new()
	auto_repair_workspace_ci_button.text = "AUTO-PREPARE CI FIX: ON"
	auto_repair_workspace_ci_button.pressed.connect(func():
		aurix_ci_auto_repair_enabled = not aurix_ci_auto_repair_enabled
		auto_repair_workspace_ci_button.text = "AUTO-PREPARE CI FIX: ON" if aurix_ci_auto_repair_enabled else "AUTO-PREPARE CI FIX: OFF"
	)
	chat_column.add_child(auto_repair_workspace_ci_button)
	var new_workspace_task_button := Button.new()
	new_workspace_task_button.text = "START A NEW CODE TASK"
	new_workspace_task_button.pressed.connect(_start_new_aurix_code_task)
	chat_column.add_child(new_workspace_task_button)
	var load_draft_history_button := Button.new()
	load_draft_history_button.text = "LOAD SAVED DRAFT HISTORY"
	load_draft_history_button.pressed.connect(_load_aurix_draft_history)
	chat_column.add_child(load_draft_history_button)
	aurix_draft_history_list = ItemList.new()
	aurix_draft_history_list.custom_minimum_size = Vector2(320, 100)
	aurix_draft_history_list.select_mode = ItemList.SELECT_SINGLE
	aurix_draft_history_list.item_selected.connect(_on_aurix_history_selected)
	chat_column.add_child(aurix_draft_history_list)
	var compare_draft_button := Button.new()
	compare_draft_button.text = "COMPARE WITH PREVIOUS VERSION"
	compare_draft_button.pressed.connect(_compare_selected_aurix_draft)
	chat_column.add_child(compare_draft_button)
	var undo_draft_button := Button.new()
	undo_draft_button.text = "UNDO TO PREVIOUS VERSION (NEW COPY)"
	undo_draft_button.pressed.connect(_restore_previous_aurix_draft)
	chat_column.add_child(undo_draft_button)
	var revise_draft_button := Button.new()
	revise_draft_button.text = "REVISE SELECTED VERSION"
	revise_draft_button.pressed.connect(_revise_selected_aurix_draft)
	chat_column.add_child(revise_draft_button)
	var restore_draft_button := Button.new()
	restore_draft_button.text = "RESTORE SELECTED VERSION TO THIS ROOM"
	restore_draft_button.pressed.connect(_restore_selected_aurix_draft)
	chat_column.add_child(restore_draft_button)
	var save_memory_button := Button.new()
	save_memory_button.text = "SAVE PROMPT AS ROOM MEMORY"
	save_memory_button.pressed.connect(_save_aurix_memory)
	chat_column.add_child(save_memory_button)
	var load_memory_button := Button.new()
	load_memory_button.text = "LOAD AURIX ROOM MEMORY"
	load_memory_button.pressed.connect(_load_aurix_memory)
	chat_column.add_child(load_memory_button)
	var memory_list_title := Label.new()
	memory_list_title.text = "SAVED ROOM NOTES"
	chat_column.add_child(memory_list_title)
	aurix_memory_list = ItemList.new()
	aurix_memory_list.custom_minimum_size = Vector2(320, 76)
	aurix_memory_list.select_mode = ItemList.SELECT_SINGLE
	chat_column.add_child(aurix_memory_list)
	var delete_memory_button := Button.new()
	delete_memory_button.text = "DELETE SELECTED NOTE"
	delete_memory_button.pressed.connect(_delete_selected_aurix_memory)
	chat_column.add_child(delete_memory_button)
	chat_send_button = Button.new()
	chat_send_button.text = "SEND PROMPT"
	chat_send_button.pressed.connect(_send_ai_prompt)
	chat_column.add_child(chat_send_button)
	var evolution_title := Label.new()
	evolution_title.text = "AURIX EVOLUTION"
	chat_column.add_child(evolution_title)
	aurix_rank_label = Label.new()
	aurix_rank_label.text = "RANK: SPARK — LEVEL 1"
	chat_column.add_child(aurix_rank_label)
	aurix_evolution_status = Label.new()
	aurix_evolution_status.text = "Evolution permanently unlocks higher creation permissions."
	aurix_evolution_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(aurix_evolution_status)
	aurix_evolution_button = Button.new()
	aurix_evolution_button.text = "EVOLVE AURIX"
	aurix_evolution_button.pressed.connect(_evolve_aurix_account)
	chat_column.add_child(aurix_evolution_button)
	aurix_evolution_request = HTTPRequest.new()
	add_child(aurix_evolution_request)
	aurix_evolution_request.request_completed.connect(_on_aurix_evolution_completed)
	var care_title := Label.new()
	care_title.text = "AURIX MATCH CARE"
	chat_column.add_child(care_title)
	var auto_care_button := Button.new()
	auto_care_button.text = "AUTO DAMAGE CARE: OFF"
	auto_care_button.pressed.connect(func():
		aurix_auto_care_enabled = not aurix_auto_care_enabled
		if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
			aurix_auto_care_enabled = false
			aurix_care_status.text = "Connect to an active match first."
			auto_care_button.text = "AUTO DAMAGE CARE: OFF"
			return
		auto_care_button.text = "AUTO DAMAGE CARE: ON" if aurix_auto_care_enabled else "AUTO DAMAGE CARE: OFF"
		var care_request: int = network_bridge.call("emit_with_ack", "aurix:care:configure", {"enabled": aurix_auto_care_enabled})
		pending_request_kind[care_request] = "aurix-care"
	)
	chat_column.add_child(auto_care_button)
	aurix_care_status = Label.new()
	aurix_care_status.text = "Automatic care reacts to damage and uses the existing AURIX recovery cooldown."
	aurix_care_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	chat_column.add_child(aurix_care_status)
	var schedule_title := Label.new()
	schedule_title.text = "SCHEDULE A MESSAGE"
	chat_column.add_child(schedule_title)
	aurix_schedule_delay = SpinBox.new()
	aurix_schedule_delay.min_value = 3
	aurix_schedule_delay.max_value = 600
	aurix_schedule_delay.step = 1
	aurix_schedule_delay.value = 30
	aurix_schedule_delay.suffix = " sec"
	chat_column.add_child(aurix_schedule_delay)
	aurix_schedule_message = LineEdit.new()
	aurix_schedule_message.placeholder_text = "Message to send to AURIX later…"
	chat_column.add_child(aurix_schedule_message)
	var schedule_button := Button.new()
	schedule_button.text = "SCHEDULE AURIX MESSAGE"
	schedule_button.pressed.connect(_schedule_aurix_message)
	chat_column.add_child(schedule_button)
	var schedule_list_title := Label.new()
	schedule_list_title.text = "PENDING AURIX MESSAGES"
	chat_column.add_child(schedule_list_title)
	aurix_schedule_list = ItemList.new()
	aurix_schedule_list.custom_minimum_size = Vector2(0, 92)
	aurix_schedule_list.select_mode = ItemList.SELECT_SINGLE
	chat_column.add_child(aurix_schedule_list)
	var schedule_actions := HBoxContainer.new()
	var refresh_schedules := Button.new()
	refresh_schedules.text = "REFRESH"
	refresh_schedules.pressed.connect(_refresh_aurix_schedules)
	schedule_actions.add_child(refresh_schedules)
	var cancel_schedule := Button.new()
	cancel_schedule.text = "CANCEL SELECTED"
	cancel_schedule.pressed.connect(_cancel_selected_aurix_schedule)
	schedule_actions.add_child(cancel_schedule)
	chat_column.add_child(schedule_actions)
	code_toggle_button.pressed.connect(func():
		code_editor.visible = not code_editor.visible
		prompt_editor.visible = not code_editor.visible
		code_toggle_button.text = "BACK TO CHAT" if code_editor.visible else "OPEN CODE EDITOR"
		chat_send_button.text = "SEND CODE FOR REVIEW" if code_editor.visible else "SEND PROMPT"
	)
	var chat_visible := true
	chat_button.pressed.connect(func():
		chat_visible = not chat_visible
		chat_panel.visible = chat_visible
		chat_button.text = "HIDE CHAT" if chat_visible else "AI CHAT"
	)

	network_panel = PanelContainer.new()
	network_panel.position = Vector2(390, 100)
	network_panel.size = Vector2(310, 610)
	root.add_child(network_panel)
	network_panel.visible = false
	var network_scroll := ScrollContainer.new()
	network_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	network_panel.add_child(network_scroll)
	var network_column := VBoxContainer.new()
	network_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	network_scroll.add_child(network_column)
	var network_title := Label.new()
	network_title.text = "BATTLE ROYALE / MULTIPLAYER"
	network_column.add_child(network_title)
	var offline_practice_button := Button.new()
	offline_practice_button.text = "PRACTICE OFFLINE"
	offline_practice_button.pressed.connect(_start_offline_training)
	network_column.add_child(offline_practice_button)
	username_field = LineEdit.new()
	username_field.placeholder_text = "Username"
	network_column.add_child(username_field)
	password_field = LineEdit.new()
	password_field.placeholder_text = "Password (10+ characters)"
	password_field.secret = true
	network_column.add_child(password_field)
	auth_mode_button = Button.new()
	auth_mode_button.text = "MODE: LOGIN (tap to register)"
	auth_mode_button.pressed.connect(func():
		auth_register_mode = not auth_register_mode
		auth_mode_button.text = "MODE: REGISTER (tap to login)" if auth_register_mode else "MODE: LOGIN (tap to register)"
	)
	network_column.add_child(auth_mode_button)
	var auth_button := Button.new()
	auth_button.text = "LOGIN / CREATE ACCOUNT"
	auth_button.pressed.connect(_submit_account_auth)
	network_column.add_child(auth_button)
	auth_request = HTTPRequest.new()
	add_child(auth_request)
	auth_request.request_completed.connect(_on_account_auth_completed)
	server_url_field = LineEdit.new()
	server_url_field.placeholder_text = "https://your-game-server"
	server_url_field.text = "http://127.0.0.1:3001"
	network_column.add_child(server_url_field)
	region_select = OptionButton.new()
	region_select.add_item("Select region after loading")
	region_select.item_selected.connect(_on_region_selected)
	network_column.add_child(region_select)
	var load_regions_button := Button.new()
	load_regions_button.text = "LOAD & PING REGIONS"
	load_regions_button.pressed.connect(_load_regions)
	network_column.add_child(load_regions_button)
	region_status_label = Label.new()
	region_status_label.text = "Region latency not measured."
	region_status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	network_column.add_child(region_status_label)
	region_request = HTTPRequest.new()
	add_child(region_request)
	region_request.request_completed.connect(_on_regions_loaded)
	region_probe_request = HTTPRequest.new()
	region_probe_request.timeout = 4.0
	add_child(region_probe_request)
	region_probe_request.request_completed.connect(_on_region_probe_completed)
	var connect_button := Button.new()
	connect_button.text = "CONNECT"
	connect_button.pressed.connect(_connect_game_server)
	network_column.add_child(connect_button)
	network_status = Label.new()
	network_status.text = "OFFLINE — local training world"
	network_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	network_column.add_child(network_status)
	game_mode_select = OptionButton.new()
	game_mode_select.add_item("BATTLE ROYALE — SQUAD", 0)
	game_mode_select.add_item("BATTLE ROYALE — DUO", 1)
	game_mode_select.add_item("BATTLE ROYALE — SOLO", 2)
	network_column.add_child(game_mode_select)
	var create_room_button := Button.new()
	create_room_button.text = "CREATE ROOM"
	create_room_button.pressed.connect(_create_room)
	network_column.add_child(create_room_button)
	room_code_field = LineEdit.new()
	room_code_field.placeholder_text = "Six-character room code"
	network_column.add_child(room_code_field)
	var join_room_button := Button.new()
	join_room_button.text = "JOIN ROOM"
	join_room_button.pressed.connect(_join_room)
	network_column.add_child(join_room_button)
	friend_username_field = LineEdit.new()
	friend_username_field.placeholder_text = "Friend username"
	network_column.add_child(friend_username_field)
	friend_list = ItemList.new()
	friend_list.custom_minimum_size = Vector2(260, 110)
	friend_list.item_selected.connect(_on_friend_selected)
	network_column.add_child(friend_list)
	var remove_friend_button := Button.new()
	remove_friend_button.text = "REMOVE SELECTED FRIEND"
	remove_friend_button.pressed.connect(_remove_selected_friend)
	network_column.add_child(remove_friend_button)
	var block_friend_button := Button.new()
	block_friend_button.text = "BLOCK SELECTED PLAYER"
	block_friend_button.pressed.connect(_block_selected_friend)
	network_column.add_child(block_friend_button)
	var add_friend_button := Button.new()
	add_friend_button.text = "SEND FRIEND REQUEST"
	add_friend_button.pressed.connect(_send_friend_request)
	network_column.add_child(add_friend_button)
	var refresh_friends_button := Button.new()
	refresh_friends_button.text = "REFRESH FRIENDS"
	refresh_friends_button.pressed.connect(_refresh_friends)
	network_column.add_child(refresh_friends_button)
	var accept_request_button := Button.new()
	accept_request_button.text = "ACCEPT FIRST FRIEND REQUEST"
	accept_request_button.pressed.connect(_accept_first_friend_request)
	network_column.add_child(accept_request_button)
	var invite_friend_button := Button.new()
	invite_friend_button.text = "INVITE FRIEND TO THIS ROOM"
	invite_friend_button.pressed.connect(_invite_friend_to_room)
	network_column.add_child(invite_friend_button)
	var accept_invite_button := Button.new()
	accept_invite_button.text = "ACCEPT FIRST ROOM INVITE"
	accept_invite_button.pressed.connect(_accept_first_room_invite)
	network_column.add_child(accept_invite_button)
	social_status_label = Label.new()
	social_status_label.text = "Friends and room invites require an account."
	social_status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	network_column.add_child(social_status_label)
	social_request = HTTPRequest.new()
	add_child(social_request)
	social_request.request_completed.connect(_on_social_request_completed)
	var find_match_button := Button.new()
	find_match_button.text = "FIND PUBLIC MATCH"
	find_match_button.pressed.connect(_find_public_match)
	network_column.add_child(find_match_button)
	var cancel_match_button := Button.new()
	cancel_match_button.text = "CANCEL MATCH SEARCH"
	cancel_match_button.pressed.connect(func():
		if network_bridge and bool(network_bridge.get("is_socket_connected")):
			network_bridge.call("emit_event", "matchmaking:cancel")
	)
	network_column.add_child(cancel_match_button)
	var ready_button := Button.new()
	ready_button.text = "READY"
	ready_button.pressed.connect(func():
		if network_bridge and bool(network_bridge.get("is_socket_connected")):
			network_bridge.call("emit_event", "player:ready", true)
	)
	network_column.add_child(ready_button)
	var start_button := Button.new()
	start_button.text = "HOST: START MATCH"
	start_button.pressed.connect(func():
		if network_bridge and bool(network_bridge.get("is_socket_connected")):
			network_bridge.call("emit_event", "match:start")
	)
	network_column.add_child(start_button)
	var evolve_button := Button.new()
	evolve_button.text = "EVOLVE AI (LIVE)"
	evolve_button.pressed.connect(func():
		if network_bridge and bool(network_bridge.get("is_socket_connected")):
			network_bridge.call("emit_event", "ai:task:start", {"kind": "evolving"})
	)
	network_column.add_child(evolve_button)
	var repair_button := Button.new()
	repair_button.text = "REPAIR AI (LIVE)"
	repair_button.pressed.connect(func():
		if network_bridge and bool(network_bridge.get("is_socket_connected")):
			network_bridge.call("emit_event", "ai:task:start", {"kind": "repairing"})
	)
	network_column.add_child(repair_button)

	var close_network_button := Button.new()
	close_network_button.text = "BACK TO HOME / CLOSE"
	close_network_button.pressed.connect(_close_network_panel)
	network_column.add_child(close_network_button)
	var tournament_button := Button.new()
	tournament_button.text = "TOURNAMENTS"
	tournament_button.position = Vector2(730, 128)
	tournament_button.size = Vector2(150, 42)
	root.add_child(tournament_button)
	tournament_panel = PanelContainer.new()
	tournament_panel.position = Vector2(730, 180)
	tournament_panel.size = Vector2(420, 390)
	root.add_child(tournament_panel)
	var tournament_column := VBoxContainer.new()
	tournament_panel.add_child(tournament_column)
	var tournament_heading := Label.new()
	tournament_heading.text = "HACKATHON TOURNAMENTS"
	tournament_column.add_child(tournament_heading)
	tournament_details = Label.new()
	tournament_details.text = "Refresh to load creator challenges."
	tournament_details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tournament_column.add_child(tournament_details)
	tournament_team_id_field = LineEdit.new()
	tournament_team_id_field.placeholder_text = "Team code (optional; required for team events)"
	tournament_team_id_field.max_length = 48
	tournament_column.add_child(tournament_team_id_field)
	tournament_list = ItemList.new()
	tournament_list.custom_minimum_size = Vector2(0, 190)
	tournament_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tournament_list.item_selected.connect(_on_tournament_selected)
	tournament_column.add_child(tournament_list)
	leaderboard_list = ItemList.new()
	leaderboard_list.custom_minimum_size = Vector2(380, 190)
	leaderboard_list.visible = false
	tournament_column.add_child(leaderboard_list)
	var refresh_tournaments := Button.new()
	refresh_tournaments.text = "REFRESH EVENTS"
	refresh_tournaments.pressed.connect(_refresh_tournaments)
	tournament_column.add_child(refresh_tournaments)
	var close_tournament_button := Button.new()
	close_tournament_button.text = "BACK TO HOME / CLOSE"
	close_tournament_button.pressed.connect(_close_tournament_panel)
	tournament_column.add_child(close_tournament_button)
	var rankings_button := Button.new()
	rankings_button.text = "SHOW RANKINGS"
	rankings_button.pressed.connect(_refresh_leaderboard)
	tournament_column.add_child(rankings_button)
	var join_tournament := Button.new()
	join_tournament.text = "JOIN SELECTED EVENT"
	join_tournament.pressed.connect(_join_selected_tournament)
	tournament_column.add_child(join_tournament)
	var submit_tournament := Button.new()
	submit_tournament.text = "FREEZE CHAT DRAFT AS SUBMISSION"
	submit_tournament.pressed.connect(_submit_tournament_draft)
	tournament_column.add_child(submit_tournament)
	tournament_panel.visible = false
	tournament_button.pressed.connect(func():
		tournament_panel.visible = not tournament_panel.visible
		if tournament_panel.visible:
			_refresh_tournaments()
	)
	tournament_request = HTTPRequest.new()
	add_child(tournament_request)
	tournament_request.request_completed.connect(_on_tournaments_loaded)

	store_panel = PanelContainer.new()
	store_panel.position = Vector2(730, 180)
	store_panel.size = Vector2(420, 390)
	root.add_child(store_panel)
	store_panel.visible = false
	var store_column := VBoxContainer.new()
	store_panel.add_child(store_column)
	var store_heading := Label.new()
	store_heading.text = "HACKATHON STORE"
	store_column.add_child(store_heading)
	store_details = Label.new()
	store_details.text = "Sign in to browse the Hackacoins store."
	store_details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	store_column.add_child(store_details)
	store_list = ItemList.new()
	store_list.custom_minimum_size = Vector2(0, 180)
	store_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	store_list.item_selected.connect(_on_store_card_selected)
	store_column.add_child(store_list)
	store_status = Label.new()
	store_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	store_column.add_child(store_status)
	var store_refresh_button := Button.new()
	store_refresh_button.text = "REFRESH CATALOG"
	store_refresh_button.pressed.connect(_refresh_store_catalog)
	store_column.add_child(store_refresh_button)
	var store_inventory_button := Button.new()
	store_inventory_button.text = "MY INVENTORY"
	store_inventory_button.pressed.connect(_refresh_store_inventory)
	store_column.add_child(store_inventory_button)
	var store_buy_button := Button.new()
	store_buy_button.text = "PURCHASE SELECTED"
	store_buy_button.pressed.connect(_purchase_selected_store_card)
	store_column.add_child(store_buy_button)
	var store_close_button := Button.new()
	store_close_button.text = "BACK TO HOME / CLOSE"
	store_close_button.pressed.connect(_close_store_panel)
	store_column.add_child(store_close_button)
	store_request = HTTPRequest.new()
	add_child(store_request)
	store_request.request_completed.connect(_on_store_request_completed)

	if OS.has_feature("mobile"):
		chat_button.position = Vector2(20, 92)
		chat_panel.position = Vector2(20, 142)
		chat_panel.size = Vector2(360, 300)
		prompt_editor.custom_minimum_size = Vector2(320, 60)
		chat_visible = false
		chat_panel.visible = false
		chat_button.text = "AI CHAT"
		network_panel.position = Vector2(20, 142)
		network_panel.size = Vector2(360, 510)
		network_panel.visible = false
		var network_toggle := Button.new()
		network_toggle.text = "MULTIPLAYER"
		network_toggle.position = Vector2(145, 92)
		network_toggle.size = Vector2(125, 42)
		root.add_child(network_toggle)
		network_toggle.pressed.connect(func():
			network_panel.visible = not network_panel.visible
		)
		tournament_button.position = Vector2(280, 92)
		tournament_button.size = Vector2(125, 42)
		tournament_panel.position = Vector2(20, 142)
		tournament_panel.size = Vector2(360, 280)
		store_panel.position = Vector2(20, 142)
		store_panel.size = Vector2(360, 510)
		tournament_list.custom_minimum_size = Vector2(320, 100)
		_build_touch_controls(root)


func _build_startup_flow() -> void:
	gameplay_root.visible = false
	startup_layer = CanvasLayer.new()
	startup_layer.layer = 20
	startup_layer.theme = _build_hackathon_theme()
	add_child(startup_layer)
	var backdrop := ColorRect.new()
	backdrop.color = Color(0.018, 0.025, 0.075, 1.0)
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	startup_layer.add_child(backdrop)
	var glow := ColorRect.new()
	glow.color = Color(0.10, 0.055, 0.24, 0.55)
	glow.anchor_left = 0.08
	glow.anchor_top = 0.08
	glow.anchor_right = 0.92
	glow.anchor_bottom = 0.92
	glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	startup_layer.add_child(glow)
	startup_panel = PanelContainer.new()
	startup_panel.anchor_left = 0.055
	startup_panel.anchor_top = 0.045
	startup_panel.anchor_right = 0.945
	startup_panel.anchor_bottom = 0.955
	startup_panel.offset_left = 0
	startup_panel.offset_top = 0
	startup_panel.offset_right = 0
	startup_panel.offset_bottom = 0
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(0.035, 0.045, 0.105, 0.98)
	panel_style.border_color = Color(0.32, 0.22, 0.78, 1.0)
	panel_style.set_border_width_all(2)
	panel_style.set_corner_radius_all(18)
	panel_style.content_margin_left = 28
	panel_style.content_margin_right = 28
	panel_style.content_margin_top = 26
	panel_style.content_margin_bottom = 26
	startup_panel.add_theme_stylebox_override("panel", panel_style)
	startup_layer.add_child(startup_panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 14)
	profile_change_request = HTTPRequest.new()
	add_child(profile_change_request)
	profile_change_request.request_completed.connect(_on_profile_name_change_completed)
	name_card_purchase_request = HTTPRequest.new()
	add_child(name_card_purchase_request)
	name_card_purchase_request.request_completed.connect(_on_name_card_purchase_completed)
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var startup_scroll := ScrollContainer.new()
	startup_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	startup_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	startup_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	startup_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	startup_panel.add_child(startup_scroll)
	startup_scroll.add_child(column)
	var emblem := TextureRect.new()
	emblem.texture = load(BRAND_LOGO_PATH) as Texture2D
	emblem.custom_minimum_size = Vector2(104, 104)
	emblem.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	emblem.expand_mode = TextureRect.EXPAND_FIT_WIDTH_PROPORTIONAL
	emblem.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	emblem.mouse_filter = Control.MOUSE_FILTER_IGNORE
	column.add_child(emblem)
	var brand := Label.new()
	brand.text = "H A C K A T H O N"
	brand.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	brand.add_theme_font_size_override("font_size", 22)
	brand.add_theme_color_override("font_color", Color(0.55, 0.78, 1.0))
	column.add_child(brand)
	startup_heading = Label.new()
	startup_heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	startup_heading.add_theme_font_size_override("font_size", 24)
	startup_heading.add_theme_color_override("font_color", Color(1.0, 0.82, 0.42))
	column.add_child(startup_heading)
	startup_description = Label.new()
	startup_description.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	startup_description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	startup_description.custom_minimum_size = Vector2(0, 76)
	startup_description.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	startup_description.add_theme_color_override("font_color", Color(0.78, 0.83, 0.96))
	column.add_child(startup_description)
	startup_username = LineEdit.new()
	startup_username.placeholder_text = "Username (3–20 characters)"
	column.add_child(startup_username)
	startup_password = LineEdit.new()
	startup_password.placeholder_text = "Password (at least 10 characters)"
	startup_password.secret = true
	column.add_child(startup_password)
	startup_server = LineEdit.new()
	startup_server.text = "http://127.0.0.1:3001"
	startup_server.placeholder_text = "Your HACKATHON server URL"
	column.add_child(startup_server)
	startup_auth_toggle = Button.new()
	startup_auth_toggle.text = "SWITCH TO REGISTER"
	startup_auth_toggle.pressed.connect(func():
		auth_register_mode = not auth_register_mode
		startup_auth_toggle.text = "SWITCH TO LOGIN" if auth_register_mode else "SWITCH TO REGISTER"
	)
	column.add_child(startup_auth_toggle)
	startup_section_status = Label.new()
	startup_section_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	startup_section_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	startup_section_status.add_theme_color_override("font_color", Color("#A8B6D8"))
	column.add_child(startup_section_status)
	var primary := Button.new()
	primary.name = "StartupPrimary"
	primary.custom_minimum_size = Vector2(0, 48)
	primary.pressed.connect(_on_startup_primary)
	column.add_child(primary)
	var secondary := Button.new()
	secondary.name = "StartupSecondary"
	secondary.pressed.connect(_on_startup_secondary)
	 column.add_child(secondary)
	startup_nav_grid = GridContainer.new()
	startup_nav_grid.columns = 2
	startup_nav_grid.add_theme_constant_override("h_separation", 10)
	startup_nav_grid.add_theme_constant_override("v_separation", 10)
	startup_nav_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for entry in [
		{"label": "PLAY", "section": "play"},
		{"label": "AURIX AI", "section": "aurix"},
		{"label": "AURIX BUILDS", "section": "aurix_features"},
		{"label": "CHARACTERS", "section": "characters"},
		{"label": "STORE", "section": "store"},
		{"label": "TOURNAMENTS", "section": "tournaments"},
		{"label": "MISSIONS", "section": "missions"},
		{"label": "PROFILE", "section": "profile"},
		{"label": "SETTINGS", "section": "settings"}
	]:
		var nav_button := Button.new()
		nav_button.text = str(entry.label)
		nav_button.custom_minimum_size = Vector2(0, 46)
		nav_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var section_name: String = str(entry.section)
		nav_button.pressed.connect(func(): _open_home_section(section_name))
		startup_nav_grid.add_child(nav_button)
	column.add_child(startup_nav_grid)
	settings_controls = VBoxContainer.new()
	settings_controls.add_theme_constant_override("separation", 8)
	settings_controls.visible = false
	var sensitivity_label := Label.new()
	sensitivity_label.text = "CAMERA SENSITIVITY"
	settings_controls.add_child(sensitivity_label)
	settings_sensitivity_slider = HSlider.new()
	settings_sensitivity_slider.min_value = 0.001
	settings_sensitivity_slider.max_value = 0.006
	settings_sensitivity_slider.step = 0.0001
	settings_sensitivity_slider.value = saved_look_sensitivity
	settings_sensitivity_slider.value_changed.connect(_on_settings_sensitivity_changed)
	settings_controls.add_child(settings_sensitivity_slider)
	settings_invert_look = CheckBox.new()
	settings_invert_look.text = "INVERT VERTICAL LOOK"
	settings_invert_look.button_pressed = saved_invert_look
	settings_invert_look.toggled.connect(_on_settings_invert_look_changed)
	settings_controls.add_child(settings_invert_look)
	settings_fullscreen = CheckBox.new()
	settings_fullscreen.text = "FULLSCREEN (DESKTOP)"
	settings_fullscreen.button_pressed = saved_fullscreen
	settings_fullscreen.toggled.connect(_on_settings_fullscreen_changed)
	settings_controls.add_child(settings_fullscreen)
	var settings_save_hint := Label.new()
	settings_save_hint.text = "Changes save automatically on this device."
	settings_save_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	settings_controls.add_child(settings_save_hint)
	column.add_child(settings_controls)
	missions_controls = VBoxContainer.new()
	missions_controls.add_theme_constant_override("separation", 8)
	missions_controls.visible = false
	var missions_heading := Label.new()
	missions_heading.text = "DAILY CHALLENGES"
	missions_controls.add_child(missions_heading)
	missions_details = Label.new()
	missions_details.text = "Complete matches to earn Hackacoins. Progress resets daily."
	missions_details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	missions_controls.add_child(missions_details)
	missions_list = ItemList.new()
	missions_list.custom_minimum_size = Vector2(0, 150)
	missions_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	missions_list.item_selected.connect(_on_mission_selected)
	missions_controls.add_child(missions_list)
	missions_status = Label.new()
	missions_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	missions_controls.add_child(missions_status)
	var mission_refresh_button := Button.new()
	mission_refresh_button.text = "REFRESH DAILY MISSIONS"
	mission_refresh_button.pressed.connect(_refresh_missions)
	missions_controls.add_child(mission_refresh_button)
	var mission_claim_button := Button.new()
	mission_claim_button.text = "CLAIM SELECTED REWARD"
	mission_claim_button.pressed.connect(_claim_selected_mission)
	missions_controls.add_child(mission_claim_button)
	var mission_back_button := Button.new()
	mission_back_button.text = "BACK TO HOME"
	mission_back_button.pressed.connect(func(): _show_startup_page("home"))
	missions_controls.add_child(mission_back_button)
	column.add_child(missions_controls)
	missions_request = HTTPRequest.new()
	add_child(missions_request)
	missions_request.request_completed.connect(_on_missions_request_completed)
	profile_stats_controls = VBoxContainer.new()
	profile_stats_controls.add_theme_constant_override("separation", 10)
	profile_stats_controls.visible = false
	profile_stats_label = Label.new()
	profile_stats_label.text = "Your account statistics will appear here."
	profile_stats_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	profile_stats_controls.add_child(profile_stats_label)
	profile_stats_status = Label.new()
	profile_stats_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	profile_stats_controls.add_child(profile_stats_status)
	var transactions_heading := Label.new()
	transactions_heading.text = "RECENT HACKACOIN TRANSACTIONS"
	profile_stats_controls.add_child(transactions_heading)
	profile_transactions_list = ItemList.new()
	profile_transactions_list.custom_minimum_size = Vector2(0, 150)
	profile_transactions_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	profile_stats_controls.add_child(profile_transactions_list)
	var profile_refresh_button := Button.new()
	profile_refresh_button.text = "REFRESH PLAYER STATS"
	profile_refresh_button.pressed.connect(_refresh_player_profile)
	profile_stats_controls.add_child(profile_refresh_button)
	var profile_edit_button := Button.new()
	profile_edit_button.text = "EDIT PLAYER NAME"
	profile_edit_button.pressed.connect(func():
		profile_return_to_home = true
		startup_username.text = startup_profile_name
		_show_startup_page("profile")
	)
	profile_stats_controls.add_child(profile_edit_button)
	var profile_back_button := Button.new()
	profile_back_button.text = "BACK TO HOME"
	profile_back_button.pressed.connect(func(): _show_startup_page("home"))
	profile_stats_controls.add_child(profile_back_button)
	column.add_child(profile_stats_controls)
	profile_stats_request = HTTPRequest.new()
	add_child(profile_stats_request)
	profile_stats_request.request_completed.connect(_on_profile_stats_completed)

	aurix_home_features_controls = VBoxContainer.new()
	aurix_home_features_controls.add_theme_constant_override("separation", 10)
	aurix_home_features_controls.visible = false
	var aurix_home_features_heading := Label.new()
	aurix_home_features_heading.text = "YOUR MERGED AURIX BUILDS"
	aurix_home_features_controls.add_child(aurix_home_features_heading)
	aurix_home_features_status = Label.new()
	aurix_home_features_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	aurix_home_features_status.text = "Reviewed and merged AURIX features appear here after a game update."
	aurix_home_features_controls.add_child(aurix_home_features_status)
	aurix_home_features_list = ItemList.new()
	aurix_home_features_list.custom_minimum_size = Vector2(0, 150)
	aurix_home_features_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	aurix_home_features_list.select_mode = ItemList.SELECT_SINGLE
	aurix_home_features_list.item_selected.connect(_on_aurix_home_feature_selected)
	aurix_home_features_controls.add_child(aurix_home_features_list)
	var aurix_home_preview_button := Button.new()
	aurix_home_preview_button.text = "OPEN SELECTED AURIX BUILD"
	aurix_home_preview_button.pressed.connect(_preview_selected_aurix_home_feature)
	aurix_home_features_controls.add_child(aurix_home_preview_button)
	var aurix_home_refresh_button := Button.new()
	aurix_home_refresh_button.text = "REFRESH BUILDS"
	aurix_home_refresh_button.pressed.connect(_refresh_aurix_home_features)
	aurix_home_features_controls.add_child(aurix_home_refresh_button)
	aurix_home_features_preview = VBoxContainer.new()
	aurix_home_features_preview.custom_minimum_size = Vector2(0, 120)
	aurix_home_features_controls.add_child(aurix_home_features_preview)
	var aurix_home_back_button := Button.new()
	aurix_home_back_button.text = "BACK TO HOME"
	aurix_home_back_button.pressed.connect(func(): _show_startup_page("home"))
	aurix_home_features_controls.add_child(aurix_home_back_button)
	column.add_child(aurix_home_features_controls)

	_show_startup_page("splash")

func _show_startup_page(page: String) -> void:
	startup_page = page
	startup_heading.add_theme_font_size_override("font_size", 24)
	var primary := startup_panel.find_child("StartupPrimary", true, false) as Button
	var secondary := startup_panel.find_child("StartupSecondary", true, false) as Button
	startup_username.visible = page == "account" or page == "profile"
	startup_password.visible = page == "account"
	startup_server.visible = page == "account"
	startup_auth_toggle.visible = page == "account"
	startup_nav_grid.visible = page == "home"
	settings_controls.visible = false
	missions_controls.visible = false
	profile_stats_controls.visible = page == "stats"
	aurix_home_features_controls.visible = false
	startup_section_status.visible = page == "home" or page == "section"
	primary.visible = page != "home"
	secondary.visible = page != "home"
	primary.disabled = false
	match page:
		"splash":
			startup_heading.text = "HACKATHON"
			startup_heading.add_theme_font_size_override("font_size", 34)
			startup_description.text = "CREATE YOUR WORLD. SHAPE YOUR LEGACY.\n\nA new arena for creators, squads and competitors — with AURIX beside you.\n\nBATTLE ROYALE  •  CUSTOM WORLDS  •  GLOBAL EVENTS"
			primary.text = "ENTER HACKATHON"
			secondary.text = "EXPLORE AS GUEST — LOCAL PREVIEW"
		"welcome":
			startup_heading.text = "WELCOME TO THE ARENA"
			startup_description.text = "Meet your squad, customise your identity and enter a world built for creators. Your journey starts here."
			primary.text = "SIGN IN / CREATE ACCOUNT"
			secondary.text = "CONTINUE AS GUEST — LOCAL PREVIEW"
		"account":
			startup_heading.text = "PLAYER ACCESS"
			startup_description.text = "Sign in to sync your profile, friends and progress, or create a new account. Use the HTTPS address of your hosted game server. 127.0.0.1 works only when the server is running on this same device. Google, Apple and Facebook sign-in are not connected yet."
			primary.text = "SIGN IN / CREATE ACCOUNT"
			secondary.text = "BACK"
		"profile":
			startup_heading.text = "CREATE YOUR IDENTITY"
			startup_description.text = "Your player name can change; your login username and progress stay the same. You have %d Name Card(s) and %d Hackacoins. A new Name Card costs 500 Hackacoins." % [startup_name_cards, startup_hacoins]
			startup_username.visible = true
			startup_password.visible = false
			startup_server.visible = false
			startup_username.text = startup_username.text.strip_edges()
			startup_username.placeholder_text = "Your player display name"
			primary.text = "SAVE PLAYER NAME" if startup_name_cards > 0 else "BUY NAME CARD — 500 HACKACOINS"
			secondary.text = "BACK TO HOME" if profile_return_to_home else "SIGN OUT / BACK"
		"consent":
			startup_heading.text = "BEFORE YOU ENTER"
			startup_description.text = "Development preview: the final Terms of Service and Privacy Notice are not published yet. This screen is a placeholder, not legal acceptance. Public release must add the approved documents and a real review step."
			primary.text = "CONTINUE IN DEVELOPMENT PREVIEW"
			secondary.text = "BACK"
		"lobby":
			startup_heading.text = "WELCOME TO HACKATHON"
			startup_description.text = "Your home base is ready. AURIX, your profile, friends and world discovery belong in one connected experience. Gameplay remains locked in this preview build."
			startup_username.visible = false
			startup_password.visible = false
			startup_server.visible = false
			primary.text = "OPEN GAME SYSTEMS PREVIEW"
			secondary.text = "RETURN TO PROFILE"
			primary.text = "ENTER HOME"
		"stats":
			startup_heading.text = "PLAYER PROFILE"
			startup_description.text = "Your account-backed progression, match record and competitive rank."
			startup_username.visible = false
			startup_password.visible = false
			startup_server.visible = false
			primary.text = "REFRESH PLAYER STATS"
			secondary.text = "BACK TO HOME"
		"home":
			startup_heading.text = "WELCOME BACK, %s" % startup_profile_name.to_upper()
			startup_heading.add_theme_font_size_override("font_size", 30)
			startup_description.text = "HACKACOINS  %d     •     NAME CARDS  %d\n\nYOUR NEXT MATCH STARTS HERE. Choose a mode, meet AURIX, enter a tournament or customise your player." % [startup_hacoins, startup_name_cards]
			startup_username.visible = false
			startup_password.visible = false
			startup_server.visible = false
			primary.visible = false
			secondary.visible = false
			startup_section_status.text = "SELECT A DESTINATION  •  PLAY  •  AURIX  •  COLLECTION  •  EVENTS"
	primary.visible = page != "home"
	secondary.visible = page != "home"


func _open_home_section(section: String) -> void:
	match section:
		"play":
			startup_heading.text = "BATTLE ROYALE"
			startup_description.text = "Choose offline practice or connect to the HACKATHON server for Battle Royale Solo, Duo and Squad matchmaking, private rooms and friends."
			startup_section_status.text = "ONLINE MATCHES REQUIRE A CONNECTED SERVER. OFFLINE PRACTICE IS AVAILABLE."
		"aurix":
			startup_heading.text = "MEET AURIX"
			startup_description.text = "One AI conversation for original characters, peaceful environments, room experiences and code drafts within your permissions."
			startup_section_status.text = "Generated drafts never execute automatically."
		"aurix_features":
			startup_heading.text = "AURIX BUILDS"
			startup_description.text = "Explore reviewed features created by AURIX and included in this game build. These previews do not change an active match."
			startup_section_status.text = "Only merged features included in this installed game version appear here."
		"characters":
			startup_heading.text = "CHARACTER COLLECTION"
			startup_description.text = "Build an original character identity with cosmetic traits, outfits and visual customisation."
			startup_section_status.text = "Collection UI is the next screen to complete."
		"store":
			startup_heading.text = "HACKATHON STORE"
			startup_description.text = "Browse available player identity and tournament entry cards, make secure Hackacoin purchases and review your stored cards."
			startup_section_status.text = "ACCOUNT-BASED CATALOG, PURCHASES AND INVENTORY."
		"tournaments":
			startup_heading.text = "TOURNAMENT CENTRAL"
			startup_description.text = "Find persistent creator challenges, join solo or team events, submit your AURIX draft and review global rankings."
			startup_section_status.text = "Loading events from your connected game server…"
		"missions":
			startup_heading.text = "MISSIONS & REWARDS"
			startup_description.text = "Track objectives, milestones and Hackacoins progress."
			startup_section_status.text = "Loading your account-backed daily challenges…"
		"profile":
			_show_startup_page("stats")
			_refresh_player_profile()
			return
		"settings":
			startup_heading.text = "GAME SETTINGS"
			startup_description.text = "Adjust camera feel and display preferences. Changes are saved locally on this device."
			startup_section_status.text = "YOUR SETTINGS"
			settings_controls.visible = true
	startup_page = "play" if section == "play" else "section"
	startup_nav_grid.visible = false
	aurix_home_features_controls.visible = section == "aurix_features"
	if section == "aurix_features":
		_refresh_aurix_home_features()
		return
	settings_controls.visible = section == "settings"
	profile_stats_controls.visible = section == "profile"
	missions_controls.visible = section == "missions"
	if section == "missions":
		_refresh_missions()
		return
	if section == "store":
		startup_page = "store"
		startup_overlay_mode = true
		startup_layer.visible = false
		gameplay_root.visible = true
		if chat_panel:
			chat_panel.visible = false
		if network_panel:
			network_panel.visible = false
		if tournament_panel:
			tournament_panel.visible = false
		if store_panel:
			store_panel.visible = true
			_refresh_store_catalog()
		return
	if section == "aurix":
		startup_page = "aurix"
		startup_overlay_mode = true
		startup_layer.visible = false
		gameplay_root.visible = true
		if network_panel:
			network_panel.visible = false
		if tournament_panel:
			tournament_panel.visible = false
		if chat_panel:
			chat_panel.visible = true
		return
	if section == "play":
		startup_page = "play"
		startup_overlay_mode = true
		startup_layer.visible = false
		gameplay_root.visible = true
		if chat_panel:
			chat_panel.visible = false
		if tournament_panel:
			tournament_panel.visible = false
		if network_panel:
			network_panel.visible = true
		return
	if section == "tournaments":
		startup_page = "tournaments"
		startup_overlay_mode = true
		startup_layer.visible = false
		gameplay_root.visible = true
		if chat_panel:
			chat_panel.visible = false
		if network_panel:
			network_panel.visible = false
		if tournament_panel:
			tournament_panel.visible = true
			_refresh_tournaments()
		return
	var primary := startup_panel.find_child("StartupPrimary", true, false) as Button
	var secondary := startup_panel.find_child("StartupSecondary", true, false) as Button
	primary.visible = section == "play"
	primary.text = "ENTER TRAINING ARENA"
	secondary.visible = true
	secondary.text = "BACK TO HOME"


func _refresh_player_profile() -> void:
	if access_token.is_empty() or account_player_id.is_empty():
		profile_stats_status.text = "Sign in to load your private player statistics."
		profile_stats_label.text = "PROFILE NOT CONNECTED"
		return
	profile_stats_action = "load"
	profile_stats_status.text = "SYNCING ACCOUNT PROGRESSION…"
	var headers := PackedStringArray(["Authorization: Bearer " + access_token])
	var error := profile_stats_request.request(_server_http_base() + "/profiles/" + account_player_id, headers)
	if error != OK:
		profile_stats_status.text = "Could not start profile request (%s)." % error
		profile_stats_action = ""

func _on_profile_stats_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var action := profile_stats_action
	profile_stats_action = ""
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if action == "transactions":
		if result != HTTPRequest.RESULT_SUCCESS or not parsed is Dictionary or response_code < 200 or response_code >= 300:
			profile_transactions_list.clear()
			profile_transactions_list.add_item("Transaction history is unavailable.")
			return
		profile_transactions_list.clear()
		var transactions: Variant = parsed.get("transactions", [])
		if transactions is Array:
			for transaction in transactions:
				if not transaction is Dictionary:
					continue
				var amount := int(transaction.get("amount", 0))
				var reason := str(transaction.get("reason", "activity")).replace("-", " ").to_upper()
				var sign := "+" if amount > 0 else ""
				profile_transactions_list.add_item("%s%d HC  •  %s" % [sign, amount, reason])
		if profile_transactions_list.item_count == 0:
			profile_transactions_list.add_item("No Hackacoins transactions yet.")
		return
	if result != HTTPRequest.RESULT_SUCCESS or not parsed is Dictionary:
		profile_stats_status.text = "Profile service unavailable. Check your server connection."
		return
	if response_code < 200 or response_code >= 300:
		profile_stats_status.text = str(parsed.get("error", "Could not load profile."))
		return
	var profile: Variant = parsed.get("profile", {})
	if not profile is Dictionary:
		profile_stats_status.text = "The server returned an invalid profile."
		return
	var matches := int(profile.get("matchesPlayed", 0))
	var wins := int(profile.get("wins", 0))
	var win_rate := 0.0 if matches <= 0 else (float(wins) * 100.0 / float(matches))
	startup_profile_name = str(profile.get("displayName", startup_profile_name))
	startup_hacoins = int(profile.get("hCoins", startup_hacoins))
	profile_stats_label.text = "PLAYER: %s\nRANK: %s\nRANK POINTS: %d\nEXPERIENCE: %d XP\nMATCHES PLAYED: %d\nVICTORIES: %d\nWIN RATE: %.1f%%\nHACKACOINS: %d" % [
		startup_profile_name,
		str(profile.get("rankTier", "Bronze")),
		int(profile.get("rankPoints", 0)),
		int(profile.get("xp", 0)),
		matches, wins, win_rate, startup_hacoins
	]
	profile_stats_status.text = "PROFILE SYNCED • ACCOUNT DATA"
	_refresh_profile_transactions()


func _refresh_profile_transactions() -> void:
	if access_token.is_empty() or account_player_id.is_empty():
		return
	profile_stats_action = "transactions"
	var headers := PackedStringArray(["Authorization: Bearer " + access_token])
	var error := profile_stats_request.request(_server_http_base() + "/profiles/" + account_player_id + "/transactions", headers)
	if error != OK:
		profile_stats_action = ""
		profile_transactions_list.clear()
		profile_transactions_list.add_item("Could not load transaction history.")


func _refresh_missions() -> void:
	if access_token.is_empty():
		missions_status.text = "Sign in to sync daily mission progress and claim rewards."
		return
	mission_action = "list"
	missions_status.text = "LOADING DAILY MISSIONS…"
	var error := missions_request.request(_server_http_base() + "/missions", PackedStringArray(["Authorization: Bearer " + access_token]))
	if error != OK:
		missions_status.text = "Could not load missions (%s)." % error
		mission_action = ""

func _claim_selected_mission() -> void:
	if access_token.is_empty():
		missions_status.text = "Sign in before claiming a reward."
		return
	if selected_mission_id.is_empty():
		missions_status.text = "Select a completed mission first."
		return
	mission_action = "claim"
	missions_status.text = "CLAIMING REWARD…"
	var error := missions_request.request(_server_http_base() + "/missions/" + selected_mission_id + "/claim", _store_auth_headers(), HTTPClient.METHOD_POST, "{}")
	if error != OK:
		missions_status.text = "Could not start reward claim (%s)." % error
		mission_action = ""

func _on_mission_selected(index: int) -> void:
	if index < 0 or index >= missions_data.size():
		return
	var mission: Dictionary = missions_data[index]
	selected_mission_id = str(mission.get("id", ""))
	var progress := int(mission.get("progress", 0))
	var target := int(mission.get("target", 0))
	var claimed := bool(mission.get("claimed", false))
	missions_details.text = "%s\n%s\nPROGRESS: %d / %d\nREWARD: %d HACKACOINS\nSTATUS: %s" % [
		str(mission.get("title", "Daily mission")),
		str(mission.get("description", "")),
		progress, target, int(mission.get("reward", 0)),
		"CLAIMED" if claimed else ("READY TO CLAIM" if progress >= target else "IN PROGRESS")
	]

func _on_missions_request_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	var action := mission_action
	mission_action = ""
	if result != HTTPRequest.RESULT_SUCCESS or not parsed is Dictionary:
		missions_status.text = "Mission service unavailable. Check your server connection."
		return
	if response_code < 200 or response_code >= 300:
		missions_status.text = str(parsed.get("error", "Mission request was not accepted."))
		return
	if action == "list":
		missions_data.clear()
		missions_list.clear()
		selected_mission_id = ""
		for item in parsed.get("missions", []):
			if item is Dictionary:
				missions_data.append(item)
				var progress := int(item.get("progress", 0))
				var target := int(item.get("target", 0))
				var state := "CLAIMED" if bool(item.get("claimed", false)) else ("READY" if progress >= target else "ACTIVE")
				missions_list.add_item("%s  •  %d/%d  •  %d HC  •  %s" % [str(item.get("title", "Mission")), progress, target, int(item.get("reward", 0)), state])
		missions_status.text = "DAILY MISSIONS LOADED • %s UTC" % str(parsed.get("missionDay", ""))
		missions_details.text = "Select a mission to view its objective and reward. Completed rewards can be claimed once per day."
	elif action == "claim":
		missions_status.text = "REWARD CLAIMED • +%d HACKACOINS • BALANCE %d HC" % [int(parsed.get("reward", 0)), int(parsed.get("hCoins", startup_hacoins))]
		startup_hacoins = int(parsed.get("hCoins", startup_hacoins))
		_refresh_missions()

func _close_store_panel() -> void:
	if store_panel:
		store_panel.visible = false
	if startup_layer and not startup_layer.visible and startup_page == "store" and startup_overlay_mode:
		startup_overlay_mode = false
		gameplay_root.visible = false
		startup_layer.visible = true
		startup_panel.visible = true
		_show_startup_page("home")


func _store_auth_headers() -> PackedStringArray:
	return PackedStringArray(["Authorization: Bearer " + access_token, "Content-Type: application/json"])

func _refresh_store_catalog() -> void:
	if access_token.is_empty():
		store_status.text = "Sign in to browse and purchase store cards."
		return
	store_request_action = "catalog"
	var error := store_request.request(_server_http_base() + "/store/cards", PackedStringArray(["Authorization: Bearer " + access_token]))
	if error != OK:
		store_status.text = "Could not load the store (%s)." % error

func _refresh_store_inventory() -> void:
	if access_token.is_empty():
		store_status.text = "Sign in to view your inventory."
		return
	store_request_action = "inventory"
	var error := store_request.request(_server_http_base() + "/store/inventory", PackedStringArray(["Authorization: Bearer " + access_token]))
	if error != OK:
		store_status.text = "Could not load your inventory (%s)." % error

func _on_store_request_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if result != HTTPRequest.RESULT_SUCCESS or not parsed is Dictionary:
		store_status.text = "Store request failed. Check your server connection."
		return
	if response_code < 200 or response_code >= 300:
		store_status.text = str(parsed.get("error", "Store request was not accepted."))
		return
	if store_request_action == "catalog":
		store_cards_data.clear()
		store_list.clear()
		selected_store_card_id = ""
		for item in parsed.get("cards", []):
			if item is Dictionary:
				store_cards_data.append(item)
				var availability := "AVAILABLE" if str(item.get("status", "")) == "available" else "COMING SOON"
				store_list.add_item("%s  •  %d HC  •  %s" % [str(item.get("name", "Store card")), int(item.get("price", 0)), availability])
		store_details.text = "Browse cards and spend Hackacoins. Select an item to read its benefits."
		store_status.text = "CATALOG LOADED • %d ITEMS" % store_cards_data.size()
	elif store_request_action == "inventory":
		store_list.clear()
		store_cards_data.clear()
		selected_store_card_id = ""
		var inventory: Array = parsed.get("inventory", [])
		for item in inventory:
			if item is Dictionary:
				store_list.add_item("%s  •  OWNED x%d" % [str(item.get("cardId", "Card")), int(item.get("quantity", 0))])
		store_details.text = "Your purchased cards are stored on your account."
		store_status.text = "INVENTORY LOADED • %d CARD TYPE(S)" % inventory.size()
	elif store_request_action.begins_with("purchase"):
		var balance := int(parsed.get("hCoins", startup_hacoins))
		startup_hacoins = balance
		store_status.text = "PURCHASE SUCCESSFUL • CHARGED %d HC • BALANCE %d HC" % [int(parsed.get("charged", 0)), balance]
		store_request_action = ""
		_refresh_store_catalog()
		return
	store_request_action = ""

func _on_store_card_selected(index: int) -> void:
	if index < 0 or index >= store_cards_data.size():
		return
	var card: Dictionary = store_cards_data[index]
	selected_store_card_id = str(card.get("id", ""))
	store_details.text = "%s\n%s\nBENEFIT: %s\nPRICE: %d HACKACOINS\nSTATUS: %s" % [
		str(card.get("name", "Store card")),
		str(card.get("description", "")),
		str(card.get("benefit", "")),
		int(card.get("price", 0)),
		str(card.get("status", "unknown")).to_upper()
	]

func _purchase_selected_store_card() -> void:
	if access_token.is_empty():
		store_status.text = "Sign in before purchasing."
		return
	if selected_store_card_id.is_empty():
		store_status.text = "Select a card from the catalog first."
		return
	var selected: Dictionary = {}
	for card in store_cards_data:
		if str(card.get("id", "")) == selected_store_card_id:
			selected = card
			break
	if selected.is_empty() or str(selected.get("status", "")) != "available":
		store_status.text = "This card is not available to purchase yet."
		return
	var route := str(selected.get("purchaseRoute", ""))
	var payload := {}
	if selected_store_card_id == "name-card" or route == "/profile/name-card/purchase":
		store_request_action = "purchase-name-card"
		route = "/profile/name-card/purchase"
	else:
		store_request_action = "purchase-card"
		payload = {"cardId": selected_store_card_id, "requestId": _new_evolution_request_id()}
	store_status.text = "PROCESSING PURCHASE…"
	var error := store_request.request(_server_http_base() + route, _store_auth_headers(), HTTPClient.METHOD_POST, JSON.stringify(payload))
	if error != OK:
		store_status.text = "Could not start purchase (%s)." % error
		store_request_action = ""

func _close_aurix_home_panel() -> void:
	if chat_panel:
		chat_panel.visible = false
	if startup_layer and not startup_layer.visible and startup_page == "aurix" and startup_overlay_mode:
		startup_overlay_mode = false
		gameplay_root.visible = false
		startup_layer.visible = true
		startup_panel.visible = true
		_show_startup_page("home")

func _close_network_panel() -> void:
	if network_panel:
		network_panel.visible = false
	if startup_layer and startup_layer.visible == false and startup_page == "play" and startup_overlay_mode:
		startup_overlay_mode = false
		gameplay_root.visible = false
		startup_layer.visible = true
		startup_panel.visible = true
		_show_startup_page("home")

func _close_tournament_panel() -> void:
	if tournament_panel:
		tournament_panel.visible = false
	if startup_layer and startup_layer.visible == false and startup_page == "tournaments" and startup_overlay_mode:
		startup_overlay_mode = false
		gameplay_root.visible = false
		startup_layer.visible = true
		startup_panel.visible = true
		_show_startup_page("home")

func _start_offline_training() -> void:
	startup_overlay_mode = false
	local_training_mode = true
	match_live = false
	local_match_finished = false
	match_time = 600.0
	local_health = 100
	local_zone_damage_timer = 0.0
	if network_panel:
		network_panel.visible = false
	if startup_layer:
		startup_layer.visible = false
	gameplay_root.visible = true
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if not OS.has_feature("mobile") else Input.MOUSE_MODE_VISIBLE
	_update_status()

func _load_local_settings() -> void:
	var config := ConfigFile.new()
	if config.load("user://hackathon_settings.cfg") == OK:
		saved_look_sensitivity = clampf(float(config.get_value("controls", "look_sensitivity", 0.0025)), 0.001, 0.006)
		saved_invert_look = bool(config.get_value("controls", "invert_look_y", false))
		saved_fullscreen = bool(config.get_value("display", "fullscreen", false))
	if saved_fullscreen and not OS.has_feature("mobile"):
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)

func _save_local_settings() -> void:
	var config := ConfigFile.new()
	config.set_value("controls", "look_sensitivity", saved_look_sensitivity)
	config.set_value("controls", "invert_look_y", saved_invert_look)
	config.set_value("display", "fullscreen", saved_fullscreen)
	var result := config.save("user://hackathon_settings.cfg")
	if result != OK:
		startup_section_status.text = "Could not save settings on this device (%s)." % result

func _on_settings_sensitivity_changed(value: float) -> void:
	saved_look_sensitivity = clampf(value, 0.001, 0.006)
	if player:
		player.set("look_sensitivity", saved_look_sensitivity)
	_save_local_settings()

func _on_settings_invert_look_changed(enabled: bool) -> void:
	saved_invert_look = enabled
	if player:
		player.set("invert_look_y", enabled)
	_save_local_settings()

func _on_settings_fullscreen_changed(enabled: bool) -> void:
	saved_fullscreen = enabled
	if not OS.has_feature("mobile"):
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if enabled else DisplayServer.WINDOW_MODE_WINDOWED)
	_save_local_settings()

func _on_startup_primary() -> void:
	match startup_page:
		"splash":
			_show_startup_page("welcome")
		"section":
			_show_startup_page("home")
		"play":
			_start_offline_training()
		"welcome":
			_show_startup_page("account")
		"account":
			username_field.text = startup_username.text.strip_edges()
			password_field.text = startup_password.text
			server_url_field.text = startup_server.text.strip_edges()
			_submit_account_auth()
		"stats":
			_refresh_player_profile()
		"profile":
			if startup_username.text.strip_edges() == startup_profile_name:
				if profile_return_to_home:
					profile_return_to_home = false
					_show_startup_page("home")
				else:
					_show_startup_page("consent")
			elif startup_name_cards > 0:
				_submit_profile_name_change()
			else:
				_purchase_name_card()
		"consent":
			_show_startup_page("lobby")
		"lobby":
			_show_startup_page("home")
		"stats":
			_refresh_player_profile()
		"home":
			_show_startup_page("home")

func _on_startup_secondary() -> void:
	match startup_page:
		"section":
			_show_startup_page("home")
		"splash":
			startup_profile_name = "Guest"
			_show_startup_page("lobby")
		"welcome":
			startup_profile_name = "Guest"
			_show_startup_page("lobby")
		"account":
			_show_startup_page("welcome")
		"stats":
			_show_startup_page("home")
		"profile":
			if profile_return_to_home:
				profile_return_to_home = false
				_show_startup_page("home")
			else:
				access_token = ""
				_show_startup_page("account")
		"consent":
			var connect_error: int = network_bridge.call("connect_to_server", server_url_field.text.strip_edges(), access_token)
			if connect_error != OK:
				startup_description.text = "Account created, but the realtime connection could not start (%s). Check the server address and try again." % connect_error
				return
			_show_startup_page("profile")
		"lobby":
			_show_startup_page("profile")
		"home":
			access_token = ""
			_show_startup_page("welcome")

func _build_touch_controls(root: Control) -> void:
	var pad := GridContainer.new()
	pad.columns = 3
	pad.position = Vector2(24, root.get_viewport_rect().size.y - 145)
	pad.size = Vector2(190, 150)
	root.add_child(pad)
	pad.add_child(Control.new())
	_add_touch_button(pad, "↑", "move_forward")
	pad.add_child(Control.new())
	_add_touch_button(pad, "←", "move_left")
	_add_touch_button(pad, "↓", "move_back")
	_add_touch_button(pad, "→", "move_right")
	var jump := Button.new()
	jump.text = "JUMP"
	jump.position = Vector2(230, root.get_viewport_rect().size.y - 100)
	jump.size = Vector2(100, 58)
	root.add_child(jump)
	jump.button_down.connect(func(): Input.action_press("jump"))
	jump.button_up.connect(func(): Input.action_release("jump"))
	var fire := Button.new()
	fire.text = "PULSE"
	fire.position = Vector2(root.get_viewport_rect().size.x - 130, root.get_viewport_rect().size.y - 100)
	fire.size = Vector2(100, 58)
	root.add_child(fire)
	fire.pressed.connect(_fire_energy_burst)

func _add_touch_button(parent: GridContainer, label: String, action: String) -> void:
	var button := Button.new()
	button.text = label
	button.custom_minimum_size = Vector2(58, 48)
	parent.add_child(button)
	button.button_down.connect(func(): Input.action_press(action))
	button.button_up.connect(func(): Input.action_release(action))

func _setup_network_bridge() -> void:
	network_bridge = Node.new()
	network_bridge.set_script(load("res://scripts/socketio_bridge.gd"))
	add_child(network_bridge)
	network_bridge.connect("connected", Callable(self, "_on_network_connected"))
	network_bridge.connect("disconnected", Callable(self, "_on_network_disconnected"))
	network_bridge.connect("socket_event", Callable(self, "_on_server_event"))
	network_bridge.connect("request_result", Callable(self, "_on_server_ack"))
	network_bridge.connect("connection_error", Callable(self, "_on_network_connection_error"))

func _on_network_connection_error(message: String) -> void:
	if network_status:
		network_status.text = "CONNECTION REJECTED — " + message

func _on_network_connected() -> void:
	connected_server_url = server_url_field.text.strip_edges().trim_suffix("/")
	if network_status:
		network_status.text = "CONNECTED — realtime server ready"
	_check_local_ai_status()
	if not pending_join_room_code.is_empty():
		room_code_field.text = pending_join_room_code
		pending_join_room_code = ""
		_join_room()
	elif not pending_match_ticket_id.is_empty():
		_claim_global_match_ticket()

func _check_local_ai_status() -> void:
	if not ai_status_request or not server_url_field:
		return
	var base_url := server_url_field.text.strip_edges().trim_suffix("/")
	if base_url.begins_with("ws://"):
		base_url = "http://" + base_url.trim_prefix("ws://")
	elif base_url.begins_with("wss://"):
		base_url = "https://" + base_url.trim_prefix("wss://")
	if base_url.is_empty():
		ai_status_label.text = "LOCAL AI: server address is missing."
		return
	ai_status_label.text = "LOCAL AI: checking local model runner…"
	var request_error := ai_status_request.request(base_url + "/ai/status")
	if request_error != OK:
		ai_status_label.text = "LOCAL AI: could not check server status."

func _on_ai_status_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS or response_code != 200:
		ai_status_label.text = "AURIX STATUS UNAVAILABLE — check the game server connection."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		ai_status_label.text = "AURIX STATUS ERROR — the server returned an invalid response."
		return
	var chat_info: Dictionary = parsed.get("chat", {})
	var providers: Array = chat_info.get("providers", [])
	if providers.is_empty() or not chat_info.get("enabled", false):
		ai_status_label.text = "AURIX OFFLINE — no AI provider is enabled. Configure local inference or an authorised provider on the server."
		return
	var provider_labels: PackedStringArray = []
	for provider in providers:
		if provider is Dictionary:
			var provider_id := str(provider.get("id", "AI provider"))
			var model_name := str(provider.get("model", "model"))
			provider_labels.append(provider_id.to_upper() + " • " + model_name)
	var provider_summary := ", ".join(provider_labels)
	var workspace_info: Dictionary = parsed.get("workspace", {})
	provider_summary += " • GITHUB WORKSPACE " + ("READY" if workspace_info.get("enabled", false) else "NOT CONFIGURED")
	var local_info: Dictionary = parsed.get("local", {})
	if local_info.get("reachable", false):
		var selected_model := str(parsed.get("selectedModel", ""))
		var installed_models: Array = local_info.get("models", [])
		var model_found := selected_model.is_empty()
		for installed_model in installed_models:
			if str(installed_model) == selected_model or str(installed_model).begins_with(selected_model + ":"):
				model_found = true
				break
		if not selected_model.is_empty():
			provider_summary += " • LOCAL RUNNER " + ("READY" if model_found else "RUNNING; MODEL NOT LOADED")
	ai_status_label.text = "AURIX READY — " + provider_summary

func _on_network_disconnected() -> void:
	connected_server_url = ""
	connected_server_instance_id = ""
	match_live = false
	if network_status:
		network_status.text = "DISCONNECTED"

func _social_request(path: String, method: int, body: Dictionary, action: String) -> void:
	if access_token.is_empty():
		social_status_label.text = "Sign in first to use friends and invitations."
		return
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + access_token])
	social_action = action
	var error := social_request.request(_server_http_base() + path, headers, method, JSON.stringify(body) if not body.is_empty() else "")
	if error != OK:
		social_status_label.text = "Could not start social request (%s)." % error

func _on_friend_selected(index: int) -> void:
	if index >= 0 and index < friend_usernames.size() and index < friend_ids.size():
		selected_friend_id = friend_ids[index]
		friend_username_field.text = friend_usernames[index]
		social_status_label.text = "SELECTED FRIEND: " + friend_usernames[index] + " — invite, remove or block."

func _remove_selected_friend() -> void:
	if selected_friend_id.is_empty():
		social_status_label.text = "Select a friend first."
		return
	_social_request("/friends/" + selected_friend_id, HTTPClient.METHOD_DELETE, {}, "remove-friend")

func _block_selected_friend() -> void:
	if selected_friend_id.is_empty():
		social_status_label.text = "Select a player first."
		return
	_social_request("/blocks/" + selected_friend_id, HTTPClient.METHOD_POST, {}, "block-friend")

func _send_friend_request() -> void:
	_social_request("/friends/requests", HTTPClient.METHOD_POST, {"username": friend_username_field.text.strip_edges()}, "add-friend")

func _refresh_friends() -> void:
	_social_request("/friends", HTTPClient.METHOD_GET, {}, "friends")

func _accept_first_friend_request() -> void:
	if pending_friend_requests.is_empty():
		social_status_label.text = "No incoming friend requests loaded."
		return
	var request_id := str(pending_friend_requests[0].get("id", ""))
	_social_request("/friends/requests/" + request_id + "/respond", HTTPClient.METHOD_POST, {"decision": "accept"}, "accept-friend")

func _accept_first_room_invite() -> void:
	if not pending_match_ticket_id.is_empty():
		network_bridge.call("emit_event", "matchmaking:cancel")
		pending_match_ticket_id = ""
	if pending_room_invites.is_empty():
		social_status_label.text = "No pending room invitations loaded."
		return
	var invite_id := str(pending_room_invites[0].get("id", ""))
	_social_request("/invites/" + invite_id + "/respond", HTTPClient.METHOD_POST, {"decision": "accept"}, "accept-invite")

func _invite_friend_to_room() -> void:
	if room_code.is_empty():
		social_status_label.text = "Create or join a room before inviting a friend."
		return
	_social_request("/rooms/" + room_code + "/invites", HTTPClient.METHOD_POST, {"username": friend_username_field.text.strip_edges()}, "invite-friend")

func _on_social_request_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS:
		social_status_label.text = "Social request failed. Check your connection."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if response_code < 200 or response_code >= 300 or not parsed is Dictionary:
		social_status_label.text = str(parsed.get("error", "Social request failed.")) if parsed is Dictionary else "Social request failed."
		return
	if social_action == "friends":
		var friends: Array = parsed.get("friends", [])
		var names: PackedStringArray = []
		friend_list.clear()
		friend_usernames.clear()
		friend_ids.clear()
		selected_friend_id = ""
		for friend in friends:
			if friend is Dictionary:
				var username := str(friend.get("username", "Player"))
				var online := bool(friend.get("online", false))
				friend_usernames.append(username)
				friend_ids.append(str(friend.get("id", "")))
				friend_list.add_item(username + ("  •  ONLINE" if online else "  •  OFFLINE"))
				names.append(username + (" • ONLINE" if online else " • OFFLINE"))
		social_status_label.text = "FRIENDS: " + (", ".join(names) if not names.is_empty() else "No friends yet.") + " — select a friend to invite."
		_social_request("/friends/requests", HTTPClient.METHOD_GET, {}, "requests")
	elif social_action == "requests":
		pending_friend_requests.clear()
		for request in parsed.get("requests", []):
			if request is Dictionary and str(request.get("direction", "")) == "incoming":
				pending_friend_requests.append(request)
		social_status_label.text += "  |  INCOMING REQUESTS: %d" % pending_friend_requests.size()
		_social_request("/invites", HTTPClient.METHOD_GET, {}, "invites")
	elif social_action == "add-friend":
		social_status_label.text = "Friend request sent."
		friend_username_field.clear()
		_refresh_friends()
	elif social_action == "accept-friend":
		social_status_label.text = "Friend request accepted."
		_refresh_friends()
	elif social_action == "invite-friend":
		social_status_label.text = "Room invitation sent. It expires in 10 minutes."
	elif social_action == "remove-friend":
		social_status_label.text = "Friend removed."
		selected_friend_id = ""
		_refresh_friends()
	elif social_action == "block-friend":
		social_status_label.text = "Player blocked. They can no longer send you friend or room invitations."
		selected_friend_id = ""
		_refresh_friends()
	elif social_action == "invites":
		pending_room_invites.clear()
		for invite in parsed.get("invites", []):
			if invite is Dictionary:
				pending_room_invites.append(invite)
		var invites: Array = pending_room_invites
		if not invites.is_empty():
			var first_invite: Dictionary = invites[0]
			room_code = str(first_invite.get("roomCode", ""))
			room_code_field.text = room_code
			var invite_region := str(first_invite.get("serverRegion", ""))
			social_status_label.text += "  |  GAME INVITES: %d — %s ROOM %s" % [invites.size(), invite_region, room_code]
		else:
			social_status_label.text += "  |  NO PENDING GAME INVITES"
	elif social_action == "accept-invite":
		room_code = str(parsed.get("roomCode", ""))
		room_code_field.text = room_code
		var invite_server_value: Variant = parsed.get("serverUrl", "")
		var invite_server_url := str(invite_server_value) if invite_server_value is String else ""
		var invite_instance_value: Variant = parsed.get("serverInstanceId", "")
		var invite_server_instance_id := str(invite_instance_value) if invite_instance_value is String else ""
		social_status_label.text = "INVITATION ACCEPTED — JOINING ROOM %s" % room_code
		if not invite_server_url.is_empty() and (invite_server_url.trim_suffix("/") != connected_server_url or (not invite_server_instance_id.is_empty() and invite_server_instance_id != connected_server_instance_id)):
			pending_join_room_code = room_code
			server_url_field.text = invite_server_url
			var reconnect_error: int = network_bridge.call("connect_to_server", invite_server_url, access_token)
			if reconnect_error != OK:
				pending_join_room_code = ""
				social_status_label.text = "Could not reconnect to the friend's region (%s)." % reconnect_error
		else:
			_join_room()

func _server_http_base() -> String:
	var base_url := server_url_field.text.strip_edges().trim_suffix("/")
	if base_url.begins_with("ws://"):
		base_url = "http://" + base_url.trim_prefix("ws://")
	elif base_url.begins_with("wss://"):
		base_url = "https://" + base_url.trim_prefix("wss://")
	return base_url

func _submit_account_auth() -> void:
	startup_section_status.visible = true
	var base_url := _server_http_base()
	if base_url.is_empty():
		startup_section_status.text = "Enter your game server address first."
		return
	if username_field.text.strip_edges().length() < 3 or password_field.text.length() < 10:
		startup_section_status.text = "Enter a username of at least 3 characters and a password of at least 10 characters."
		return
	var endpoint := "/auth/register" if auth_register_mode else "/auth/login"
	var payload := {"username": username_field.text.strip_edges(), "password": password_field.text, "displayName": username_field.text.strip_edges()}
	var error := auth_request.request(base_url + endpoint, PackedStringArray(["Content-Type: application/json"]), HTTPClient.METHOD_POST, JSON.stringify(payload))
	startup_section_status.visible = true
	startup_section_status.text = "CREATING ACCOUNT…" if auth_register_mode else "SIGNING IN…"
	if error != OK:
		startup_section_status.text = "Could not start account request (%s)." % error

func _on_account_auth_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	startup_section_status.visible = true
	if result != HTTPRequest.RESULT_SUCCESS:
		startup_section_status.text = "Account request failed. Check the server address and your connection."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if response_code < 200 or response_code >= 300 or not parsed is Dictionary:
		startup_section_status.text = str(parsed.get("error", "Account sign-in failed.")) if parsed is Dictionary else "Account sign-in failed."
		return
	access_token = str(parsed.get("accessToken", ""))
	startup_server.text = server_url_field.text
	var account_player: Variant = parsed.get("player", {})
	if account_player is Dictionary:
		account_player_id = str(account_player.get("id", ""))
		startup_profile_name = str(account_player.get("displayName", username_field.text.strip_edges()))
		startup_name_cards = int(account_player.get("nameCardsRemaining", 1))
		startup_hacoins = int(account_player.get("hCoins", 0))
		aurix_rank_level = clampi(int(account_player.get("aurixLevel", 1)), 1, 9)
		_update_aurix_evolution_display()
		startup_username.text = startup_profile_name
	if access_token.is_empty():
		startup_section_status.text = "Server did not return a session token."
		return
	_show_startup_page("profile")




func _aurix_rank_name(level: int) -> String:
	var ranks := ["Spark", "Builder", "Developer", "Architect", "Innovator", "Heroic", "Elite Heroic", "Legendary", "Supreme Legendary"]
	return ranks[clampi(level, 1, 9) - 1]

func _aurix_next_cost(level: int) -> int:
	var costs := [0, 1000, 2500, 6000, 15000, 35000, 80000, 180000, 400000]
	return costs[clampi(level + 1, 1, 9)]

func _update_aurix_evolution_display() -> void:
	if not aurix_rank_label:
		return
	var rank := _aurix_rank_name(aurix_rank_level)
	aurix_rank_label.text = "RANK: %s — LEVEL %d" % [rank.to_upper(), aurix_rank_level]
	if aurix_rank_level >= 9:
		aurix_evolution_button.text = "MAXIMUM RANK REACHED"
		aurix_evolution_button.disabled = true
	else:
		var cost := _aurix_next_cost(aurix_rank_level)
		aurix_evolution_button.text = "EVOLVE TO %s — %s HACACOINS" % [_aurix_rank_name(aurix_rank_level + 1).to_upper(), str(cost)]
		aurix_evolution_button.disabled = access_token.is_empty()

func _new_evolution_request_id() -> String:
	var bytes := Crypto.new().generate_random_bytes(16)
	if bytes.size() != 16:
		return ""
	bytes[6] = (bytes[6] & 0x0f) | 0x40
	bytes[8] = (bytes[8] & 0x3f) | 0x80
	var hex := bytes.hex_encode()
	return "%s-%s-%s-%s-%s" % [hex.substr(0, 8), hex.substr(8, 4), hex.substr(12, 4), hex.substr(16, 4), hex.substr(20, 12)]

func _evolve_aurix_account() -> void:
	if access_token.is_empty():
		aurix_evolution_status.text = "Sign in first to evolve your account's AURIX."
		return
	if aurix_rank_level >= 9:
		return
	var request_id := _new_evolution_request_id()
	if request_id.is_empty():
		aurix_evolution_status.text = "Could not create a secure request ID. Try again."
		return
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + access_token])
	var error := aurix_evolution_request.request(_server_http_base() + "/aurix/evolve", headers, HTTPClient.METHOD_POST, JSON.stringify({"requestId": request_id}))
	aurix_evolution_status.text = "PROCESSING EVOLUTION…"
	aurix_evolution_button.disabled = true
	if error != OK:
		aurix_evolution_status.text = "Could not start evolution request (%s)." % error
		_update_aurix_evolution_display()

func _on_aurix_evolution_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS:
		aurix_evolution_status.text = "Evolution request failed. Check your connection and try again."
		_update_aurix_evolution_display()
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		aurix_evolution_status.text = "The server returned an unreadable evolution response."
		_update_aurix_evolution_display()
		return
	if response_code < 200 or response_code >= 300 or not bool(parsed.get("ok", false)):
		var error := str(parsed.get("error", "Evolution failed."))
		if error == "INSUFFICIENT_HACACOINS":
			aurix_evolution_status.text = "Need %d Hackacoins; balance: %d." % [int(parsed.get("required", 0)), int(parsed.get("balance", startup_hacoins))]
		else:
			aurix_evolution_status.text = error.replace("_", " ")
		_update_aurix_evolution_display()
		return
	aurix_rank_level = clampi(int(parsed.get("level", aurix_rank_level)), 1, 9)
	startup_hacoins = int(parsed.get("hCoins", startup_hacoins))
	aurix_evolution_status.text = "AURIX evolved to %s. Your new rank is saved to your account." % str(parsed.get("rank", _aurix_rank_name(aurix_rank_level)))
	_update_aurix_evolution_display()

func _purchase_name_card() -> void:
	if access_token.is_empty():
		startup_description.text = "Sign in to purchase a Name Card."
		return
	var base_url := _server_http_base()
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + access_token])
	var error := name_card_purchase_request.request(base_url + "/profile/name-card/purchase", headers, HTTPClient.METHOD_POST, "{}")
	startup_description.text = "PURCHASING NAME CARD FOR 500 HACKACOINS…"
	if error != OK:
		startup_description.text = "Could not start Name Card purchase (%s)." % error

func _on_name_card_purchase_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS:
		startup_description.text = "Name Card purchase failed. Check your connection."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		startup_description.text = "The server returned an unreadable purchase response."
		return
	if response_code < 200 or response_code >= 300 or not bool(parsed.get("ok", false)):
		if str(parsed.get("error", "")) == "INSUFFICIENT_HACACOINS":
			startup_description.text = "You need 500 Hackacoins. Your current balance is %d." % int(parsed.get("balance", startup_hacoins))
		else:
			startup_description.text = "Name Card purchase failed: %s" % str(parsed.get("error", "Please try again."))
		return
	startup_name_cards = int(parsed.get("nameCardsRemaining", startup_name_cards))
	startup_hacoins = int(parsed.get("hCoins", startup_hacoins))
	_show_startup_page("profile")
	startup_description.text = "Name Card purchased. Your balance is %d Hackacoins. Tap SAVE PLAYER NAME to use it." % startup_hacoins

func _submit_profile_name_change() -> void:
	var requested_name := startup_username.text.strip_edges()
	if requested_name.length() < 3 or requested_name.length() > 20:
		startup_description.text = "Player names must contain 3–20 characters."
		return
	if access_token.is_empty():
		startup_description.text = "Sign in to a player account to save a name change."
		return
	var base_url := _server_http_base()
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + access_token])
	var error := profile_change_request.request(base_url + "/profile/name", headers, HTTPClient.METHOD_POST, JSON.stringify({"displayName": requested_name}))
	startup_description.text = "CHECKING NAME CARD AND SAVING…"
	if error != OK:
		startup_description.text = "Could not start the name change request (%s)." % error

func _on_profile_name_change_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS:
		startup_description.text = "Name change request failed. Check your connection."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		startup_description.text = "The server returned an unreadable name-change response."
		return
	if response_code < 200 or response_code >= 300 or not bool(parsed.get("ok", false)):
		if str(parsed.get("error", "")) == "NO_NAME_CARD":
			startup_name_cards = 0
			_show_startup_page("profile")
			startup_description.text = "You have no Name Cards left. Buy another for 500 Hackacoins before changing your name."
		elif str(parsed.get("error", "")) == "INSUFFICIENT_HACACOINS":
			startup_description.text = "You need 500 Hackacoins for another Name Card. Your current balance is %d." % int(parsed.get("balance", startup_hacoins))
		else:
			startup_description.text = "Name change failed: %s" % str(parsed.get("error", "Please try again."))
		return
	startup_profile_name = str(parsed.get("displayName", startup_username.text.strip_edges()))
	startup_name_cards = int(parsed.get("nameCardsRemaining", startup_name_cards))
	startup_hacoins = int(parsed.get("hCoins", startup_hacoins))
	startup_username.text = startup_profile_name
	if profile_return_to_home:
		profile_return_to_home = false
		_show_startup_page("home")
	else:
		_show_startup_page("consent")

func _connect_game_server() -> void:
	var address := server_url_field.text.strip_edges()
	if address.is_empty():
		network_status.text = "Enter your game server address."
		return
	var result: int = network_bridge.call("connect_to_server", address, access_token)
	network_status.text = "CONNECTING…" if result == OK else "Could not start connection (%s)." % result

func _claim_global_match_ticket() -> void:
	if pending_match_ticket_id.is_empty() or not bool(network_bridge.get("is_socket_connected")):
		return
	var request_id: int = network_bridge.call("emit_with_ack", "matchmaking:claim", {"ticketId": pending_match_ticket_id})
	pending_request_kind[request_id] = "matchmaking-claim"
	if network_status:
		network_status.text = "CONNECTING YOU TO YOUR GLOBAL MATCH…"

func _load_regions() -> void:
	var base_url := _server_http_base()
	if base_url.is_empty():
		region_status_label.text = "Enter a server URL first."
		return
	region_status_label.text = "Loading regional servers…"
	var request_error: int = region_request.request(base_url + "/regions")
	if request_error != OK:
		region_status_label.text = "Could not request the region directory (%s)." % request_error

func _on_regions_loaded(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS or response_code < 200 or response_code >= 300:
		region_status_label.text = "Region directory unavailable. Check the server URL."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary or not parsed.get("regions", []) is Array:
		region_status_label.text = "The server returned an invalid region directory."
		return
	region_options.clear()
	region_latencies.clear()
	region_select.clear()
	for item in parsed.get("regions", []):
		if item is Dictionary and not str(item.get("region", "")).is_empty() and not str(item.get("url", "")).is_empty():
			region_options.append(item)
			region_select.add_item(str(item.get("region", "")))
	if region_options.is_empty():
		region_status_label.text = "No public regional endpoints are configured yet."
		return
	region_probe_index = 0
	region_status_label.text = "Measuring latency to %d region(s)…" % region_options.size()
	_probe_next_region()

func _probe_next_region() -> void:
	if region_probe_index >= region_options.size():
		var best_index := -1
		var best_latency := 100_000
		for index in range(region_options.size()):
			var region := str(region_options[index].get("region", ""))
			if region_latencies.has(region) and int(region_latencies[region]) < best_latency:
				best_latency = int(region_latencies[region])
				best_index = index
		if best_index >= 0:
			region_select.select(best_index)
			server_url_field.text = str(region_options[best_index].get("url", ""))
			region_status_label.text = "LOWEST PING: %s — %d ms. Press CONNECT to use it." % [str(region_options[best_index].get("region", "")), best_latency]
		else:
			region_status_label.text = "No region responded to the latency check."
		return
	var endpoint: Dictionary = region_options[region_probe_index]
	var url := str(endpoint.get("url", "")).trim_suffix("/") + "/health"
	region_probe_started_ms = Time.get_ticks_msec()
	var request_error: int = region_probe_request.request(url)
	if request_error != OK:
		region_probe_index += 1
		_probe_next_region()

func _on_region_probe_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if region_probe_index >= region_options.size():
		return
	if result == HTTPRequest.RESULT_SUCCESS and response_code >= 200 and response_code < 300:
		var endpoint: Dictionary = region_options[region_probe_index]
		var health: Variant = JSON.parse_string(body.get_string_from_utf8())
		if health is Dictionary and str(health.get("region", "")) == str(endpoint.get("region", "")) and str(health.get("instanceId", "")) == str(endpoint.get("instanceId", "")):
			var region := str(endpoint.get("region", ""))
			region_latencies[region] = Time.get_ticks_msec() - region_probe_started_ms
	region_probe_index += 1
	_probe_next_region()

func _on_region_selected(index: int) -> void:
	if index >= 0 and index < region_options.size():
		server_url_field.text = str(region_options[index].get("url", ""))

func _find_public_match() -> void:
	pending_match_ticket_id = ""
	if not bool(network_bridge.get("is_socket_connected")):
		network_status.text = "Sign in or connect to the game server first."
		return
	var mode := "squad"
	if game_mode_select.selected == 1:
		mode = "duo"
	elif game_mode_select.selected == 2:
		mode = "solo"
	var request_id: int = network_bridge.call("emit_with_ack", "matchmaking:join", {"gameMode": mode, "latencyByRegion": region_latencies})
	pending_request_kind[request_id] = "matchmaking-join"
	network_status.text = "SEARCHING FOR A PUBLIC MATCH…"

func _create_room() -> void:
	if not bool(network_bridge.get("is_socket_connected")):
		network_status.text = "Connect to the server first."
		return
	var mode := "squad"
	if game_mode_select.selected == 1:
		mode = "duo"
	elif game_mode_select.selected == 2:
		mode = "solo"
	var request_id: int = network_bridge.call("emit_with_ack", "room:create", {
		"displayName": "Player",
		"gameMode": mode,
		"maxPlayers": 50
	})
	pending_request_kind[request_id] = "room-create"

func _join_room() -> void:
	if not bool(network_bridge.get("is_socket_connected")):
		network_status.text = "Connect to the server first."
		return
	var code := room_code_field.text.strip_edges().to_upper()
	if code.length() != 6:
		network_status.text = "Enter a six-character room code."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "room:join", {"code": code, "displayName": "Player"})
	pending_request_kind[request_id] = "room-join"

func _on_server_ack(request_id: int, result: Variant) -> void:
	var request_kind := str(pending_request_kind.get(request_id, "room"))
	pending_request_kind.erase(request_id)
	if result is Array and result.size() > 0 and result[0] is Dictionary:
		var response: Dictionary = result[0]
		if request_kind == "ai-chat":
			if response.get("ok", false):
				var answer := str(response.get("content", ""))
				chat_history.append({"role": "assistant", "content": answer})
				var provider_name := str(response.get("provider", "configured provider")).to_upper()
				var model_name := str(response.get("model", ""))
				chat_output.text = answer + String.chr(10) + String.chr(10) + "AURIX • " + provider_name + ((" / " + model_name) if not model_name.is_empty() else "")
			else:
				chat_output.text = str(response.get("error", "AI chat could not complete this request."))
			return
		if request_kind == "ai-create":
			if response.get("ok", false):
				var draft: Dictionary = response.get("draft", {})
				last_ai_draft_id = str(draft.get("id", ""))
				last_ai_draft_kind = str(draft.get("kind", ""))
				_show_aurix_preview(draft.get("draft", {}))
				var summary := str(draft.get("summary", "AURIX created a room draft."))
				chat_output.text = summary
				ai_creation_status.text = "DRAFT READY • %s • %s RANK • PENDING YOUR APPROVAL" % [str(draft.get("draft", {}).get("kind", "creation")).to_upper(), str(response.get("rank", "Spark")).to_upper()]
				var draft_data: Dictionary = draft.get("draft", {})
				var workspace_change: Dictionary = draft_data.get("workspaceChange", {})
				if not workspace_change.is_empty():
					var workspace_files: Array = workspace_change.get("files", [])
					var workspace_preview := ""
					for workspace_file in workspace_files:
						if workspace_file is Dictionary:
							workspace_preview += "# FILE: " + str(workspace_file.get("path", "")) + String.chr(10)
							workspace_preview += str(workspace_file.get("content", "")) + String.chr(10) + String.chr(10)
					code_editor.text = workspace_preview
					code_editor.visible = true
					prompt_editor.visible = false
					code_toggle_button.text = "BACK TO CHAT"
					chat_send_button.text = "SEND CODE FOR REVIEW"
				else:
					var code_value := str(draft_data.get("code", ""))
					if not code_value.is_empty():
						code_editor.text = code_value
						code_editor.visible = true
						prompt_editor.visible = false
						code_toggle_button.text = "BACK TO CHAT"
						chat_send_button.text = "SEND CODE FOR REVIEW"
			else:
				ai_creation_status.text = str(response.get("error", "AURIX could not create this draft."))
				chat_output.text = ai_creation_status.text
			return
		if request_kind == "aurix-draft-history":
			if response.get("ok", false):
				var versions: Array = response.get("versions", [])
				aurix_draft_history_list.clear()
				aurix_draft_history_ids.clear()
				aurix_draft_history_kinds.clear()
				aurix_draft_history_data.clear()
				aurix_draft_history_keys.clear()
				aurix_draft_history_versions.clear()
				aurix_draft_history_pull_request_numbers.clear()
				aurix_draft_history_pull_request_draft_ids.clear()
				aurix_compare_previous_id = ""
				for version in versions:
					if version is Dictionary:
						var draft_data: Dictionary = version.get("draft", {}).duplicate(true)
						var title := str(draft_data.get("title", "Untitled draft"))
						var version_number := int(version.get("version", 1))
						var status := str(version.get("status", "pending")).to_upper()
						aurix_draft_history_ids.append(str(version.get("id", "")))
						aurix_draft_history_kinds.append(str(version.get("kind", "")))
						aurix_draft_history_data.append(draft_data.duplicate(true))
						aurix_draft_history_keys.append(str(version.get("draftKey", "")))
						aurix_draft_history_versions.append(version_number)
						aurix_draft_history_pull_request_numbers.append(int(version.get("githubPullRequestNumber", 0)))
						aurix_draft_history_pull_request_draft_ids.append(str(version.get("githubPullRequestDraftId", "")))
						aurix_draft_history_list.add_item("V%d • %s • %s" % [version_number, title, status])
				ai_creation_status.text = "SAVED DRAFT HISTORY • %d VERSIONS" % versions.size()
			else:
				ai_creation_status.text = str(response.get("error", "Could not load saved draft history."))
			return
		if request_kind == "ai-approve":
			if response.get("ok", false):
				ai_creation_status.text = "APPROVED • SAVED TO THIS ROOM'S DRAFT BOARD. It does not alter the live match."
			else:
				ai_creation_status.text = str(response.get("error", "Could not approve this draft."))
			return
		if request_kind == "ai-workspace-publish":
			if response.get("ok", false):
				var pull_request: Dictionary = response.get("pullRequest", {})
				var previous_pull_request_number := last_ai_pull_request_number
				last_ai_pull_request_number = int(pull_request.get("number", 0))
				if previous_pull_request_number == 0:
					last_ai_pull_request_draft_id = last_ai_draft_id
					aurix_ci_auto_repair_attempts = 0
				ai_creation_status.text = "GITHUB DRAFT PR #%d UPDATED • REVIEW AND CI REQUIRED • NOT MERGED" % last_ai_pull_request_number
				chat_output.text = str(pull_request.get("url", "AURIX workspace pull request updated."))
				_start_aurix_ci_polling()
			else:
				ai_creation_status.text = str(response.get("error", "Could not create the GitHub pull request."))
			return
		if request_kind == "ai-workspace-checks":
			aurix_ci_check_pending = false
			if response.get("ok", false):
				var check_result: Dictionary = response.get("checks", {})
				var check_lines: Array[String] = []
				for check in check_result.get("checks", []):
					if check is Dictionary:
						check_lines.append(str(check.get("name", "Check")) + ": " + str(check.get("conclusion", check.get("status", "unknown"))) + (("\n" + str(check.get("summary", ""))) if not str(check.get("summary", "")).is_empty() else ""))
				var ci_status := str(check_result.get("status", "unknown"))
				chat_output.text = "GITHUB CI • " + ci_status.to_upper() + "\n" + "\n".join(check_lines)
				if ci_status == "success":
					if aurix_ci_poll_timer:
						aurix_ci_poll_timer.stop()
					ai_creation_status.text = "CI PASSED • READY FOR HUMAN REVIEW"
				elif ci_status == "failure":
					if aurix_ci_poll_timer:
						aurix_ci_poll_timer.stop()
					if aurix_ci_auto_repair_enabled and aurix_ci_auto_repair_attempts < 2:
						ai_creation_status.text = "CI FAILED • AURIX IS PREPARING FIX %d/2…" % (aurix_ci_auto_repair_attempts + 1)
						_request_aurix_ci_repair(true)
					else:
						ai_creation_status.text = "CI FAILED • AURIX CAN PREPARE A REVISION"
				else:
					ai_creation_status.text = "GITHUB CI " + ci_status.to_upper() + " • AUTO-CHECKING EVERY 10 SECONDS"
			else:
				if aurix_ci_poll_timer:
					aurix_ci_poll_timer.stop()
				ai_creation_status.text = str(response.get("error", "Could not read GitHub CI status."))
			return
		if request_kind == "aurix-memory-save":
			if response.get("ok", false):
				var entry: Dictionary = response.get("entry", {})
				ai_creation_status.text = "ROOM MEMORY SAVED • %s" % str(entry.get("category", "decision")).to_upper()
				prompt_editor.clear()
			else:
				ai_creation_status.text = str(response.get("error", "Could not save room memory."))
			return
		if request_kind == "aurix-memory-load":
			if response.get("ok", false):
				var entries: Array = response.get("entries", [])
				aurix_memory_list.clear()
				aurix_memory_ids.clear()
				for entry in entries:
					if entry is Dictionary:
						aurix_memory_ids.append(str(entry.get("id", "")))
						aurix_memory_list.add_item("[%s] %s" % [str(entry.get("category", "note")).to_upper(), str(entry.get("content", ""))])
				ai_creation_status.text = "ROOM MEMORY • %d/30 NOTES" % entries.size()
			else:
				ai_creation_status.text = str(response.get("error", "Could not load room memory."))
			return
		if request_kind == "aurix-memory-delete":
			if response.get("ok", false) and response.get("deleted", false):
				ai_creation_status.text = "ROOM MEMORY NOTE DELETED."
				_load_aurix_memory()
			else:
				ai_creation_status.text = str(response.get("error", "Select a saved note to delete."))
			return
		if request_kind == "aurix-care":
			aurix_auto_care_enabled = bool(response.get("enabled", false))
			aurix_care_status.text = str(response.get("message", response.get("error", "Could not update Match Care.")))
			return
		if request_kind == "aurix-schedule":
			aurix_care_status.text = "MESSAGE SCHEDULED — AURIX WILL RECEIVE IT IN %d SECONDS." % int(response.get("delaySeconds", 0)) if response.get("ok", false) else str(response.get("error", "Could not schedule message."))
			if response.get("ok", false):
				aurix_schedule_message.clear()
				_update_aurix_schedule_list(response.get("messages", []))
			return
		if request_kind == "aurix-schedule-list" or request_kind == "aurix-schedule-cancel":
			if response.get("ok", false):
				_update_aurix_schedule_list(response.get("messages", []))
			else:
				aurix_care_status.text = str(response.get("error", "Could not update scheduled messages."))
			return
		if request_kind == "tournament-join":
			tournament_details.text = "JOINED EVENT — %d participants." % int(response.get("participantCount", 0)) if response.get("ok", false) else str(response.get("error", "Could not join."))
			return
		if request_kind == "matchmaking-claim":
			if response.get("waiting", false):
				network_status.text = "CONNECTED TO MATCH REGION — WAITING FOR PLAYERS…"
			elif response.get("matched", false):
				var claimed_room: Dictionary = response.get("room", {})
				room_code = str(claimed_room.get("code", ""))
				room_code_field.text = room_code
				pending_match_ticket_id = ""
				network_status.text = "GLOBAL MATCH READY — ROOM %s" % room_code
			else:
				pending_match_ticket_id = ""
				network_status.text = str(response.get("error", "Could not claim the match ticket."))
			return
		if request_kind == "matchmaking-join":
			if response.get("assigned", false):
				network_status.text = "GLOBAL MATCH ASSIGNED — CONNECTING…"
			elif response.get("queued", false):
				network_status.text = "QUEUED IN %s — %d/%d PLAYERS" % [str(response.get("region", "")), int(response.get("queueSize", 0)), int(response.get("targetSize", 0))]
			elif response.get("matched", false):
				var matched_room: Dictionary = response.get("room", {})
				room_code = str(matched_room.get("code", ""))
				room_code_field.text = room_code
				network_status.text = "MATCH FOUND — ROOM %s. HOST CAN START." % room_code
			else:
				network_status.text = str(response.get("error", "Matchmaking request failed."))
			return
		if request_kind == "tournament-submit":
			tournament_details.text = "SUBMISSION FROZEN — " + str(response.get("contentHash", "")) if response.get("ok", false) else str(response.get("error", "Submission rejected."))
			return
		if response.get("ok", false):
			var room: Dictionary = response.get("room", {})
			room_code = str(room.get("code", ""))
			room_code_field.text = room_code
			network_status.text = "ROOM READY — share code %s" % room_code
		else:
			network_status.text = str(response.get("error", "Server rejected the request."))
	else:
		if request_kind.begins_with("tournament"):
			tournament_details.text = "Server returned an unreadable tournament response."
		elif network_status:
			network_status.text = "Server returned an unreadable response."

func _on_server_event(event_name: String, payload: Variant) -> void:
	if event_name == "session:welcome" and payload is Dictionary:
		local_player_id = str(payload.get("playerId", ""))
		connected_server_instance_id = str(payload.get("serverInstanceId", ""))
		if payload.get("profile") is Dictionary:
			_update_profile_label(payload.get("profile"))
	elif event_name == "profile:update" and payload is Dictionary:
		_update_profile_label(payload)
	elif event_name == "ai:draft:created" and payload is Dictionary:
		if ai_creation_status:
			ai_creation_status.text = "A ROOM MEMBER CREATED A NEW AURIX DRAFT."
	elif event_name == "ai:draft:approved" and payload is Dictionary:
		if ai_creation_status:
			ai_creation_status.text = "ROOM DRAFT APPROVED AND SAVED TO THE ROOM BOARD."
	elif event_name == "room:state" and payload is Dictionary:
		var room_status := str(payload.get("status", ""))
		var players: Array = payload.get("players", [])
		for player_state in players:
			if player_state is Dictionary:
				var id := str(player_state.get("id", ""))
				var health := int(player_state.get("health", 100))
				if id == local_player_id:
					local_health = health
				else:
					remote_player_health[id] = health
					_upsert_remote_player(id, float(player_state.get("positionX", 0.0)), float(player_state.get("positionZ", 0.0)))
		_update_spectator_mode()
		if network_status:
			network_status.text = "ROOM %s • %s • %d PLAYERS" % [str(payload.get("code", "")), room_status.to_upper(), players.size()]
	elif event_name == "match:resume" and payload is Dictionary:
		var resumed: Dictionary = payload.get("room", {})
		room_code = str(resumed.get("code", ""))
		room_code_field.text = room_code
		match_live = str(resumed.get("status", "")) == "active"
		local_training_mode = not match_live
		if network_status:
			network_status.text = "RECONNECTED — MATCH RESTORED" if match_live else "RECONNECTED — ROOM RESTORED"
	elif event_name == "game:invite" and payload is Dictionary:
		room_code = str(payload.get("roomCode", ""))
		room_code_field.text = room_code
		var invite_server_url := str(payload.get("serverUrl", ""))
		if not invite_server_url.is_empty():
			server_url_field.text = invite_server_url
		if network_status:
			network_status.text = "FRIEND INVITED YOU — ROOM %s. OPEN FRIENDS TO ACCEPT." % room_code
		_refresh_friends()
	elif event_name == "friends:presence":
		if social_status_label:
			social_status_label.text = "Friend presence updated. Refresh friends to see the list."
	elif event_name == "friend:request" and payload is Dictionary:
		if social_status_label:
			social_status_label.text = "NEW FRIEND REQUEST FROM " + str(payload.get("player", {}).get("username", "A player"))
		_refresh_friends()
	elif event_name == "matchmaking:assigned" and payload is Dictionary:
		pending_match_ticket_id = str(payload.get("ticketId", ""))
		var host_url := str(payload.get("hostServerUrl", ""))
		var host_instance_id := str(payload.get("hostInstanceId", ""))
		if host_url.is_empty():
			pending_match_ticket_id = ""
			network_status.text = "MATCH REGION DID NOT PROVIDE A PUBLIC ADDRESS."
		elif host_url.trim_suffix("/") != connected_server_url or host_instance_id != connected_server_instance_id:
			server_url_field.text = host_url
			var redirect_error: int = network_bridge.call("connect_to_server", host_url, access_token)
			if redirect_error != OK:
				pending_match_ticket_id = ""
				network_status.text = "Could not connect to the assigned region (%s)." % redirect_error
		else:
			_claim_global_match_ticket()
	elif event_name == "matchmaking:queued" and payload is Dictionary:
		if network_status:
			network_status.text = "SEARCHING %s — %d/%d PLAYERS" % [str(payload.get("region", "")), int(payload.get("queueSize", 0)), int(payload.get("targetSize", 0))]
	elif event_name == "matchmaking:found" and payload is Dictionary:
		pending_match_ticket_id = ""
		var matched_room: Dictionary = payload.get("room", {})
		room_code = str(matched_room.get("code", ""))
		room_code_field.text = room_code
		if network_status:
			network_status.text = "PUBLIC MATCH FOUND — ROOM %s. HOST STARTS." % room_code
	elif event_name == "matchmaking:cancelled":
		pending_match_ticket_id = ""
		if network_status:
			network_status.text = "MATCHMAKING CANCELLED"
	elif event_name == "match:countdown":
		if network_status:
			network_status.text = "MATCH STARTING…"
	elif event_name == "match:started":
		match_live = true
		startup_overlay_mode = false
		local_training_mode = false
		local_health = 100
		if player:
			player.call("set_spectator_target", null)
		if spectator_status:
			spectator_status.visible = false
		if match_results_panel:
			match_results_panel.visible = false
		if network_status:
			network_status.text = "MATCH LIVE — gameplay continues"
	elif event_name == "match:spawn" and payload is Dictionary:
		player.global_position = Vector3(float(payload.get("x", 0.0)), 0.2, float(payload.get("z", 0.0)))
	elif event_name == "match:finished" and payload is Dictionary:
		match_live = false
		local_training_mode = true
		if player:
			player.call("set_spectator_target", null)
		if spectator_status:
			spectator_status.visible = false
		var standings: Array = payload.get("standings", [])
		var result_lines: Array[String] = []
		var my_place := 0
		for entry in standings:
			if not entry is Dictionary:
				continue
			var place := int(entry.get("place", result_lines.size() + 1))
			var display_name := str(entry.get("displayName", "Player"))
			var score := int(entry.get("score", 0))
			var coins := int(entry.get("hCoins", 0))
			result_lines.append("%d. %s  •  SCORE %d  •  H-COINS %d" % [place, display_name, score, coins])
			if str(entry.get("playerId", "")) == local_player_id:
				my_place = place
		if result_lines.is_empty():
			result_lines.append("No final standings were returned.")
		var reason := str(payload.get("reason", "completed")).replace("-", " ").to_upper()
		var personal_summary := "YOUR PLACEMENT: #%d" % my_place if my_place > 0 else "YOUR PLACEMENT: unavailable"
		match_results_label.text = "%s\n%s\n\n%s" % [reason, personal_summary, "\n".join(result_lines.slice(0, 12))]
		match_results_panel.visible = true
		if network_status:
			network_status.text = "MATCH FINISHED — RESULTS READY"
	elif event_name == "player:moved" and payload is Dictionary:
		var id := str(payload.get("playerId", ""))
		if id != local_player_id:
			_upsert_remote_player(id, float(payload.get("x", 0.0)), float(payload.get("z", 0.0)))
	elif event_name == "zone:state" and payload is Dictionary:
		safe_radius = float(payload.get("radius", safe_radius))
	elif event_name == "zone:damage" and payload is Dictionary:
		if local_player_id in payload.get("playerIds", []):
			local_health = max(0, local_health - int(payload.get("damage", 0)))
	elif event_name == "aurix:care:damage" and payload is Dictionary:
		aurix_care_status.text = "DAMAGE DETECTED • HEALTH %d/100%s" % [int(payload.get("health", 0)), " • AUTO CARE ON" if bool(payload.get("autoCareEnabled", false)) else ""]
	elif event_name == "aurix:care:started" and payload is Dictionary:
		aurix_care_status.text = "AURIX DETECTED DAMAGE AND STARTED RECOVERY. GAMEPLAY CONTINUES."
	elif event_name == "aurix:schedule:updated" and payload is Dictionary:
		_update_aurix_schedule_list(payload.get("messages", []))
	elif event_name == "aurix:scheduled:sent" and payload is Dictionary:
		chat_output.text = "SCHEDULED MESSAGE SENT TO AURIX: " + str(payload.get("message", ""))
	elif event_name == "aurix:scheduled:result" and payload is Dictionary:
		chat_output.text = str(payload.get("content", "AURIX could not complete the scheduled message."))
	elif event_name == "ai:task:progress" and payload is Dictionary:
		if str(payload.get("playerId", "")) == local_player_id and network_status:
			network_status.text = "AI %s • %d%% • GAME CONTINUES" % [str(payload.get("kind", "")).to_upper(), int(payload.get("progress", 0))]
	elif event_name == "ai:task:completed" and payload is Dictionary:
		if str(payload.get("playerId", "")) == local_player_id and network_status:
			network_status.text = "AI %s COMPLETE — KEEP PLAYING" % str(payload.get("kind", "")).to_upper()
	elif event_name == "game:error":
		if network_status:
			network_status.text = str(payload.get("message", "Game server error.")) if payload is Dictionary else "Game server error."

func _update_spectator_mode() -> void:
	if not match_live or local_health > 0:
		spectator_target_id = ""
		if spectator_status:
			spectator_status.visible = false
		if spectator_cycle_button:
			spectator_cycle_button.visible = false
		if player:
			player.call("set_spectator_target", null)
		return
	var alive_ids: Array[String] = []
	for candidate_id in remote_player_health.keys():
		var id := str(candidate_id)
		if int(remote_player_health[candidate_id]) > 0 and remote_players.has(id):
			alive_ids.append(id)
	alive_ids.sort()
	if not alive_ids.has(spectator_target_id):
		spectator_target_id = alive_ids[0] if not alive_ids.is_empty() else ""
	if not spectator_target_id.is_empty():
		if player:
			player.call("set_spectator_target", remote_players[spectator_target_id])
		if spectator_status:
			spectator_status.text = "SPECTATING • " + spectator_target_id.left(12).to_upper()
	else:
		if player:
			player.call("set_spectator_target", null)
		if spectator_status:
			spectator_status.text = "ELIMINATED • WAITING FOR MATCH RESULTS"
	if spectator_status:
		spectator_status.visible = true
	if spectator_cycle_button:
		spectator_cycle_button.visible = alive_ids.size() > 1
		spectator_cycle_button.disabled = alive_ids.size() < 2

func _cycle_spectator_target() -> void:
	var alive_ids: Array[String] = []
	for candidate_id in remote_player_health.keys():
		var id := str(candidate_id)
		if int(remote_player_health[candidate_id]) > 0 and remote_players.has(id):
			alive_ids.append(id)
	alive_ids.sort()
	if alive_ids.size() < 2:
		_update_spectator_mode()
		return
	var current_index := alive_ids.find(spectator_target_id)
	spectator_target_id = alive_ids[(current_index + 1) % alive_ids.size()]
	_update_spectator_mode()

func _hide_match_results() -> void:
	if match_results_panel:
		match_results_panel.visible = false

func _upsert_remote_player(player_id: String, x: float, z: float) -> void:
	if player_id.is_empty():
		return
	var avatar: StaticBody3D = remote_players.get(player_id)
	if not avatar:
		avatar = StaticBody3D.new()
		avatar.add_to_group("remote_players")
		avatar.set_meta("player_id", player_id)
		var mesh_node := MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius = 0.45
		mesh.height = 1.8
		mesh_node.mesh = mesh
		mesh_node.position.y = 0.9
		var material := StandardMaterial3D.new()
		material.albedo_color = Color(0.95, 0.45, 0.18)
		mesh_node.material_override = material
		avatar.add_child(mesh_node)
		var collision := CollisionShape3D.new()
		var capsule := CapsuleShape3D.new()
		capsule.radius = 0.48
		capsule.height = 1.9
		collision.shape = capsule
		collision.position.y = 0.9
		avatar.add_child(collision)
		add_child(avatar)
		remote_players[player_id] = avatar
	avatar.position = Vector3(x, 0.0, z)

func _update_status() -> void:
	if status_label:
		status_label.text = "TARGETS %d  |  PULSES %d  |  SAFE ZONE %.0fm  |  TIME %03d:%02d%s" % [training_targets_remaining, energy_bursts, safe_radius, int(match_time) / 60, int(match_time) % 60, "  •  PRACTICE OVER" if local_match_finished and local_training_mode else ""]
	if health_bar:
		health_bar.value = local_health
		var fill_color := Color("#42E6A4") if local_health > 60 else Color("#E9BD62") if local_health > 30 else Color("#F06B78")
		var fill_style := StyleBoxFlat.new()
		fill_style.bg_color = fill_color
		fill_style.set_corner_radius_all(6)
		health_bar.add_theme_stylebox_override("fill", fill_style)
	if safe_zone_alert:
		var outside_zone := local_training_mode and player != null and Vector2(player.global_position.x, player.global_position.z).length() > safe_radius
		safe_zone_alert.visible = outside_zone and not local_match_finished
		if local_match_finished and local_training_mode:
			safe_zone_alert.text = "PRACTICE COMPLETE"
			safe_zone_alert.visible = true
		else:
			safe_zone_alert.text = "RETURN TO THE SAFE ZONE"


func _refresh_tournaments() -> void:
	tournament_list.visible = true
	leaderboard_list.visible = false
	var base_url := server_url_field.text.strip_edges().trim_suffix("/")
	if base_url.is_empty():
		tournament_details.text = "Enter your realtime server URL first."
		return
	var result := tournament_request.request(base_url + "/tournaments")
	if result != OK:
		tournament_details.text = "Could not request tournament list."

func _on_tournaments_loaded(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != HTTPRequest.RESULT_SUCCESS or response_code != 200:
		tournament_details.text = "Tournament service is unavailable. Connect to the game server and refresh."
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		tournament_details.text = "Tournament response could not be read."
		return
	if parsed.has("leaders"):
		tournament_list.visible = false
		leaderboard_list.visible = true
		leaderboard_list.clear()
		var leaders: Array = parsed.get("leaders", [])
		for leader in leaders:
			if leader is Dictionary:
				leaderboard_list.add_item("%s  •  %s  •  %d RP  •  %d Hackacoins" % [str(leader.get("rankTier", "Bronze")), str(leader.get("displayName", "Player")), int(leader.get("rankPoints", 0)), int(leader.get("hCoins", 0))])
		tournament_details.text = "GLOBAL RANKINGS — %d player(s)" % leaders.size()
		return
	if parsed.has("id"):
		var line_break := String.chr(10)
		tournament_details.text = "%s%s%s%sStatus: %s%sEntries: %d%sSubmissions: %d" % [
			str(parsed.get("title", "Tournament")),
			line_break,
			line_break,
			str(parsed.get("brief", "")),
			str(parsed.get("status", "scheduled")).to_upper(),
			line_break,
			int(parsed.get("participantCount", 0)),
			line_break,
			int(parsed.get("submissionCount", 0))
		]
		return
	var events: Array = parsed.get("tournaments", [])
	tournament_list.clear()
	tournament_ids.clear()
	for event in events:
		if event is Dictionary:
			var event_id := str(event.get("id", ""))
			var title := str(event.get("title", "Creator Challenge"))
			var status := str(event.get("status", "scheduled")).to_upper()
			tournament_list.add_item("%s  •  %s" % [title, status])
			tournament_ids.append(event_id)
	tournament_details.text = "%d event(s) found. Select one to read its challenge." % events.size()

func _on_tournament_selected(index: int) -> void:
	if index < 0 or index >= tournament_ids.size():
		return
	selected_tournament_id = tournament_ids[index]
	var base_url := server_url_field.text.strip_edges().trim_suffix("/")
	var result := tournament_request.request(base_url + "/tournaments/" + selected_tournament_id)
	if result != OK:
		tournament_details.text = "Could not load challenge details."

func _join_selected_tournament() -> void:
	if selected_tournament_id.is_empty() or not bool(network_bridge.get("is_socket_connected")):
		tournament_details.text = "Connect to the game server and select an event first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "tournament:join", {
		"tournamentId": selected_tournament_id,
		"displayName": "Player",
		"teamId": tournament_team_id_field.text.strip_edges()
	})
	pending_request_kind[request_id] = "tournament-join"

func _submit_tournament_draft() -> void:
	if selected_tournament_id.is_empty() or not bool(network_bridge.get("is_socket_connected")):
		tournament_details.text = "Join a live event before submitting."
		return
	var draft := code_editor.text.strip_edges() if code_editor.visible else prompt_editor.text.strip_edges()
	if draft.is_empty():
		tournament_details.text = "Write your challenge draft in the one AI chat first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "tournament:submit", {
		"tournamentId": selected_tournament_id,
		"content": {"draft": draft, "source": "unified-chat"}
	})
	pending_request_kind[request_id] = "tournament-submit"


func _create_ai_draft() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var prompt_text := prompt_editor.text.strip_edges()
	if prompt_text.is_empty():
		ai_creation_status.text = "Describe what you want AURIX to create."
		return
	var kind := str(creation_kind_select.get_item_metadata(creation_kind_select.selected))
	var request_id: int = network_bridge.call("emit_with_ack", "ai:create", {"kind": kind, "prompt": prompt_text})
	if request_id < 0:
		ai_creation_status.text = "Could not send the request. Check your connection."
		return
	pending_request_kind[request_id] = "ai-create"
	ai_creation_status.text = "AURIX IS CREATING A ROOM-ONLY DRAFT. Your match continues."

func _show_aurix_preview(draft_data: Dictionary) -> void:
	if aurix_preview and aurix_preview.has_method("set_draft"):
		aurix_preview.call("set_draft", draft_data)

func _on_aurix_history_selected(index: int) -> void:
	if index >= 0 and index < aurix_draft_history_data.size():
		last_ai_draft_id = aurix_draft_history_ids[index]
		last_ai_draft_kind = aurix_draft_history_kinds[index]
		var selected_pull_request_number := aurix_draft_history_pull_request_numbers[index]
		if selected_pull_request_number != last_ai_pull_request_number:
			aurix_ci_auto_repair_attempts = 0
		last_ai_pull_request_number = selected_pull_request_number
		last_ai_pull_request_draft_id = aurix_draft_history_pull_request_draft_ids[index]
		_show_aurix_preview(aurix_draft_history_data[index])
		aurix_compare_preview.visible = false
		aurix_compare_status.text = "Selected V%d. Compare it with its previous saved version when ready." % aurix_draft_history_versions[index]
		chat_output.text = "PREVIEWING SAVED VERSION — this is a safe 2D concept preview, not a live match change."

func _find_previous_aurix_history_index(index: int) -> int:
	if index < 0 or index >= aurix_draft_history_ids.size():
		return -1
	var selected_version := aurix_draft_history_versions[index]
	var selected_key := aurix_draft_history_keys[index]
	var best_index := -1
	var best_version := -1
	for candidate in range(aurix_draft_history_ids.size()):
		if aurix_draft_history_keys[candidate] == selected_key and aurix_draft_history_versions[candidate] < selected_version and aurix_draft_history_versions[candidate] > best_version:
			best_index = candidate
			best_version = aurix_draft_history_versions[candidate]
	return best_index

func _compare_selected_aurix_draft() -> void:
	var selected := aurix_draft_history_list.get_selected_items()
	if selected.is_empty():
		aurix_compare_status.text = "Select a saved version first."
		return
	var current_index: int = selected[0]
	var previous_index := _find_previous_aurix_history_index(current_index)
	if previous_index < 0:
		aurix_compare_status.text = "No earlier version exists for this draft."
		aurix_compare_preview.visible = false
		aurix_compare_previous_id = ""
		return
	var current_data: Dictionary = aurix_draft_history_data[current_index]
	var previous_data: Dictionary = aurix_draft_history_data[previous_index]
	aurix_compare_preview.call("set_draft", previous_data)
	aurix_compare_preview.visible = true
	aurix_compare_previous_id = aurix_draft_history_ids[previous_index]
	var changed: Array[String] = []
	var all_keys: Dictionary = {}
	for key in current_data.keys():
		all_keys[key] = true
	for key in previous_data.keys():
		all_keys[key] = true
	for key in all_keys.keys():
		if current_data.get(key) != previous_data.get(key):
			changed.append(str(key))
	changed.sort()
	var changes_text := ", ".join(changed) if not changed.is_empty() else "No field-level differences detected"
	aurix_compare_status.text = "CURRENT: V%d  |  PREVIOUS: V%d\nChanged fields: %s\nTop preview = selected version. Lower preview = previous version. Both are read-only." % [aurix_draft_history_versions[current_index], aurix_draft_history_versions[previous_index], changes_text]

func _restore_previous_aurix_draft() -> void:
	if aurix_compare_previous_id.is_empty():
		_compare_selected_aurix_draft()
	if aurix_compare_previous_id.is_empty():
		return
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "ai:draft:restore", {"draftId": aurix_compare_previous_id})
	if request_id < 0:
		ai_creation_status.text = "Could not restore the previous version."
		return
	pending_request_kind[request_id] = "ai-create"
	ai_creation_status.text = "UNDO REQUESTED — RESTORING THE PREVIOUS VERSION AS A NEW PENDING COPY. ORIGINAL HISTORY IS PRESERVED."

func _load_aurix_draft_history() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "ai:draft:history", {})
	if request_id < 0:
		ai_creation_status.text = "Could not load draft history. Check your connection."
		return
	pending_request_kind[request_id] = "aurix-draft-history"
	ai_creation_status.text = "LOADING SAVED AURIX DRAFT HISTORY…"

func _restore_selected_aurix_draft() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var selected := aurix_draft_history_list.get_selected_items()
	if selected.is_empty() or selected[0] >= aurix_draft_history_ids.size():
		ai_creation_status.text = "Select a saved version to restore first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "ai:draft:restore", {
		"draftId": aurix_draft_history_ids[selected[0]]
	})
	if request_id < 0:
		ai_creation_status.text = "Could not restore the saved version."
		return
	pending_request_kind[request_id] = "ai-create"
	ai_creation_status.text = "RESTORING A NEW COPY TO THIS ROOM. THE SAVED VERSION IS PRESERVED."

func _revise_selected_aurix_draft() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var selected := aurix_draft_history_list.get_selected_items()
	if selected.is_empty() or selected[0] >= aurix_draft_history_ids.size():
		ai_creation_status.text = "Select a saved version to revise first."
		return
	var prompt_text := prompt_editor.text.strip_edges()
	if prompt_text.is_empty():
		ai_creation_status.text = "Describe the changes you want AURIX to make."
		return
	var selected_index: int = selected[0]
	var revision_id := aurix_draft_history_ids[selected_index]
	var kind := aurix_draft_history_kinds[selected_index]
	for index in range(creation_kind_select.item_count):
		if str(creation_kind_select.get_item_metadata(index)) == kind:
			creation_kind_select.select(index)
			break
	var request_id: int = network_bridge.call("emit_with_ack", "ai:create", {
		"kind": kind,
		"prompt": prompt_text,
		"revisionOf": revision_id
	})
	if request_id < 0:
		ai_creation_status.text = "Could not send the revision request."
		return
	pending_request_kind[request_id] = "ai-create"
	ai_creation_status.text = "AURIX IS CREATING A NEW VERSION. YOUR PREVIOUS VERSION IS PRESERVED."

func _save_aurix_memory() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var note := prompt_editor.text.strip_edges()
	if note.is_empty():
		ai_creation_status.text = "Type a short note in the AURIX chat first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:memory:add", {"category": "decision", "content": note})
	if request_id < 0:
		ai_creation_status.text = "Could not save the note. Check your connection."
		return
	pending_request_kind[request_id] = "aurix-memory-save"
	ai_creation_status.text = "SAVING PRIVATE ROOM MEMORY…"

func _delete_selected_aurix_memory() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var selected := aurix_memory_list.get_selected_items()
	if selected.is_empty() or selected[0] >= aurix_memory_ids.size():
		ai_creation_status.text = "Select a saved room note first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:memory:delete", {"entryId": aurix_memory_ids[selected[0]]})
	if request_id < 0:
		ai_creation_status.text = "Could not delete the note. Check your connection."
		return
	pending_request_kind[request_id] = "aurix-memory-delete"
	ai_creation_status.text = "DELETING ROOM MEMORY NOTE…"

func _load_aurix_memory() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Connect to the HACKATHON server first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:memory:list", {})
	if request_id < 0:
		ai_creation_status.text = "Could not load room memory. Check your connection."
		return
	pending_request_kind[request_id] = "aurix-memory-load"
	ai_creation_status.text = "LOADING PRIVATE ROOM MEMORY…"

func _start_new_aurix_code_task() -> void:
	if aurix_ci_poll_timer:
		aurix_ci_poll_timer.stop()
	aurix_ci_check_pending = false
	aurix_ci_poll_attempts = 0
	aurix_ci_auto_repair_attempts = 0
	last_ai_draft_id = ""
	last_ai_draft_kind = ""
	last_ai_pull_request_number = 0
	last_ai_pull_request_draft_id = ""
	if code_editor:
		code_editor.visible = false
	if prompt_editor:
		prompt_editor.visible = true
	if code_toggle_button:
		code_toggle_button.text = "OPEN CODE EDITOR"
	if chat_send_button:
		chat_send_button.text = "SEND PROMPT"
	ai_creation_status.text = "NEW CODE TASK READY • the next Code prompt will create a separate workspace feature."


func _start_aurix_ci_polling() -> void:
	if not aurix_ci_poll_timer or last_ai_pull_request_number <= 0 or last_ai_draft_id.is_empty():
		return
	aurix_ci_poll_attempts = 0
	aurix_ci_check_pending = false
	aurix_ci_poll_timer.start()
	_on_aurix_ci_poll_timeout()


func _on_aurix_ci_poll_timeout() -> void:
	if last_ai_pull_request_number <= 0 or last_ai_draft_id.is_empty():
		if aurix_ci_poll_timer:
			aurix_ci_poll_timer.stop()
		return
	if aurix_ci_poll_attempts >= AURIX_CI_POLL_MAX_ATTEMPTS:
		if aurix_ci_poll_timer:
			aurix_ci_poll_timer.stop()
		ai_creation_status.text = "CI AUTO-CHECK PAUSED • use CHECK GITHUB CI to refresh."
		return
	aurix_ci_poll_attempts += 1
	_check_aurix_workspace_ci()


func _check_aurix_workspace_ci() -> void:
	if last_ai_pull_request_number <= 0 or last_ai_draft_id.is_empty():
		ai_creation_status.text = "Publish an approved workspace draft to GitHub first."
		return
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Reconnect to the game server before checking GitHub CI."
		return
	if aurix_ci_check_pending and Time.get_ticks_msec() - aurix_ci_check_requested_at_ms < 20_000:
		return
	aurix_ci_check_pending = false
	var request_id: int = network_bridge.call("emit_with_ack", "ai:workspace:checks", {
		"draftId": last_ai_draft_id,
		"pullRequestNumber": last_ai_pull_request_number
	})
	if request_id < 0:
		ai_creation_status.text = "Could not request GitHub CI status."
		return
	pending_request_kind[request_id] = "ai-workspace-checks"
	aurix_ci_check_pending = true
	aurix_ci_check_requested_at_ms = Time.get_ticks_msec()
	if aurix_ci_poll_timer and aurix_ci_poll_timer.is_stopped():
		aurix_ci_poll_attempts = 0
		aurix_ci_poll_timer.start()
	ai_creation_status.text = "CHECKING GITHUB CI…"


func _request_aurix_ci_repair(auto_triggered: bool = false) -> void:
	if auto_triggered:
		if aurix_ci_auto_repair_attempts >= 2:
			ai_creation_status.text = "AUTOMATIC REPAIR LIMIT REACHED • review the diagnostics and request a manual fix."
			return
		aurix_ci_auto_repair_attempts += 1
	if last_ai_pull_request_number <= 0 or last_ai_draft_id.is_empty():
		ai_creation_status.text = "Create a workspace pull request before asking AURIX to repair CI."
		return
	if code_editor:
		code_editor.visible = false
	if prompt_editor:
		prompt_editor.visible = true
	if code_toggle_button:
		code_toggle_button.text = "OPEN CODE EDITOR"
	if chat_send_button:
		chat_send_button.text = "SEND PROMPT"
	if specialist_select:
		specialist_select.select(1)
	prompt_editor.text = "Fix the CI failures from my latest AURIX workspace pull request."
	var pending_before := pending_request_kind.size()
	_send_ai_prompt()
	if auto_triggered and pending_request_kind.size() > pending_before:
		ai_creation_status.text = "AUTO-PREPARING CI REPAIR %d/2 • approval is still required." % aurix_ci_auto_repair_attempts


func _publish_aurix_workspace() -> void:
	if last_ai_draft_id.is_empty():
		ai_creation_status.text = "Create and approve a workspace change first."
		return
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Reconnect to the game server before sending to GitHub."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "ai:workspace:pull-request", {"draftId": last_ai_draft_id})
	if request_id < 0:
		ai_creation_status.text = "Could not send the GitHub request. Check your connection."
		return
	pending_request_kind[request_id] = "ai-workspace-publish"
	ai_creation_status.text = "SENDING APPROVED WORKSPACE CHANGE TO GITHUB…"


func _approve_ai_draft() -> void:
	if last_ai_draft_id.is_empty():
		ai_creation_status.text = "Create a room draft first."
		return
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		ai_creation_status.text = "Reconnect to the game server before approving."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "ai:draft:approve", {"draftId": last_ai_draft_id})
	if request_id < 0:
		ai_creation_status.text = "Could not send approval. Check your connection."
		return
	pending_request_kind[request_id] = "ai-approve"
	ai_creation_status.text = "SAVING YOUR APPROVAL TO THIS ROOM…"

func _schedule_aurix_message() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		aurix_care_status.text = "Connect to an active match before scheduling."
		return
	var message := aurix_schedule_message.text.strip_edges()
	if message.is_empty():
		aurix_care_status.text = "Write a message for AURIX first."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:schedule", {
		"delaySeconds": int(aurix_schedule_delay.value),
		"message": message
	})
	if request_id < 0:
		aurix_care_status.text = "Could not schedule the message. Check your connection."
		return
	pending_request_kind[request_id] = "aurix-schedule"
	aurix_care_status.text = "SENDING YOUR SCHEDULE TO AURIX…"

func _refresh_aurix_schedules() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		aurix_care_status.text = "Connect to an active match to view scheduled messages."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:schedule:list", {})
	if request_id >= 0:
		pending_request_kind[request_id] = "aurix-schedule-list"

func _cancel_selected_aurix_schedule() -> void:
	if not network_bridge or not bool(network_bridge.get("is_socket_connected")):
		aurix_care_status.text = "Connect to an active match first."
		return
	var selected := aurix_schedule_list.get_selected_items()
	if selected.is_empty() or selected[0] >= aurix_schedule_ids.size():
		aurix_care_status.text = "Select a scheduled message to cancel."
		return
	var request_id: int = network_bridge.call("emit_with_ack", "aurix:schedule:cancel", {"scheduleId": aurix_schedule_ids[selected[0]]})
	if request_id >= 0:
		pending_request_kind[request_id] = "aurix-schedule-cancel"
		aurix_care_status.text = "CANCELLING SCHEDULED MESSAGE…"

func _update_aurix_schedule_list(messages: Array) -> void:
	if not aurix_schedule_list:
		return
	aurix_schedule_list.clear()
	aurix_schedule_ids.clear()
	for entry in messages:
		if not entry is Dictionary:
			continue
		var schedule_id := str(entry.get("scheduleId", ""))
		if schedule_id.is_empty():
			continue
		var remaining := int(entry.get("remainingSeconds", 0))
		var message := str(entry.get("message", ""))
		aurix_schedule_ids.append(schedule_id)
		aurix_schedule_list.add_item("%ds • %s" % [remaining, message.left(54)])
	if aurix_schedule_ids.is_empty():
		aurix_care_status.text = "No pending scheduled messages."

func _refresh_aurix_home_features() -> void:
	if not aurix_workspace_runtime or not aurix_home_features_list:
		return
	aurix_home_feature_names.clear()
	aurix_home_feature_titles.clear()
	aurix_home_feature_descriptions.clear()
	aurix_home_features_list.clear()
	for feature in aurix_workspace_runtime.call("list_features"):
		var filename := str(feature)
		var metadata: Dictionary = aurix_workspace_runtime.call("get_feature_metadata", filename)
		var feature_title := str(metadata.get("title", filename.trim_suffix(".gd").replace("_", " ").capitalize()))
		var feature_description := str(metadata.get("description", "AURIX-generated UI feature."))
		aurix_home_feature_names.append(filename)
		aurix_home_feature_titles.append(feature_title)
		aurix_home_feature_descriptions.append(feature_description)
		aurix_home_features_list.add_item(feature_title)
	if aurix_home_feature_names.is_empty():
		aurix_home_features_status.text = "NO MERGED BUILDS YET • approved code appears here after review, merge and a game update."
	else:
		aurix_home_features_status.text = "%d MERGED FEATURE(S) READY • select one to open its read-only preview." % aurix_home_feature_names.size()
	for child in aurix_home_features_preview.get_children():
		child.queue_free()


func _on_aurix_home_feature_selected(index: int) -> void:
	if index >= 0 and index < aurix_home_feature_names.size():
		aurix_home_features_status.text = aurix_home_feature_titles[index] + " • " + aurix_home_feature_descriptions[index]


func _preview_selected_aurix_home_feature() -> void:
	if not aurix_workspace_runtime or not aurix_home_features_list:
		return
	var selected := aurix_home_features_list.get_selected_items()
	if selected.is_empty() or selected[0] >= aurix_home_feature_names.size():
		aurix_home_features_status.text = "Select a merged AURIX build first."
		return
	for child in aurix_home_features_preview.get_children():
		child.queue_free()
	var preview_parent := VBoxContainer.new()
	preview_parent.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	aurix_home_features_preview.add_child(preview_parent)
	var filename := aurix_home_feature_names[selected[0]]
	var loaded := bool(aurix_workspace_runtime.call("preview_feature", filename, preview_parent))
	if loaded:
		aurix_home_features_status.text = "PREVIEWING • %s • read-only, no live match changes." % aurix_home_feature_titles[selected[0]]
	else:
		preview_parent.queue_free()
		aurix_home_features_status.text = "Could not load this merged feature preview. It may need a newer game build."


func _refresh_aurix_workspace_features() -> void:
	if not aurix_workspace_features_list or not aurix_workspace_runtime:
		return
	aurix_workspace_features_list.clear()
	var features: Array = aurix_workspace_runtime.call("list_features")
	for filename in features:
		aurix_workspace_features_list.add_item(str(filename))
	if features.is_empty() and ai_creation_status:
		ai_creation_status.text = "NO MERGED AURIX WORKSPACE FEATURES YET. Merge and build a reviewed workspace pull request first."


func _preview_selected_aurix_workspace_feature() -> void:
	if not aurix_workspace_features_list or not aurix_workspace_runtime or not aurix_workspace_preview_container:
		return
	var selected := aurix_workspace_features_list.get_selected_items()
	if selected.is_empty():
		ai_creation_status.text = "Select a merged workspace feature first."
		return
	for child in aurix_workspace_preview_container.get_children():
		child.queue_free()
	var filename := aurix_workspace_features_list.get_item_text(selected[0])
	var loaded := bool(aurix_workspace_runtime.call("preview_feature", filename, aurix_workspace_preview_container))
	ai_creation_status.text = "GENERATED FEATURE PREVIEW LOADED • " + filename if loaded else "Could not load this generated preview. Check its reviewed build."


func _is_vibe_code_request(prompt: String) -> bool:
	var router: RefCounted = AURIX_CODE_REQUEST_ROUTER_SCRIPT.new()
	return bool(router.call("is_vibe_code_request", prompt))



func _send_ai_prompt() -> void:
	if not bool(network_bridge.get("is_socket_connected")):
		chat_output.text = "Connect to the HACKATHON server before sending a prompt."
		return
	var is_code_view := code_editor and code_editor.visible
	var prompt_text := code_editor.text.strip_edges() if is_code_view else prompt_editor.text.strip_edges()
	if prompt_text.is_empty():
		chat_output.text = "Type a creation request first."
		return
	var specialist := ["general", "code", "visual", "world"][clampi(specialist_select.selected, 0, 3)]
	var message_text := "Review this GDScript preview and suggest safe improvements:" + String.chr(10) + prompt_text if is_code_view else prompt_text
	chat_history.append({"role": "user", "content": message_text})
	while chat_history.size() > 12:
		chat_history.pop_front()

	# Keep one player-facing chat: explicit build requests from the Code route
	# enter the existing plan -> generate -> review -> repair draft pipeline.
	# Generated source remains a non-executable preview pending future sandbox work.
	if not is_code_view and _is_vibe_code_request(prompt_text):
		var create_payload: Dictionary = {"kind": "workspace_change", "prompt": prompt_text}
		if last_ai_draft_kind == "workspace_change" and not last_ai_draft_id.is_empty():
			create_payload["revisionOf"] = last_ai_draft_id
			if last_ai_pull_request_number > 0 and not last_ai_pull_request_draft_id.is_empty():
				create_payload["previousPullRequestNumber"] = last_ai_pull_request_number
				create_payload["previousPullRequestDraftId"] = last_ai_pull_request_draft_id
				var normalized_prompt := prompt_text.to_lower()
				if normalized_prompt.contains("fix ci") or normalized_prompt.contains("fix the ci") or normalized_prompt.contains("repair ci") or normalized_prompt.contains("repair the ci") or normalized_prompt.contains("fix the build") or normalized_prompt.contains("repair the build"):
					create_payload["repairPullRequestNumber"] = last_ai_pull_request_number
					create_payload["repairPullRequestDraftId"] = last_ai_pull_request_draft_id
		var create_id: int = network_bridge.call("emit_with_ack", "ai:create", create_payload)
		if create_id < 0:
			chat_output.text = "Could not send the vibe-coding request. Check your connection."
			return
		pending_request_kind[create_id] = "ai-create"
		chat_output.text = "AURIX IS PLANNING YOUR CODE DRAFT… Your match continues while it works."
		ai_creation_status.text = "VIBE-CODING REQUEST • PLAN → GENERATE → REVIEW"
		prompt_editor.clear()
		return

	var request_id: int = network_bridge.call("emit_with_ack", "ai:chat", {"messages": chat_history, "specialist": specialist})
	if request_id < 0:
		chat_output.text = "Could not send the request. Check your connection."
		return
	pending_request_kind[request_id] = "ai-chat"
	chat_output.text = "AI IS THINKING… Your match continues while the AI works."
	if is_code_view:
		code_editor.clear()
	else:
		prompt_editor.clear()


func _refresh_leaderboard() -> void:
	tournament_list.visible = false
	leaderboard_list.visible = true
	var base_url := server_url_field.text.strip_edges().trim_suffix("/")
	if base_url.is_empty():
		tournament_details.text = "Enter your realtime server URL first."
		return
	var result := tournament_request.request(base_url + "/leaderboards")
	if result != OK:
		tournament_details.text = "Could not request rankings."

func _update_profile_label(profile: Dictionary) -> void:
	if not profile_label:
		return
	profile_label.text = "RANK: %s  |  XP: %d  |  HACKACOINS: %d" % [
		str(profile.get("rankTier", "Bronze")).to_upper(),
		int(profile.get("xp", 0)),
		int(profile.get("hCoins", 0))
	]
