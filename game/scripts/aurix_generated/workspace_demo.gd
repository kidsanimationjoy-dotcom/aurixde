extends RefCounted

func feature_title() -> String:
	return "AURIX Workspace Demo"


func feature_description() -> String:
	return "A sample reviewed UI feature showing how generated previews stay separate from live room state."


func build_preview() -> Control:
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(280, 150)
	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 10)
	panel.add_child(layout)

	var heading := Label.new()
	heading.text = "AURIX WORKSPACE"
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	layout.add_child(heading)

	var description := Label.new()
	description.text = "Reviewed UI features can be previewed here."
	description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	layout.add_child(description)

	var status := Label.new()
	status.text = "PREVIEW-ONLY • ROOM STATE UNCHANGED"
	status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	layout.add_child(status)
	return panel
