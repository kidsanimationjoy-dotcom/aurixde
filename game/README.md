# HACKATHON Game Client

One Godot 4 project is the shared gameplay client for Android and desktop (Windows first).

## Run locally
1. Install Godot 4.3 or newer with matching export templates.
2. Import `game/project.godot`.
3. Press Play.

## Implemented prototype features
- Procedurally generated 3D training environment with buildings and collision.
- Third-person player controller, keyboard/mouse movement and mobile touch movement/look.
- One AURIX chat with an optional code editor; common build, UI and debugging prompts route automatically into the code workflow.
- AURIX creates isolated GDScript UI preview proposals, saves revisions and sends approved changes to the configured GitHub App as draft pull requests.
- AURIX can inspect GitHub CI results and prepare a reviewed correction when a workspace pull request fails checks.
- CI loads and preview-tests every generated AURIX feature script before a pull request can be merged.
- The home-screen **AURIX BUILDS** gallery lists reviewed and merged features included in the installed game build; players can open read-only previews from there or inside the AURIX panel.
- Room connect/create/join/ready/start controls through the Socket.IO bridge.
- Public matchmaking queue controls for solo, duo and squad, including queue cancellation, global ticket assignment and automatic reconnect to the assigned host region.
- Region selector that loads the server directory, probes each configured region, verifies the exact server instance, and sends measured latency to matchmaking.
- In-game account registration/login using the server account API, authenticated Socket.IO sessions, and player identity restoration.
- Friend requests, friend list with online status, accepting incoming requests, persistent room invitations and reconnect restoration for authenticated players.
- Tournament event browser, join and frozen draft submission controls.
- Player rank, XP and H-Coins display/leaderboard.
- Background Evolving and Repairing task controls; server reports progress without pausing the match.
- Stylized energy-pulse training targets with raycast hit detection in offline practice.
- Online pulse targeting against visible remote-player collision bodies; the server validates range, team, match state and cooldown before applying damage.
- Repair-cell pickups that restore a bounded amount of local practice health.
- Offline practice timer, shrinking safe zone and damage outside the zone.

## Controls
- Desktop: WASD to move, mouse to look, Space to jump, left mouse button for an energy pulse, Escape to release the mouse.
- Android: on-screen directional buttons, jump and pulse controls; drag on the right side to look.
- AI chat: hide/show with the chat button. The code editor is an optional view inside the same chat.

## Current limitations
This is still a playable foundation/prototype, not a completed high-fidelity 3D game. Online player hit requests now reach the server-authoritative combat handler, but this is an early prototype: robust lag compensation, anti-cheat, loot economy, squad UI, matchmaking at scale, high-fidelity character animation, final art, voice chat and real AI model responses still need implementation. AURIX requires at least one configured server-side provider (authorised Claude, OpenAI-compatible API, or optional local llama.cpp); provider credentials never belong in the client. The optional GitHub workflow requires a narrowly scoped GitHub App with Contents and Pull Requests read/write plus Checks read, and server deployment secrets. Current vibe coding is deliberately limited to isolated GDScript UI preview features; it does not yet rewrite arbitrary gameplay, networking, server or engine code. Generated source is never executed by the live server and only reaches a later game build after CI passes and a maintainer reviews and merges its draft pull request. Authenticated player XP, rank points, wins and H-Coins are stored in PostgreSQL with idempotent match settlement when the server is configured with a database. Guest profiles remain in memory. Friend and room-invite records are also stored in PostgreSQL. The game client keeps the access token in memory for the current app session only; it does not write the token to a plain-text file. Players sign in again after restarting the app. Global multi-region matchmaking is not yet deployed.

## Cross-platform exports
The same project is exported to:
- Android ARM64 APK.
- Windows 64-bit desktop executable.

GitHub Actions validates the Godot project and publishes prototype build artifacts. These are development builds, not store-ready releases.
