# HACKATHON Realtime Server

Development prototype for room, battle-royale state, background AI task and tournament flows.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

## Room and match
- `room:create { displayName, gameMode, maxPlayers }` — creates a room (solo, duo or squad; prototype cap 50).
- `room:join { code, displayName }` — joins an open lobby.
- `player:ready boolean` — sets ready state.
- `fighter:update FighterSpec` — validates lobby fighter data.
- `arena:update ArenaSpec` — host-only lobby arena edit.
- `room:settings { maxPlayers, durationSeconds, gameMode }` — host-only settings.
- `match:start` — host starts after readiness checks.
- `player:move { x, z }` — server bounds coordinates and checks movement speed.
- `combat:attack targetPlayerId` — abstract prototype hit event; server checks range, team and cooldown.
- `combat:repair` — server applies bounded repair with cooldown.
- `ai:task:start { kind: "evolving" | "repairing" }` — background task lifecycle; match continues.

## Tournament API
- `GET /tournaments`, `GET /tournaments/:id`.
- `POST /tournaments` — requires `TOURNAMENT_ADMIN_KEY` environment secret and `x-admin-key` header.
- `POST /tournaments/:id/results` — same admin authorization, only after judging.
- Socket `tournament:join` and `tournament:submit` — one frozen submission per joined participant.

## Validation
Run `npm run build` and `npm test`. CI checks both.

## Production warning
This is not production-ready. Rooms and tournaments are in memory and socket IDs are temporary identities. Before public release add authenticated accounts, PostgreSQL persistence, distributed room coordination, rate limits, reconnect/resume, server-authoritative physics, abuse prevention, audit logs, moderation, payment verification and load tests. Never run player-generated code inside the live match process.
