export interface AurixWorkspaceFile {
  path: string;
  content: string;
}

export interface AurixWorkspaceChange {
  title: string;
  summary: string;
  files: AurixWorkspaceFile[];
}

export type AurixWorkspaceValidation =
  | { ok: true; change: AurixWorkspaceChange }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const cleanText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const result = value.trim();
  return result.length > 0 && result.length <= max ? result : null;
};

const ALLOWED_PATH = /^game\/scripts\/aurix_generated\/[a-z0-9][a-z0-9_-]{0,47}\.gd$/;
const BLOCKED_RUNTIME_APIS = [
  /\bOS\s*\.\s*execute\b/,
  /\bOS\s*\.\s*shell_open\b/,
  /\bOS\b/,
  /\bEngine\b/,
  /\bRenderingServer\b/,
  /\bDisplayServer\b/,
  /\bProjectSettings\b/,
  /\bResourceLoader\b/,
  /\bSceneTree\b/,
  /\bNode\b/,
  /\bNode3D\b/,
  /\bNode2D\b/,
  /\bCharacterBody\w*\b/,
  /\bPhysics\w*\b/,
  /\bArea3D\b/,
  /\bCollision\w*\b/,
  /\bRigidBody\w*\b/,
  /\bStaticBody\w*\b/,
  /\bInput(?:Event)?\b/,
  /\bMultiplayer\w*\b/,
  /\bget_tree\s*\(/,
  /\bget_node\s*\(/,
  /\bget_viewport\s*\(/,
  /\b(?:load|preload)\s*\(/,
  /\bfunc\s+_init\s*\(/,
  /@tool\b/,
  /\bFileAccess\b/,
  /\bDirAccess\b/,
  /\bHTTPRequest\b/,
  /\bWebSocketPeer\b/,
  /\bTCPServer\b/,
  /\bStreamPeer\w*\b/,
  /\bJavaScriptBridge\b/,
  /\bClassDB\b/,
  /\bProjectSettings\b/
];

/**
 * Validates a proposed AURIX source workspace change before it can be
 * presented for review or sent to source control. It never executes code.
 * Generated files are confined to a dedicated folder; the live game,
 * server, authentication, networking and project configuration are excluded.
 */
export function validateAurixWorkspaceChange(input: unknown): AurixWorkspaceValidation {
  if (!isRecord(input)) return { ok: false, error: "A workspace change must be an object." };
  if (Object.keys(input).some(key => !["title", "summary", "files"].includes(key))) {
    return { ok: false, error: "A workspace change contains unsupported fields." };
  }

  const title = cleanText(input.title, 80);
  if (!title) return { ok: false, error: "Workspace title must contain 1–80 characters." };
  const summary = cleanText(input.summary, 500);
  if (!summary) return { ok: false, error: "Workspace summary must contain 1–500 characters." };
  if (!Array.isArray(input.files) || input.files.length < 1 || input.files.length > 4) {
    return { ok: false, error: "A workspace change must contain 1–4 generated files." };
  }

  const seen = new Set<string>();
  const files: AurixWorkspaceFile[] = [];
  let totalBytes = 0;
  for (const entry of input.files) {
    if (!isRecord(entry) || Object.keys(entry).some(key => !["path", "content"].includes(key))) {
      return { ok: false, error: "Each generated file must contain only path and content." };
    }
    const path = entry.path;
    const content = entry.content;
    if (typeof path !== "string" || !ALLOWED_PATH.test(path) ||
        path.includes("..") || path.includes("\\\\")) {
      return { ok: false, error: "Generated files are restricted to the AURIX generated scripts/scenes folders." };
    }
    if (seen.has(path)) return { ok: false, error: "A workspace change cannot contain duplicate file paths." };
    seen.add(path);
    if (typeof content !== "string" || !content.trim() || content.includes("\0")) {
      return { ok: false, error: "Generated file content must be non-empty UTF-8 text." };
    }
    const bytes = Buffer.byteLength(content, "utf8");
    if (bytes > 16_000) return { ok: false, error: "Each generated file is limited to 16 KB." };
    totalBytes += bytes;
    if (totalBytes > 32_000) return { ok: false, error: "A workspace change is limited to 32 KB total." };
    if (!/^\s*extends\s+RefCounted\b/m.test(content) ||
        !/^\s*func\s+build_preview\s*\(\s*\)\s*->\s*Control\s*:/m.test(content)) {
      return { ok: false, error: "Generated scripts must extend RefCounted and expose build_preview() -> Control." };
    }
    if (!/^\s*const\s+FEATURE_TITLE\s*:?=\s*["'][^"\n]{1,60}["']\s*$/m.test(content) ||
        !/^\s*const\s+FEATURE_DESCRIPTION\s*:?=\s*["'][^"\n]{1,180}["']\s*$/m.test(content)) {
      return { ok: false, error: "Generated scripts must define bounded FEATURE_TITLE and FEATURE_DESCRIPTION string constants." };
    }
    if (BLOCKED_RUNTIME_APIS.some(pattern => pattern.test(content))) {
      return { ok: false, error: "The generated script requests a restricted system, scene, file or network API." };
    }
    files.push({ path, content });
  }

  return { ok: true, change: { title, summary, files } };
}
