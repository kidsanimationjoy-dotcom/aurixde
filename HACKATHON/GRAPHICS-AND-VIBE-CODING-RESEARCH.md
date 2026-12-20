# HACKATHON Graphics and Vibe-Coded Visuals Research

Last reviewed: 20 December 2026

## Product decision

HACKATHON's default art direction is **Cinematic Realism**: an original high-fidelity visual target informed by the broad presentation quality associated with premium modern 3D games, including Call of Duty's published graphics and rendering discussions. This is a quality reference only. HACKATHON must not copy Call of Duty's protected maps, characters, uniforms, logos, HUD, sounds, textures, animations, signature layouts or other proprietary assets.

Players can keep the default look, choose a built-in visual preset, or describe a custom visual direction in the **same unified AI chat**. Example prompts:
- "Make this environment feel like a bright futuristic city."
- "Give my room a stylized hand-painted look."
- "Make the materials more realistic, but keep performance smooth."
- "Use warmer lighting and softer shadows."

The AI translates requests into a constrained graphics profile and preview. It must not directly execute arbitrary generated shaders or scripts.

## What we can learn from public Call of Duty graphics material

Activision's published PC settings guide groups graphics controls into hardware/display, details and textures, shadow and lighting, ray tracing, and post-processing. It describes controls such as render resolution, texture and model quality, effects, reflections, view distance, volumetric lighting, shadow quality, ambient occlusion and anti-aliasing.

Activision's public Modern Warfare engine article discusses high-detail meshes and material/texture detail, while also describing reducing detail with distance to help maintain frame rate.

HACKATHON design implications:
1. Expose understandable visual settings instead of one opaque "graphics quality" switch.
2. Use level-of-detail (LOD) and distance-aware detail so nearby scenery can be richer than distant scenery.
3. Budget shadows, reflections, volumetrics and post-processing separately.
4. Profile frame time and memory, not only appearance.
5. Make readability, accessibility and stable frame pacing more important than expensive effects.

These are general graphics-engineering lessons, not a replication of Activision's proprietary engine.

## Player graphics controls

### Built-in profiles

- Cinematic Realism — default target on capable Windows PCs.
- Balanced — retain strong materials and lighting while reducing expensive effects.
- Performance — prioritize stable frame pacing and lower memory use.
- Stylized — an original art direction with simplified material and lighting choices.
- Custom — a player-approved profile created through the AI chat.

Profiles are starting points. The device capability detector may recommend a safer profile, but the player remains in control and can restore defaults.

### Individual controls

Expose settings only when supported by the active renderer/device:
- Overall quality profile
- Render scale/resolution
- Texture quality and filtering
- Geometry/model detail and LOD distance
- Shadow quality and shadow distance
- Ambient occlusion
- Reflection quality
- Volumetric/atmospheric effects
- Anti-aliasing
- Post-processing
- Effects quality
- Frame-rate target and VSync where supported

Use plain-language descriptions and show an estimated performance impact when reliable measurements exist. Do not promise a fixed FPS gain before profiling the target device.

## Vibe-coding graphics inside one chat

The proposed flow:

1. Player describes the desired visual change in the existing chat.
2. The orchestrator classifies it as a graphics task and retrieves the current scene/profile context.
3. The Visual specialist creates a typed GraphicsProfileDraft, not arbitrary executable code.
4. The validator checks allowed fields, numeric ranges, supported renderer features, asset licences and device budgets.
5. The game applies the draft to a temporary preview scene/profile.
6. The player compares current vs preview and chooses Apply, Revise or Cancel.
7. The version service stores approved profiles and supports rollback.

The player should be able to say "make it more cinematic" without knowing terms such as roughness, anisotropy or shadow cascades. Advanced controls can remain available in an optional details view.

### Proposed typed profile

A profile should contain:
- profileId, version, displayName and short description
- artDirection: cinematic_realism | stylized | hand_painted | sci_fi | minimal
- rendererTarget: forward_plus | mobile | compatibility
- qualityTier: high | balanced | performance | custom
- bounded values for texture, geometry, LOD, shadows, reflections, ambient occlusion, volumetrics, anti-aliasing and post-processing
- targetPlatform and measured device budget
- referenced asset IDs and licence/provenance metadata
- requiresApproval: true

All numeric values must be clamped to server-defined ranges. Unknown properties, shader source, script source, filesystem paths and external URLs are rejected from this contract.

## Godot renderer and cross-platform strategy

Godot 4 documents three renderers:
- Forward+: the advanced desktop renderer, intended for modern desktop hardware.
- Mobile: a lower-overhead renderer intended for modern mobile devices and some desktop use.
- Compatibility: broad support for older mobile and desktop hardware, with fewer advanced rendering features.

Recommended project approach:
- Windows: Forward+ as the high-quality target where supported.
- Android: Mobile as the primary modern-device target; Compatibility fallback/testing for older hardware.
- Use scalable in-renderer settings for player choices. Do not promise that a player can freely switch the entire rendering backend mid-session; renderer selection is a project/startup/device compatibility decision, while most quality controls are runtime settings.
- Use the same art assets with appropriate texture sizes, LODs, baked lighting and effect fallbacks across platforms.

Official Godot reference:
- https://docs.godotengine.org/en/latest/tutorials/rendering/renderers.html

## Asset pipeline

The graphics profile alone does not create production-quality art. The content pipeline still needs:
1. Original concept brief and approved reference board.
2. Original mesh/model creation and UVs.
3. PBR materials and original texture maps.
4. Rigging and animation.
5. LOD generation and collision proxies.
6. GLB/glTF import validation.
7. Licence/provenance and file-size checks.
8. Scene preview and automated performance budget checks.
9. Human/player approval and revision history.

Image generation may help concept exploration and texture ideation, but it does not replace a complete 3D mesh, UV, rig, animation and optimization pipeline. A 3D-generation model must not be selected until its exact model card, licence, hardware requirements, output quality and Godot import path are checked.

## Device adaptation and quality budgets

Do not assume all players own a high-end PC or recent phone. At first launch, measure supported capabilities and select a conservative profile. Offer a benchmark scene and allow players to adjust settings.

Track:
- GPU and CPU frame time
- frame-time consistency and stutter
- system and graphics memory
- scene load time
- texture residency and streaming
- thermal/performance behavior on representative Android devices

If a device exceeds its budget, suggest reducing the most expensive settings first and explain why. Never silently overwrite a player's custom profile.

## Acceptance tests

- Default profile loads and produces the intended original art direction on supported Windows hardware.
- Android uses a compatible renderer and conservative default profile.
- Every supported graphics option has a validated range and a safe fallback.
- AI requests produce a draft; they never silently change the live scene.
- Apply, Revise, Cancel and Roll Back work.
- Unsupported renderer features are disabled or replaced gracefully.
- Asset provenance and licence metadata are retained.
- A graphics change cannot execute arbitrary code or load arbitrary external files.
- Performance tests cover at least one representative low-resource Android device and one target Windows PC before a release claim.

## Honest status

This document records the target architecture and research, not completed implementation. The repository currently describes a prototype scene and a planned renderer split. It does not yet contain a finished high-fidelity art pipeline, a working AI graphics-profile generator, a complete graphics settings menu, or validated performance results on target devices.

## Public references

- Activision, PC graphics settings guide: https://www.callofduty.com/blog/2020/11/Black-Ops-Cold-War-Controls-and-Settings-PC
- Activision, Modern Warfare engine and visual technology discussion: https://blog.activision.com/pt/call-of-duty/2019-06/Initial-Intel-Call-of-Duty-Modern-Warfares-game-engine-is-put-through-its-paces
- Godot, renderer overview: https://docs.godotengine.org/en/latest/tutorials/rendering/renderers.html
- Claude Code, skills/hooks/subagents overview: https://code.claude.com/docs/en/features-overview
- GitHub Copilot, custom agents: https://docs.github.com/en/copilot/concepts/customizations/custom-agents
- ChatGPT/Codex, skills: https://learn.chatgpt.com/docs/build-skills
