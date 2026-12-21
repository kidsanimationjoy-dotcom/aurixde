# HACKATHON Realtime Server

The HACKATHON server currently provides the prototype room server, account and social APIs, regional single-process matchmaking, progression settlement and one in-game AI chat endpoint.

## Run locally

```bash
npm install
npm run dev
```

Default port: 3001. Liveness endpoint: `GET /health`. Readiness endpoint: `GET /ready` (returns HTTP 503 while a configured Redis dependency is unavailable or required authentication is not configured). Regional directory: `GET /regions`, returning configured region URLs and instance IDs.

## Docker deployment starter

The repository includes a Dockerfile and Compose setup for one regional game server plus PostgreSQL.

1. Copy `.env.docker.example` to `.env` and replace every placeholder. Use a long random PostgreSQL password and a separate tournament admin secret.
2. Set `PUBLIC_SERVER_URL` to the public HTTPS URL that points to this exact regional server instance.
3. Set `ALLOWED_ORIGIN` to the exact game client origin(s).
4. Put an HTTPS reverse proxy/load balancer in front of `127.0.0.1:3001` and configure DNS/TLS. Compose binds the game server to loopback so port 3001 is not directly exposed on public interfaces. Do not expose PostgreSQL or Redis publicly.
5. From the `server` directory, run:

```bash
docker compose up --build -d
docker compose logs -f game-server
```

The container runs as the unprivileged `node` user, applies the numbered migrations before starting the server, and exposes a Docker health check backed by `GET /ready`. PostgreSQL data is stored in the `hackathon-postgres` Docker volume; configure scheduled backups before real player data is used. For multiple regions, deploy a separate server instance per region, use the same secured PostgreSQL database, and set a distinct `SERVER_REGION` and `PUBLIC_SERVER_URL` for each instance. This setup does not yet provide a distributed matchmaking queue or shared live room state across instances.

AI chat is disabled by default. If enabling llama.cpp from inside Docker, the local runner URL must point to a reachable host service (not the container's own `127.0.0.1`).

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

Room invitations expire after ten minutes. They store the inviter's region, exact `PUBLIC_SERVER_URL` and `SERVER_INSTANCE_ID`; accepting an invitation from another region redirects the game client to that exact room-owning instance before it joins the room. For this to work, all region instances must share the same PostgreSQL database. Friend requests, blocks and invitations are stored in PostgreSQL.

### Socket.IO identity and reconnect

Pass the bearer token in `socket.handshake.auth.accessToken`. The server resolves the stable player UUID from the verified session; it never trusts a client-supplied player ID. Authenticated players receive their stored progression before gameplay handlers are enabled.

A disconnected authenticated player has a 30-second in-process grace period. Reconnecting with the same valid session restores membership in that still-running room and emits `match:resume`. A server process crash or reconnect to another server does not restore a room yet.

### Public matchmaking

- Socket `matchmaking:join { gameMode: "solo" | "duo" | "squad" }`.
- Socket `matchmaking:cancel`.
- Socket `matchmaking:claim { ticketId }` is used after a global ticket redirects a player to its host instance.
- Current queue targets: 2 solo, 4 duo, 8 squad.
- With `REDIS_URL` and `PUBLIC_SERVER_URL` configured, authenticated players enter a shared Redis queue across regions. The game client loads `/regions`, verifies each `/health` response matches the configured region and instance ID, and measures HTTP round-trip time to each configured region. A match ticket chooses the endpoint that minimizes the group's worst measured RTT, then uses average RTT as a tie-break. Clients reconnect to that exact instance and claim the ticket using `matchmaking:claim`. If there is no common latency data, the queue falls back to the majority server instance. This requires authenticated accounts, a shared `REGION_ENDPOINTS_JSON` list, and a stable, unique `SERVER_INSTANCE_ID` per server process.
- Without Redis, the server falls back to the local in-process region queue.
- The Redis queue prevents a player from joining multiple queues, expires abandoned entries and uses two-minute match tickets.

This is the first latency-aware cross-region queue implementation. It uses client-measured HTTP RTT only; it does not yet account for server capacity, packet loss, jitter or in-match network quality, so a selected region may still perform poorly. Each `PUBLIC_SERVER_URL` must identify the exact room-owning instance; do not send players through a load balancer that can route them to another in-memory room process. Keep `SERVER_INSTANCE_ID` stable across restarts and unique between instances. Shared Redis and PostgreSQL are required across regions. The Redis adapter distributes socket events and presence, but authoritative room state remains on the host instance.

## Profiles, Hackacoins and match results

Authenticated player XP, rank points, wins and Hackacoins are loaded from PostgreSQL. Match result settlement uses a transaction and a unique player/match record to prevent duplicate rewards. Authenticated tournament H-Coin rewards also use the durable transaction ledger. Guest profiles remain in memory.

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

This is not yet a completed worldwide service. Redis-backed global queue tickets, Socket.IO event fan-out and TTL presence are implemented, and CI exercises Redis/PostgreSQL integration. However, room state and tournaments remain in memory on their owning server process. There is no deployed multi-region fleet, cross-instance room recovery/migration, capacity-aware routing, packet-loss/jitter-aware routing, voice system or production operations. Database-backed accounts, friends, invitations and authenticated progression are implemented; real deployment still needs managed infrastructure, security review, operational monitoring, stronger edge rate limiting and multi-region load/resilience tests. Never execute player-generated code inside the live server process.
