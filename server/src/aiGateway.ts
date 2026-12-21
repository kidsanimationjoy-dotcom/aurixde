export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AiProviderKind = "openai-compatible" | "anthropic" | "llama.cpp";
export type AiSpecialist = "general" | "code" | "visual" | "world";
export type AiRequestedSpecialist = AiSpecialist | "auto";

export interface AiProviderConfig {
  id: string;
  kind: AiProviderKind;
  baseUrl: string;
  apiKey?: string;
  model: string;
  enabled: boolean;
  specialists: AiSpecialist[];
}

export interface AiGatewayConfig {
  enabled: boolean;
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  maxRequestsPerMinute?: number;
  providers?: AiProviderConfig[];
  /** When true, reject every hosted provider. HACKATHON production enables this. */
  localOnly?: boolean;
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const SYSTEM_PROMPT = [
  "You are AURIX, the HACKATHON in-game AI assistant.",
  "Help players design original fictional characters, non-combat abilities, arenas, maps, visual themes, game UI and safe code previews.",
  "Keep all game content stylized and non-graphic. Do not provide real-world weapon construction, weapon-use, attack, or evasion instructions.",
  "When writing code, treat it as an untrusted preview only. Never claim it has been executed or deployed.",
  "Prefer clear, bounded, declarative game specifications. Never ask the game server to execute arbitrary player code.",
  "Use original designs; do not copy proprietary characters, maps, logos or assets from existing games.",
  "When the user asks to Evolve or Repair, explain that the task runs in the background and gameplay continues.",
  "Never claim that an external asset has been generated unless an asset-generation service confirms completion."
].join(" ");

function detectSpecialist(message: string): AiSpecialist {
  const text = message.toLowerCase();
  if (/\b(debug|bug|error|typescript|javascript|gdscript|code|function|compile|script|refactor)\b/.test(text)) return "code";
  if (/\b(world|environment|landscape|island|biome|level layout|map layout|scenery|terrain)\b/.test(text)) return "world";
  if (/\b(character|appearance|texture|material|lighting|visual|image|style|colour|color|interface|ui design)\b/.test(text)) return "visual";
  return "general";
}

const SPECIALIST_PROMPTS: Record<AiSpecialist, string> = {
  general: "Handle the player's request and explain the next safe creation step.",
  code: "Focus on explaining and drafting safe, isolated code previews. Do not execute code or modify live game state.",
  visual: "Create a detailed original visual brief for characters, materials, textures, lighting, and UI. Return a concise structured brief; do not claim to render an image.",
  world: "Create an original world and environment brief covering layout, mood, palette, landmarks, accessibility, and performance budgets. Do not include combat or weapon design."
};

function validEndpoint(value: string): boolean {
  try {
    const endpoint = new URL(value);
    if (endpoint.protocol === "https:") return true;
    return endpoint.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname);
  } catch {
    return false;
  }
}

function validLocalRunnerEndpoint(value: string): boolean {
  try {
    const endpoint = new URL(value);
    return ["http:", "https:"].includes(endpoint.protocol) &&
      ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname) &&
      !endpoint.username && !endpoint.password;
  } catch {
    return false;
  }
}

export class AiGateway {
  private readonly providers: AiProviderConfig[];
  private readonly enabled: boolean;
  private readonly localOnly: boolean;
  private readonly fetcher: FetchLike;
  private readonly requestTimes = new Map<string, number[]>();
  private readonly limit: number;

  constructor(config: AiGatewayConfig, fetcher: FetchLike = fetch) {
    this.enabled = config.enabled;
    this.fetcher = fetcher;
    this.limit = Math.max(1, Math.min(12, config.maxRequestsPerMinute ?? 8));
    const configured = config.providers ?? [];
    const legacy: AiProviderConfig[] = config.baseUrl && config.apiKey && config.model ? [{
      id: "primary",
      kind: "openai-compatible",
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      enabled: true,
      specialists: ["general", "code", "visual", "world"]
    }] : [];
    this.providers = [...configured, ...legacy].filter(provider =>
      provider.enabled && provider.id.trim() &&
      (!config.localOnly || provider.kind === "llama.cpp") &&
      (provider.kind === "llama.cpp" ? validLocalRunnerEndpoint(provider.baseUrl) : Boolean(provider.apiKey) && validEndpoint(provider.baseUrl)) &&
      provider.model
    );
    this.localOnly = config.localOnly ?? false;
  }

  status() {
    return {
      assistantName: "AURIX",
      enabled: this.enabled,
      localOnly: this.localOnly,
      providers: this.providers.map(({ id, kind, model, specialists }) => ({ id, kind, model, specialists })),
      availableSpecialists: (["general", "code", "visual", "world"] as AiSpecialist[])
        .filter(specialist => this.providers.some(provider => provider.specialists.includes(specialist)))
    };
  }

  clearPlayer(playerId: string): void {
    this.requestTimes.delete(playerId);
  }

  async chat(playerId: string, input: unknown, now = Date.now(), requestedSpecialist: AiRequestedSpecialist = "auto", fastCreation = false) {
    if (!this.enabled || this.providers.length === 0) {
      return { ok: false as const, error: "AURIX has no available AI provider. Configure an authorised provider in the game server settings." };
    }
    if (!playerId) return { ok: false as const, error: "A player session is required." };
    if (!["auto", "general", "code", "visual", "world"].includes(requestedSpecialist)) {
      return { ok: false as const, error: "Unknown AI specialist." };
    }
    if (!Array.isArray(input) || input.length < 1 || input.length > 12) {
      return { ok: false as const, error: "Send between 1 and 12 chat messages." };
    }

    const messages: AiChatMessage[] = [];
    for (const item of input) {
      if (!item || typeof item !== "object") return { ok: false as const, error: "Invalid chat message." };
      const role = (item as Record<string, unknown>).role;
      const content = (item as Record<string, unknown>).content;
      if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > 4000) {
        return { ok: false as const, error: "Messages must be user/assistant text under 4,000 characters." };
      }
      messages.push({ role, content: content.trim() });
    }
    if (messages[messages.length - 1]?.role !== "user") {
      return { ok: false as const, error: "The latest chat message must be from the player." };
    }

    const recent = (this.requestTimes.get(playerId) ?? []).filter(timestamp => now - timestamp < 60_000);
    if (recent.length >= this.limit) return { ok: false as const, error: "AI chat is busy. Please wait a little before sending another prompt." };
    recent.push(now);
    this.requestTimes.set(playerId, recent);

    const latestPrompt = messages[messages.length - 1].content;
    const specialist = requestedSpecialist === "auto" ? detectSpecialist(latestPrompt) : requestedSpecialist;
    const candidates = this.providers.filter(candidate => candidate.specialists.includes(specialist));
    if (!candidates.length) return { ok: false as const, error: `No provider is configured for the ${specialist} specialist.` };

    let lastProviderError = "No configured AI provider could complete this request.";
    for (const provider of candidates) {
      try {
        const system = SYSTEM_PROMPT + " " + SPECIALIST_PROMPTS[specialist];
        const baseUrl = provider.baseUrl.endsWith("/") ? provider.baseUrl.slice(0, -1) : provider.baseUrl;
        const isAnthropic = provider.kind === "anthropic";
        const response = await this.fetcher(
          isAnthropic ? baseUrl + "/v1/messages" : baseUrl + "/chat/completions",
          {
            method: "POST",
            headers: {
              ...(isAnthropic
                ? { "x-api-key": provider.apiKey ?? "", "anthropic-version": "2023-06-01" }
                : provider.kind === "llama.cpp" ? {} : { "Authorization": "Bearer " + provider.apiKey }),
              "Content-Type": "application/json"
            },
            body: JSON.stringify(isAnthropic ? {
              model: provider.model,
              max_tokens: fastCreation ? 900 : 1600,
              system,
              messages: messages.map(({ role, content }) => ({ role, content }))
            } : {
              model: provider.model,
              messages: [{ role: "system", content: system }, ...messages],
              temperature: fastCreation ? 0.15 : 0.5,
              max_tokens: fastCreation ? 900 : 1600,
              ...(fastCreation && provider.kind === "llama.cpp" ? { response_format: { type: "json_object" } } : {})
            }),
            signal: AbortSignal.timeout(fastCreation ? 25_000 : 60_000)
          }
        );
        if (!response.ok) {
          lastProviderError = `Provider ${provider.id} returned HTTP ${response.status}.`;
          continue;
        }
        const data = await response.json() as {
          choices?: Array<{ message?: { content?: unknown } }>;
          content?: Array<{ type?: string; text?: unknown }>;
        };
        const content = isAnthropic
          ? data.content?.find(block => block.type === "text")?.text
          : data.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
          lastProviderError = `Provider ${provider.id} returned an empty response.`;
          continue;
        }
        return { ok: true as const, content: content.slice(0, 12000), provider: provider.id, model: provider.model, specialist };
      } catch {
        lastProviderError = `Could not reach provider ${provider.id}.`;
      }
    }
    return { ok: false as const, error: "AURIX could not reach a configured AI provider. Check provider access and server configuration." };
  }
}
