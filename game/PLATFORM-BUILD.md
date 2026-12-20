# HACKATHON Android and Desktop builds

HACKATHON's gameplay client is being built in one Godot 4 project so the same world, character controller, HUD, AI chat overlay and gameplay rules can be shipped to Android and desktop.

## Targets
- Android: APK, ARM64, touch movement and touch action buttons.
- Windows: 64-bit desktop executable, keyboard/mouse controls.
- Future: Linux, macOS and controller support after core gameplay stabilizes.

## Build prerequisites
- Godot 4.3 or newer.
- Matching Godot export templates installed.
- Android export additionally requires Android SDK, build-tools, platform-tools, Java 17 and Godot's Android build template setup.

## Export
Open `game/project.godot` in Godot, install export templates, configure Android SDK paths in Editor Settings, then use Project > Export with the presets in `game/export_presets.cfg`.

Windows preset output: `dist/HACKATHON-Windows.exe`.
Android preset output: `dist/HACKATHON-Android.apk`.

The current Kotlin app is a temporary Android lobby/connection shell. The Godot project is the shared gameplay runtime intended to replace that shell when the Godot Android export and server integration have been validated.
