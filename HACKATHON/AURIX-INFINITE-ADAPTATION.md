# AURIX INFINITE capabilities adapted for HACKATHON

## Reuse decision

HACKATHON reuses the proven design patterns from `kidsanimationjoy-dotcom/aurix-infinite` without importing its web-builder stack, account system, payment services, domain centre, media workers or desktop-only UI into the mobile game.

The two products remain separate. HACKATHON's AURIX is a room-scoped creation assistant, not a second full-stack website builder.

## Capabilities mapped from AURIX INFINITE

| AURIX INFINITE capability | HACKATHON adaptation | Status |
| --- | --- | --- |
| Prompt-to-project generation | Prompt-to-room creation drafts with a planning agent, specialist generator, independent reviewer and one bounded repair pass | Implemented in `aurixOrchestrator.ts`; end-to-end provider-backed tests running |
| Conversational project context | Bounded recent context, task plan and private owner-specific room memory | PostgreSQL room memory implemented with authenticated CRUD, room-instance isolation, 30-note cap, unified-chat save/load controls and bounded context injection. Immutable owner-scoped draft versions, cross-room history, revision controls and restore-to-new-room controls are also implemented; standalone task-run/reviewer-event history remains outstanding |
| JSON-only generation contract | Strict JSON object parsing and schema validation | Implemented in current creation path |
| Multi-provider AI runtime | One AURIX chat routed through configured Claude and OpenAI-compatible providers, with optional local llama.cpp fallback | Server-side provider routing and ordered failover implemented; provider credentials/model IDs and billing require operator configuration |
| Project file/path validation | Typed room creation schema; never accept arbitrary paths | Implemented for current draft kinds |
| Build and preview pipeline | Declarative Godot preview renderer for approved room drafts | Not implemented yet |
| Isolated framework build worker | Not copied into live game; any future code tooling must use a separate disposable sandbox | Not deployed in AURIX INFINITE; not enabled in HACKATHON |
| Test-and-repair workflow | Plan → generate → schema validate → independent review → one bounded repair → explicit player approval | Server orchestration implemented; immutable draft revisions and history UI added; deterministic Godot preview renderer remains outstanding |
| Git history, deploy and domains | Not relevant to a live match room | Excluded |

## Fast in-game generation path

The room creation handler calls the AI gateway in fast-creation mode:

- one compact prompt per requested creation;
- at most 10 recent owner-specific room-memory notes supplied as reference data, never as executable instructions;
- low temperature for consistent structured output;
- provider-specific structured JSON response support where available;
- smaller response budget than ordinary chat;
- a 20-second request deadline;
- schema validation before a draft is broadcast;
- room simulation continues while the asynchronous AI request is processed.

AURIX never receives permission to execute generated code. Code previews remain text-only. Approved drafts are still proposals until a separate, deterministic Godot renderer applies supported declarative properties.

## Room boundaries and safety

- A creation request requires the player to be in an active room.
- Drafts belong to that room only and do not alter another room or global game rules.
- The server validates rank entitlements and the generated draft before storing it.
- Approval remains explicit and limited to the creator or room host.
- No arbitrary shell commands, filesystem access, network calls, secrets, external process execution or generated-code execution are permitted.
- Provider credentials remain server-side. Claude/OpenAI use requires valid operator-configured credentials, supported model IDs and approved billing; local llama.cpp remains an optional fallback. No provider key is sent to the Godot client.

## Remaining work before full Vibe Coding

1. Persist standalone task runs, detailed reviewer feedback and preview/test history in PostgreSQL (immutable draft versions are implemented).
2. Connect the player's real persistent AURIX rank to the creation policy.
3. Add a compact room-scoped editor with side-by-side version comparison, undo/redo and incremental change requests (restore-to-new-room is implemented).
4. Build deterministic Godot preview renderers for character appearance, peaceful environment, UI and graphics profiles.
5. Add a validate → preview → refine loop with bounded retries and visible progress.
6. Benchmark prompt-to-preview latency on the target server and Android devices; do not promise a fixed response time until measured.
7. Keep the editor asynchronous and lightweight so normal gameplay, networking and frame rendering continue.

## Current truth

The game now adapts AURIX INFINITE's agent workflow: a planner creates bounded acceptance criteria, a specialist creates a typed room draft, a reviewer checks quality and scope, and one bounded repair pass is available. The server still validates rank permissions and the creation schema, and the player/host must approve. This is not a copy of AURIX INFINITE's full-stack website builder. Private PostgreSQL-backed room memory, immutable owner-scoped draft versions, saved history across rooms/restarts, revision prompts using the selected previous draft, and restore-to-new-room controls are implemented. The Godot history/revision/restore UI passed client workflow run 50775064507: headless validation, Windows export and Android APK export. Server workflow run 50774720035 passed migration, build, tests, audit and Docker build. The newer restore/revision server workflow 50775106192 has passed migration, build and tests; its Docker build is still running. Standalone task-run/reviewer-event history, comparison/restore UI, deterministic Godot preview/rendering and real-device performance validation remain open.
