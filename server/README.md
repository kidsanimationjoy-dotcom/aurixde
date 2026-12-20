# HACKATHON Realtime Server

Development prototype for rooms, one in-game AI chat, background AI tasks and tournament flows.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

## Unified AI chat and specialist routing

The player uses one chat interface. The client may send `ai:chat { messages, specialist }`, where specialist is `general`, `code`, `visual`, or `world`. If omitted, it uses `general`. The server routes the request to a configured provider without exposing provider keys to game clients.

- Primary provider supports OpenAI-compatible `/chat/completions` endpoints, or Anthropic Messages API when `AI_PROVIDER_KIND=anthropic`.
- Optional second Anthropic provider can handle general and code requests.
- `GET /ai/status` reports configured provider IDs, model IDs and available text specialists; it never returns API keys.
- Provider keys belong only in server environment variables. Never bundle them in Android or Windows builds.
- AI-generated code is untrusted preview content. It is not executed or deployed by this gateway.
- Visual and world specialists currently produce structured creative briefs, not rendered 3D models or images. External asset-generation integrations require their own provider credentials, model-specific API adapters, output validation, licensing checks and storage.

Set `AI_CHAT_ENABLED=true`, then configure a primary provider in `.env`. To add the Anthropic specialist, set `ANTHROPIC_ENABLED=true`, `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`. Do not commit real keys. The prototype applies an 8-request-per-minute limit per temporary socket session; production needs authenticated account quotas, budgets, timeouts, retries and usage metering.

## Room and match
- `room:create { displayName, gameMode, maxPlayers }` — creates a room (solo, duo or squad; prototype cap 50).
- `room:join { code, displayName }` — joins an open lobby.
- `player:ready boolean` — sets ready state.
- `fighter:update FighterSpec` — validates lobby character data.
- `arena:update ArenaSpec` — host-only lobby arena edit.
- `room:settings { maxPlayers, durationSeconds, gameMode }` — host-only settings.
- `ai:task:start { kind: "evolving" | "repairing" }` — background task lifecycle; match continues.

## Profiles, ranks and H-Coins
- `GET /leaderboards` — rank-ordered profile list.
- `GET /profiles/:id` — public profile and H-Coins transaction history.
- Match placements award fixed XP, rank points and H-Coins; approved tournament results can credit H-Coins.
- The ledger and profiles are currently in memory. No real-money purchase endpoint is enabled.

## Tournament API
- `GET /tournaments`, `GET /tournaments/:id`.
- `POST /tournaments` — requires `TOURNAMENT_ADMIN_KEY` and `x-admin-key`.
- `POST /tournaments/:id/results` — same admin authorization, only after judging.
- Socket `tournament:join` and `tournament:submit` — one frozen submission per joined participant.

## Validation
Run `npm run build` and `npm test`. CI checks both.

## Production warning
This is not production-ready. Rooms and tournaments are in memory and socket IDs are temporary identities. Before public release add authenticated accounts, PostgreSQL persistence, distributed room coordination, rate limits, reconnect/resume, abuse prevention, audit logs, moderation and load tests. Never run player-generated code inside the live match process.
