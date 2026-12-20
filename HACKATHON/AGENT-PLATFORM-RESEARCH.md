# HACKATHON Agent Platform Research

Last reviewed: 20 December 2026

## Purpose and scope

This document translates publicly documented patterns from Claude Code, ChatGPT/Codex, GitHub Copilot and llama.cpp into an architecture for HACKATHON's single in-game AI creation chat.

The scope here is the AI creation platform: project understanding, original character appearance and environment concepts, UI, safe code previews, asset workflows, memory, background tasks, verification and release engineering. It does not specify combat or weapon mechanics.

HACKATHON's non-negotiable product constraints remain:
- One player-facing chat; no separate creation studios.
- No paid proprietary inference APIs and no required third-party model API keys.
- Prefer downloadable models running on hardware controlled by the project or user.
- No silent fallback to hosted inference.
- Model weights are installed separately with informed consent, licence checks and hardware checks.
- Generated code is untrusted preview content; never execute it in the live game server.
- AI output is a proposal until validated and explicitly approved by the player.

## 1. What the reference systems teach us

### Claude Code

Public Claude Code documentation separates several mechanisms that are often incorrectly combined:

- Project instructions (CLAUDE.md): durable project conventions and constraints.
- Rules: scoped instructions that load for matching files or tasks.
- Skills: reusable procedures and reference material loaded when relevant.
- Subagents: focused workers with separate context; the parent receives their result.
- Hooks: lifecycle-triggered automation. Command hooks can enforce deterministic checks; model-based hooks are judgment-based and should not replace hard validation.
- Sessions and checkpoints: conversation history can be resumed, and file changes can be reviewed or rewound.
- Context compaction: long sessions are summarised; critical rules must live outside transient chat history.

Design implication: HACKATHON should store project rules, reusable skills, task history and tool permissions separately. Use deterministic server checks for permissions and schema validation; do not rely on a model instruction to enforce a security boundary.

Official references:
- https://code.claude.com/docs/en/how-claude-code-works
- https://code.claude.com/docs/en/features-overview
- https://code.claude.com/docs/en/hooks
- https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more

### ChatGPT Work and Codex

Public OpenAI documentation describes complementary customization layers:

- AGENTS.md: repository-specific guidance that travels with a project.
- Memories: useful context learned from prior work.
- Skills: reusable workflows with optional scripts and reference files.
- MCP: a standard connection layer for approved external tools.
- Subagents: specialist workers that can investigate independent tasks in parallel.
- Work: delegates substantial tasks, shows progress and returns reviewable outputs.
- Codex: repository-oriented software work, including exploration, edits and checks.

Permission note: Codex subagents inherit the parent session's sandbox and approval settings. A custom agent description alone does not create a separate security sandbox.

Design implication: HACKATHON can have one orchestrator and multiple specialist workers, but all workers must inherit a centrally enforced permission envelope. Their outputs should be merged by the orchestrator only after independent validation.

Official references:
- https://learn.chatgpt.com/docs/customization/overview
- https://learn.chatgpt.com/docs/agent-configuration/subagents
- https://learn.chatgpt.com/docs/get-started-with-work
- https://learn.chatgpt.com/docs/changelog

### GitHub Copilot and GitHub Actions

GitHub documents:
- Custom agents with focused instructions and tool access.
- Agent Skills stored as folders with SKILL.md and optional scripts/resources.
- MCP connections to external systems.
- Hooks for deterministic lifecycle automation.
- Pull requests and reviews for human-inspectable changes.
- GitHub Actions for repeatable CI jobs, tests, builds and artifacts.

Design implication: use the same open skill-folder pattern where practical, but keep HACKATHON's runtime independent of Copilot. GitHub Actions is the repository's CI/CD system, not HACKATHON's in-game inference engine.

Official references:
- https://docs.github.com/en/copilot/reference/customization-cheat-sheet
- https://docs.github.com/en/actions
- https://docs.github.com/en/copilot

### OpenAI GPT-6 Astra: public research and implementation boundary

This section distinguishes what can be studied from public evidence from what cannot be inspected or copied.

Publicly documented material reviewed:
- OpenAI's GPT-6 Astra announcement describes capabilities in software engineering, browsing, computer use and multi-step professional work. It is a capability overview, not a disclosure of model weights or source code.
- OpenAI's GPT-6.3 Astra system-card material describes safety evaluations, oversight, monitoring and controlled internal deployment. These published evaluations and safeguards are useful research inputs, but they do not reveal the full private training pipeline or model internals.
- OpenAI's public model-selection documentation explains the intended use of Astra for demanding multi-stage work and describes model/reasoning-level availability as dependent on account and product context.
- Public Work/Codex documentation describes task delegation, repository work, tools, approval boundaries and reviewable outputs.

Architecture boundary:
- Public system cards, product documentation, API documentation and published evaluations may be examined and cited.
- Private model weights, hidden prompts, private training datasets, unpublished source code, internal routing logic and confidential evaluation sets are not available merely because this research is being performed inside ChatGPT.
- Do not claim HACKATHON has extracted Astra's private reasoning or can reproduce Astra by copying product behaviour.
- Do not treat a product name or benchmark claim as proof that the model can be downloaded, redistributed or run locally.

What HACKATHON should learn from the public evidence:
1. Give the player one conversational interface while the system decomposes complex requests into bounded, inspectable tasks.
2. Keep task planning, execution, verification and final approval as distinct stages.
3. Show task status and meaningful progress; allow cancellation and safe retry.
4. Require explicit permission for actions that change project files, publish content or affect other players.
5. Use deterministic validators and independent tests for critical decisions rather than trusting a model's self-assessment.
6. Record tool calls, approvals, validation results and provenance in an auditable task history.
7. Evaluate the complete workflow on HACKATHON-specific tasks, including failure cases, latency, resource use and recovery—not just a single model benchmark.

Implementation decision: use these public patterns as design references for HACKATHON's local orchestrator and safety architecture. Do not depend on Astra or any paid hosted model at runtime; HACKATHON's no-paid-inference and local-model requirements remain unchanged.

Official public references:
- https://openai.com/index/gpt-6-astra/
- https://deploymentsafety.openai.com/gpt-6-3-astra/safety-overview
- https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt
- https://learn.chatgpt.com/docs/models
- https://learn.chatgpt.com/docs/get-started-with-work


## 2. Local inference runtime

### Current candidate: llama.cpp

The llama.cpp server documentation lists:
- CPU and supported GPU backends.
- GGUF quantized model inference.
- OpenAI-compatible chat, responses and embeddings endpoints.
- Parallel decoding and continuous batching.
- Tool/function calling support, depending on model/template.
- Constrained JSON response formats.
- Multimodal input support when the selected model and build support it.
- Monitoring endpoints.

Official reference:
- https://github.com/ggml-org/llama.cpp/tree/master/tools/server

Decision: retain llama.cpp as the first local text-runtime candidate. It is not yet a proven production deployment. Test exact builds, model templates, concurrency and hardware before enabling it by default.

Important distinction: a server endpoint advertising tool calling does not mean every model can reliably call tools. The model's training, chat template, tokenizer and runtime compatibility must all be evaluated together.

## 3. Proposed HACKATHON agent architecture

### Player experience

The player always sees one conversation. The system may route internal work to specialists, but the player should not have to select a studio or understand model names.

### Internal components

1. Chat API: validates player session, message size and request limits.
2. Orchestrator: classifies intent, asks clarifying questions, creates a bounded plan and selects skills/tools.
3. Task manager: persists status, dependencies, progress, cancellation and retry limits.
4. Context service: retrieves only relevant project memory, prior approved creations and recent conversation summaries.
5. Skill registry: loads versioned task procedures on demand.
6. Model router: chooses a locally available model based on measured capability and resource budget.
7. Specialist workers: general planner, code-preview worker, visual brief/asset worker, world/environment worker and independent verifier.
8. Tool gateway: exposes narrow, typed operations rather than arbitrary shell or filesystem access.
9. Validation pipeline: schema, content, asset metadata, licence, size and performance checks.
10. Preview and approval UI: shows proposed changes and waits for explicit player approval.
11. Version service: stores approved revisions and supports rollback.
12. Audit log: records task, model, tool, permission, validation and approval events.

### Task state machine

Use explicit server-owned states:

- queued
- planning
- waiting_for_input
- running
- verifying
- waiting_for_approval
- completed
- failed
- cancelled

Every transition should be validated by the server. A model response cannot directly set a task to completed or approved.

### Task record (proposed)

A durable task record should include:
- taskId, playerId, projectId and conversationId
- taskType and bounded user request
- status, createdAt, updatedAt and deadline
- plan summary and dependency IDs
- selected skill versions and model identifier
- progress events and retry count
- output draft reference and validation report
- approval actor/time and approved revision ID
- cancellation reason and safe error details

Do not store secrets or unnecessary personal information in model context or logs.

## 4. Specialist boundaries

Specialists are internal workers, not separate user-facing studios.

- General/planner: understands the request, creates the plan and asks questions.
- Code-preview: produces reviewable source proposals only; no execution or live mutation.
- Visual: creates original character appearance, material, texture and UI briefs; later may call a separately validated asset service.
- World: creates original peaceful environment and accessibility/performance briefs.
- Verifier: independently checks output against schemas, policies, licences, asset budgets and acceptance criteria. It cannot approve on the player's behalf.

Start with one loaded model and different specialist prompts/skills. Add separate models only after evaluation proves a meaningful gain and the host has enough RAM/VRAM and throughput.

## 5. Memory and context design

Do not resend the entire conversation and project on every model request.

Use separate stores:
- Conversation transcript: user-visible chat history.
- Project facts: durable, explicitly approved facts about the current project.
- Creation catalogue: approved assets and their metadata.
- Task records: state and summaries of unfinished work.
- Skills: versioned procedures, not user memory.
- Retrieval index: searchable summaries and project files.

At task start, retrieve a small relevant context package. After a task, store a concise decision/result summary. Keep provenance and timestamps so outdated facts can be replaced. Provide user controls for inspecting and deleting project history according to the product's privacy policy.

## 6. Tool permissions and safety

Follow the principle of least privilege:
- Each worker receives only the typed tools it needs.
- Read-only project inspection is the default.
- Writes go to a draft workspace, never directly into live authoritative state.
- No arbitrary model-generated shell commands.
- No arbitrary code execution in the live game process.
- No direct model access to secrets, payment credentials or unrestricted player data.
- Network access is disabled by default for local workers; approved connectors are explicit.
- Limit task duration, tokens, retries, file size, asset size and concurrent workers.
- Require player approval for publishing or applying generated creations.
- Keep a human-readable audit trail and support cancellation.

A deterministic validator is a security boundary; an LLM verifier is an additional quality check, not a substitute.

## 7. Asset-generation pipeline research requirements

The current Visual and World specialists produce text briefs, not finished assets. Before claiming real image or 3D generation, research and test each exact model/service for:
- Official model card and exact licence.
- Weight provenance and redistribution rights.
- Commercial-use restrictions and attribution requirements.
- RAM, VRAM, disk and runtime requirements.
- Supported image dimensions, formats and control inputs.
- Output consistency and repeatability.
- Safety and originality checks.
- Export to supported formats and reliable Godot import.
- Mesh topology, materials, rigging, animation and LOD quality for 3D assets.
- Performance on representative Windows and Android hardware.

ComfyUI remains a possible local image workflow host, not an integrated HACKATHON dependency. A separate 3D generation worker remains research-only until an exact model and complete import/validation path pass testing.

## 8. Evaluation plan before choosing models

Create a fixed, safe benchmark set from actual HACKATHON creation tasks:
- Understand a multi-part request and ask a useful clarification.
- Produce valid structured character-appearance drafts.
- Produce original peaceful environment briefs.
- Create bounded UI component proposals.
- Produce code previews that pass static checks without execution.
- Correct malformed JSON/schema output.
- Summarise a long project history without losing approved constraints.
- Use an allowed tool and refuse an unapproved tool.
- Recover from a simulated tool timeout or failed validation.
- Maintain task state across a server restart.

Measure:
- Task success rate and independent reviewer score.
- Schema-valid output rate.
- Unsupported-claim rate.
- Tool selection accuracy.
- First-token latency and total latency.
- Tokens/second.
- Cold start and model load time.
- Peak RAM/VRAM and disk use.
- Context growth and retrieval accuracy.
- Concurrent request throughput and queue wait.
- Recovery success after interruption.

Do not select a model based only on parameter count or a vendor's benchmark score. Benchmark the exact quantized artifact, runtime build, prompt template and target hardware.

## 9. Current repository baseline inspected

Repository: kidsanimationjoy-dotcom/aurixde, branch main.

Observed:
- The server has an AI gateway with General, Code, Visual and World specialist prompts.
- The gateway currently accepts a bounded recent message array and sends a single request to the configured provider.
- The local provider is configured as llama.cpp, with loopback endpoint validation and no Authorization header.
- A bounded creation draft validator exists, but the repository documentation says it is not yet connected to the live chat.
- The local model setup script offers smoke-test, balanced and high-quality profiles, but the model artifacts and exact conversion provenance still require verification.
- The current local AI architecture uses one model with specialist prompts; there is no evidence yet of a persistent multi-agent task engine, durable project memory, skill registry, parallel worker orchestration or independent verification service.
- GitHub Actions currently has separate server typecheck/tests and Godot validation/export workflows.

Latest observed server workflow run at review time:
- Run ID: 50667596161
- Result: success
- Steps: npm install, npm run build, npm test all completed successfully.

This CI result verifies the server checks in that workflow only. It does not prove that a local model is installed, that model output is good, or that Android/Windows exports and physical-device performance are production-ready.

## 10. Recommended implementation sequence

1. Add durable task records and an explicit state machine.
2. Connect the existing creation validator to the live chat response path.
3. Add draft preview, explicit approval, revision and rollback.
4. Add project memory and context retrieval with provenance.
5. Add a versioned skill registry and tool allowlists.
6. Add bounded specialist workers, initially sequential; introduce parallel execution only for independent tasks.
7. Add an independent deterministic verifier and optional model-based reviewer.
8. Add local image generation only after exact model/licence/hardware validation.
9. Add 3D asset worker only after end-to-end import and quality tests.
10. Add model benchmark harness and hardware-aware routing.
11. Add durable production storage, observability, privacy controls and load testing.

## 11. Open questions — do not mark complete prematurely

- Which exact Qwen GGUF artifact and quantization will be used in the first supported release?
- Which local vision model can analyse reference images reliably within target hardware limits?
- Which image-generation workflow has acceptable licence terms and output consistency?
- Is there a genuinely usable local 3D generation model and export path for Godot?
- What are minimum and recommended RAM/VRAM specifications?
- What is the maximum safe number of concurrent workers per host?
- Which persistent database and object storage are selected for production?
- How are project memory retention, export and deletion handled?
- What moderation, provenance and asset-licence checks are required before publishing?

## Research conclusion

The useful combined pattern is:

- Claude: clear separation of instructions, on-demand skills, isolated workers, hooks, sessions and checkpoints.
- ChatGPT/Codex: one conversational experience, project guidance, memory, skills, MCP and delegated specialist work.
- GitHub: constrained agents, reviewable changes, deterministic CI and release artifacts.
- llama.cpp: a candidate local runtime with structured output, tool calling, batching and multimodal support where compatible.

HACKATHON should implement these patterns in its own local-first agent platform. It should not claim to clone proprietary model internals or use Astra Pro, Claude or Copilot as hidden inference dependencies.


## 12. Additional findings: delegation, security and CI supply-chain

Reviewed against current public documentation on 20 December 2026.

### Delegated workers inherit the parent security envelope

Current ChatGPT/Codex documentation states that subagents inherit the parent session's sandbox and approval settings. A custom agent definition can change instructions and supported model settings, but cannot silently grant itself a different permission boundary.

HACKATHON implication:
- Establish the permission envelope at the orchestrator/task-controller level.
- Pass a narrower typed-tool allowlist to each worker.
- Treat worker identity and worker permissions as separate concepts.
- A worker must not approve its own output or widen its permissions.
- If a delegated task needs a new capability, return a request to the orchestrator and follow the same approval policy as the parent task.

Official references:
- https://learn.chatgpt.com/docs/agent-configuration/subagents
- https://learn.chatgpt.com/docs/agent-approvals-security
- https://learn.chatgpt.com/docs/sandboxing

### Progressive disclosure reduces context waste

Claude Code documents that skills load on demand, subagents use separate context windows, and session history can be compacted. Codex similarly recommends keeping AGENTS.md concise and loading reusable skill content when needed.

HACKATHON implication:
- Always load only the short project invariants and current task summary.
- Retrieve detailed skill instructions only after task classification.
- Retrieve project files by relevance, not by dumping the entire repository into the prompt.
- Keep specialist context separate and return concise, evidence-bearing summaries.
- Preserve critical safety and project constraints in durable configuration; do not rely on a detail surviving context compaction.

Official references:
- https://code.claude.com/docs/en/how-claude-code-works
- https://code.claude.com/docs/en/features-overview
- https://learn.chatgpt.com/docs/customization/overview

### Deterministic hooks are different from model instructions

Claude and GitHub document hooks that run at defined lifecycle events. GitHub describes hooks as executable checks that can approve or deny tool executions, log actions and apply security checks. Claude distinguishes command/HTTP/MCP hooks from prompt/agent hooks that still rely on model judgment.

HACKATHON implication:
- Use code-based validators for authorization, schema, size, path, file type and state transitions.
- Use model-based reviewers only for semantic quality and helpful feedback.
- A model's statement that it followed a rule is not proof that it did.
- Record validator version, result, failure reason and task ID.

Official references:
- https://code.claude.com/docs/en/hooks
- https://docs.github.com/en/copilot/concepts/customizations/hooks

### CI supply-chain security

GitHub's security guidance recommends explicitly declaring the minimum GITHUB_TOKEN permissions needed by each workflow and pinning third-party Actions to full commit SHAs rather than mutable version tags.

Repository audit observation:
- The currently inspected HACKATHON workflows use third-party actions referenced by version tags such as @v4.
- The workflow files should be audited for explicit least-privilege permissions and action pinning before production release.
- Do not automatically give AI agents permission to change workflow secrets, deployment environments or repository administration settings.

Official reference:
- https://docs.github.com/en/code-security/tutorials/secure-your-organization/protect-against-threats

### ChatGPT Work's product lesson

ChatGPT Work's public documentation emphasises delegating substantial tasks, following progress, steering the work, and reviewing outputs before important actions are approved.

HACKATHON implication:
- The chat should expose task progress and meaningful milestones.
- Players should be able to correct requirements during a task.
- The system should distinguish draft, validated, awaiting approval and applied states.
- A task can produce a reviewable artifact without automatically publishing or applying it.

Official references:
- https://learn.chatgpt.com/docs/get-started-with-work
- https://chatgpt.com/work/

## 13. Updated architectural decisions

The new evidence strengthens these decisions:

1. One orchestrator owns task planning, task state and approval requests.
2. Specialists are isolated by context and restricted by typed tool allowlists.
3. All specialists inherit the orchestrator's top-level safety and permission envelope.
4. Skills use progressive disclosure; project invariants remain short and durable.
5. Deterministic hooks and validators enforce non-negotiable rules.
6. Model-based review is advisory and cannot grant permissions or approve publishing.
7. Every creation remains a draft until validation and player approval.
8. GitHub CI workflows should use least-privilege token permissions and reviewed immutable action references before production.
9. Progress reporting should expose useful milestones, not raw hidden reasoning or private model chain-of-thought.
10. The local runtime and models must be evaluated on task success, hardware use, latency, concurrency and recovery—not on model size or marketing claims.

## 14. Evidence and implementation boundary

The above are patterns described by public product documentation. They are not evidence that HACKATHON already has these features. The current repository baseline remains as described in Section 9 until the corresponding code, tests and CI runs prove implementation.

This research is not an exhaustive inspection of proprietary Claude, Astra or Copilot internals. The project should implement independently testable equivalents and avoid claiming access to proprietary weights, source code or hidden reasoning systems.


## 15. Follow-up research: skill discovery, isolated work and graphics creation

The latest public documentation reviewed reinforces a useful shared pattern across Claude Code, GitHub Copilot and ChatGPT/Codex:

- Keep always-needed project rules concise and durable.
- Put specialized procedures in skills that load only when relevant.
- Use isolated specialist contexts for tasks that require broad research or independent review.
- Use deterministic hooks for mandatory checks; model-based review remains advisory.
- Return a concise, evidence-bearing result to the single player-facing orchestrator.

This is a pattern comparison, not a claim that the products share the same implementation. HACKATHON should use an open, portable skill-folder convention where possible and keep its own runtime independent of proprietary agent products.

Recent official references:
- Claude Code feature overview: https://code.claude.com/docs/en/features-overview
- Claude Code steering guide: https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more
- GitHub Copilot custom agents: https://docs.github.com/en/copilot/concepts/customizations/custom-agents
- GitHub Copilot agent skills: https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- ChatGPT/Codex skills: https://learn.chatgpt.com/docs/build-skills

### Graphics creation is a first-class chat capability

HACKATHON's single chat should also accept visual-art-direction requests. The Visual specialist should convert plain-language requests into a constrained GraphicsProfileDraft, with device-aware preview, validation, explicit approval and rollback. Players may use the default Cinematic Realism profile, choose a built-in preset, or vibe-code an original visual style. The graphics research document records the proposed controls, Godot renderer split, asset pipeline and acceptance tests:

- [Graphics and Vibe-Coding Research](GRAPHICS-AND-VIBE-CODING-RESEARCH.md)

Call of Duty is referenced only as a broad quality benchmark for high-fidelity presentation. HACKATHON must create original art and must not reproduce protected game assets or branding. The current graphics proposal is research/design, not a completed implementation.

### Current follow-up priorities

1. Benchmark exact local text models and GGUF artifacts on representative target hardware.
2. Select and test a locally runnable image-generation workflow with verified model/checkpoint licences.
3. Evaluate 3D asset-generation candidates separately; do not treat image generation as a finished 3D pipeline.
4. Implement the typed graphics-profile contract, settings UI, preview and rollback.
5. Add a persistent task queue, project memory and independent verification.
6. Audit CI permissions and pin third-party GitHub Actions to immutable commit SHAs.
7. Test Windows and Android builds and profile real devices before making quality or capacity claims.


## 16. Further research: current skills patterns and visual-model licensing

### Updated public product patterns

The latest official documentation reviewed confirms these practical design lessons:

- Claude Code distinguishes durable project instructions, scoped rules, on-demand skills, specialist subagents and lifecycle hooks. Skills are reusable procedures; subagents isolate focused work; hooks can enforce deterministic checks. See https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more and https://support.claude.com/en/articles/14554000-claude-code-power-user-tips.
- GitHub Copilot Agent Skills use the open Agent Skills folder convention: task-specific instructions, optional scripts and resources, loaded when relevant. GitHub Hooks can run checks and logging at defined lifecycle points. See https://docs.github.com/en/copilot/concepts/customizations/agent-skills and https://docs.github.com/en/copilot/concepts/customizations/hooks.
- ChatGPT/Codex Skills use the same general folder pattern with a required SKILL.md and optional scripts/references/assets. Progressive disclosure loads the detailed workflow only after skill selection. See https://learn.chatgpt.com/docs/build-skills.
- OpenAI's December 14, 2026 product update describes bringing Work's agentic capabilities into the main ChatGPT experience, with progress visibility and approval of important actions. This is a useful UX pattern, not evidence that HACKATHON can use OpenAI's proprietary model locally. See https://openai.com/index/chatgpt-for-your-most-ambitious-work/.

HACKATHON implementation decision:
- Adopt portable, versioned skills with a short name/description and task-specific SKILL.md.
- Keep player-facing chat unified. Internal specialist workers can use different skills and context.
- Make tools narrow and typed. Model instructions are not authorization.
- Record task progress and approval events, but do not expose hidden model chain-of-thought.
- Use deterministic validators for permissions, schema, file sizes, asset metadata and state transitions.

### Visual model candidate: Qwen-Image-2.1 — NOT APPROVED for commercial distribution

Qwen-Image-2.1 is technically interesting for concept art and image editing:
- The official project describes a 7B visual generation component.
- It supports text-to-image, image editing, transparent output and reference-image workflows.
- The official repository says ComfyUI and Diffusers support it.

However, the exact official LICENSE file is a Qwen Research License Agreement, not Apache 2.0. It grants rights for non-commercial research/evaluation only and requires a separate commercial licence for commercial use. It also specifies attribution and redistribution conditions.

Decision:
- Do not select Qwen-Image-2.1 for a commercial HACKATHON release unless the required commercial licence is obtained and reviewed.
- It may be evaluated only within the licence's non-commercial scope and with the required agreement notices.
- Never infer a model's licence from its code repository, family name or the phrase "open-source"; inspect the exact checkpoint's licence.
- The Turbo checkpoint, converted weights, third-party quantizations, LoRAs, VAE and extensions each require their own provenance/licence review.

Official references:
- https://github.com/QwenLM/Qwen-Image-2.1
- https://github.com/QwenLM/Qwen-Image-2.1/blob/main/LICENSE

### Renderer choice confirmation

Godot's renderer documentation supports the project split as a starting point:
- Forward+ for capable desktop targets with modern graphics APIs.
- Mobile for newer mobile hardware.
- Compatibility for wider reach on older hardware.

Renderer selection affects feature availability and can require scene/lighting adjustments; it is not the same thing as a simple per-player graphics slider. Most player customizations should be implemented as runtime quality settings inside the renderer selected for the build/device.

Official reference:
- https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html

### New acceptance gate: model and asset licence ledger

Before any model or generated asset enters a distributable build, record:
- exact repository and checkpoint URL
- exact revision/hash and download date
- model/code/weight licence separately
- commercial-use permission and redistribution obligations
- source model and conversion/quantization provenance
- dependencies, extensions, LoRAs and VAE licences
- attribution/notice text required
- whether generated outputs have additional terms
- approved use: research-only, internal prototype, or commercial distribution
- reviewer and approval date

No model should be marked "approved" based on a model-family assumption.

### Updated priority decisions

1. Keep Qwen3 text models as benchmark candidates, not assumed winners; benchmark exact quantized artifacts.
2. Keep Qwen-Image-2.1 out of the commercial candidate list pending a commercial licence.
3. Evaluate image models with explicit commercial redistribution permissions before integration.
4. Evaluate 3D asset generation independently from image generation.
5. Build the model/asset licence ledger before shipping generated content.
6. Implement typed graphics profiles and previews before arbitrary asset generation is connected to live scenes.


## 17. Source-level audit: current implementation versus the target

The following observations come from reading the current default-branch source files on 20 December 2026. They are a source review, not a successful runtime test.

### AI gateway: `server/src/aiGateway.ts`

Confirmed in source:
- The gateway supports provider kinds including llama.cpp and specialist labels general, code, visual and world.
- The system prompt says content should be original, code is an untrusted preview, and an external asset must not be claimed complete without service confirmation.
- The Visual specialist currently returns a text brief for characters, materials, textures, lighting and UI. It explicitly does not render an image.
- The World specialist returns a text environment brief.
- The chat request has bounded message count/size and a per-player request-rate limit.
- The local llama.cpp endpoint is restricted to loopback hosts by validation.

Still missing from the reviewed gateway:
- No typed graphics-profile response contract.
- No asset-generation provider or asset-job status.
- No persistent task queue or durable project memory in this gateway.
- No verified preview/apply/rollback workflow connected to the chat response.
- Specialist routing currently selects prompts/providers; it is not evidence of independent autonomous specialist models.

### Creation contract: `server/src/creationContract.ts`

Confirmed in source:
- Allowed draft kinds are character appearance, peaceful environment, UI component, non-combat interaction and bounded code preview.
- Code previews are capped and never executed by this validator.
- Every accepted draft requires approval.

Important gap:
- There is no graphics-profile kind or typed graphics settings schema yet. Add one only with strict enumerations, bounded numeric ranges, renderer capability checks and explicit approval.

### Godot project configuration: `game/project.godot`

Confirmed in source:
- The project declares Godot 4.3 features.
- The main renderer is set to Forward+.
- The mobile renderer override is set to Mobile.
- The project currently has a single project-level renderer choice/override, not a player-facing graphics settings interface.

Important distinction:
- This is a configuration baseline. It does not prove the scene contains high-detail production assets, that every target phone supports the selected renderer, or that frame-rate/memory targets are met.

### Server CI workflow: `.github/workflows/hackathon-server.yml`

Confirmed in source:
- The workflow runs Node.js 22, installs dependencies, builds and runs tests.
- It uses version-tagged third-party Actions such as checkout@v4 and setup-node@v4.
- The inspected file does not declare an explicit top-level permissions block.

Hardening recommendation:
- Declare the minimum GITHUB_TOKEN permissions required (likely read-only contents for this workflow unless a job demonstrably needs more).
- Pin third-party actions to reviewed full commit SHAs and update them through a controlled dependency process.
- Keep secrets, deployment permissions and repository administration outside the AI agent's routine authority.

### Source audit conclusion

The repository has useful foundations: a unified chat gateway, bounded creation validator, local inference endpoint validation and PC/mobile renderer settings. The source does not yet implement the complete AI creative platform or the proposed custom graphics workflow. The next implementation should be a typed graphics profile plus tests, followed by a preview-only client flow; asset generation should remain a separate later milestone gated by model licence and hardware validation.


## 18. 3D-generation candidate review

### Microsoft TRELLIS.2-4B — strongest current research candidate, not integrated

Official model card and repository review:
- Input: a single image.
- Output: a 3D asset with PBR materials; the official example exports GLB.
- Model size: 4B parameters.
- Licence: the Hugging Face model card states MIT.
- Hardware: official model card says Linux-tested and requires an NVIDIA GPU with at least 24 GB memory; the repository reports testing on A100/H100-class hardware.
- Known limitation: generated geometry can contain small holes/topological discontinuities; raw assets need inspection and optimization. The model card says it is a base model not aligned to a specific aesthetic standard.

Decision:
- Keep TRELLIS.2-4B as the leading candidate for a controlled, high-memory asset-generation workstation or project-managed GPU host.
- Do not target Android inference.
- Do not assume it will run on an ordinary Windows PC: the official repo currently says Linux is the tested environment.
- Before adoption, audit the exact repository revision, model weights, submodules, dependencies, and any auxiliary models. A model-card MIT declaration does not automatically relicense third-party dependencies.
- Build a post-processing gate for mesh validation, decimation, UV/material checks, GLB size, texture dimensions, collision proxies and Godot import tests.
- Benchmark it on actual available hardware before committing to installation.

Official sources:
- https://github.com/microsoft/TRELLIS.2
- https://huggingface.co/microsoft/TRELLIS.2-4B

### Tencent Hunyuan3D-2.1 — conditional candidate, licence and hardware review required

The official repository describes separate shape and PBR texture-generation components. It reports approximately 10 GB VRAM for shape, 21 GB for texture generation and 29 GB combined.

The official community licence is not a simple permissive MIT licence:
- Its territory excludes the European Union, United Kingdom and South Korea.
- It includes commercial-use terms, but products/services exceeding 1 million monthly active users at the stated reference point require a separate licence request.
- It places conditions on redistribution, acceptable use and notices.

Decision:
- Do not integrate until legal review confirms the licence fits the project's intended distribution, audience and growth plans.
- The combined hardware requirement is high; this is not an Android model.
- Treat it as a candidate for a controlled GPU host only after licence and benchmark review.

Official sources:
- https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1
- https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE

### Image generation versus 3D asset production

A generated image is not a game-ready 3D asset. HACKATHON needs distinct validated stages:
1. Concept image/reference generation.
2. Image-to-3D or artist-authored mesh.
3. Mesh and topology validation.
4. UV and PBR material validation.
5. Retopology/decimation and LOD generation.
6. Rigging/animation when required.
7. Collision proxy and scene integration.
8. Godot import and device performance checks.
9. Asset provenance/licence ledger and player approval.

No candidate is approved for shipping solely because it produces an attractive preview image or a downloadable mesh.

## 19. Deeper comparative findings: what to borrow and what not to copy

### Claude Code: context architecture
Claude's current public extension documentation makes a useful distinction between six different jobs:
- Always-on project context (CLAUDE.md).
- Reusable task procedures (Skills).
- Isolated specialist execution (Subagents).
- Deterministic lifecycle automation (Hooks).
- Approved external-system access (MCP).
- Large scripted orchestration across many workers (Dynamic workflows).

HACKATHON should not collapse these into one giant system prompt. Use:
- A short, versioned project policy always present in the orchestrator.
- On-demand skill packs for visual design, environment design, code review, performance profiling, release QA and model installation.
- Specialist workers with explicit input/output schemas and narrow capabilities.
- Deterministic validators for every boundary that must never be skipped.
- A tool adapter layer that exposes only approved actions.
- A durable workflow/task engine for multi-stage creation.

Context should be progressive: retrieve only the project files, approved creations and task notes relevant to the current request. Persist durable decisions outside the model context so summarization or a new chat cannot erase them.

### GitHub Copilot: portable skill and review patterns
GitHub's documented Agent Skills use a directory containing SKILL.md plus optional scripts and resources. The documented repository locations include .github/skills, .claude/skills and .agents/skills. This gives HACKATHON a portable format for reusable workflows.

GitHub custom agents can define specialist roles and restrict their tools. GitHub hooks can run checks, record activity, and programmatically approve or deny tool calls. These are useful patterns, but the exact hook events and supported settings differ between Copilot surfaces; do not assume a configuration works unchanged across every host.

HACKATHON decision:
- Store shared skills in a vendor-neutral location and provide thin adapters for each supported development tool.
- Keep HACKATHON's runtime independent of Claude Code and Copilot.
- Use code review and CI as independent verification, not as proof that a feature works on real Android/Windows devices.
- Do not pre-authorize broad shell or filesystem tools for a model-generated skill. Review scripts and grant only the narrowest capability required.

### GPT-6 Astra: safety and oversight lessons from public material
OpenAI's public Astra safety overview and launch material describe stronger task-boundary adherence, resistance to prompt injection in browsing/workplace tasks, monitoring of tool-using trajectories, and controls around consequential actions. The safety overview also reports that monitorability has limits under adversarial conditions.

The transferable engineering lesson is not to trust a model's private reasoning trace as the sole safety mechanism. HACKATHON should observe and validate externally verifiable behaviour:
1. Which task was requested and which permissions were granted.
2. Which tool was called, with validated arguments and a bounded target.
3. Which data was read or changed.
4. Which validator and policy checks passed or failed.
5. Whether a human/player approved the consequential change.
6. Whether the result can be rolled back.
7. Whether the final response accurately states what was completed and what remains.

Never store or expose private chain-of-thought. Store concise action records, tool inputs/outputs with sensitive fields redacted, policy decisions, validation summaries and artifact hashes. A model saying it followed policy is not evidence that it did.

### Combined HACKATHON architecture
Use one visible chat and one orchestrator. Internally, the orchestrator may create a task graph:
- Understand request and retrieve relevant context.
- Produce a plan with bounded sub-tasks.
- Ask a focused clarification only if a consequential choice is missing.
- Route independent tasks to isolated specialists.
- Collect typed proposals, not arbitrary executable instructions.
- Validate schemas, permissions, licences, file limits and platform budgets.
- Preview changes in an isolated project copy.
- Require approval before applying changes to the player's project.
- Run automated checks and capture results.
- Save the approved artifact, provenance and task summary.
- Offer rollback to the previous approved version.

Workers should not be able to expand their own permissions, approve their own consequential changes, or bypass the orchestrator. A worker's output is untrusted input until validated.

## 20. Fresh source-code audit: implementation reality

This audit was performed against the repository's current default branch, not inferred from the research documents.

### What exists now
- The server has tests for the AI gateway, creation validator, game types, progression and tournaments.
- The AI gateway supports a local llama.cpp endpoint and has tests for loopback-only local endpoints.
- Four specialist labels exist: General, Code, Visual and World.
- The specialists currently use different prompt instructions routed through one selected model; they are not separate expert models or autonomous workers.
- Visual and World return text briefs. There is no connected image or 3D asset worker.
- The creation validator accepts character appearance, peaceful environment, UI component, non-combat interaction and code preview drafts. It does not yet accept a typed GraphicsProfileDraft.
- The current AI background task event is a timed progress simulation. It does not yet create a durable LLM-backed job with persisted steps, retries or cancellation.
- Room state, tournament state, player profiles and Hackacoins ledger are in process memory. Socket IDs currently act as player identities.
- The server package has build and test scripts. The CI workflow runs typecheck/build and tests.

### Gaps that materially affect readiness
1. **Identity and persistence:** add authenticated stable player IDs and PostgreSQL-backed accounts, profiles, room metadata, tournament records, approved creations and Hackacoins ledger. Use database transactions and idempotency keys for rewards.
2. **Durable tasks:** add a task table and worker queue with queued/running/waiting-for-approval/succeeded/failed/cancelled states, checkpoints, retry ceilings, deadlines and cancellation. A process restart must not erase task history.
3. **Real orchestration:** add intent classification, context retrieval, task planning, specialist dispatch, tool permission checks and final verification. Keep one chat surface.
4. **Typed visual output:** add GraphicsProfileDraft with strict enums and numeric bounds, renderer capability checks, preview/apply/revise/cancel and rollback. Never accept arbitrary shader source or script execution from the model.
5. **Asset production:** add separate image and 3D worker adapters only after exact model licence, dependency licence, hardware, output format and redistribution checks. Add mesh/material/texture/LOD/rig/import validation and provenance.
6. **Security controls:** replace permissive wildcard CORS defaults with explicit deployment origins; authenticate sockets; rate-limit by stable account and IP; validate payload schemas and sizes; add audit events and moderation/reporting. Do not rely on socket IDs as authorization.
7. **Distributed multiplayer:** use a shared state/coordination layer and reconnect/resume design before horizontal scaling. A single process with Maps and intervals is a prototype, not a multi-instance service.
8. **CI supply chain:** declare minimal workflow permissions, pin third-party actions to reviewed full commit SHAs, prefer reproducible dependency installation from a committed lockfile, and add dependency/security scanning. Run integration tests and platform export checks separately.
9. **Quality evidence:** create a task benchmark set and record success rate, schema-valid rate, approval/revision rate, hallucinated-completion rate, latency, peak RAM/VRAM, cost (zero paid inference target), and crash/recovery results. Do not claim one-million-user capacity without load tests.

### CI interpretation
The latest documentation-only commit did not trigger the server workflow because that workflow is path-filtered to server files and its own workflow file. An empty workflow-run result for that documentation commit is therefore not a failed build and is not evidence of a passing build. For code changes, inspect the corresponding Actions run and logs before marking them verified.

## 21. Source register for this update

Claude:
- https://code.claude.com/docs/en/features-overview
- https://code.claude.com/docs/en/hooks
- https://support.claude.com/en/articles/14554000-claude-code-power-user-tips
- https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more

GitHub:
- https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- https://docs.github.com/en/copilot/concepts/customizations/custom-agents
- https://docs.github.com/en/copilot/concepts/customizations/hooks

OpenAI:
- https://openai.com/index/gpt-6-astra/
- https://openai.com/index/safety-overview-gpt-6-astra/
- https://deploymentsafety.openai.com/gpt-6-3-astra/safety-overview

## 22. Astra long-running work and context continuity: additional design implications

OpenAI's public GPT-6 Astra launch article describes two particularly relevant behaviours:
- When a task has missing information, the agent can ask a focused question asynchronously, continue independent work, and wait for consequential decisions.
- Codex's Astra workflow introduces persistent notes across context windows and searchable earlier context, intended to preserve details that ordinary summarization/compaction can lose.

HACKATHON should implement the underlying product properties without depending on Astra:
1. **Task-scoped durable notes:** store concise decisions, constraints, current plan, completed steps, failed attempts and next action in the task record.
2. **Searchable history:** allow retrieval of prior task events and approved artifact versions by project, player, task and topic. Do not blindly inject the entire history into every prompt.
3. **Dependency-aware pauses:** if a missing answer affects only one branch, keep independent branches moving. If it affects safety, permissions, irreversible changes or a major design decision, pause that branch and ask.
4. **Resume after restart:** a worker should reconstruct its next action from persisted state, not rely on an in-memory conversation transcript.
5. **Truthful completion reporting:** mark a task complete only after the expected artifact exists and its required validators have passed. Distinguish proposed, generated, imported, previewed, approved and published states.

These are architecture recommendations inferred from public product descriptions, not claims about Astra's private implementation.

## 23. AI provider policy audit: local-only requirement versus gateway flexibility

The current server bootstrap configures only the loopback llama.cpp provider, which matches the no-paid-inference deployment goal. However, the reusable AiGateway type also supports Anthropic and generic OpenAI-compatible providers with API keys. This is useful adapter flexibility, but it means the no-hosted-inference promise is not enforced by the gateway abstraction itself.

Before production:
- Add an explicit deployment policy such as allowedProviderKinds, defaulting to only llama.cpp for HACKATHON builds.
- Reject remote provider kinds at startup when the local-only policy is enabled; do not rely only on the UI or README.
- Keep credentials out of client payloads and status responses.
- Add tests proving local-only mode rejects Anthropic and remote OpenAI-compatible providers, including accidental environment configuration.
- Keep any future optional hosted provider behind a separately enabled, clearly disclosed deployment profile; never silently fall back from a missing local model to a hosted model.

This is a configuration and policy gap, not evidence that the current server bootstrap is sending player prompts to a paid provider.



## 24. AURIX production implementation update — local-only inference and graphics profiles

Implementation changes committed to the default branch on 20 December 2026:

### AURIX identity
- The in-game assistant's system identity is now AURIX.
- The AI status response exposes the assistant name as a non-secret display field.

### Local-only provider enforcement
- `AiGatewayConfig` now supports an explicit `localOnly` policy.
- When enabled, only `llama.cpp` providers with loopback-only endpoints are retained.
- The policy filters both the modern provider list and the legacy single-provider configuration, preventing an accidental hosted-provider fallback.
- The HACKATHON server bootstrap explicitly enables `localOnly: true`.
- The AI status response reports the active local-only policy and never exposes provider credentials.
- A regression test checks that hosted Anthropic, hosted OpenAI-compatible, and legacy hosted configuration are rejected while a loopback llama.cpp provider remains available.

### Typed graphics profile drafts
- Added a `graphics_profile` creation kind with a typed profile: platform, renderer, quality, shadows, anti-aliasing, texture quality, render scale and target frame rate.
- Renderer compatibility is checked for mobile targets; mobile profiles cannot select Forward+.
- Render scale is bounded to 0.5–1.0 for mobile and 0.5–1.25 for desktop.
- Frame-rate targets are restricted to 30, 60, 90 or 120 FPS.
- Unknown graphics fields are rejected, so arbitrary shader/script payloads cannot enter through this profile contract.
- Graphics profiles remain proposals requiring player approval. This validator does not apply settings to a live Godot scene or prove a device can sustain the selected profile.

### Verification
- GitHub Actions run for commit `b9473061aaf853951b0e61d753de1443e565dbcf` completed successfully: TypeScript build and server tests both passed.
- Runs triggered by the graphics-profile commits and later AURIX identity/test commits were still queued at the time this note was authored. Do not treat them as verified until their results are inspected.
- No model weights were downloaded or benchmarked as part of this implementation.
- No actual image/3D generation, durable task orchestration, persistent memory, account authentication or production database was added in this update.

Next implementation priorities:
1. Inspect and finish the graphics-profile CI run; add Godot-side preview and device capability checks.
2. Build durable task records and resumable worker orchestration with approval checkpoints.
3. Add persistent project memory with retrieval scoped to the active project and task.
4. Replace temporary socket identities with authenticated stable accounts and durable persistence.
5. Integrate licensed image/3D generation behind a separate validated asset pipeline.


## 25. AURIX unified-chat automatic specialist routing

AURIX now defaults to automatic intent routing from the player's latest message. The player does not need to choose a specialist panel:
- Code-related requests route to the Code prompt.
- Environment/world/landscape requests route to the World prompt.
- Character appearance, textures, materials, lighting, visual style and UI-design requests route to the Visual prompt.
- Other requests use General.

The socket chat handler defaults to `auto`; an explicit specialist can still be supplied by trusted clients for controlled testing. Routing is a deterministic keyword-based first pass, not a learned intent model and not an autonomous multi-agent system. All four prompts still use the configured local model. The test suite covers one example for each route.

Future improvement: replace or augment keyword routing with a bounded intent-classification stage, measure routing accuracy on a representative request set, and let the orchestrator dispatch typed tasks only after validation. Keep the single visible chat experience.
