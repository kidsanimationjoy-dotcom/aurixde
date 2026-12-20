# HACKATHON Realtime Server

Development prototype for rooms, one in-game AI chat, background AI tasks and tournament flows.

## Local AI setup (no API keys)

HACKATHON uses **llama.cpp** as its local text-inference runtime. It serves a local OpenAI-compatible API; the game server connects to that local endpoint without an API key. No paid inference API or hosted provider account is required.

1. Install a current llama.cpp release on the trusted Windows PC that will host the HACKATHON server. Official project: https://github.com/ggml-org/llama.cpp
2. Choose a compatible GGUF model only after checking its licence, quantization, disk footprint and the host's available RAM/VRAM.
3. Start the local server bound to loopback only, for example at `http://127.0.0.1:8080`. Do not expose the inference port publicly.
4. Copy `.env.example` to `.env`, set `AI_CHAT_ENABLED=true`, and configure `LOCAL_LLM_BASE_URL=http://127.0.0.1:8080/v1` and `LOCAL_LLM_MODEL` to the model identifier reported by the server.
5. Start HACKATHON with `npm run dev`.
6. Open `GET /ai/status` to check local runner reachability and loaded model IDs.

The server does not silently fall back to a hosted model. Model downloads are separate and must be explicitly approved. Quantization and context length materially affect memory use and speed; no single model size is guaranteed to work on every PC.

The Android and Windows game clients connect to the HACKATHON application server. In the first deployment phase, the model runs on the trusted server-host PC, not inside each game client. This avoids requiring each Android device to store model weights. A future fully offline Android runtime would need a separate native inference integration and device-by-device performance testing.

## Unified AI chat and specialist routing

The player uses one chat interface. The client sends `ai:chat { messages, specialist }`, where specialist is `general`, `code`, `visual`, or `world`. If omitted, it uses `general`. All four currently route to the selected local text model with different system instructions.

- `GET /ai/status` reports chat routing, local runner reachability, loaded model IDs and selected model. It never returns credentials.
- AI-generated code is untrusted preview content. It is not executed or deployed by this gateway.
- Visual and World currently produce structured creative briefs, not finished images or 3D models.
- The local inference endpoint is loopback-only by default. Do not configure an untrusted remote host.

## Local image and 3D generation

Image and 3D generation are not represented as connected yet. The next local integrations will use a local image workflow runner and a separately installed 3D asset worker, with model weights, hardware requirements and licences checked before use.

## Run
    npm install
    npm run dev

Default port: 3001. Health endpoint: `GET /health`.

## Room and match
- `room:create { displayName, gameMode, maxPlayers }` — creates a room (prototype cap 50).
- `room:join { code, displayName }` — joins an open lobby.
- `player:ready boolean` — sets ready state.
- `fighter:update FighterSpec` — validates lobby character data.
- `arena:update ArenaSpec` — host-only lobby arena edit.
- `room:settings { maxPlayers, durationSeconds, gameMode }` — host-only settings.
- `ai:task:start { kind: "evolving" | "repairing" }` — background task lifecycle; session continues.

## Profiles and creator credits
- `GET /leaderboards` — rank-ordered profile list.
- `GET /profiles/:id` — public profile and transaction history.
- Profiles and credits are currently in memory. No real-money purchase endpoint is enabled.

## Tournament API
- `GET /tournaments`, `GET /tournaments/:id`.
- `POST /tournaments` — requires `TOURNAMENT_ADMIN_KEY` and `x-admin-key`.
- `POST /tournaments/:id/results` — same admin authorization, only after judging.
- Socket `tournament:join` and `tournament:submit` — one frozen submission per joined participant.

## Validation
Run `npm run build` and `npm test`. CI checks both.

## Production warning
This is not production-ready. Rooms and tournaments are in memory and socket IDs are temporary identities. Before public release add authenticated accounts, PostgreSQL persistence, distributed room coordination, rate limits, reconnect/resume, abuse prevention, audit logs, moderation and load tests. Never run player-generated code inside the live server process.
