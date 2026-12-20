# Player accounts and friends API

The server now has PostgreSQL-backed account and social API code. It is not globally deployed and requires a PostgreSQL instance configured by the operator.

## Setup

1. Create a private PostgreSQL database (PostgreSQL 13+).
2. Set `DATABASE_URL` in the server's deployment secrets. Set `DATABASE_SSL=true` when the provider requires TLS.
3. Install server dependencies and run `npm run db:migrate` from the `server` directory.
4. Test registration/login before enabling `AUTH_REQUIRED=true`.
5. Configure `ALLOWED_ORIGIN` to the exact game client origins before public deployment.

Never commit database credentials or real session tokens.

## Account API

- `POST /auth/register` — JSON: `{ "username": "Player_01", "password": "at-least-10-characters", "displayName": "Player" }`.
- `POST /auth/login` — same username/password fields; returns player, opaque access token and expiry.
- `GET /auth/me` — requires `Authorization: Bearer <accessToken>`.
- `POST /auth/logout` — revokes the bearer session.

Local passwords are hashed with Node's scrypt; session tokens are generated from cryptographic random bytes and only their SHA-256 hashes are stored. Auth routes have a basic per-IP attempt limiter. Production deployment should additionally use an edge/WAF rate limiter and TLS.

## Player names and Name Cards

- Every player receives one free Name Card (`name_cards_remaining = 1`).
- A player can use the free card to change their display name once. The account username and stable player UUID do not change.
- After the free card is used, the player must explicitly buy another Name Card for **5,000 Hackacoins**. The server locks the player row, checks the balance, records the debit in the durable currency ledger and adds one card in a PostgreSQL transaction. A later name change consumes the card in its own transaction.
- `GET /profile/me` returns the authenticated profile, Hackacoins balance and remaining Name Cards.
- `POST /profile/name-card/purchase` buys one Name Card for 5,000 Hackacoins. Insufficient balances are rejected without changing the balance or inventory.
- `POST /profile/name` accepts a display name and consumes one available Name Card. It never charges currency automatically; players must purchase a card first.

## Friends API

All endpoints below require the bearer token.

- `GET /friends` — friends with current in-process online presence.
- `GET /friends/requests` — incoming and outgoing pending requests.
- `POST /friends/requests` — JSON: `{ "username": "FriendHandle" }`.
- `POST /friends/requests/:id/respond` — JSON: `{ "decision": "accept" }` or `decline`.
- `DELETE /friends/:id` — remove a friendship.
- `POST /blocks/:id` — block a player, remove friendship and cancel pending requests.
- `GET /invites` — list unexpired room invitations.
- `POST /rooms/:code/invites` — invite a friend by username while you are in an open lobby.
- `POST /invites/:id/respond` — accept or decline; acceptance returns the room code and exact source server URL/instance so the client can reconnect to the correct room owner.
- `DELETE /blocks/:id` — unblock a player.

A friend request is only accepted by its intended receiver. Self-requests, blocked relationships, and duplicate pending requests are rejected. Public responses expose only player ID, username and display name.

## Public matchmaking

- Socket.IO `matchmaking:join` queues players by game mode. With shared Redis, the queue spans configured server regions; without Redis, it uses the local process queue.
- Current queue targets are 2 for solo, 4 for duo and 8 for squad.
- The queue prefers players with similar rank-point skill ratings, prevents duplicate queue entries, and supports `matchmaking:cancel`.
- When a group forms, the server creates a shared room and notifies all queued players; the room host starts the match.
- When `REDIS_URL` and `PUBLIC_SERVER_URL` are configured, a Redis-backed global queue can group authenticated players across server regions, assign a host instance, and redirect players to that exact instance. The client then claims the ticket with `matchmaking:claim`. It uses similar rank-point ratings and chooses the configured region with the lowest worst-case client-measured HTTP latency across the group, using average latency as a tie-break. If no common latency data is available, it falls back to the majority server instance.
- Without Redis, the server falls back to its local region queue. Global queue tickets expire after two minutes and players must claim their ticket on the assigned host instance.
- The first global queue uses client-measured HTTP round-trip time, but does not yet account for server capacity, packet loss, jitter or in-match network quality. A region may respond quickly to HTTP and still perform poorly during a match. Real regional deployment, capacity-aware routing, load tests and operational monitoring are still required.

## Socket.IO

When a valid `accessToken` is supplied in `socket.handshake.auth.accessToken`, the server binds the socket to the authenticated player's stable UUID. Gameplay room membership and profile events use that stable player ID; the socket ID is only a transport identifier. When `AUTH_REQUIRED=true`, unauthenticated sockets are rejected. During staged rollout, guest sockets remain available when that setting is false.

Authenticated friends receive `friends:presence` online/offline notifications. Room invitations are persisted for ten minutes and include the inviting region URL. When a player accepts an invite from another region, the client reconnects to that region before joining the room. This requires all regional instances to share the same PostgreSQL database and each instance to set its own `PUBLIC_SERVER_URL`. With a shared Redis adapter, real-time invite delivery can reach sockets on other instances and Redis TTL presence can show online status across those instances. Without shared Redis, presence and real-time delivery remain local; an offline or cross-region friend can refresh the persisted invite list. A reconnecting authenticated player rejoins their in-memory room within a 30-second grace period and receives `match:resume`. Redis TTL presence and distributed reconnect state are still required for multi-instance deployment.

## Remaining production gaps

- Authenticated player progression is hydrated from PostgreSQL. Match XP, rank points, wins and Hackacoins are now settled in a transaction with a unique per-player match result. Guest profiles remain in memory.
- Game rooms are still in-memory and bound to one server instance.
- Persistent room invitations are implemented for friends. Party invitations and persistent party membership still need integration.
- Redis Socket.IO fan-out, TTL presence and a Redis-backed global matchmaking ticket queue are implemented behind configuration. The client measures HTTP RTT to configured regions; the queue selects a region minimizing the group's worst measured RTT, then average RTT. These features are not evidence that regional servers are deployed or that real-world matchmaking has been load-tested.
- Authoritative rooms remain in-memory on one exact server instance. Cross-instance room migration/recovery, server-capacity-aware matchmaking, packet-loss/jitter-aware routing, regional orchestration, production monitoring, voice and a deployed global fleet remain outstanding.
- Configure a real managed PostgreSQL database and run end-to-end tests before turning on required authentication for real players.
