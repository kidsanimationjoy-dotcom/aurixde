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

	for feature in features:
		var metadata: Dictionary = runtime.call("get_feature_metadata", str(feature))
		if str(metadata.get("title", "")).is_empty() or str(metadata.get("description", "")).is_empty():
			push_error("AURIX generated feature metadata is missing: " + str(feature))
			quit(1)
			return
		var preview_parent := VBoxContainer.new()
		root.add_child(preview_parent)
		var loaded := bool(runtime.call("preview_feature", str(feature), preview_parent))
		if not loaded or preview_parent.get_child_count() != 1:
			push_error("AURIX generated feature failed its runtime preview test: " + str(feature))
			quit(1)
			return
		preview_parent.free()

	var invalid_parent := VBoxContainer.new()
	root.add_child(invalid_parent)
	var invalid_loaded := bool(runtime.call("preview_feature", "../main.gd", invalid_parent))
	if invalid_loaded:
		push_error("AURIX workspace loader accepted an invalid filename.")
		quit(1)
		return
	invalid_parent.free()

	var router_script: Script = load("res://scripts/aurix_code_request_router.gd")
	var router: RefCounted = router_script.new()
	var detects_button := bool(router.call("is_vibe_code_request", "Add a settings button to the lobby"))
	var detects_debug := bool(router.call("is_vibe_code_request", "Debug this GDScript error"))
	var detects_dashboard := bool(router.call("is_vibe_code_request", "Could you build a dashboard for player stats?"))
	var detects_ci_repair := bool(router.call("is_vibe_code_request", "Fix the CI failures from my latest AURIX workspace pull request."))
	var ignores_environment := not bool(router.call("is_vibe_code_request", "Create an original peaceful island"))
	var ignores_character := not bool(router.call("is_vibe_code_request", "I want a new character appearance"))
	if not detects_button or not detects_debug or not detects_dashboard or not detects_ci_repair or not ignores_environment or not ignores_character:
		push_error("AURIX single-chat code request routing classification failed.")
		quit(1)
		return

	print("AURIX workspace runtime tests passed.")
	quit(0)
