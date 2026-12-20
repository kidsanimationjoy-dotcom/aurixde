import { randomUUID } from "node:crypto";

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
type AssetKind = "image" | "model3d";

interface FalJob {
  id: string;
  ownerId: string;
  kind: AssetKind;
  model: string;
  requestId: string;
  statusUrl: string;
  responseUrl: string;
  createdAt: number;
}

const MODEL_IDS: Record<AssetKind, string[]> = {
  image: ["fal-ai/nano-banana-2"],
  model3d: ["tripo3d/h3.1/text-to-3d"]
};

const UNSAFE_PROMPT = /\b(weapon|gun|rifle|pistol|sword|knife|ammo|ammunition|shooting|attack|kill|blood|gore|explosive|bomb)\b/i;

export class FalAssetGateway {
  private readonly enabled: boolean;
  private readonly apiKey: string;
  private readonly imageModel: string;
  private readonly model3dModel: string;
  private readonly fetcher: FetchLike;
  private readonly jobs = new Map<string, FalJob>();
  private readonly recent = new Map<string, number[]>();

  constructor(config: {
    enabled: boolean;
    apiKey: string;
    imageModel?: string;
    model3dModel?: string;
  }, fetcher: FetchLike = fetch) {
    this.enabled = config.enabled;
    this.apiKey = config.apiKey;
    this.imageModel = config.imageModel ?? MODEL_IDS.image[0];
    this.model3dModel = config.model3dModel ?? MODEL_IDS.model3d[0];
    this.fetcher = fetcher;
  }

  status() {
    return {
      enabled: this.enabled && Boolean(this.apiKey),
      image: this.enabled && Boolean(this.apiKey) && MODEL_IDS.image.includes(this.imageModel),
      model3d: this.enabled && Boolean(this.apiKey) && MODEL_IDS.model3d.includes(this.model3dModel)
    };
  }

  async submit(ownerId: string, kind: AssetKind, promptInput: unknown, now = Date.now()) {
    if (!this.enabled || !this.apiKey) return { ok: false as const, error: "3D and image generation is not configured." };
    if (!ownerId) return { ok: false as const, error: "A player session is required." };
    if (kind !== "image" && kind !== "model3d") return { ok: false as const, error: "Unsupported asset type." };
    if (typeof promptInput !== "string" || !promptInput.trim() || promptInput.length > 1200) {
      return { ok: false as const, error: "Describe the original visual asset in 1,200 characters or fewer." };
    }
    const prompt = promptInput.trim();
    if (UNSAFE_PROMPT.test(prompt)) return { ok: false as const, error: "This generator is limited to non-combat creative assets." };
    const history = (this.recent.get(ownerId) ?? []).filter(timestamp => now - timestamp < 60 * 60 * 1000);
    if (history.length >= 3) return { ok: false as const, error: "Generation limit reached. Try again later." };
    const model = kind === "image" ? this.imageModel : this.model3dModel;
    if (!MODEL_IDS[kind].includes(model)) return { ok: false as const, error: "The selected asset model is not approved in this build." };

    try {
      const response = await this.fetcher("https://queue.fal.run/" + model, {
        method: "POST",
        headers: {
          "Authorization": "Key " + this.apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt })
      });
      if (!response.ok) return { ok: false as const, error: "The asset provider could not accept this request." };
      const data = await response.json() as { request_id?: unknown; status_url?: unknown; response_url?: unknown };
      if (typeof data.request_id !== "string" || typeof data.status_url !== "string" || typeof data.response_url !== "string") {
        return { ok: false as const, error: "The asset provider returned an invalid queue response." };
      }
      const statusUrl = new URL(data.status_url);
      const responseUrl = new URL(data.response_url);
      if (statusUrl.protocol !== "https:" || responseUrl.protocol !== "https:" ||
          statusUrl.hostname !== "queue.fal.run" || responseUrl.hostname !== "queue.fal.run") {
        return { ok: false as const, error: "The asset provider returned an untrusted job URL." };
      }
      const id = randomUUID();
      this.jobs.set(id, {
        id, ownerId, kind, model, requestId: data.request_id,
        statusUrl: statusUrl.toString(), responseUrl: responseUrl.toString(), createdAt: now
      });
      history.push(now);
      this.recent.set(ownerId, history);
      return { ok: true as const, jobId: id, kind, model, status: "IN_QUEUE" as const };
    } catch {
      return { ok: false as const, error: "Could not reach the asset provider." };
    }
  }

  async getStatus(ownerId: string, jobId: unknown) {
    if (typeof jobId !== "string") return { ok: false as const, error: "A valid job ID is required." };
    const job = this.jobs.get(jobId);
    if (!job || job.ownerId !== ownerId) return { ok: false as const, error: "Asset job not found." };
    try {
      const statusResponse = await this.fetcher(job.statusUrl, {
        headers: { "Authorization": "Key " + this.apiKey }
      });
      if (!statusResponse.ok) return { ok: false as const, error: "Could not read asset job status." };
      const statusData = await statusResponse.json() as { status?: unknown; queue_position?: unknown };
      const status = typeof statusData.status === "string" ? statusData.status : "UNKNOWN";
      if (status !== "COMPLETED") {
        return { ok: true as const, jobId: job.id, kind: job.kind, status, queuePosition: statusData.queue_position };
      }
      const resultResponse = await this.fetcher(job.responseUrl, {
        headers: { "Authorization": "Key " + this.apiKey }
      });
      if (!resultResponse.ok) return { ok: false as const, error: "The asset is complete but its result could not be retrieved." };
      const result = await resultResponse.json() as Record<string, unknown>;
      return { ok: true as const, jobId: job.id, kind: job.kind, status, result };
    } catch {
      return { ok: false as const, error: "Could not reach the asset provider." };
    }
  }
}
