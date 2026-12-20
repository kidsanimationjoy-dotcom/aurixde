# Persistent identity and social database foundation

## Status

This is the first database foundation for global multiplayer. The PostgreSQL migration is present, but the live Socket.IO server still uses ephemeral socket IDs and in-memory profiles/rooms. **Do not advertise persistent accounts, friends, parties, or global matchmaking as operational yet.**

## Migration

Apply `server/migrations/0001_global_identity_social.sql` to a PostgreSQL 13+ database using the project's deployment migration process.

The schema provides:

- Stable UUID player IDs and case-insensitive unique usernames.
- Local or external-provider identity slots. Local password hashes are required for local accounts; raw passwords must never be stored.
- Revocable sessions with only token hashes stored.
- Friend requests, canonical friendship pairs, and block relationships.
- Parties, membership, and expiring game invitations.
- A durable Hackacoins ledger with a database uniqueness key for idempotent event settlement.

## Security and implementation rules

1. A client must never choose its authenticated player ID. Resolve identity only from a verified session token.
2. Generate opaque session tokens with a cryptographically secure random generator; store a cryptographic hash of the token, compare hashes safely, expire sessions, and support revocation.
3. Hash passwords with a maintained password-hashing algorithm such as Argon2id or scrypt. Never log passwords, tokens, or token hashes.
4. Normalize usernames consistently and rely on database uniqueness to handle races.
5. Accept a friend request only when the authenticated user is its receiver. Prevent self-requests, duplicate pending requests, blocked relationships, and duplicate friendships.
6. Presence is transient and belongs in Redis or an equivalent TTL store, not the durable player row.
7. A socket reconnect must authenticate the same stable player UUID. Socket IDs remain connection identifiers only.
8. Hackacoins must be updated in a database transaction that locks/updates the player's balance and inserts the unique ledger event. A duplicate event must not credit twice.
9. Do not expose email, phone, session details, IP addresses, or precise location in public player profiles.
10. Database credentials must be deployment secrets, never committed to the repository.

## Next server implementation milestone

The server currently has no PostgreSQL driver, migration runner, account endpoints, password-hashing dependency, or authenticated Socket.IO middleware. Add and test those as one coherent change before switching existing gameplay handlers away from socket IDs. Then implement friend request/accept/remove/block endpoints and party invitations against this schema.

## Environment configuration planned

- `DATABASE_URL`: private PostgreSQL connection string.
- `SESSION_TOKEN_TTL_SECONDS`: bounded session lifetime.
- `SESSION_HASH_SECRET`: deployment-only secret if keyed token hashing is selected.

These variables are documentation only until the database adapter and session service are implemented. Never place real values in `.env.example`.
