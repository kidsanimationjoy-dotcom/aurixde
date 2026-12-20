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

## Friends API

All endpoints below require the bearer token.

- `GET /friends` — friends with current in-process online presence.
- `GET /friends/requests` — incoming and outgoing pending requests.
- `POST /friends/requests` — JSON: `{ "username": "FriendHandle" }`.
- `POST /friends/requests/:id/respond` — JSON: `{ "decision": "accept" }` or `decline`.
- `DELETE /friends/:id` — remove a friendship.
- `POST /blocks/:id` — block a player, remove friendship and cancel pending requests.
- `DELETE /blocks/:id` — unblock a player.

A friend request is only accepted by its intended receiver. Self-requests, blocked relationships, and duplicate pending requests are rejected. Public responses expose only player ID, username and display name.

## Socket.IO

When a valid `accessToken` is supplied in `socket.handshake.auth.accessToken`, the server binds the socket to the authenticated player's stable UUID. Gameplay room membership and profile events use that stable player ID; the socket ID is only a transport identifier. When `AUTH_REQUIRED=true`, unauthenticated sockets are rejected. During staged rollout, guest sockets remain available when that setting is false.

Authenticated friends receive `friends:presence` online/offline notifications. Presence is currently in-process only; Redis TTL presence and cross-region fan-out are still required for multi-instance deployment.

## Remaining production gaps

- Player progression and H-Coins are still backed by the existing in-memory progression service; they are not yet restored from or settled transactionally into PostgreSQL.
- Game rooms are still in-memory and bound to one server instance.
- Friend invitations are not yet connected to party/room invites.
- No Redis adapter, distributed matchmaking, regional game servers, reconnect restore or deployed global infrastructure exists yet.
- Configure a real managed PostgreSQL database and run end-to-end tests before turning on required authentication for real players.
