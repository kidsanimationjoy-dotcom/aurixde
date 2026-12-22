extends Node
## Loads reviewed AURIX UI preview extensions from the generated workspace.
## This runs only in the game client after the source has been merged and built.

const WORKSPACE_DIRECTORY := "res://scripts/aurix_generated"
const FEATURE_NAME_PATTERN := "^[a-z0-9][a-z0-9_-]{0,47}\\.gd$"

func list_features() -> Array[String]:
	var features: Array[String] = []
	var directory := DirAccess.open(WORKSPACE_DIRECTORY)
	if directory == null:
		return features
	directory.list_dir_begin()
	var filename := directory.get_next()
	while not filename.is_empty():
		if not directory.current_is_dir() and filename.ends_with(".gd"):
			var regex := RegEx.new()
			regex.compile(FEATURE_NAME_PATTERN)
			if regex.search(filename):
				features.append(filename)
		filename = directory.get_next()
	directory.list_dir_end()
	features.sort()
	return features


func preview_feature(filename: String, parent: Control) -> bool:
	if parent == null:
		return false
	var regex := RegEx.new()
	regex.compile(FEATURE_NAME_PATTERN)
	if regex.search(filename) == null:
		return false
	var script_path := WORKSPACE_DIRECTORY + "/" + filename
	var generated_script: Variant = load(script_path)
	if not generated_script is Script:
		return false
	var script_resource := generated_script as Script
	if not script_resource.can_instantiate():
		return false
	var instance: Variant = script_resource.new()
	if not instance is RefCounted or not instance.has_method("build_preview"):
		return false
	var preview: Variant = instance.call("build_preview")
	if not preview is Control:
		return false
	var preview_control := preview as Control
	preview_control.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	preview_control.custom_minimum_size = Vector2(260, 150)
	parent.add_child(preview_control)
	return true
