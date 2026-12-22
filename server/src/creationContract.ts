import { validateAurixWorkspaceChange, type AurixWorkspaceChange } from "./aurixWorkspace.js";

export const CREATION_KINDS = [
  "character_appearance",
  "peaceful_environment",
  "ui_component",
  "noncombat_interaction",
  "graphics_profile",
  "code_preview",
  "workspace_change"
] as const;

export type CreationKind = typeof CREATION_KINDS[number];

export type GraphicsPlatform = "mobile" | "desktop";
export type GraphicsRenderer = "mobile" | "forward_plus";
export type GraphicsQuality = "low" | "medium" | "high" | "ultra";
export type GraphicsShadows = "off" | "low" | "medium" | "high";
export type GraphicsAntiAliasing = "off" | "fxaa" | "msaa_2x" | "msaa_4x";

export interface GraphicsProfile {
  platform: GraphicsPlatform;
  renderer: GraphicsRenderer;
  quality: GraphicsQuality;
  shadows: GraphicsShadows;
  antiAliasing: GraphicsAntiAliasing;
  textureQuality: GraphicsQuality;
  renderScale: number;
  targetFps: 30 | 60 | 90 | 120;
}

export interface CreationDraft {
  kind: CreationKind;
  title: string;
  description: string;
  tags: string[];
  code?: string;
  graphicsProfile?: GraphicsProfile;
  workspaceChange?: AurixWorkspaceChange;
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

  let graphicsProfile: GraphicsProfile | undefined;
  if (kind === "graphics_profile") {
    const profile = input.graphicsProfile;
    if (!isRecord(profile)) return { ok: false, error: "A graphics profile must be provided as a structured object." };
    const allowedKeys = ["platform", "renderer", "quality", "shadows", "antiAliasing", "textureQuality", "renderScale", "targetFps"];
    if (Object.keys(profile).some(key => !allowedKeys.includes(key))) {
      return { ok: false, error: "Graphics profiles cannot contain scripts, shaders, or unknown settings." };
    }
    const platforms = ["mobile", "desktop"];
    const renderers = ["mobile", "forward_plus"];
    const qualities = ["low", "medium", "high", "ultra"];
    const shadowLevels = ["off", "low", "medium", "high"];
    const antiAliasingModes = ["off", "fxaa", "msaa_2x", "msaa_4x"];
    if (!platforms.includes(String(profile.platform)) ||
        !renderers.includes(String(profile.renderer)) ||
        !qualities.includes(String(profile.quality)) ||
        !shadowLevels.includes(String(profile.shadows)) ||
        !antiAliasingModes.includes(String(profile.antiAliasing)) ||
        !qualities.includes(String(profile.textureQuality))) {
      return { ok: false, error: "Graphics profile contains an unsupported setting." };
    }
    if (profile.platform === "mobile" && profile.renderer === "forward_plus") {
      return { ok: false, error: "Forward+ is not allowed for the mobile target. Choose the Mobile renderer." };
    }
    if (typeof profile.renderScale !== "number" || !Number.isFinite(profile.renderScale) ||
        profile.renderScale < 0.5 || profile.renderScale > (profile.platform === "mobile" ? 1 : 1.25)) {
      return { ok: false, error: "Render scale is outside the supported range for this platform." };
    }
    if (![30, 60, 90, 120].includes(Number(profile.targetFps))) {
      return { ok: false, error: "Target frame rate must be 30, 60, 90 or 120 FPS." };
    }
    graphicsProfile = {
      platform: profile.platform as GraphicsPlatform,
      renderer: profile.renderer as GraphicsRenderer,
      quality: profile.quality as GraphicsQuality,
      shadows: profile.shadows as GraphicsShadows,
      antiAliasing: profile.antiAliasing as GraphicsAntiAliasing,
      textureQuality: profile.textureQuality as GraphicsQuality,
      renderScale: profile.renderScale,
      targetFps: profile.targetFps as 30 | 60 | 90 | 120
    };
  } else if (input.graphicsProfile !== undefined) {
    return { ok: false, error: "Graphics settings are allowed only in graphics profile drafts." };
  }

  let workspaceChange: AurixWorkspaceChange | undefined;
  if (kind === "workspace_change") {
    const workspaceResult = validateAurixWorkspaceChange(input.workspaceChange);
    if (!workspaceResult.ok) return { ok: false, error: workspaceResult.error };
    workspaceChange = workspaceResult.change;
  } else if (input.workspaceChange !== undefined) {
    return { ok: false, error: "Workspace source changes are allowed only in workspace change drafts." };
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
      ...(graphicsProfile === undefined ? {} : { graphicsProfile }),
      ...(workspaceChange === undefined ? {} : { workspaceChange }),
      requiresApproval: true
    }
  };
}
