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
    "The kind must exactly equal: " + request.kind,
    "Keep the creation original, age-appropriate, non-graphic and non-weapon-related.",
    "The proposal affects this room only. Do not change global game rules or other rooms.",
    "Prefer concise declarative properties that the game client can preview without executing scripts.",
    "Never include real-world weapon construction, use, attack or evasion instructions.",
    "Do not include executable shell commands, secrets, file access, network access or arbitrary device operations.",
    "Code is a non-executable preview only; never claim it was run.",
    "For character_appearance, tags are individual cosmetic traits and must be between 1 and " + maxCharacterTraits + ".",
    "For all other kinds, use up to 8 concise tags.",
    "Player request: " + prompt
  ].join("\n");
}

export function parseAiCreationDraft(raw: string, expectedKind: CreationKind): CreationDraftResult {
  const trimmed = raw.trim().replace(/^\u0060{3}(?:json)?\s*/i, "").replace(/\s*\u0060{3}$/i, "");
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first < 0 || last <= first) return { ok: false, error: "AURIX did not return a structured creation. Please try a clearer prompt." };
  let value: unknown;
  try {
    value = JSON.parse(trimmed.slice(first, last + 1));
  } catch {
    return { ok: false, error: "AURIX returned invalid draft data. Try again." };
  }
  if (!value || typeof value !== "object" || Array.isArray(value) || (value as Record<string, unknown>).kind !== expectedKind) {
    return { ok: false, error: "AURIX returned a draft for a different creation type. Please retry." };
  }
  return validateCreationDraft(value);
}

export function describeCreationDraft(draft: CreationDraft): string {
  const lines = [draft.title, draft.description, "Tags: " + (draft.tags.join(", ") || "none")];
  if (draft.code) lines.push("Code preview: " + draft.code.length + " characters (not executable).");
  lines.push("Approval required before this draft is saved to the room board.");
  return lines.join("\n");
}
