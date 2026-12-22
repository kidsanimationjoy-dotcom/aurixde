import { validateCreationDraft, type CreationKind, type CreationDraft, type CreationDraftResult } from "./creationContract.js";

export interface AiCreationRequest {
  kind: CreationKind;
  prompt: string;
}

export function buildAiCreationPrompt(request: AiCreationRequest, maxCharacterTraits: number): string {
  const prompt = request.prompt.trim();
  if (!prompt || prompt.length > 1500) throw new Error("Describe the creation in 1–1,500 characters.");
  return [
    "You are the fast in-game creation engine for one active HACKATHON room.",
    "Return one compact valid JSON object only. No markdown, commentary, or explanations.",
    "Optimize for a useful first draft quickly; avoid long prose and unnecessary detail.",
    "Use exactly this shape: {",
    '"kind":"<requested kind>","title":"short title","description":"clear, detailed description",',
    '"tags":["short trait or design tag"],"requiresApproval":true',
    'For code_preview only, include "code":"bounded source text".',
    'For workspace_change only, include "workspaceChange":{"title":"short change title","summary":"what the change does","files":[{"path":"game/scripts/aurix_generated/example.gd","content":"complete GDScript source"}]}.',
    "Workspace changes must contain 1–4 new files under game/scripts/aurix_generated/ only. Never edit existing project, server, authentication, networking, or project configuration files.",
    "When revising a previous workspace draft, reuse the existing generated file path for the feature being changed so the approved pull request updates that file. For a new feature, choose a new unique filename.",
    "If CI failure diagnostics are included in room memory, use them to correct the reported issue in the previous workspace feature. Do not claim a check passed unless GitHub reports success.",
    "Each generated GDScript must extend RefCounted and implement func build_preview() -> Control:. Return one self-contained UI Control tree. Do not define _init, @tool, Node lifecycle hooks, gameplay/physics nodes, scene-tree access, resource loading, or system/file/network APIs.",
    "The generated preview is loaded only after its pull request is reviewed and merged, and only when a player explicitly selects Preview. It must not change the live match or access other game nodes.",
    "Do not use OS, FileAccess, DirAccess, HTTPRequest, WebSocketPeer, TCPServer, StreamPeer, JavaScriptBridge, ClassDB or ProjectSettings APIs in generated scripts.",
    "The kind must exactly equal: " + request.kind,
    "Keep the creation original, age-appropriate, non-graphic and non-weapon-related.",
    "The proposal affects this room only. Do not change global game rules or other rooms.",
    "Prefer concise declarative properties that the game client can preview without executing scripts.",
    "Never include real-world weapon construction, use, attack or evasion instructions.",
    "Do not include executable shell commands, secrets, file access, network access or arbitrary device operations.",
    "Code is a non-executable preview only; never claim it was run. Workspace files are proposals for a separate review and CI workflow; do not claim they were applied or executed.",
    "For character_appearance, tags are individual cosmetic traits and must be between 1 and " + maxCharacterTraits + ".",
    "For all other kinds, use up to 8 concise tags.",
    "Player request: " + prompt
  ].join("\n");
}

export function parseAiCreationDraft(raw: string, expectedKind: CreationKind): CreationDraftResult {
  const fence = String.fromCharCode(96).repeat(3);
  const trimmed = raw.trim()
    .replace(new RegExp("^" + fence + "(?:json)?\\s*", "i"), "")
    .replace(new RegExp("\\s*" + fence + "$"), "");
  let value: unknown;
  try {
    value = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "AURIX returned invalid draft JSON. Try a clearer, smaller request." };
  }
  if (!value || typeof value !== "object" || Array.isArray(value) || (value as Record<string, unknown>).kind !== expectedKind) {
    return { ok: false, error: "AURIX returned a draft for a different creation type. Please retry." };
  }
  return validateCreationDraft(value);
}

export function describeCreationDraft(draft: CreationDraft): string {
  const lines = [draft.title, draft.description, "Tags: " + (draft.tags.join(", ") || "none")];
  if (draft.code) lines.push("Code preview: " + draft.code.length + " characters (not executable).");
  if (draft.workspaceChange) lines.push("Source workspace proposal: " + draft.workspaceChange.files.length + " isolated files; review and CI required before any integration.");
  lines.push("Approval required before this draft is saved to the room board.");
  return lines.join("\n");
}
