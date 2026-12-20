export type MatchGameMode = "solo" | "duo" | "squad";

export interface MatchQueueEntry {
  playerId: string;
  displayName: string;
  gameMode: MatchGameMode;
  region: string;
  skillRating: number;
  enqueuedAt: number;
}

export interface MatchGroup {
  gameMode: MatchGameMode;
  region: string;
  players: MatchQueueEntry[];
}

const TARGETS: Record<MatchGameMode, number> = { solo: 2, duo: 4, squad: 8 };

export class MatchmakingQueue {
  private queues = new Map<string, Map<string, MatchQueueEntry>>();
  private playerQueues = new Map<string, string>();

  enqueue(entry: MatchQueueEntry): { ok: true; queueSize: number; targetSize: number } | { ok: false; error: string } {
    if (!entry.playerId || !entry.region || !Number.isFinite(entry.skillRating) || !Number.isFinite(entry.enqueuedAt)) {
      return { ok: false, error: "INVALID_QUEUE_ENTRY" };
    }
    if (this.playerQueues.has(entry.playerId)) return { ok: false, error: "ALREADY_QUEUED" };
    const key = this.key(entry.region, entry.gameMode);
    const queue = this.queues.get(key) ?? new Map<string, MatchQueueEntry>();
    queue.set(entry.playerId, { ...entry });
    this.queues.set(key, queue);
    this.playerQueues.set(entry.playerId, key);
    return { ok: true, queueSize: queue.size, targetSize: TARGETS[entry.gameMode] };
  }

  cancel(playerId: string): boolean {
    const key = this.playerQueues.get(playerId);
    if (!key) return false;
    const queue = this.queues.get(key);
    queue?.delete(playerId);
    if (queue?.size === 0) this.queues.delete(key);
    this.playerQueues.delete(playerId);
    return true;
  }

  takeMatch(gameMode: MatchGameMode, region: string, now = Date.now()): MatchGroup | null {
    const key = this.key(region, gameMode);
    const queue = this.queues.get(key);
    const target = TARGETS[gameMode];
    if (!queue || queue.size < target) return null;
    const ordered = [...queue.values()].sort((a, b) => a.enqueuedAt - b.enqueuedAt);
    const anchor = ordered[0];
    const compatible = ordered.filter(entry => {
      const waitedSeconds = Math.max(0, (now - entry.enqueuedAt) / 1000);
      const allowedSpread = Math.min(5000, 800 + waitedSeconds * 80);
      return Math.abs(entry.skillRating - anchor.skillRating) <= allowedSpread;
    }).slice(0, target);
    if (compatible.length < target) return null;
    for (const entry of compatible) {
      queue.delete(entry.playerId);
      this.playerQueues.delete(entry.playerId);
    }
    if (queue.size === 0) this.queues.delete(key);
    return { gameMode, region, players: compatible };
  }

  queueSize(gameMode: MatchGameMode, region: string): number {
    return this.queues.get(this.key(region, gameMode))?.size ?? 0;
  }

  isQueued(playerId: string): boolean {
    return this.playerQueues.has(playerId);
  }

  private key(region: string, gameMode: MatchGameMode): string {
    return region.trim().toLowerCase() + ":" + gameMode;
  }
}

export function matchmakingTarget(gameMode: MatchGameMode): number {
  return TARGETS[gameMode];
}
