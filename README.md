# HACKATHON

**Build your fighter. Build your arena. Enter the fight.**

HACKATHON is an AI-assisted multiplayer fighting game. Players use natural-language prompts and a professional code workspace to create original fighters, abilities, visual styles and arena environments. Hosts configure the arena and match before inviting players into a room.

## Repository status

This repository was originally AURIXDE, an Android game automation experiment. It is now being converted into HACKATHON. The original Android code remains in the repository while the HACKATHON client migration is developed; it should not be mistaken for the finished game.

## First implementation milestone

- An authoritative Node.js + TypeScript + Socket.IO multiplayer room server.
- Room creation and joining by six-character code.
- Host-controlled arena and match settings.
- Player fighter specifications with validation.
- Ready states and match countdown.
- Server-owned health, attack cooldowns, bounded repair and match results.

See [HACKATHON product overview](HACKATHON/README.md) and [server protocol](server/README.md).

## Run the realtime prototype

    cd server
    npm install
    npm run dev

Health check: GET /health (default port 3001).

## Planned milestones

1. Replace the old automation dashboard with the HACKATHON Android experience.
2. Build Fighter Studio: AI chat, code editor, file explorer and live preview.
3. Build Arena Studio and the 3D fighting runtime.
4. Connect the Android client to authenticated multiplayer rooms.
5. Add tournament challenges, judging, ranks and the H-Coins ledger.
6. Add regional matchmaking, persistence, moderation, observability and scale testing.

## Safety and fairness

Player-generated content must be validated declarative specifications, not arbitrary code executed by the live match server. The server remains authoritative for combat, timer, scores and currency. Read [content and match integrity rules](HACKATHON/CONTENT-SAFETY.md).

One million global concurrent users is a long-term engineering target requiring regional infrastructure and extensive load testing; it is not a current capacity claim.
