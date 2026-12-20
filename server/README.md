# HACKATHON Realtime Server

Development prototype for rooms, one in-game AI chat, background AI tasks and tournament flows.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

## Unified AI chat and specialist routing

The player uses one chat interface. The client may send `ai:chat { messages, specialist }`, where specialist is `general`, `code`, `visual`, or `world`. If omitted, it uses `general`. The server routes requests to configured providers without exposing provider keys to game clients.

- Primary provider supports OpenAI-compatible `/chat/completions` endpoints, or Anthropic Messages API when `AI_PROVIDER_KIND=anthropic`.
- Optional second Anthropic provider can handle general and code requests.
- `GET /ai/status` reports configured chat providers and asset-generation availability; it never returns API keys.
- Provider keys belong only in server environment variables. Never bundle them in Android or Windows builds.
- AI-generated code is untrusted preview content. It is not executed or deployed by this gateway.
- Visual and world specialists produce structured creative briefs.

## Image and 3D asset generation

The optional fal queue adapter supports an allowlisted image model (`fal-ai/nano-banana-2`) and text-to-3D model (`tripo3d/h3.1/text-to-3d`). It is disabled by default and requires `FAL_ENABLED=true` plus a server-side `FAL_KEY`.

- Socket `ai:asset:generate { kind: "image" | "model3d", prompt }` submits a queued job and returns a job ID.
- Socket `ai:asset:status { jobId }` checks progress and returns the completed provider result.
- Jobs are owner-bound to the current socket session and stored in memory; reconnect persistence and durable asset storage are not implemented.
- Prompts are limited to original, non-combat creative assets. The gateway applies a basic safety filter, not a complete moderation system.
- The adapter does not download or permanently store generated files. Provider media URLs may expire; production needs validated downloads, malware/content checks, licensing review, storage and asset import validation.
- Generation is pay-per-use. Keep it disabled until the account owner has reviewed pricing and explicitly configured billing credentials.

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
