# AURIX INFINITE capabilities adapted for HACKATHON

## Reuse decision

HACKATHON reuses the proven design patterns from `kidsanimationjoy-dotcom/aurix-infinite` without importing its web-builder stack, account system, payment services, domain centre, media workers or desktop-only UI into the mobile game.

The two products remain separate. HACKATHON's AURIX is a room-scoped creation assistant, not a second full-stack website builder.

## Capabilities mapped from AURIX INFINITE

| AURIX INFINITE capability | HACKATHON adaptation | Status |
| --- | --- | --- |
| Prompt-to-project generation | Prompt-to-room creation drafts | Initial structured draft flow exists |
| Conversational project context | Bounded recent context for room edits | Next implementation step |
| JSON-only generation contract | Strict JSON object parsing and schema validation | Implemented in current creation path |
| Local Ollama / OpenAI-compatible model runtime | Local llama.cpp endpoint, no paid inference key | Existing HACKATHON gateway |
| Project file/path validation | Typed room creation schema; never accept arbitrary paths | Implemented for current draft kinds |
| Build and preview pipeline | Declarative Godot preview renderer for approved room drafts | Not implemented yet |
| Isolated framework build worker | Not copied into live game; any future code tooling must use a separate disposable sandbox | Not deployed in AURIX INFINITE; not enabled in HACKATHON |
| Test-and-repair workflow | Validate draft, return concise errors, let player refine | Validation exists; iterative repair UX is next |
| Git history, deploy and domains | Not relevant to a live match room | Excluded |

## Fast in-game generation path

The room creation handler calls the AI gateway in fast-creation mode:

- one compact prompt per requested creation;
- low temperature for consistent structured output;
- JSON-object response mode for the local llama.cpp-compatible endpoint;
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
- The model must run on infrastructure controlled by HACKATHON. No paid third-party inference key is required by this local-only configuration.

## Remaining work before full Vibe Coding

1. Persist room drafts and their revision history in PostgreSQL.
2. Connect the player's real persistent AURIX rank to the creation policy.
3. Add a compact room-scoped editor with recent prompt context and incremental change requests.
4. Build deterministic Godot preview renderers for character appearance, peaceful environment, UI and graphics profiles.
5. Add a validate → preview → refine loop with bounded retries and visible progress.
6. Benchmark prompt-to-preview latency on the target server and Android devices; do not promise a fixed response time until measured.
7. Keep the editor asynchronous and lightweight so normal gameplay, networking and frame rendering continue.

## Current truth

The new fast path improves the structured draft request. It does not yet provide the full multi-file editor, live asset renderer, automatic repair loop or persistent room workspace available/planned in AURIX INFINITE. Those must be implemented specifically for HACKATHON and tested before describing them as available.
