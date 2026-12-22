extends RefCounted
## Routes clear code-building requests from the single AURIX chat into the reviewed workspace flow.

func is_vibe_code_request(prompt: String) -> bool:
	var normalized := prompt.strip_edges().to_lower()
	var code_markers := [
		"vibe code", "write code", "write a script", "create a script", "build a script",
		"ci failure", "failed ci", "github checks", "pull request", "build failure", "failed build",
		"debug", "bug", "compile error", "code", "script", "gdscript", "typescript",
		"javascript", "function", "class ", "program", "button", "menu", "hud",
		"ui component", "user interface", "dashboard", "game feature", "gameplay feature",
		"mechanic", "workflow", "tool", "system", "logic"
	]
	var action_prefixes := [
		"build ", "create ", "write ", "generate ", "implement ", "add ", "make ",
		"fix ", "update ", "change ", "improve ", "remove ", "please ", "can you ",
		"could you ", "i want ", "i need ", "help me "
	]
	for marker in code_markers:
		if normalized.contains(marker):
			for prefix in action_prefixes:
				if normalized.begins_with(prefix):
					return true
			if marker in ["debug", "bug", "compile error", "vibe code", "write code", "gdscript", "typescript", "javascript"]:
				return true
	return false
