extends Control
## Deterministic, non-executable preview of validated AURIX creation drafts.
## This is a lightweight 2D concept preview, not a production 3D asset.

var draft_data: Dictionary = {}

func set_draft(value: Dictionary) -> void:
	draft_data = value.duplicate(true)
	queue_redraw()

func _draw() -> void:
	var bounds := Rect2(Vector2.ZERO, size)
	draw_rect(bounds, Color("#0A1229"), true)
	draw_rect(bounds, Color("#34456F"), false, 2.0)
	var kind := str(draft_data.get("kind", ""))
	var title := str(draft_data.get("title", "AURIX PREVIEW")).left(42)
	var font := ThemeDB.fallback_font
	if font:
		draw_string(font, Vector2(12, 20), title, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#E8EEFF"))
	match kind:
		"peaceful_environment":
			_draw_environment()
		"character_appearance":
			_draw_character()
		"ui_component":
			_draw_ui()
		"graphics_profile":
			_draw_graphics()
		"noncombat_interaction":
			_draw_interaction()
		"code_preview":
			_draw_code()
		_:
			draw_string(font, Vector2(12, 64), "Waiting for a supported draft…", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#A8B6D8"))

func _draw_environment() -> void:
	var w := size.x
	draw_rect(Rect2(2, 28, w - 4, size.y * 0.48), Color("#173B63"), true)
	draw_rect(Rect2(2, size.y * 0.56, w - 4, size.y * 0.42 - 2), Color("#173C35"), true)
	draw_circle(Vector2(w * 0.78, 58), 17, Color("#E9BD62"))
	draw_colored_polygon(PackedVector2Array([Vector2(12, size.y * 0.68), Vector2(w * 0.32, 72), Vector2(w * 0.58, size.y * 0.68)]), Color("#315D69"))
	draw_colored_polygon(PackedVector2Array([Vector2(w * 0.38, size.y * 0.68), Vector2(w * 0.68, 86), Vector2(w - 12, size.y * 0.68)]), Color("#284D5C"))
	draw_rect(Rect2(w * 0.12, size.y * 0.76, w * 0.76, 7), Color("#B9A77C"), true)
	for x in [w * 0.2, w * 0.78]:
		draw_rect(Rect2(x, size.y * 0.67, 5, 25), Color("#765D42"), true)
		draw_circle(Vector2(x + 2, size.y * 0.66), 13, Color("#45A878"))

func _draw_character() -> void:
	var center := Vector2(size.x * 0.5, size.y * 0.58)
	draw_circle(center + Vector2(0, -37), 15, Color("#D5B69B"))
	draw_rect(Rect2(center.x - 17, center.y - 22, 34, 48), Color("#536DAA"), true)
	draw_rect(Rect2(center.x - 25, center.y + 20, 16, 28), Color("#263A66"), true)
	draw_rect(Rect2(center.x + 9, center.y + 20, 16, 28), Color("#263A66"), true)
	draw_rect(Rect2(center.x - 31, center.y - 16, 12, 39), Color("#D5B69B"), true)
	draw_rect(Rect2(center.x + 19, center.y - 16, 12, 39), Color("#D5B69B"), true)
	draw_circle(center + Vector2(0, -39), 18, Color("#E9BD62"), false, 3.0)

func _draw_ui() -> void:
	var card := Rect2(18, 38, size.x - 36, size.y - 52)
	draw_rect(card, Color("#17264A"), true)
	draw_rect(card, Color("#43E6F5"), false, 2.0)
	draw_rect(Rect2(30, 52, size.x - 60, 12), Color("#40558A"), true)
	draw_rect(Rect2(30, 76, size.x - 60, 7), Color("#7182A9"), true)
	draw_rect(Rect2(30, 90, size.x * 0.48, 7), Color("#7182A9"), true)
	draw_rect(Rect2(30, size.y - 34, size.x - 60, 20), Color("#6547D9"), true)

func _draw_graphics() -> void:
	var profile: Dictionary = draft_data.get("graphicsProfile", {})
	var rows := ["Platform: " + str(profile.get("platform", "—")), "Quality: " + str(profile.get("quality", "—")), "Shadows: " + str(profile.get("shadows", "—")), "Target: " + str(profile.get("targetFps", "—")) + " FPS"]
	var font := ThemeDB.fallback_font
	for i in range(rows.size()):
		var y := 49 + i * 25
		draw_string(font, Vector2(14, y), rows[i], HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#C8D6F2"))
		draw_rect(Rect2(size.x - 112, y - 9, 92, 6), Color("#29385F"), true)
		draw_rect(Rect2(size.x - 112, y - 9, 92 * (0.35 + i * 0.15), 6), Color("#43E6F5"), true)

func _draw_interaction() -> void:
	draw_circle(Vector2(size.x * 0.5, 82), 24, Color("#284D5C"))
	draw_circle(Vector2(size.x * 0.5, 82), 12, Color("#43E6F5"))
	draw_rect(Rect2(28, size.y - 48, size.x - 56, 25), Color("#202B50"), true)
	draw_rect(Rect2(34, size.y - 42, size.x - 68, 13), Color("#6547D9"), true)

func _draw_code() -> void:
	var font := ThemeDB.fallback_font
	draw_string(font, Vector2(14, 52), "CODE REVIEW PREVIEW", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#43E6F5"))
	draw_string(font, Vector2(14, 76), "Source is displayed separately.", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#C8D6F2"))
	draw_string(font, Vector2(14, 96), "Nothing is executed in-game.", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#E9BD62"))
