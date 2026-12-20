# HACKATHON Product Reference Research and Production Decisions

Last reviewed: 21 December 2026

## Purpose

This document records the product and engineering lessons to use when turning HACKATHON into a polished Android/Windows game. References are research inputs only. HACKATHON must retain original branding, original UI, original characters, original environments and original assets.

## 1. Product direction

HACKATHON should feel like a premium, cinematic, modern game while remaining recognisably its own product.

- Brand mark: a custom geometric crystal/A-form with a crown integrated into the silhouette and a thin orbital ring. The app icon is the symbol alone, without the words AURIX or HACKATHON.
- Visual language: dark graphite/indigo foundations, controlled violet and electric-blue light, warm metallic gold highlights, readable white text, restrained bloom and clear focus states.
- UI: large readable mobile-first controls, responsive layouts, keyboard/controller support on desktop, reduced-motion option, scalable text and clear network/loading/error states.
- Main lobby: the first destination after onboarding, not the live gameplay scene. It should show the player's profile/rank/currency, selected mode, events, friends, settings and the single AURIX chat entry point.
- AURIX: one player-facing chat. Specialist capabilities remain behind that one chat.

## 2. Lessons from Free Fire's account and onboarding model

Official Garena support material documents account linking through platform identities, guest-account limitations and account protection. Guest progress can be device-bound and may be lost after reinstall/device changes; linked accounts provide a safer recovery path. Garena's support material also shows platform-specific sign-in and account-linking flows.

What HACKATHON should learn:
1. Make account recovery and cross-device identity a first-class product requirement.
2. Explain the difference between a temporary guest session and a protected account before a player commits progress.
3. Keep sign-in choices clear and only show providers that are actually configured and tested.
4. Provide account settings, sign-out, recovery guidance and clear error messages.
5. Do not promise Google/Apple/Facebook sign-in until OAuth credentials, redirect handling, platform SDK configuration, privacy disclosures and end-to-end tests are in place.

HACKATHON's current backend has username/password registration and login. The current Godot screen places those fields inside the multiplayer panel; it is not yet a polished startup/onboarding flow and does not currently implement Google, Apple or Facebook OAuth.

Design decision: implement a staged, original flow:
- Brand splash/loading
- Welcome and account sign-in/create-account
- Optional guest entry only after the guest-save limitations are clearly explained and a safe guest identity strategy is implemented
- Short game introduction / feature tour (skippable and replayable)
- Terms and privacy acknowledgement with working links/version tracking
- Age-appropriate eligibility step based on the final published game policy and platform requirements; do not hardcode an arbitrary age threshold
- Profile/appearance selection using original characters and cosmetic choices
- Main lobby

Do not copy Free Fire's exact screen arrangement, wording, icons, artwork, character designs, animations or brand assets.

Official references:
- https://ffsupportus.garena.com/hc/en-us/articles/4422732424474-How-to-Bind-Account
- https://ffsupportsg.garena.com/hc/en-us/articles/8965058102938-Bind-Guest-Account
- https://ffsupport.garena.com/hc/en-us/articles/8959458809370-Account-Protection-How-To-Protect-Your-Account
- https://ffsupport.garena.com/hc/en-us/articles/4412920946458-Announcement-How-to-Submit-a-Request

## 3. Lessons from Call of Duty's publicly discussed visual technology

The goal is to learn production principles behind high-quality visuals, not to copy Call of Duty's proprietary assets, maps, characters, interface or engine code.

Visual principles to evaluate:
- Physically based materials with believable roughness, metallic response and surface variation.
- High-quality key/fill/rim lighting, baked lighting where appropriate, controlled reflections and restrained post-processing.
- Detailed but readable environments with deliberate composition, atmospheric depth and visual landmarks.
- Consistent character proportions, clean rigs, responsive animation transitions and good silhouette readability.
- High-resolution source assets with platform-specific texture sizes, LODs, streaming and collision proxies.
- Consistent frame-time budgets, not just attractive screenshots.
- Separate quality profiles for Windows and Android; mobile must have a deliberate scalable renderer path rather than simply shrinking desktop settings.

HACKATHON implementation direction:
- Retain Godot and build an original art direction around the crowned geometric A crystal.
- Create a small representative visual benchmark scene before building many environments.
- Use original meshes, materials, textures, animation and sound with recorded provenance and licences.
- Provide Low / Balanced / High / Ultra presets only where hardware supports them, plus custom controls and a benchmark.
- Test representative Android and Windows hardware before describing the visuals as high-fidelity or release-ready.
- Generated art is not automatically a usable 3D asset; it still needs mesh topology, UVs, rigging, animation, collision, LODs, import validation and performance checks.

Reference:
- https://blog.activision.com/pt/call-of-duty/2019-06/Initial-Intel-Call-of-Duty-Modern-Warfares-game-engine-is-put-through-its-paces
- https://www.callofduty.com/blog/2020/11/Black-Ops-Cold-War-Controls-and-Settings-PC
- https://docs.godotengine.org/en/latest/tutorials/rendering/renderers.html

## 4. AURIX: what to learn from Claude, ChatGPT/Astra and GitHub

These are capability and workflow references. They are not downloadable model weights. HACKATHON cannot extract or redistribute private Claude or ChatGPT/Astra models, hidden prompts, private datasets or internal source code.

### Claude-style capabilities
- Durable project instructions and scoped rules.
- Reusable skills loaded only when relevant.
- Specialist subagents with narrow responsibilities.
- Deterministic hooks for formatting, checks and policy enforcement.
- Reviewable checkpoints and resumable tasks.

### ChatGPT/Codex-style capabilities
- One conversational entry point for complex tasks.
- Project guidance and persistent, curated project memory.
- Skill-based workflows and approved tool connections.
- Planning, task delegation, progress updates and reviewable outputs.
- Explicit approval boundaries for changes with side effects.

### GitHub-style capabilities
- Version-controlled source and assets.
- Reusable skill folders and agent instructions.
- Pull requests and human review for changes.
- Automated tests, builds and release artifacts through CI.
- Traceable commit history and rollback.

### AURIX implementation target

Keep one chat visible to the player. Behind it, use an orchestrator with bounded specialists:
- Planner: understand the request and make a task plan.
- Code specialist: propose safe code changes and explanations.
- Visual specialist: original character/UI/material/lighting briefs.
- World specialist: original environment and accessibility briefs.
- Verifier: independently checks schemas, licences, content rules and performance budgets.

All specialists must use the same server-enforced permission system. A model cannot approve its own output, mark a task complete, change live game state or run generated code. Use explicit states such as queued, planning, waiting_for_input, running, verifying, waiting_for_approval, completed, failed and cancelled. The player sees progress, can cancel, and must approve any creation before it is applied.

Official references:
- https://code.claude.com/docs/en/how-claude-code-works
- https://code.claude.com/docs/en/features-overview
- https://code.claude.com/docs/en/hooks
- https://learn.chatgpt.com/docs/customization/overview
- https://learn.chatgpt.com/docs/agent-configuration/subagents
- https://learn.chatgpt.com/docs/build-skills
- https://docs.github.com/en/copilot/concepts/customizations/agent-skills
- https://docs.github.com/en/actions

## 5. Local model strategy and non-negotiable constraints

HACKATHON's existing local-AI research selects llama.cpp with GGUF models as the initial inference path. Keep these constraints:
- No paid third-party inference API keys.
- No silent hosted fallback.
- Download model files separately with consent and licence/hardware checks.
- Use the local model runner on a trusted PC or project-controlled infrastructure; do not expose an unauthenticated inference endpoint to the public internet.
- Start with one loaded model and specialist prompts; add multiple models only after measured gains justify the memory and latency cost.
- Evaluate model card, licence, tokenizer/template compatibility, quantization, disk size, peak RAM/VRAM, cold start, throughput and concurrency.
- Never execute generated code in the live game process.

Existing shortlist in LOCAL-AI-RESEARCH.md remains provisional: small Qwen3 GGUF for runtime smoke testing, Qwen3 4B as the first serious quality/size benchmark, and a larger option only if actual host hardware supports it. No model should be described as installed, powerful or production-ready until tested on target hardware.

## 6. Current repository findings

Inspected on 21 December 2026:
- Godot 4 project: game/project.godot, main scene: game/scenes/main.tscn.
- Main UI is dynamically built in game/scripts/main.gd.
- Current startup immediately builds the 3D world, player and gameplay HUD. There is no separate splash-to-lobby onboarding state machine yet.
- Existing account registration/login uses username and password through the game server.
- Google, Apple and Facebook OAuth are not implemented in the Godot client.
- The current interface exposes account/network controls in a multiplayer panel, rather than a dedicated sign-in page.
- The current game scene is a prototype environment, not a final realistic graphics pipeline.
- Existing research already covers local AI, graphics, agent architecture, generation safety and global multiplayer.

## 7. Production sequence

### Phase A — account and startup experience
1. Add a dedicated startup flow separate from the gameplay scene.
2. Build the symbol-only brand splash and loading state.
3. Build polished login/register pages that use the existing backend.
4. Do not display unconfigured OAuth providers as working buttons.
5. Add legal acknowledgement, age/eligibility handling based on approved policy, and profile setup.
6. Stop at a real main lobby before gameplay starts.
7. Add UI tests or scripted smoke checks for each transition, invalid credentials, network errors and returning sessions.

### Phase B — lobby and game presentation
1. Build the original main lobby with profile, events, friends, mode selection and settings.
2. Keep AURIX available from one chat entry point.
3. Add responsive layouts for Android and Windows.
4. Add accessible focus, scalable text, reduced motion and safe-area handling.

### Phase C — graphics production
1. Create a compact original visual benchmark scene and a symbol-only logo asset.
2. Establish PBR material, lighting, post-processing and animation guidelines.
3. Create original characters and environments with asset provenance.
4. Add LODs, texture budgets, streaming and platform-specific rendering profiles.
5. Profile on physical Android and Windows devices; tune to measured budgets.

### Phase D — AURIX production
1. Connect validated creation drafts to the live chat.
2. Persist task state, progress, cancellation, approval and revision history.
3. Add specialist orchestration behind one chat.
4. Add independent verification and auditable tool permissions.
5. Benchmark model candidates and add optional specialists only when proven.

## 8. Release gates

Do not call the product complete until:
- Startup, login, account recovery, legal and profile flows pass end-to-end tests.
- OAuth providers are either fully tested or not shown.
- Lobby is separate from gameplay and works on phone and desktop.
- Graphics presets are tested on target hardware and meet frame-time/memory budgets.
- Model licences and exact artifacts are documented.
- AURIX tasks are validated, cancellable, reviewable and approved before application.
- Multiplayer infrastructure is deployed and load-tested before any worldwide-live claim.
