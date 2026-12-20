# HACKATHON Realtime Server

The HACKATHON server currently provides the prototype room server, account and social APIs, regional single-process matchmaking, progression settlement and one in-game AI chat endpoint.

## Run locally

```bash
npm install
npm run dev
```

Default port: 3001. Health endpoint: `GET /health`.

## Persistent player accounts

Use PostgreSQL 13+ for durable accounts and social features.

1. Create a PostgreSQL database.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`. Set `DATABASE_SSL=true` if your database provider requires TLS.
3. Apply both numbered migrations:

```bash
npm run db:migrate
```

4. Start the server and test `POST /auth/register` and `POST /auth/login`.
5. Set `AUTH_REQUIRED=true` for a deployment that must reject guest sockets. Keep it false only during a deliberate guest-mode development rollout.
6. Set `ALLOWED_ORIGIN` to the exact client origins, `SERVER_REGION` to the deployment region (for example, `africa-west`), and `PUBLIC_SERVER_URL` to this region's public HTTPS URL.

Passwords are hashed with Node scrypt. Opaque session tokens are generated using cryptographic randomness; only token hashes are stored in PostgreSQL. The game client holds its token in memory and asks the player to sign in again after restarting the app.

### Account API

- `POST /auth/register` — `{ username, password, displayName }`.
- `POST /auth/login` — returns player identity, access token and expiry.
- `GET /auth/me` — bearer-token authenticated.
- `POST /auth/logout` — revokes the session and disconnects that player's live sockets.
- `GET /profiles/:id` — authenticated; only the signed-in player's private progression profile is returned.
- `GET /leaderboards` — public ranking list, backed by PostgreSQL when configured.

### Friends and room invitations

All social endpoints require `Authorization: Bearer <accessToken>`.

- `GET /friends` — friends and current online status.
- `GET /friends/requests` — incoming and outgoing pending requests.
- `POST /friends/requests` — `{ username }`.
- `POST /friends/requests/:id/respond` — `{ decision: "accept" | "decline" }`.
- `DELETE /friends/:id` — remove a friend.
- `POST /blocks/:id` and `DELETE /blocks/:id` — block/unblock a player.
- `GET /invites` — list unexpired room invitations.
- `POST /rooms/:code/invites` — `{ username }`; the sender must be in that open lobby and the recipient must be a friend.
- `POST /invites/:id/respond` — `{ decision: "accept" | "decline" }`; acceptance returns the room code for the client to join.

Room invitations expire after ten minutes. They store the inviter's region and `PUBLIC_SERVER_URL`; accepting an invitation from another region redirects the game client to that region before it joins the room. For this to work, all region instances must share the same PostgreSQL database. Friend requests, blocks and invitations are stored in PostgreSQL.

### Socket.IO identity and reconnect

Pass the bearer token in `socket.handshake.auth.accessToken`. The server resolves the stable player UUID from the verified session; it never trusts a client-supplied player ID. Authenticated players receive their stored progression before gameplay handlers are enabled.

A disconnected authenticated player has a 30-second in-process grace period. Reconnecting with the same valid session restores membership in that still-running room and emits `match:resume`. A server process crash or reconnect to another server does not restore a room yet.

### Public matchmaking

- Socket `matchmaking:join { gameMode: "solo" | "duo" | "squad" }`.
- Socket `matchmaking:cancel`.
- Current queue targets: 2 solo, 4 duo, 8 squad.
- Players are queued by configured `SERVER_REGION` and mode; the queue prefers similar rank-point ratings.
- When enough players are found, the server creates a shared room and notifies all participants. The room host starts the match.

This is currently an in-memory queue on one server process. Private friend-room invitations can redirect across regions when all instances share PostgreSQL and publish their own `PUBLIC_SERVER_URL`. Public matchmaking itself is not yet worldwide distributed. Redis-backed queues, measured latency, automatic region selection and multiple regional game-server deployments are still required.

## Profiles, H-Coins and match results

Authenticated player XP, rank points, wins and H-Coins are loaded from PostgreSQL. Match result settlement uses a transaction and a unique player/match record to prevent duplicate rewards. Authenticated tournament H-Coin rewards also use the durable transaction ledger. Guest profiles remain in memory.

No real-money purchase, wallet or cash-out endpoint is enabled.

## Local AI setup (no API keys)

HACKATHON uses **llama.cpp** as its local text-inference runtime. It serves a local OpenAI-compatible API; the game server connects to that local endpoint without an API key.

1. Install a current llama.cpp release on the trusted Windows PC that will host the HACKATHON server. Official project: https://github.com/ggml-org/llama.cpp
2. Choose a compatible GGUF model only after checking its licence, quantization, disk footprint and the host's available RAM/VRAM.
3. Start the local server bound to loopback only, for example at `http://127.0.0.1:8080`. Do not expose the inference port publicly.
4. Set `AI_CHAT_ENABLED=true`, `LOCAL_LLM_BASE_URL=http://127.0.0.1:8080/v1` and `LOCAL_LLM_MODEL`.
5. Open `GET /ai/status` to check local runner reachability and loaded model IDs.

The server does not silently fall back to a hosted model. AI-generated code is untrusted preview content and is not executed or deployed by this gateway. Visual and World specialists currently produce creative briefs, not finished images or 3D models.

## Tournament API

- `GET /tournaments`, `GET /tournaments/:id`.
- `POST /tournaments` — requires `TOURNAMENT_ADMIN_KEY` and `x-admin-key`.
- `POST /tournaments/:id/results` — same admin authorization, only after judging.
- Socket `tournament:join` and `tournament:submit` — one frozen submission per joined participant.

Tournament definitions and participant records are still process-local; persistent tournament lifecycle storage is a separate remaining task.

## Validation

```bash
npm run build
npm test
```

CI runs both checks.

## Remaining production gaps

This is not yet a completed worldwide service. Rooms and tournaments remain in memory. Matchmaking and presence are single-process and single-region; there is no Redis adapter, global queue, latency-based region routing, multi-region game-server fleet, cross-instance reconnect, voice system or production deployment. Database-backed accounts and social endpoints are implemented, but they still need end-to-end tests against a real configured PostgreSQL instance, operational monitoring, stronger edge rate limiting, security review and load tests. Never execute player-generated code inside the live server process.
