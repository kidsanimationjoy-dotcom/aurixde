# Unified AI chat and safe creation contract

HACKATHON has exactly one player-facing AI chat. Players describe supported creations in natural language; the same conversation can return a structured draft, a code preview or a request for clarification. Do not split the product into separate studios.

## Player experience
- The chat remains an overlay and can collapse to a floating edge tab.
- The 3D session continues while an AI task runs.
- One chat routes to General, Code, Visual and World specialists.
- The local model host is separate from the Android/Windows game client.
- The interface reports whether the local model runner is reachable and which model is loaded.

## No-key local inference policy
- Use llama.cpp as the local inference runtime.
- Use GGUF model files and llama.cpp's OpenAI-compatible local server interface.
- No paid inference API, cloud provider account or third-party API key is required.
- Model weights are installed separately, only after the user confirms the download.
- Do not silently fall back to a hosted model if the local runner is unavailable.
- Bind the inference server to loopback by default; never expose an unauthenticated model endpoint to the public internet.
- Check model licence, quantization, disk footprint, RAM/VRAM needs and target hardware before recommending a download.
- GitHub is used for source code, Actions CI, release artifacts and research of open-source tools. GitHub Copilot's proprietary service is not copied or treated as HACKATHON's inference backend.

## Supported creation draft kinds
- `character_appearance`: original visual design and cosmetic presentation.
- `peaceful_environment`: non-combat worlds, islands, rooms and scenery.
- `ui_component`: menus, HUD presentation and accessibility interfaces.
- `noncombat_interaction`: safe social, exploration and creative interactions.
- `code_preview`: source text for review only; it is never executed by the validator.

Every accepted draft has a title, description, up to eight short tags and `requiresApproval: true`. Code previews are limited to 8,000 characters. Unknown draft kinds and malformed fields are rejected.

## Safe creation lifecycle
1. Player prompt enters the local AI gateway.
2. The model proposes a supported draft or asks for clarification.
3. The server validates the draft shape and size using `creationContract.ts`.
4. The client displays a preview and clearly marks it as unapproved.
5. The player reviews and explicitly approves or requests a revision.
6. A later persistence layer stores approved versions with author, timestamp and revision history.
7. Only server-approved, schema-validated content can be considered for publication.

Validation is not proof that generated content is safe, original, performant or bug-free. Content moderation, asset scanning, licensing review and performance checks remain separate required gates.

## Code isolation
- AI-generated code is untrusted preview content.
- The validator never runs, compiles, imports or deploys generated code.
- Never execute player-generated source inside the live game server.
- Any future code execution must use a separate sandbox with strict CPU, memory, filesystem, network and time limits, and must require explicit player approval.
- Server-authoritative state must never be directly changed by a generated code preview.

## Current implementation status
- [x] One in-game chat with General, Code, Visual and World routes.
- [x] llama.cpp-compatible local text inference without an Authorization header.
- [x] Loopback-only endpoint validation for the keyless local runner.
- [x] Local runner/model readiness endpoint.
- [x] Bounded creation draft validator with automated tests.
- [x] Code-preview size limits and explicit approval flag.
- [ ] Connect validated draft responses to the live chat response path.
- [ ] Add durable draft storage, revision history and user approval events.
- [ ] Add content moderation and asset/licence scanning.
- [ ] Add local image generation and a separately installed 3D asset worker after hardware/licence review.

## Honest limitations
The draft validator is a standalone validation module at this stage; the live AI chat still returns text and does not yet create persisted draft records. Visual and World specialists currently produce text briefs, not finished images or 3D assets. CI validates code and tests, but it cannot prove that a model will fit or run well on a player's physical device.


## AURIX rank permissions

See `HACKATHON/AURIX-RANK-POWER-AND-RESTRICTIONS.md` for the nine-rank unlock table and permanent safety/security boundaries. The standalone permission policy is implemented in `server/src/aurixRankPolicy.ts`; it still needs to be wired to authenticated chat and draft creation before live enforcement can be claimed.
