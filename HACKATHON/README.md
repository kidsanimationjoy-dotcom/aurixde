# HACKATHON

HACKATHON is an original cross-platform battle-royale game with one unified, in-game AI coding chat. Its broad match format is inspired by the battle-royale genre, while its characters, world, interface and assets will be original.

## Core experience
- Battle royale: solo, duo and squad room modes, large original maps, exploration, pickups, a shrinking safe zone and last-player/team-standing victory.
- One AI chat: players describe what they want to create or code. The same conversation is used for characters, abilities, equipment props, environments, arenas and game logic. No separate creation studios.
- Collapsible chat: the panel can be hidden to a floating edge tab and reopened during a match. Background AI jobs do not pause gameplay.
- Evolving: the player asks their AI to improve approved creative features or capabilities. The product term is Evolving, not upgrading.
- Repairing: a bounded repair task runs while the player continues playing.
- Tournaments: timed creator challenges, team/individual entries, frozen submissions, testing, judging, rankings, rewards and creator credits.
- Progression: XP, Bronze-to-Champion rank tiers, match/tournament history and a server-controlled H-Coins ledger with fixed, deterministic rewards. No random reward mechanics or pay-to-win combat stats.

## Cross-platform client
- Shared Godot 4 gameplay project: `game/`.
- Android target: touch controls and mobile-friendly HUD.
- Windows target: keyboard/mouse controls and resizable desktop UI.
- Export presets: `game/export_presets.cfg`.
- GitHub Actions validates the project and attempts Windows and Android exports.
- The Kotlin Android lobby in `android/` is a temporary shell. The Godot project is the intended shared gameplay runtime.

## Realtime server
Node.js + TypeScript + Socket.IO in `server/`.
- Rooms support up to 50 connected players in the prototype, with solo, duo and squad settings.
- Server owns room membership, readiness, player positions, health, cooldowns, match timer, squad assignment and safe-zone state.
- Client movement is speed-checked by the server; remote players receive position updates.
- Evolving and Repairing run asynchronously without pausing the match.
- Tournaments have create/list/join/submit/judging/result lifecycle APIs. Tournament data is currently in memory.

## AI and generated content
The unified chat UI is present in the Godot prototype, but a live model provider is not connected yet. The next implementation must use a server-side provider adapter with protected credentials, user authentication, rate limits and usage budgets. Generated code must run only in isolated preview sandboxes, never directly inside a live match server. Competitive content is validated and frozen at match/tournament checkpoints.

## Tournament flow
1. Publish a challenge brief, allowed tools, time limit and scoring rubric.
2. Players create through the one AI chat.
3. Entry closes at the deadline; submissions are immutable and hashed.
4. Automated tests run in isolated sandboxes.
5. Judges score requirement completion, functionality, originality and presentation.
6. Publish results, score breakdowns and creator credits.
7. Winning creations enter a permission-based review and publishing pipeline.

## Local server
    cd server
    npm install
    npm run dev

Default port: 3001. Health: `GET /health`.

## Current status and production gaps
This is an active prototype, not a finished commercial game. The Godot scene is a simple procedural training map with basic third-person movement, a collapsible unified AI chat, embedded code editor, multiplayer room controls, tournament browser and profile/leaderboard UI. The server includes an in-memory H-Coins ledger, match rewards, rank progression and tournament prize credits. There is no finished battle royale art/animation, production matchmaking, durable account/database system, verified payment integration, full tournament admin dashboard, or production hosting yet. Server rooms and tournament state are in memory. Authentication, reconnect, anti-cheat, moderation, persistence, load testing and regional scaling are required before public release.

One million global concurrent users is a future scalability target, not a current capacity claim. Matches must be sharded into independent regional rooms.
