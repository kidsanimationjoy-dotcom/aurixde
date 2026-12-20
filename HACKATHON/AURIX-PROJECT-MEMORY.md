# AURIX Project Memory

## Current implementation

The realtime server now has a durable, file-backed `ProjectMemoryStore` in `server/src/projectMemory.ts`.

It stores bounded, project-scoped entries with these categories:

- `decision`
- `requirement`
- `progress`
- `todo`
- `reference`

The store supports add, list, owner-scoped delete, restart reload, per-project entry limits, content validation, and atomic file replacement. The test suite covers restart persistence, owner/project isolation, validation, deletion, and oldest-entry eviction.

## Security and integration boundary

The store deliberately does not expose Socket.IO events or HTTP routes yet. The current game server uses transient socket session IDs in several player flows. A socket ID is not a durable account identity and must not be used as the owner key for private project memory.

Before exposing memory to clients, implement and verify:

1. A real authentication mechanism and stable account subject.
2. Authorization checks that derive the owner ID from the verified session, never from a client-supplied owner field.
3. A project membership/ownership check for every read, write, and delete.
4. A production persistence adapter with backups, retention, migration, and restore procedures.
5. Concurrency controls if more than one server process can write the same project memory.
6. Redaction rules for credentials, access tokens, personal data, and other secrets.
7. A memory review/edit/delete experience so players can inspect what AURIX retained.

## Current limitations

- This is local-server JSON persistence, not a distributed database.
- It is not encrypted at rest by this module.
- It does not perform semantic retrieval or automatic summarization.
- It is not yet wired into the AURIX chat prompt.
- A successful unit test is not a production deployment or multi-instance durability test.

## Next milestone

Add authenticated project identity, then build a retrieval layer that selects a small, relevant set of approved project memories for the single AURIX chat. Keep retrieval bounded and project-scoped. AURIX should distinguish saved facts from guesses and should never claim to remember information that was not retrieved.
