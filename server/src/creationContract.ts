export const CREATION_KINDS = [
  "character_appearance",
  "peaceful_environment",
  "ui_component",
  "noncombat_interaction",
  "code_preview"
] as const;

export type CreationKind = typeof CREATION_KINDS[number];

export interface CreationDraft {
  kind: CreationKind;
  title: string;
  description: string;
  tags: string[];
  code?: string;
  requiresApproval: true;
}

export type CreationDraftResult =
  | { ok: true; draft: CreationDraft }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const cleanText = (value: unknown, maxLength: number): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) return null;
  return normalized;
};

/**
 * Validates an AI-authored proposal before it can be shown as an approval-ready
 * draft. This function does not execute code, publish assets, or mutate a match.
 */
export function validateCreationDraft(input: unknown): CreationDraftResult {
  if (!isRecord(input)) return { ok: false, error: "A creation draft must be an object." };

  const kind = input.kind;
  if (typeof kind !== "string" || !CREATION_KINDS.includes(kind as CreationKind)) {
    return { ok: false, error: "Unsupported creation type." };
  }

  const title = cleanText(input.title, 80);
  if (!title) return { ok: false, error: "Draft title must contain 1–80 characters." };

  const description = cleanText(input.description, 1200);
  if (!description) return { ok: false, error: "Draft description must contain 1–1,200 characters." };

  if (!Array.isArray(input.tags) || input.tags.length > 8) {
    return { ok: false, error: "A draft may contain up to 8 tags." };
  }
  const tags: string[] = [];
  for (const tag of input.tags) {
    const cleanTag = cleanText(tag, 24);
    if (!cleanTag) return { ok: false, error: "Each tag must contain 1–24 characters." };
    tags.push(cleanTag);
  }

  let code: string | undefined;
  if (input.code !== undefined) {
    if (kind !== "code_preview" || typeof input.code !== "string" || !input.code.trim() || input.code.length > 8000) {
      return { ok: false, error: "Code is allowed only in bounded code previews up to 8,000 characters." };
    }
    code = input.code;
  }
  if (kind === "code_preview" && code === undefined) {
    return { ok: false, error: "A code preview must include source text." };
  }

  return {
    ok: true,
    draft: {
      kind: kind as CreationKind,
      title,
      description,
      tags,
      ...(code === undefined ? {} : { code }),
      requiresApproval: true
    }
  };
}
