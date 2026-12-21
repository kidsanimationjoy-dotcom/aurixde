# HACKATHON — Production Completion Roadmap

Last reviewed: 2026-12-21

This document separates implemented foundations from release blockers. A feature is not considered complete merely because its interface or server event exists; it must be persisted where required, tested across reconnects and failures, and verified in a playable build.

## Verified CI baseline

The latest completed client validation at this review point is workflow run 50807956788: headless Godot validation, Windows export, and Android APK export all passed. The newer version-comparison change is awaiting its own CI run. The latest server workflow run 50775106192 passed type-check, database migration, build, tests, npm audit at high severity, and Docker image build.

These are automated build checks, not proof of a complete end-to-end playable release, production deployment, load capacity, or store approval.

## Implemented foundations

- Godot client project and TypeScript realtime server.
- Account registration/login and authenticated sockets.
- Player progression, match settlement, H-Coins, store inventory, name cards, tournament entry-card redemption.
- Room creation/joining, room-scoped AURIX creation drafts, explicit approval, and safe declarative creation contracts.
- Multi-provider AI gateway with server-side Claude/OpenAI-compatible configuration and optional local llama.cpp fallback; hosted inference still requires operator credentials, model validation and billing approval.
- AURIX Match Care: opt-in damage-triggered recovery, two automatic recoveries per match, scheduled match-relative messages, pending-message listing and cancellation.
- Initial Redis-backed presence, matchmaking coordination and Socket.IO adapter support behind configuration.
- Windows and Android export pipelines.

## Remaining work before a public release
### AURIX provider architecture update (2026-12-21)
- [x] Replace the local-model-only server configuration with server-side Claude (Anthropic) and OpenAI-compatible provider configuration.
- [x] Keep one in-game AURIX chat and route the selected specialist to the configured provider list.
- [x] Add ordered provider failover when a configured provider is unavailable or returns an error.
- [x] Keep provider credentials server-side; never expose provider keys to the Godot client or status endpoint.
- [x] Make local llama.cpp an optional fallback rather than a required runtime.
- [ ] Add secure GitHub App / OAuth connection for repository-scoped tools, pull requests and CI visibility; GitHub repository access is separate from model inference.
- [ ] Evaluate GitHub Copilot SDK as an optional hosted agent runtime, subject to user/organization entitlement and provider policy.
- [ ] Add per-provider usage budgets, cost limits, timeouts, audit events, consent controls and provider-specific health checks before enabling hosted AI for players.
- [ ] Add integration tests against sandbox accounts and verify the selected OpenAI and Claude model IDs and API capabilities before release.
- [ ] Configure deployment secrets and enable AI only after account owners approve provider billing and data handling.


### AURIX INFINITE intelligence transfer (2026-12-21)
- [x] Add a bounded planning agent that returns objective, steps, acceptance criteria and risk checks.
- [x] Connect the plan to the specialist room-draft generator.
- [x] Add an independent quality-review agent for originality, age-appropriateness, supported schema, room scope and mobile complexity.
- [x] Add one bounded repair pass for malformed generation or review feedback.
- [x] Return plan, provider attribution and repair status with the room draft; player/host approval remains required.
- [x] Persist private authenticated room memory in PostgreSQL, scoped to player + room instance, with bounded CRUD and recent-note context for planning/generation/review.
- [x] Persist immutable, owner-scoped draft versions and plan/provider/repaired metadata in PostgreSQL; versions can be listed after room closure or server restart.
- [x] Add revision prompts that load a validated prior draft as context and save a new version without overwriting the original; a saved version can seed a revision in a later room.
- [x] Add restore controls that copy an owned saved version into a new active room as a new pending version; restore never overwrites the source or directly changes the live match.
- [ ] Persist standalone task-run events, detailed reviewer feedback and preview/test history in the production database.
- [x] Add deterministic, non-executable 2D Godot concept previews for character appearance, peaceful environments, UI components, graphics profiles, non-combat interactions and code-review drafts; preview current and saved versions in the single AURIX chat.
- [x] Compare a saved version with its nearest earlier sibling version, show both read-only previews and changed top-level fields, and provide a safe undo that restores the earlier version as a new pending copy without overwriting history.
- [ ] Upgrade concept previews into production 3D/in-engine assets and add a validate-preview-refine loop.
- [ ] Add Git-backed game-content revision snapshots and rollback for approved room templates; never execute untrusted code in the live game.
- [ ] Connect authorised GitHub repository/CI diagnostics as a developer-only capability, not unrestricted in-match source access.

### P0 — Screen-by-screen UI audit (2026-12-21)
- [x] Splash and welcome flow exist in the Godot client.
- [x] Username/password login and registration form are connected to the account API; social sign-in providers are not connected.
- [x] Player profile/name-card flow and home navigation exist.
- [x] AURIX unified chat, specialist selection, creation draft controls, evolution display, room-memory controls, saved draft history, revision and restore controls exist; provider availability depends on server-side Claude/OpenAI configuration or an optional local fallback.
- [x] Local settings screen now supports saved camera sensitivity, inverted vertical look and desktop fullscreen.
- [ ] Character collection remains a descriptive placeholder; full cosmetics/wardrobe UI and asset pipeline are not complete.
- [ ] Store screen is not yet connected to all card purchase/inventory endpoints.
- [ ] Tournament list/entry foundations exist, but full tournament lifecycle and polished event screens remain incomplete.
- [ ] Missions/rewards screen is not connected to a persistent mission system.
- [ ] Consent screen is explicitly a development placeholder; approved Terms and Privacy documents and a real review step are required before public release.
- [ ] Lobby is a preview bridge, not a finished social/game lobby.
- [ ] Play screen still needs complete match setup, playable end-to-end lifecycle and production-ready game assets.
- [ ] Friends, invitations, reporting/blocking, notifications and account settings need full UX and real-device validation.


### P0 — Core playable game and release quality
- Complete and verify the actual playable match loop on Android and Windows: movement, camera, controls, character animation, collision, match start/end, safe-zone progression, spectator/defeat flow, and reconnect.
- Replace or finish placeholder arena/character presentation with original, production-ready assets. Do not use copied third-party game assets or branding.
- Add end-to-end tests for room creation, join, leave, match start, combat state authority, match completion, reconnect and duplicate event delivery.
- Run real-device Android tests and Windows smoke tests; test low-memory and low-bandwidth behavior.
- Add crash reporting, structured server logs, health/readiness endpoints, metrics and operational alerts.
- Complete privacy, account safety, moderation/report/block flows, age-appropriate chat controls, terms and privacy notices.
- Complete security review: auth/session handling, rate limits, socket payload validation, abuse cases, dependency review and deployment secrets.
- Create signed release builds, versioning, update strategy and store submission materials. Current CI Android export uses debug signing and is not a store-ready signed release.

### P0 — Persistent AURIX account state
- [x] Persist AURIX rank/level and total evolution spend in PostgreSQL (migration 0008).
- [x] Add an atomic H-Coins debit + rank-up transaction with a client request ID for idempotent retries.
- [x] Expose persisted AURIX level and spend in the authenticated player profile.
- [x] Replace the hard-coded Spark rank in the `ai:create` server route with the persisted account rank.
- [ ] Add automated database integration tests for concurrent evolution attempts, insufficient balance, retry after timeout, and duplicate requests.
- [x] Add an in-game evolution control showing current rank, next rank and Hackacoin cost, with server-confirmed results.
- [ ] Add automated database integration tests for concurrent evolution attempts, insufficient balance, retry after timeout, and duplicate requests.

### P1 — Match Care durability and correctness
- Persist per-account Match Care preference and restore it after reconnect.
- Persist scheduled messages with ownership, room/match ID, due time and status; restore only messages valid for an active match after process restart.
- Define restart behavior for matches themselves. Do not dispatch a stale message into a different or finished match.
- Add a scheduler worker/claim mechanism safe across multiple server instances; avoid duplicate dispatch.
- Add integration tests for create/list/cancel/dispatch, reconnect, server restart, room migration, match finish and duplicate timers.
- Clarify whether automatic recovery is a free match ability or consumes an explicitly defined resource. If it is consumable, enforce inventory deduction atomically on the server.

### P1 — AURIX Vibe Coding completion
- Connect the real persisted AURIX rank to creation permissions.
- [x] Render safe deterministic 2D concept previews for supported character cosmetics, peaceful environments, UI and noncombat interactions; inspect saved versions from history.
- [ ] Turn approved declarative drafts into production 3D/in-engine assets, with preview validation and refinement.
- [x] Add immutable owner-scoped draft versions, history browsing across rooms/restarts, and revision prompts that preserve earlier versions.
- [ ] Add side-by-side draft comparison, undo/redo controls, preview validation and a fuller rejection/review flow.
- Add asset budgets, memory/performance limits and room-owner permission checks.
- Keep arbitrary generated code non-executable; do not allow model output to access files, shell, secrets, accounts, anti-cheat or global game rules.
- Test provider availability, timeout, malformed output, prompt injection and low-hardware performance.
- Add clear in-game provider health and usage/cost status. AI is unavailable until at least one supported provider is configured and enabled.

### P1 — Multiplayer readiness
- Deploy multiple regional authoritative game servers and configure stable public endpoints.
- Implement capacity-aware region selection and matchmaking, not only latency-based selection.
- Validate cross-instance room ownership, reconnect, invite routing, match tickets and failure recovery.
- Add load, soak, packet-loss, jitter and regional failover tests.
- Add voice only after moderation, consent, reporting and operational controls are designed and tested.

### P2 — Economy, tournaments and social
- Finish store UI and verify all purchase/consumption flows against persistent inventory and H-Coins.
- Add player-facing transaction history and clear purchase confirmations.
- Complete tournament creation, registration, bracket lifecycle, result verification, disputes and prize settlement.
- Finish friend, invite, block, report and notification UX.
- Audit all reward and card redemption paths for idempotency and concurrent requests.

### P2 — Product polish and launch
- Finish settings, accessibility, localization, onboarding and tutorial.
- Optimize asset loading, network traffic, battery, thermal use and frame pacing.
- Create original sound, music, visual effects and store screenshots.
- Publish support, community guidelines, status page and incident response process.
- Conduct closed playtests, fix findings, then staged rollout.

## Current release assessment

**Not release-ready yet.** The latest server and client CI baseline is green, and the listed foundations exist, but the remaining work above includes important persistence, playable-game, security, operational and real-device validation tasks.

Persistent AURIX rank, server-side evolution, an in-game evolution control, private PostgreSQL-backed room memory, immutable owner-scoped draft versions, cross-room saved history, revision context, and the local settings screen are implemented in the repository. The Godot history/revision interface passed headless validation plus Windows and Android prototype exports. Client workflow run 50775064507 passed headless Godot validation, Windows export and Android APK export including the restore control. Server workflow run 50774720035 passed migration, build, tests, audit and Docker build. Latest restore/revision server workflow 50775106192 also passed migration, build, tests, audit and Docker build. Standalone task-run/review-event history, side-by-side compare/undo UI, production 3D previews and a validate-preview-refine loop remain outstanding. Deterministic 2D concept previews are implemented; the latest cross-platform CI run is still verifying Android export. The game is still not release-ready.
