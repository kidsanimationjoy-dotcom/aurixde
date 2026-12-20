# HACKATHON realtime protocol (prototype)

Transport: Socket.IO over WebSocket with polling fallback. A client connection receives a server socket ID. The prototype uses that ID as a temporary player identity; production must replace it with an authenticated account ID and signed session.

## Client to server

| Event | Payload | Rule |
|---|---|---|
| room:create | { displayName } | Creates a lobby; caller becomes host. |
| room:join | { code, displayName } | Lobby only; room capacity enforced. |
| player:ready | boolean | Lobby only. |
| fighter:update | FighterSpec | Lobby only; server validates against the approved schema. |
| arena:update | ArenaSpec | Host only, lobby only. |
| room:settings | { maxPlayers, durationSeconds } | Host only; server clamps values. |
| match:start | none | Host only; at least two players and all non-host players ready. |
| combat:attack | target player ID | Active match only; server applies cooldown and damage. |
| combat:repair | none | Active match only; bounded healing and cooldown. |

## Server to client

- room:state — authoritative room snapshot.
- match:countdown — countdown before play.
- match:started — match start and server end timestamp.
- combat:hit — confirmed damage event.
- combat:repaired — confirmed repair event.
- match:finished — final standings and reason.
- game:error — rejected action and readable reason.

## Important limitations before public launch

This is an early room/match logic slice, not a finished fighting game. It does not yet implement physics, movement, hitboxes, latency compensation, reconnect/resume, accounts, database persistence, tournament brackets, AI model calls, asset moderation, or anti-cheat. Combat events currently validate room membership and cooldowns, but need authoritative spatial/range checks once the 3D simulation is integrated. In-memory rooms disappear when the server restarts. Do not expose this prototype as a production public game server.

## Background AI tasks

The AI task lifecycle is available during an active match and never pauses gameplay.

- Client -> server: `ai:task:start` with `{ "kind": "evolving" }` or `{ "kind": "repairing" }`.
- Server -> room: `ai:task:started` with player ID, task kind, duration and `gameplayPaused: false`.
- Server -> room: `ai:task:progress` with player ID, task kind and percentage.
- Server -> room: `ai:task:completed` when finished. Repairing restores a bounded amount of health; Evolving increments a progression marker but currently applies no competitive combat-stat increase.
- Server -> requesting player: `game:error` when the player is defeated, a task is already active, health is full for repair, or the task is cooling down.

Current prototype durations: Evolving 8 seconds; Repairing 6 seconds. Evolving cooldown: 30 seconds; AI Repairing cooldown: 20 seconds. These are prototype values and should become configurable game-design settings. Tasks are canceled when the match ends or the player disconnects. The current implementation simulates task timing; it is not yet connected to an actual AI model or asset-generation service.
