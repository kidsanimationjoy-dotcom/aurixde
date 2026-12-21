extends CharacterBody3D

@export var move_speed := 8.0
@export var jump_velocity := 5.5
@export var look_sensitivity := 0.0025
@export var invert_look_y := false

var gravity := 18.0
var yaw := 0.0
var pitch := -0.18
var camera_pivot: Node3D
var camera: Camera3D
var touch_move := Vector2.ZERO

func _ready() -> void:
	_build_body()
	if not OS.has_feature("mobile"):
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _build_body() -> void:
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.48
	capsule.height = 1.9
	collider.shape = capsule
	collider.position.y = 0.95
	add_child(collider)

	var visual := MeshInstance3D.new()
	var mesh := CapsuleMesh.new()
	mesh.radius = 0.46
	mesh.height = 1.9
	visual.mesh = mesh
	visual.position.y = 0.95
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(0.08, 0.78, 0.92)
	material.metallic = 0.25
	material.roughness = 0.32
	visual.material_override = material
	add_child(visual)

	camera_pivot = Node3D.new()
	camera_pivot.position.y = 1.55
	add_child(camera_pivot)
	camera = Camera3D.new()
	camera.position = Vector3(0, 1.0, 5.5)
	camera.fov = 76
	camera.current = true
	camera_pivot.add_child(camera)
	camera.look_at(Vector3.ZERO)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenDrag and OS.has_feature("mobile"):
		var screen_width := get_viewport().get_visible_rect().size.x
		if event.position.x > screen_width * 0.35:
			yaw -= event.relative.x * look_sensitivity * 1.35
			var vertical_sign := 1.0 if invert_look_y else -1.0
			pitch = clamp(pitch + event.relative.y * look_sensitivity * 1.35 * vertical_sign, -0.9, 0.45)
			rotation.y = yaw
			camera_pivot.rotation.x = pitch
	elif event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= event.relative.x * look_sensitivity
		var vertical_sign := 1.0 if invert_look_y else -1.0
		pitch = clamp(pitch + event.relative.y * look_sensitivity * vertical_sign, -0.9, 0.45)
		rotation.y = yaw
		camera_pivot.rotation.x = pitch
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed and not OS.has_feature("mobile"):
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func set_touch_move(value: Vector2) -> void:
	touch_move = value

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= gravity * delta
	else:
		if Input.is_action_just_pressed("jump"):
			velocity.y = jump_velocity

	var keyboard := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var input_vector := keyboard if keyboard.length() > 0.05 else touch_move
	var direction := (transform.basis * Vector3(input_vector.x, 0, input_vector.y)).normalized()
	if direction.length() > 0.05:
		velocity.x = direction.x * move_speed
		velocity.z = direction.z * move_speed
	else:
		velocity.x = move_toward(velocity.x, 0, move_speed * 5 * delta)
		velocity.z = move_toward(velocity.z, 0, move_speed * 5 * delta)
	move_and_slide()
