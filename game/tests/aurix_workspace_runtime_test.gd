extends SceneTree

func _initialize() -> void:
	call_deferred("_run_workspace_runtime_tests")


func _run_workspace_runtime_tests() -> void:
	var runtime_script: Script = load("res://scripts/aurix_generated_workspace.gd")
	var runtime: Node = runtime_script.new()
	root.add_child(runtime)

	var features: Array = runtime.call("list_features")
	if not features.has("workspace_demo.gd"):
		push_error("AURIX workspace demo was not discovered.")
		quit(1)
		return

	var preview_parent := VBoxContainer.new()
	root.add_child(preview_parent)
	var loaded := bool(runtime.call("preview_feature", "workspace_demo.gd", preview_parent))
	if not loaded or preview_parent.get_child_count() != 1:
		push_error("AURIX workspace demo preview did not load.")
		quit(1)
		return

	var invalid_loaded := bool(runtime.call("preview_feature", "../main.gd", preview_parent))
	if invalid_loaded:
		push_error("AURIX workspace loader accepted an invalid filename.")
		quit(1)
		return

	var main_script: Script = load("res://scripts/main.gd")
	var main_instance: Node = main_script.new()
	var detects_button := bool(main_instance.call("_is_vibe_code_request", "Add a settings button to the lobby"))
	var detects_debug := bool(main_instance.call("_is_vibe_code_request", "Debug this GDScript error"))
	var detects_dashboard := bool(main_instance.call("_is_vibe_code_request", "Could you build a dashboard for player stats?"))
	var ignores_environment := not bool(main_instance.call("_is_vibe_code_request", "Create an original peaceful island"))
	var ignores_character := not bool(main_instance.call("_is_vibe_code_request", "I want a new character appearance"))
	if not detects_button or not detects_debug or not detects_dashboard or not ignores_environment or not ignores_character:
		push_error("AURIX single-chat code request routing classification failed.")
		quit(1)
		return
	main_instance.free()

	print("AURIX workspace runtime tests passed.")
	quit(0)
