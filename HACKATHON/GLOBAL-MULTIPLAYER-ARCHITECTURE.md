# HACKATHON Global Multiplayer Architecture

## Product goal

Players anywhere in the world can discover one another, add friends, form parties, invite friends to private rooms, and join public matchmaking. A player in Nigeria must be able to invite a friend in Europe, Asia, or the Americas without sharing a Wi-Fi network.

This document is the production architecture and implementation gate.

## Current implementation status (2026-12-20)

Implemented in the repository:
- PostgreSQL schema and migration runner for permanent player UUIDs, hashed sessions, friends, blocks, parties, room invitations, match results and H-Coin ledger events.
- Registration/login API with scrypt password hashing, revocable opaque sessions and authenticated Socket.IO identity.
- Friend requests, accept/decline, friend lists, block/unblock, Redis TTL online presence when configured and persisted room invitations.
- Cross-region private-room invitation redirect: invitations store the inviter region, public URL and exact server instance ID; the client can reconnect to that room-owning instance before joining, provided all regions share the same PostgreSQL database and each configures `PUBLIC_SERVER_URL`.
- Durable authenticated player progression and idempotent match/tournament H-Coin settlement.
- A local fallback matchmaking queue and a Redis-backed global queue for solo (2), duo (4) and squad (8); global tickets redirect players to one host instance and require a claim. Also includes 30-second reconnect grace for a still-running room.
- Optional Redis Socket.IO adapter for cross-instance event fan-out and a Redis-backed global matchmaking queue; neither replicates authoritative room state.
- Docker deployment starter with PostgreSQL, Redis and migration-on-start.
- Godot Android/Windows client account controls, friend controls, invite acceptance, region directory/ping selector and global matchmaking ticket controls.

Still not implemented/deployed:
- Regional capacity routing, packet-loss/jitter measurement and shared authoritative room state. The Redis queue selects by client-measured worst-case HTTP RTT, with average RTT as a tie-break; it falls back to group majority when latency data is missing.
- Capacity-aware cross-region routing, packet-loss/jitter evaluation and production validation across deployed regions. Latency-based endpoint selection exists in code but has not been validated on a live regional fleet.
- Multiple deployed regional game-server fleets, shared room-state coordination or cross-instance reconnect.
- Persistent party creation/membership and party matchmaking.
- End-to-end tests against a real configured PostgreSQL database, production monitoring, security review and load testing.

## Player identity comes first

Socket.IO socket IDs are temporary connection identifiers. They change after reconnects and must never be used as a player's permanent identity, friend ID, profile key, or account ownership key.

The first implementation phase now provides account registration/login, verified sessions, immutable player UUIDs, case-insensitive usernames, server-bound socket identity, multiple active sockets per account, and PostgreSQL-backed friend relationships. Production rollout still requires a configured database, mandatory authentication, shared region infrastructure and operational validation.

## Social graph and invitations

Persistent entities:
- `players(id, username, display_name, created_at)`
- `friend_requests(id, sender_id, recipient_id, status, created_at, updated_at)`
- `friendships(player_low_id, player_high_id, created_at)` with a unique pair constraint
- `blocks(blocker_id, blocked_id, created_at)`
- `party_members(party_id, player_id, role, joined_at)`
- `game_invites(id, sender_id, recipient_id, room_id, expires_at, status)`

Required rules:
- Friend request acceptance must be authorized by its recipient.
- Prevent self-requests, duplicate requests, duplicate friendships and requests to blocked accounts.
- Allow remove-friend, block, unblock, decline and cancel.
- Online presence uses Redis TTL records when a shared Redis endpoint is configured; without Redis it falls back to process-local presence.
- Room invitations persist for ten minutes, can be accepted only by the recipient, and store the inviter region URL for cross-region redirection. With a shared Redis adapter, live invitation events can reach connected friends across instances; persistent invite lists remain the offline fallback.
- Room join still validates room capacity, status, bans, party permissions and invitation expiry on the server.

## Global matchmaking

Matchmaking should use server-side queues partitioned by game mode, input/platform compatibility, party size, skill band and latency region.

Region selection:
1. Measure candidate region latency from the client to supported game gateways.
2. Prefer the lowest-latency healthy region that meets capacity and acceptable latency limits.
3. Expand to nearby regions after a short wait, but only when measured latency remains within the configured maximum.
4. Never silently put a player into a severely lagging region just to fill a match.
5. Group friends/parties atomically; never split a party to fill a team.

Start with regional gateways in Africa, Europe, Asia-Pacific and North America as deployment capacity permits. These are deployment targets, not claims that servers currently exist in those regions. Use actual player latency and operational cost to choose launch locations.

## Real-time game transport and authority

- Keep the server authoritative for match state, validation, player positions, match completion and reward outcomes.
- Clients send input/state intent; they do not decide hits, winners, placements or H-Coin awards.
- Use sequenced snapshots, bounded input rates, server timestamps and interpolation for remote players.
- Add reconnect tokens and a short grace window. Rejoin restores the authenticated player to the same match when the match is still active.
- Use WebSocket transport where possible, with polling fallback only where necessary.
- Voice should use a dedicated WebRTC SFU/media service, with consent, mute, report and block controls. Do not relay voice media through the game-state Socket.IO server.

## Horizontal scale and persistence

The current in-memory `rooms`, `ProgressionService`, tournament maps and socket state are single-process only. Multiple server instances would not share this data.

Production target:
- PostgreSQL for accounts, friends, parties, invitations, match records, tournament results and transactional Hackacoins ledger.
- Redis for ephemeral presence, matchmaking queues, party/lobby coordination, reconnect tickets, rate limits and Socket.IO cross-instance adapter.
- Socket.IO Redis adapter or an equivalent pub/sub layer for cross-instance room delivery.
- Dedicated regional authoritative game-server processes; route each match to one region and one authoritative host.
- Durable match settlement with unique match IDs and database uniqueness constraints so reconnects/retries cannot double-award coins.
- Health checks, autoscaling, graceful draining, metrics, tracing, structured logs, abuse controls and DDoS protection.

## Security and player safety

- Authenticate every socket and sensitive HTTP route.
- Validate payload schemas, payload size, event frequency and room membership server-side.
- Apply friend-request/invite rate limits and spam controls.
- Provide report, mute, block and privacy settings.
- Do not expose email, phone number, exact location or IP address in public profiles.
- Keep voice optional and use age-appropriate defaults and moderation/reporting controls.
- Keep secrets server-side; never put database or Redis credentials in game clients.

## Implementation phases

1. **Identity and persistence:** account UUID, session auth, PostgreSQL migrations and authenticated socket middleware. Required before permanent friends.
2. **Friends and parties:** request/accept/remove/block, presence, party invites and offline invite inbox.
3. **Global room service:** private room codes, access controls, invitations and reconnect.
4. **Regional matchmaking:** queues for solo, duo, squad and planned 1v1/2v2/4v4/team modes; latency-aware expansion and party preservation.
5. **Multi-region operations:** deploy regional gateways and authoritative match servers, Redis adapter, health-based routing and observability.
6. **Voice and social safety:** optional WebRTC voice, mute/block/report and moderation workflow.
7. **Load and resilience testing:** simulated concurrent connections, packet loss, high latency, region failover, reconnect storms, queue fairness, exploit tests and match settlement idempotency.

## Current repository status

The server authenticates persistent player UUIDs, stores accounts/friends/invitations and progression in PostgreSQL, uses Redis TTL presence and a Redis Socket.IO adapter, and has a Redis-backed global matchmaking queue. The Godot client can probe configured regional endpoints, verify exact server instance IDs and submit RTT measurements. The queue groups players by rank points, selects the region with the lowest worst-case measured HTTP latency (average as tie-break), issues a match ticket, and redirects players to the exact host instance. Private friend invitations are also bound to the exact room-owning instance.

Live room state remains in memory on its owning server process. The global matchmaking code and multi-service integration tests pass, but a multi-region fleet has not been deployed. Regional capacity routing, packet-loss/jitter evaluation, shared authoritative room-state replication, production operations and voice are not implemented. Do not describe worldwide service as live until regional infrastructure is deployed and end-to-end tested.
