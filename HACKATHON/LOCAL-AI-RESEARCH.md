# HACKATHON Local AI Research and Integration Decisions

Last reviewed: 20 December 2026

## Non-negotiable architecture

- No paid inference APIs and no provider API keys.
- Download model weights and run inference on hardware controlled by the project.
- Keep one player-facing AI chat. The server routes each request to the relevant local specialist prompt.
- Use llama.cpp as the local text inference runtime. Ollama is not part of the target architecture.
- Do not bundle model weights into Android or Windows game executables by default; install separately with explicit consent and disk-space checks.
- Model code, model weights, datasets, dependencies and generated outputs can have different licences. Check each one before redistribution or commercial use.
- Do not execute model-generated code in the live game process.

## Runtime selection: llama.cpp

**Selected runtime: llama.cpp.** It is a native C/C++ inference engine designed for local CPU and GPU execution, supports GGUF quantization, and provides an OpenAI-compatible server interface. Its documented backends include CPU instruction sets, CUDA, HIP, Vulkan, SYCL and Metal depending on build and hardware.

Why it fits:
- No paid inference service or API key.
- Supports Windows and Linux server hosts; Android can connect to the local host over the game service rather than carrying model weights.
- GGUF quantization offers memory/performance trade-offs.
- The OpenAI-compatible endpoint allows HACKATHON to keep its current server-side chat adapter shape.
- Can run on a trusted local PC or on project-controlled infrastructure.

Official references:
- https://github.com/ggml-org/llama.cpp
- https://github.com/ggml-org/llama.cpp/tree/master/tools/server
- https://huggingface.co/docs/hub/gguf-llamacpp

## Text model shortlist

| Model | Licence shown on model card | Intended role | Decision |
|---|---|---|---|
| Qwen3-0.6B-GGUF | Apache 2.0 | Lightweight installation smoke test and low-resource fallback; not the quality target for complex code generation | Keep as a small-device benchmark candidate |
| Qwen3-4B-Instruct-2507 | Apache 2.0 | Main general/code assistant candidate after GGUF conversion/quantization and local benchmarking | Preferred first quality-vs-size candidate |
| Qwen3-8B-GGUF | Apache 2.0 | Higher-quality option for a PC with sufficient memory and GPU/CPU throughput | Optional higher-capability host model |

Model references:
- https://huggingface.co/Qwen/Qwen3-0.6B-GGUF
- https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507
- https://huggingface.co/Qwen/Qwen3-8B-GGUF

All three model cards show Apache 2.0. This does not establish that every third-party quantization, conversion, dataset or bundled dependency has the same licence; check the exact artifact before distribution. The 4B model card is the original model, so the selected GGUF conversion must be traceable to that source and checked separately.

## Hardware and rollout policy

- Start with Qwen3-0.6B GGUF only as a runner smoke test, not as proof of assistant quality.
- Benchmark Qwen3-4B-Instruct-2507 in a documented 4-bit quantization as the first serious local candidate.
- Offer Qwen3-8B only when available system RAM/VRAM and measured tokens-per-second justify it.
- Measure peak memory, cold-start time, warm response latency, tokens per second, context-memory growth and concurrent request behavior.
- Never infer model suitability from parameter count alone. Quantization, context length, KV cache, CPU/GPU backend and system memory all affect the result.
- No weights have been downloaded or run on the user's device as part of this repository change. The 4B GGUF candidate is a third-party conversion and must be checked against its exact model card before use.

## Model routing inside one chat

The current single chat selects a specialist prompt:
- General: natural-language assistance and clarifying questions.
- Code: safe code previews and explanations.
- Visual: character appearance, materials, lighting and UI design briefs.
- World: peaceful environment, layout, atmosphere, accessibility and performance briefs.

The initial rollout uses one loaded model and specialist system prompts. Separate specialist models can be added later only if benchmarks show a real benefit and the host has capacity. This avoids loading multiple large models unnecessarily.

## 3D visual asset pipeline

The 3D art direction is high-fidelity and cinematic, but quality must scale across Windows and Android. The planned pipeline is:
1. Create original concept briefs and reference boards.
2. Generate or author original meshes, textures and materials.
3. Validate mesh topology, scale, texture dimensions, file size and licence metadata.
4. Import GLB/glTF assets into Godot.
5. Create LODs, texture budgets, collision proxies and animation rigs.
6. Profile the same scenes on desktop and representative Android hardware.

ComfyUI is a candidate local image workflow engine, not yet integrated. Any image checkpoint or extension must be checked for licence, memory needs and redistribution terms.

A local 3D generation worker remains research-only. Do not promise it until the exact model, licence, hardware requirements and Godot import path are verified.

## Current implementation status

- [x] One in-game chat with General, Code, Visual and World routes.
- [x] llama.cpp local text-provider adapter with no Authorization header.
- [x] Loopback-only local endpoint validation.
- [x] Local runner/model status endpoint.
- [x] Bounded creation draft validator and tests.
- [x] Replace the Ollama setup script and environment variables with llama.cpp configuration.
- [x] Add a consent-based llama.cpp launch workflow (model artifact still needs final validation).
- [ ] Connect validated drafts to live chat, preview, approval and revision history.
- [ ] Integrate local image generation and a separately installed 3D worker after licence/hardware review.
- [ ] Benchmark actual target PC and Android devices.

## Honest limitations

The server adapter and configuration select llama.cpp, but the runtime and model weights are not installed by this change. The 3D project renderer configuration is being upgraded, but high-fidelity models, textures, animation and lighting still need production work. CI can validate project configuration and code; it cannot prove visual quality or model performance on physical devices.
