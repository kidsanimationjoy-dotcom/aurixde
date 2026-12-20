# HACKATHON Game Client

This folder contains the first shared 3D game-client foundation in Godot 4. It is intended to become the common gameplay runtime exported for Android and desktop (Windows first).

## Run
1. Install Godot 4.3 or newer.
2. Import `game/project.godot`.
3. Press Play.

## Current prototype
- Procedurally assembled training island with buildings and a third-person player.
- Keyboard/mouse movement on desktop.
- On-screen movement/jump controls on mobile.
- Collapsible single AI-chat panel interface.
- Shrinking safe-zone visual and match HUD.
- This is an offline movement/world prototype. It is not yet a connected multiplayer battle royale, AI-backed chat, or final art/animation build.

## Cross-platform plan
Use the same Godot project for Android and desktop exports to avoid maintaining two different gameplay engines. Android gets touch controls; desktop gets keyboard/mouse and later controller support. The Kotlin lobby is a temporary connection prototype while the Godot client becomes the main gameplay client.
