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

	print("AURIX workspace runtime tests passed.")
	quit(0)
