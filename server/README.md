# HACKATHON Realtime Server

Development-only authoritative room server.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: GET /health.

## Socket events

Client to server:
- room:create { displayName } — creates a six-character room; acknowledgement returns room snapshot.
- room:join { code, displayName } — joins an open lobby.
- player:ready boolean — toggles ready state.
- fighter:update FighterSpec — validates and saves a fighter in the lobby.
- arena:update ArenaSpec — host-only arena edit in the lobby.
- room:settings { maxPlayers, durationSeconds } — host-only settings.
- match:start — host starts when at least two players are present and joiners are ready.
- combat:attack targetPlayerId — server checks match state and cooldown.
- combat:repair — server applies a capped repair with cooldown.

Server to client:
- room:state — public room snapshot.
- match:countdown, match:started, match:finished.
- combat:hit, combat:repaired.
- game:error.

## Important
This is an early prototype. It currently uses in-memory rooms and socket IDs as temporary player identities. Do not expose it as a public production service until authentication, persistence, distributed room coordination, rate limits, reconnect handling, moderation and load tests are implemented.

## Validation

Run `npm run build` and `npm test` before opening a pull request. GitHub Actions runs both checks for server changes.
