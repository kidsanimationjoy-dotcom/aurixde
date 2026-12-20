# HACKATHON Realtime Server

Development prototype for rooms, one in-game AI chat, background AI tasks and tournament flows.

## Local AI setup (no API keys)

HACKATHON is configured to use a locally running Ollama server. No paid inference API, provider account, or API key is required.

1. Install Ollama on the Windows PC that will host the HACKATHON server.
2. Run the consent-based Windows setup script from the repository root: `powershell -ExecutionPolicy Bypass -File server/scripts/setup-local-ai.ps1`. It checks Ollama, asks before downloading, and supports `qwen3:4b` or `qwen3:8b`.
3. Confirm the local model runner responds at `http://127.0.0.1:11434`.
4. Copy `.env.example` to `.env`, set `AI_CHAT_ENABLED=true`, and keep `OLLAMA_BASE_URL=http://127.0.0.1:11434`.
5. Start the game server with `npm run dev`.
6. Open `GET /ai/status` to see whether Ollama is reachable and which models are installed.

The default `qwen3:8b` model is a starting candidate, not a claim that it will run smoothly on every PC. Model weights use disk space and inference needs RAM/VRAM; select a smaller quantized model if the host hardware cannot load it. The server does not automatically download models or send prompts to a cloud provider.

The game client connects to the HACKATHON server. The server calls Ollama locally over loopback, so Android and Windows clients do not need their own model copies or API keys. If the server and Ollama run on different machines, configure a private trusted network endpoint and secure that network before exposing it.

## Unified AI chat and specialist routing

The player uses one chat interface. The client sends `ai:chat { messages, specialist }`, where specialist is `general`, `code`, `visual`, or `world`. If omitted, it uses `general`. All four currently route to the selected local text model with different system instructions.

- `GET /ai/status` reports chat routing, Ollama reachability, installed local model names and the selected model. It never returns credentials.
- AI-generated code is untrusted preview content. It is not executed or deployed by this gateway.
- Visual and world specialists currently produce structured creative briefs, not finished images or 3D models.
- Provider credentials are not part of this configuration. Do not add cloud API keys to game builds.

## Local image and 3D generation

Image and 3D generation are deliberately not represented as connected yet. The previous pay-per-use hosted generation adapter has been removed. The next local integrations will use a local image workflow runner and a separately installed 3D model service, with model weights and licences checked before use. Do not mistake a text brief for a generated asset.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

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
