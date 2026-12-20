# HACKATHON

HACKATHON is an AI-assisted multiplayer arena-fighting game. Players create original fighters, abilities, equipment props and arenas using natural-language prompts and a professional code workspace.

## Product pillars
- Fighter Studio: AI chat, code editor, file tree and preview.
- Arena Studio: the host describes and configures the arena before a match.
- Multiplayer rooms: invite code, ready state, host controls, countdown and match settings.
- Fair combat: server-authoritative health, damage, cooldowns, repair abilities, timer and results.
- Tournaments: timed creative challenges, frozen submissions, judging, ranks and creator credits.
- H-Coins: earned through play and optional purchases; no paid combat power or pay-to-win stats.

## Current status
This repository began as AURIXDE, a native Android game automation assistant. HACKATHON is a product conversion, not a completed game. The first milestone now includes a native Android multiplayer lobby screen, Socket.IO room connection, an authoritative room/match server, and safe declarative fighter/arena contracts. The previous automation activity remains in the repository as legacy code and is no longer the launcher screen. The current Android build is a lobby prototype, not yet a 3D fighting game.

## Architecture
- Android client: Kotlin now; 3D runtime integration is a separate milestone.
- Realtime service: Node.js + TypeScript + Socket.IO in server/.
- Match authority: server owns room membership, readiness, health, cooldowns, timer and results.
- Generated content: declarative JSON specs only. Never execute player-generated source inside a live match server.
- AI: provider adapters belong server-side; API keys must never ship in the APK.
- Scale: regional matchmaking and room-sharded match servers. One million global concurrent users is a future load-tested target, not one arena or a current guarantee.

## Local server
    cd server
    npm install
    npm run dev

The initial server is a development foundation. It is not production-hardened: add authentication, persistent storage, distributed matchmaking, abuse controls, observability and load tests before public launch.
