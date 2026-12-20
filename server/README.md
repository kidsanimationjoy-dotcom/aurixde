# HACKATHON Realtime Server

Development prototype for rooms, battle-royale state, one AI chat, background AI task and tournament flows.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

## AI chat
The one in-game chat uses the Socket.IO `ai:chat` event. It is disabled by default. Configure server-only environment variables from `.env.example` to enable it. Provider keys must never be included in Android or desktop builds. The prototype applies an 8-request-per-minute limit per temporary socket session; production needs account-based quotas and cost controls.

## Room and match
- `room:create { displayName, gameMode, maxPlayers }` — creates a room (solo, duo or squad; prototype cap 50).
- `room:join { code, displayName }` — joins an open lobby.
- `player:ready boolean` — sets ready state.
- `fighter:update FighterSpec` — validates lobby fighter data.
- `arena:update ArenaSpec` — host-only lobby arena edit.
- `room:settings { maxPlayers, durationSeconds, gameMode }` — host-only settings.
- `match:start` — host starts after readiness checks.
- `player:move { x, z }` — server bounds coordinates and checks movement speed.
- `ai:task:start { kind: "evolving" | "repairing" }` — background task lifecycle; match continues.

## Profiles, ranks and H-Coins
- `GET /leaderboards` — rank-ordered profile list.
- `GET /profiles/:id` — public profile and H-Coins transaction history.
- Match placements award fixed XP, rank points and H-Coins; approved tournament results can credit H-Coins.
- The ledger and profiles are currently in memory. No real-money purchase endpoint is enabled; verified payment and age/guardian safeguards are future work.

## Tournament API
- `GET /tournaments`, `GET /tournaments/:id`.
- `POST /tournaments` — requires `TOURNAMENT_ADMIN_KEY` and `x-admin-key`.
- `POST /tournaments/:id/results` — same admin authorization, only after judging.
- Socket `tournament:join` and `tournament:submit` — one frozen submission per joined participant.

## Validation
Run `npm run build` and `npm test`. CI checks both.

## Production warning
This is not production-ready. Rooms and tournaments are in memory and socket IDs are temporary identities. Before public release add authenticated accounts, PostgreSQL persistence, distributed room coordination, rate limits, reconnect/resume, server-authoritative physics, abuse prevention, audit logs, moderation, payment verification and load tests. Never run player-generated code inside the live match process.
