export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiGatewayConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
  maxRequestsPerMinute?: number;
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const SYSTEM_PROMPT = [
  "You are the HACKATHON in-game creation assistant.",
  "Help players design original fictional characters, safe abilities, arenas, maps, visual themes, game UI and code previews.",
  "Keep all game content stylized and non-graphic. Do not provide real-world weapon construction, weapon-use, attack, or evasion instructions.",
  "When writing code, treat it as an untrusted preview only. Never claim it has been executed or deployed.",
  "Prefer clear, bounded, declarative game specifications. Never ask the game server to execute arbitrary player code.",
  "Use original designs; do not copy proprietary characters, maps, logos or assets from existing games.",
  "When the user asks to Evolve or Repair, explain that the task runs in the background and gameplay continues."
].join(" ");

export class AiGateway {
  private readonly config: AiGatewayConfig;
  private readonly fetcher: FetchLike;
  private readonly requestTimes = new Map<string, number[]>();

  constructor(config: AiGatewayConfig, fetcher: FetchLike = fetch) {
    this.config = config;
    this.fetcher = fetcher;
  }

  clearPlayer(playerId: string): void {\n    this.requestTimes.delete(playerId);\n  }\n\n  async chat(playerId: string, input: unknown, now = Date.now()) {
    if (!this.config.enabled || !this.config.apiKey || !this.config.model) {
      return { ok: false as const, error: "The HACKATHON AI provider is not configured yet." };
    }
    if (!playerId) return { ok: false as const, error: "A player session is required." };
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
    const limit = Math.max(1, Math.min(12, this.config.maxRequestsPerMinute ?? 8));
    if (recent.length >= limit) return { ok: false as const, error: "AI chat is busy. Please wait a little before sending another prompt." };
    recent.push(now);
    this.requestTimes.set(playerId, recent);

    const baseUrl = this.config.baseUrl.replace(/\/$/, "");
    if (!baseUrl.startsWith("https://") && !baseUrl.startsWith("http://127.0.0.1") && !baseUrl.startsWith("http://localhost")) {
      return { ok: false as const, error: "AI provider URL must use HTTPS, except for a local development model." };
    }

    try {
      const response = await this.fetcher(baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + this.config.apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
          temperature: 0.5,
          max_tokens: 900
        })
      });
      if (!response.ok) return { ok: false as const, error: "The AI provider returned an error. Please try again later." };
      const data = await response.json() as {
        choices?: Array<{ message?: { content?: unknown } }>
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        return { ok: false as const, error: "The AI provider returned an empty response." };
      }
      return { ok: true as const, content: content.slice(0, 12000), model: this.config.model };
    } catch {
      return { ok: false as const, error: "Could not reach the AI provider. Check server configuration." };
    }
  }
}
