# HACKATHON

**Create your world. Shape your experience. Play together.**

HACKATHON is an AI-assisted multiplayer 3D game prototype with an original, cinematic visual direction. Players use one unified natural-language AI chat to create supported original characters, environments, interface elements and code previews.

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
2. Connect the unified AI chat to validated creation previews and approval.
3. Build the high-fidelity 3D asset, animation and environment pipeline.
4. Connect the Android client to authenticated multiplayer rooms.
5. Add tournament challenges, judging, ranks and the Hackacoins ledger.
6. Add regional matchmaking, persistence, moderation, observability and scale testing.

## Safety and fairness

Player-generated content must be validated declarative specifications, not arbitrary code executed by the live match server. The server remains authoritative for shared session state, timers, progression and creator credits. Read [content and match integrity rules](HACKATHON/CONTENT-SAFETY.md).

One million global concurrent users is a long-term engineering target requiring regional infrastructure and extensive load testing; it is not a current capacity claim.
