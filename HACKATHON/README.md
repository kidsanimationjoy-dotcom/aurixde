# HACKATHON

HACKATHON is an original cross-platform 3D multiplayer game prototype with one unified in-game AI creation chat. Its visual target is high-fidelity, cinematic 3D presentation: detailed environments, physically based materials, expressive character models, high-quality lighting, atmospheric effects, polished animation and responsive interface design. All characters, environments, interfaces and assets must be original.

## Core experience

- 3D world: original environments, explorable spaces, detailed characters, animation, material definition, lighting and post-processing.
- One AI chat: players describe supported creations in natural language. The same conversation routes to General, Code, Visual and World specialists; there are no separate creation studios.
- Collapsible chat: the panel can be hidden to a floating edge tab and reopened during a session. Background AI jobs do not pause the experience.
- Evolving and Repairing: bounded background creative tasks with visible progress.
- Tournaments: creator challenges, frozen submissions, testing, judging, rankings, rewards and creator credits.
- Progression: player profiles, XP, ranks, session history and a server-controlled Hackacoins ledger for cosmetic/creator rewards only.

## Graphics architecture

- Shared Godot 4 project: `game/`.
- Windows desktop: Forward+ renderer for the highest-quality supported desktop visuals.
- Android: Mobile renderer override with scalable quality settings and lower-cost effects.
- Original asset pipeline: high-quality character meshes, environment meshes, PBR materials, normal/roughness maps, baked or carefully budgeted dynamic lighting, animation rigs, LODs, occlusion and texture streaming.
- Default art direction: Cinematic Realism, informed by broad high-fidelity presentation benchmarks from premium games. This is a visual-quality target only; all HACKATHON characters, environments, interfaces and assets remain original.
- Player graphics: Cinematic Realism, Balanced, Performance, Stylized and Custom profiles, plus individual supported controls for textures, geometry/LOD, shadows, reflections, ambient effects, anti-aliasing and post-processing.
- AI vibe-coding: players can describe visual changes in the single unified chat. The Visual specialist proposes a bounded GraphicsProfileDraft; the game previews it and waits for Apply, Revise or Cancel. No arbitrary generated shaders/scripts are executed.
- Scalability tiers: High, Balanced and Performance. The game must detect device capabilities and select conservative defaults rather than assuming desktop hardware.
- Quality target is original high-fidelity presentation, not a copy of another game's proprietary characters, maps, UI or assets. See [Graphics and Vibe-Coding Research](GRAPHICS-AND-VIBE-CODING-RESEARCH.md).

## Cross-platform client

- Shared Godot 4 gameplay project: `game/`.
- Android target: touch controls, mobile renderer and dynamic quality scaling.
- Windows target: keyboard/mouse controls, Forward+ renderer and resizable desktop UI.
- Export presets: `game/export_presets.cfg`.
- GitHub Actions validates the project and attempts Windows and Android exports.
- The Kotlin Android lobby in `android/` is a temporary shell. The Godot project is the intended shared gameplay runtime.

## Realtime server

Node.js + TypeScript + Socket.IO in `server/`.
- Authenticated player accounts use PostgreSQL-backed stable player IDs, hashed passwords and revocable session tokens.
- Friends, friend requests, blocks and time-limited room invitations are stored in PostgreSQL.
- The game client has account login/registration, a selectable friends list, friend requests, room invitations, and remove/block controls.
- Authenticated player progression and match reward settlement are persisted transactionally with duplicate-settlement protection.
- Redis can distribute Socket.IO events, maintain TTL-based online presence and coordinate a global matchmaking queue across configured regional servers.
- The client probes configured regional endpoints and the queue selects a host region using the group's worst measured HTTP RTT, then average RTT as a tie-break.
- Authenticated reconnect restores a player to a room on the same running server within a 30-second grace period.
- Room state and tournament data are still held in memory on their owning server process. See [Player Accounts and Friends](PLAYER-ACCOUNTS-AND-FRIENDS.md) and [Regional Deployment](REGIONAL-DEPLOYMENT.md).

## Global multiplayer status

The account, social, Redis presence and global matchmaking code paths are implemented and covered by server integration/CI checks. The Godot project is headlessly validated and has Windows and Android export workflows.

This does **not** mean a worldwide service is already live. To enable worldwide queues, operators still need to deploy at least two reachable regional server instances, configure each with a stable `SERVER_REGION`, `SERVER_INSTANCE_ID` and `PUBLIC_SERVER_URL`, and connect every region to the same secured PostgreSQL and Redis services. Each regional URL must point to its exact room-owning process. The current design does not migrate or recover an active room after its owning process crashes.

## AI and generated content

The unified chat UI is present. The selected local inference architecture is llama.cpp with GGUF models, exposed through a loopback-only OpenAI-compatible endpoint. Model weights are installed separately after explicit consent and licence/hardware checks. No paid inference API or provider API key is required. Generated code is untrusted preview content and is never executed by the live server.

The bounded creation contract accepts character appearances, peaceful environments, UI components, non-combat interactions and code previews. Accepted drafts require explicit player approval.

## Current status and production gaps

This is an active prototype, not a finished commercial game. The current scene is a simple procedural 3D training environment with basic third-person movement, a collapsible unified AI chat, embedded code editor, multiplayer room controls, selectable friends/social controls, regional server selection, public matchmaking controls, tournament browser and profile UI. The high-fidelity art pipeline, finished character animation, final environment assets, local model installation, connected asset generation, production hosting, cross-instance room recovery, server-capacity-aware routing, packet-loss/jitter-aware network selection, voice, operational moderation, security review and multi-region load testing remain outstanding.

One million global concurrent users is a future scalability target, not a current capacity claim.