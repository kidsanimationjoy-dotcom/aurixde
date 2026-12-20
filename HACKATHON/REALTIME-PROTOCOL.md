# HACKATHON realtime protocol (prototype)

Transport: Socket.IO over WebSocket with polling fallback. A connection receives a temporary socket ID. Production must replace this with an authenticated account/session identity.

## Room and match events

| Client event | Payload | Rule |
|---|---|---|
| room:create | { displayName, gameMode, maxPlayers } | Creates a lobby; gameMode is solo, duo or squad; capacity is clamped to 2–50. |
| room:join | { code, displayName } | Lobby only; capacity enforced. |
| player:ready | boolean | Lobby only. |
| fighter:update | FighterSpec | Lobby only; server validates the approved schema. |
| arena:update | ArenaSpec | Host only, lobby only. |
| room:settings | { maxPlayers, durationSeconds, gameMode } | Host only; server clamps values. |
| match:start | none | Host only; requires at least two players and ready joiners. |
| player:move | { x, z } | Active match only; server bounds coordinates and checks movement speed. |
| combat:attack | target player ID | Active match only; server checks team, range and cooldown. |
| combat:repair | none | Active match only; bounded repair and cooldown. |

## Background AI tasks

- Client: `ai:task:start` with `{ "kind": "evolving" }` or `{ "kind": "repairing" }`.
- Server: `ai:task:started`, `ai:task:progress`, `ai:task:completed`.
- These tasks never pause the match. Repairing applies bounded server-controlled health restoration. Evolving currently records progression only; it does not grant unbalanced combat stats.
- Tasks stop on match end or disconnect.
- Current timing is simulated. No AI model or generated-asset pipeline is connected yet.

## Tournament HTTP and Socket.IO API

- `GET /tournaments` — list current events and public metadata.
- `GET /tournaments/:id` — fetch a tournament snapshot.
- `POST /tournaments` — admin-only creation; requires `TOURNAMENT_ADMIN_KEY` and the `x-admin-key` header.
- `POST /tournaments/:id/results` — admin-only result publication after judging.
- Socket `tournament:join` — enter a live event.
- Socket `tournament:submit` — freeze one submission per participant; the server stores a SHA-256 content hash and rejects later edits.

Tournament manager state is in memory and is lost on restart. The API is a prototype and needs account identity, database persistence, audit logs, scoring review and appeal workflows before public events.

## Server to client events

- `session:welcome` — temporary player/socket identity.
- `room:state` — authoritative room snapshot.
- `match:countdown`, `match:started`, `match:spawn`, `match:finished`.
- `player:moved` — validated remote position.
- `zone:state`, `zone:damage`.
- `combat:hit`, `combat:repaired`.
- `ai:task:started`, `ai:task:progress`, `ai:task:completed`.
- `game:error` — rejected action and readable reason.

## Production limitations

This remains an early multiplayer slice. It does not yet include authentication, persistent accounts, database-backed rooms, distributed matchmaking, reconnect/resume, lag compensation, complete server-authoritative 3D physics, moderation, a live AI gateway, payment verification, a Hackacoins ledger or load-tested regional infrastructure. Do not expose it as a production public game service.
