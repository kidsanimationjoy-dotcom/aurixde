# HACKATHON regional deployment guide

## What this setup supports today

The current server can run one authoritative room process per regional endpoint. Authenticated friends and room invitations are stored in PostgreSQL. A friend accepting an invitation can reconnect to the inviter's configured region endpoint before joining the room.

The Redis adapter distributes Socket.IO events and TTL presence. The global queue also uses Redis to create cross-region match tickets and select a region using client RTT measurements, but it does not share authoritative room state between instances. With a shared Redis endpoint, authenticated players can enter a global queue from different regions. The ticket assigns one exact host instance and redirects the group there. This first version does not measure client latency, so it is not yet latency-optimized matchmaking.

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

- A Redis-backed global matchmaking coordinator and presence store.
- Client-to-region latency probes and server health/capacity checks.
- A region-selection policy that groups players in an acceptable-latency region.
- Cross-instance room ownership and state coordination, or dedicated authoritative match servers.
- Distributed Socket.IO adapter and reconnect state.
- Load, latency, reconnect, abuse and failure testing in each region.

Until these components are deployed, do not describe public matchmaking as worldwide or multi-region. Private friend invitations can cross regions using the shared database and direct region URL, but public queues remain region-local.
