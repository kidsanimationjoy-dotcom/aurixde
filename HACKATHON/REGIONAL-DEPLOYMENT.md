# HACKATHON regional deployment guide

## What this setup supports today

The current server can run one authoritative room process per regional endpoint. Authenticated friends and room invitations are stored in PostgreSQL. Accepting an invitation returns the inviter's exact region URL and server instance ID so the client can reconnect to the room-owning instance before joining.

The Redis adapter distributes Socket.IO events and TTL presence. The global queue uses Redis to create cross-region match tickets. The client measures HTTP RTT to configured region health endpoints; the queue selects a region that minimizes the group's worst measured RTT, with average RTT as a tie-break. A ticket assigns one exact host instance and redirects the group there. This is a first-pass latency heuristic, not a guarantee of good in-match network quality.

## First public region

1. Deploy `server/docker-compose.yml` on a host with a stable public address.
2. Copy `server/.env.docker.example` to `server/.env` and set strong unique secrets.
3. Set `SERVER_REGION=africa-west` (or the actual region), a stable `SERVER_INSTANCE_ID`, `PUBLIC_SERVER_URL=https://<this-exact-server-host>`, and the exact `ALLOWED_ORIGIN`.
4. Put an HTTPS reverse proxy in front of port 3001. Do not expose the PostgreSQL port.
5. Start with `docker compose up --build -d` from the `server` directory.
6. Verify `/health`, account registration/login, friend requests, room creation and a two-player matchmaking test before inviting real players.
7. Set `AUTH_REQUIRED=true` for the public deployment.

## Region endpoint directory and latency probing

Set the same `REGION_ENDPOINTS_JSON` array on every regional server. Each region must have one direct, stable game-server endpoint and a stable instance ID. Example:

```json
[
  { "region": "africa-west", "url": "https://africa-game.example", "instanceId": "africa-west-1-a" },
  { "region": "europe-west", "url": "https://europe-game.example", "instanceId": "europe-west-1-a" }
]
```

The current server's own entry must exactly match its `SERVER_REGION`, `SERVER_INSTANCE_ID` and `PUBLIC_SERVER_URL`. The game client can load `/regions`, ping each endpoint's `/health`, and send the measured round-trip times with its matchmaking request. The Redis coordinator chooses the configured endpoint with the lowest worst-case measured latency across the selected group, using average latency as a tie-break. If players have no common measurement, it falls back to the majority server instance.

This is client-measured RTT, not a guarantee of stable in-match latency. The first version does not yet check server capacity, packet loss or jitter, and clients can report inaccurate measurements. Keep the endpoint list limited to healthy, directly reachable instances.

## Adding another region

For each additional region:
- Deploy a separate game-server instance with its own stable, directly reachable `PUBLIC_SERVER_URL`.
- Set a unique `SERVER_REGION` and a stable, unique `SERVER_INSTANCE_ID` for each server process.
- Point every regional server at the same secured PostgreSQL database so accounts, friendships, invitations and progression are shared.
- Configure every instance with the same secured `REDIS_URL` to enable cross-instance Socket.IO event fan-out for live friend invites and broadcasts.
- Do not start a separate independent PostgreSQL database for each region if cross-region accounts and invites must work.
- Keep each `PUBLIC_SERVER_URL` pinned to the exact room-owning server instance. Do not place multiple independent in-memory room processes behind one undirected load balancer; the room owner must remain reachable.
- Test a friend invitation from one region to another. The recipient should refresh invitations, accept one, reconnect to the source URL and then join the room.

The included Compose file starts a local PostgreSQL service for a simple single-region deployment. For a multi-region deployment, configure the game-server container to use the shared external `DATABASE_URL` and omit the local database service from the additional region's deployment.

## What is still needed for true global matchmaking

- Server-capacity-aware admission and region selection, plus packet-loss/jitter measurements and in-match network-quality monitoring.
- A production policy for acceptable latency thresholds, queue expansion and fallback when no common region is suitable.
- Cross-instance room ownership and state coordination, or dedicated authoritative match servers.
- Distributed Socket.IO adapter and reconnect state.
- Load, latency, reconnect, abuse and failure testing in each region.

The Redis-backed global queue and region RTT routing are implemented in code, but they only operate across independently deployed regional endpoints that share the same Redis and PostgreSQL services. Until those endpoints are deployed and load-tested, do not claim a live worldwide player network. Private friend invitations can target an exact configured room owner, but that owner must remain online.
