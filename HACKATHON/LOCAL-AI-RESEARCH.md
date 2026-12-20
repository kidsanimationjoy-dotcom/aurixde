# HACKATHON Local AI Research and Integration Decisions

Last reviewed: 20 December 2026

## Non-negotiable architecture

- No paid inference APIs and no provider API keys.
- Download model weights and run inference on hardware controlled by the project.
- Keep one player-facing AI chat. The server routes each request to the relevant local model.
- Never bundle model weights into the Android or Windows game executable by default; download/install them separately with explicit consent and disk-space checks.
- Model code, model weights, datasets, dependencies and generated outputs can have different licences. Check each one before redistribution or commercial use.
- Do not execute model-generated code in the live game process. Use isolated preview and validation environments.

## Text and coding models

| Candidate | Strength | Licence / practical note | Decision |
|---|---|---|---|
| Qwen3 8B | General chat, reasoning, multilingual prompts and initial code assistance | Apache 2.0 model card. Use as the first local baseline; measure RAM/VRAM and speed on the target PC. | Initial default in Ollama configuration |
| Qwen3-Coder-Next | Coding-agent work, long tasks and tool-use workflows; 80B total parameters, 3B activated, 256K context | Apache 2.0. The low active-parameter count does not make the full weights small; treat as a high-memory server candidate, not a phone/laptop default. | Benchmark on a capable host before selecting |
| Gemma 4 E2B | Smaller general assistant candidate | Ollama quickstart documents a roughly 7.2 GB download and recommends 8 GB available VRAM/unified memory; it may use system RAM more slowly. Check exact model terms before redistribution. | Alternative small-model test candidate |

Official references:
- Qwen3 8B model card: https://huggingface.co/Qwen/Qwen3-8B
- Qwen3-Coder-Next model card: https://huggingface.co/Qwen/Qwen3-Coder-Next
- Ollama local quickstart and hardware notes: https://docs.ollama.com/quickstart

## Image generation

**ComfyUI** is the local workflow engine candidate. Its core can run on a local machine and supports reusable workflow graphs, local model checkpoints and an API for applications. Keep paid partner nodes disabled; only use local nodes and downloaded weights.

Integration sequence:
1. Install ComfyUI locally on the model host.
2. Select a specific image checkpoint after licence and hardware review.
3. Save an API-format workflow and validate its node IDs and checkpoint names.
4. Add a server adapter that submits prompts to the local ComfyUI queue, tracks job history and retrieves local output files.
5. Validate output type, size, image dimensions and content before importing into the game.

Reference: https://github.com/Comfy-Org/ComfyUI

## 3D generation

**Microsoft TRELLIS.2** is the leading candidate to test for image-to-3D assets. The model family is described as a 4B image-to-3D system and the repository/model licence is MIT. Its official implementation has a demanding local GPU/CUDA setup; hardware requirements must be tested before promising it on ordinary PCs.

Proposed pipeline:
1. Generate or approve a concept image locally.
2. Submit the image to a local TRELLIS.2 worker.
3. Validate the resulting mesh and material data.
4. Convert/optimize to GLB or glTF for the Godot import pipeline.
5. Enforce polygon, texture, file-size and memory budgets.

Reference: https://github.com/microsoft/TRELLIS.2

**Hunyuan3D-1 is not selected for a commercial HACKATHON build** because its published licence is non-commercial. Its reported GPU memory requirements are also substantial. Do not integrate it unless the licence changes or written commercial rights are obtained.

References:
- https://github.com/Tencent-Hunyuan/Hunyuan3D-1
- https://github.com/Tencent-Hunyuan/Hunyuan3D-1/blob/main/LICENSE.txt

## Local model runtime

Ollama is the current local text-model runtime:
- Local API: http://127.0.0.1:11434
- OpenAI-compatible local endpoint: http://127.0.0.1:11434/v1
- Local calls do not need a provider API key.
- Model installation is a separate, explicit step. HACKATHON must report when the runner is missing or the selected model is not installed.

Reference: https://docs.ollama.com/api/introduction

## Implementation status

- [x] One in-game chat with General, Code, Visual and World routes.
- [x] Server-side Ollama-compatible local text provider, with no Authorization header for local calls.
- [x] Local model status endpoint reports reachability and installed model names.
- [x] Consent-based Windows setup script offers Qwen3 4B or 8B download after Ollama is installed.
- [x] In-game chat displays whether the selected local model is reachable and installed.
- [x] Hosted fal.ai API-key integration removed from the active backend.
- [x] Hosted asset buttons removed from the game UI until local workers are implemented.
- [ ] Add local image workflow adapter for ComfyUI.
- [ ] Add local 3D worker adapter for TRELLIS.2 or another commercially compatible model.
- [ ] Add model download manager with explicit consent, checksum verification, disk-space checks and licence display.
- [ ] Add safe asset validation/import and durable job storage.
- [ ] Benchmark models on the actual target PC before fixing default model sizes.

## Honest limitations

The current code routes text chat to a local Ollama model only after Ollama is installed, the model is downloaded and `AI_CHAT_ENABLED=true` is configured. It does not download model weights automatically. Visual and World currently produce structured briefs; they are not yet local image or 3D generators. The GitHub CI can verify code, but it cannot prove that a model will fit or run well on the user's physical PC.
