import { randomUUID } from "node:crypto";
import type { MatchGameMode, MatchQueueEntry } from "./matchmaking.js";
import { matchmakingTarget } from "./matchmaking.js";

export interface RegionEndpoint { region: string; url: string; instanceId: string; }

export interface GlobalQueueEntry extends MatchQueueEntry {
  serverUrl: string;
  serverInstanceId: string;
  latencyByRegion?: Record<string, number>;
}

export interface GlobalMatchTicket {
  id: string;
  gameMode: MatchGameMode;
  players: GlobalQueueEntry[];
  hostPlayerId: string;
  hostServerUrl: string;
  hostRegion: string;
  hostInstanceId: string;
  status: "assigned" | "completed" | "cancelled";
  roomCode?: string;
  createdAt: number;
}

export function selectGlobalMatchGroup(entries: GlobalQueueEntry[], target: number, regions: RegionEndpoint[] = []): { players: GlobalQueueEntry[]; host: GlobalQueueEntry; regionEndpoint?: RegionEndpoint } | null {
  if (!Number.isInteger(target) || target < 2 || entries.length < target) return null;
  const ordered = [...entries].sort((a, b) => a.enqueuedAt - b.enqueuedAt);
  const anchor = ordered[0];
  const players = [anchor, ...ordered.slice(1)
    .sort((a, b) => Math.abs(a.skillRating - anchor.skillRating) - Math.abs(b.skillRating - anchor.skillRating))
    .slice(0, target - 1)];
  const counts = new Map<string, number>();
  for (const entry of players) counts.set(entry.serverInstanceId, (counts.get(entry.serverInstanceId) ?? 0) + 1);
  const hostInstanceId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const host = players.filter(entry => entry.serverInstanceId === hostInstanceId).sort((a, b) => a.enqueuedAt - b.enqueuedAt)[0];
  const measuredRegions = regions.map(region => {
    const latencies = players.map(entry => entry.latencyByRegion?.[region.region]);
    const validLatencies = latencies.filter((value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 10_000
    );
    if (validLatencies.length !== players.length) return null;
    return {
      region,
      maxLatency: Math.max(...validLatencies),
      averageLatency: validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length
    };
  }).filter((value): value is { region: RegionEndpoint; maxLatency: number; averageLatency: number } => value !== null)
    .sort((a, b) => a.maxLatency - b.maxLatency || a.averageLatency - b.averageLatency);
  return { players, host, regionEndpoint: measuredRegions[0]?.region };
}

export class RedisMatchmakingCoordinator {
  constructor(private readonly redis: any, private readonly ticketTtlSeconds = 120, private readonly regions: RegionEndpoint[] = []) {}

  async enqueue(entry: GlobalQueueEntry): Promise<{ ok: true; queueSize: number; targetSize: number } | { ok: false; error: string }> {
    if (!this.redis.isOpen) return { ok: false, error: "GLOBAL_QUEUE_UNAVAILABLE" };
    if (!entry.playerId || !entry.serverUrl || !entry.serverInstanceId || !entry.region) {
      return { ok: false, error: "REGION_SERVER_NOT_CONFIGURED" };
    }
    const mode = entry.gameMode;
    const queueKey = this.queueKey(mode);
    const dataKey = this.dataKey(mode);
    const script = `
      if redis.call('ZSCORE', KEYS[1], ARGV[1]) then return 0 end
      if redis.call('GET', ARGV[2] .. ARGV[1]) or redis.call('GET', ARGV[3] .. ARGV[1]) then return -1 end
      redis.call('ZADD', KEYS[1], ARGV[4], ARGV[1])
      redis.call('HSET', KEYS[2], ARGV[1], ARGV[5])
      redis.call('SET', ARGV[3] .. ARGV[1], ARGV[6], 'EX', 180)
      return 1
    `;
    const added = Number(await this.redis.eval(script, {
      keys: [queueKey, dataKey],
      arguments: [entry.playerId, "hackathon:mm:player-ticket:", "hackathon:mm:player-queue:", String(entry.enqueuedAt), JSON.stringify(entry), mode]
    }));
    if (added === 0) return { ok: false, error: "ALREADY_QUEUED" };
    if (added < 0) return { ok: false, error: "MATCH_ALREADY_ASSIGNED" };
    return {
      ok: true,
      queueSize: Number(await this.redis.zCard(queueKey)),
      targetSize: matchmakingTarget(mode)
    };
  }

  async leaveQueue(playerId: string): Promise<boolean> {
    if (!this.redis.isOpen) return false;
    let removed = false;
    for (const mode of ["solo", "duo", "squad"] as MatchGameMode[]) {
      const count = Number(await this.redis.eval(
        "local n = redis.call('ZREM', KEYS[1], ARGV[1]); if n > 0 then redis.call('HDEL', KEYS[2], ARGV[1]); redis.call('DEL', ARGV[2] .. ARGV[1]); end; return n",
        { keys: [this.queueKey(mode), this.dataKey(mode)], arguments: [playerId, "hackathon:mm:player-queue:"] }
      ));
      if (count > 0) removed = true;
    }
    return removed;
  }

  async cancel(playerId: string): Promise<{ removed: boolean; ticket?: GlobalMatchTicket }> {
    if (!this.redis.isOpen) return { removed: false };
    const assignedTicketId = await this.redis.get("hackathon:mm:player-ticket:" + playerId);
    if (typeof assignedTicketId === "string") {
      const rawTicket = await this.redis.get(this.ticketKey(assignedTicketId));
      if (typeof rawTicket === "string") {
        const ticket = JSON.parse(rawTicket) as GlobalMatchTicket;
        if (ticket.status === "assigned") {
          const createLock = await this.redis.get("hackathon:mm:create-lock:" + ticket.id);
          if (createLock) return { removed: false };
          const cancelled = { ...ticket, status: "cancelled" as const };
          await this.redis.set(this.ticketKey(ticket.id), JSON.stringify(cancelled), { EX: 30 });
          await this.redis.del([
            "hackathon:mm:claims:" + ticket.id,
            "hackathon:mm:create-lock:" + ticket.id,
            ...ticket.players.map(entry => "hackathon:mm:player-ticket:" + entry.playerId)
          ]);
          return { removed: true, ticket: cancelled };
        }
        if (ticket.status === "completed" || ticket.status === "cancelled") return { removed: false };
      }
    }
    return { removed: await this.leaveQueue(playerId) };
  }

  async queueSize(gameMode: MatchGameMode): Promise<number> {
    return this.redis.isOpen ? Number(await this.redis.zCard(this.queueKey(gameMode))) : 0;
  }

  async tryFormTicket(gameMode: MatchGameMode, now = Date.now()): Promise<GlobalMatchTicket | null> {
    if (!this.redis.isOpen) return null;
    const token = randomUUID();
    const lockKey = "hackathon:mm:lock:" + gameMode;
    const acquired = await this.redis.set(lockKey, token, { NX: true, PX: 5000 });
    if (!acquired) return null;
    try {
      await this.redis.eval(`
        local expired = redis.call('ZRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
        for _, playerId in ipairs(expired) do redis.call('HDEL', KEYS[2], playerId); redis.call('DEL', 'hackathon:mm:player-queue:' .. playerId) end
        redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
        return #expired
      `, { keys: [this.queueKey(gameMode), this.dataKey(gameMode)], arguments: [String(now - 120_000)] });
      const target = matchmakingTarget(gameMode);
      const ids = await this.redis.zRange(this.queueKey(gameMode), 0, 39);
      if (ids.length < target) return null;
      const values = await this.redis.hmGet(this.dataKey(gameMode), ids) as Array<string | null>;
      const entries: GlobalQueueEntry[] = [];
      for (const value of values) {
        if (typeof value === "string") entries.push(JSON.parse(value) as GlobalQueueEntry);
      }
      entries.sort((a: GlobalQueueEntry, b: GlobalQueueEntry) => a.enqueuedAt - b.enqueuedAt);
      if (entries.length < target) return null;
      const selection = selectGlobalMatchGroup(entries, target, this.regions);
      if (!selection) return null;
      const group = selection.players;
      const host = selection.host;
      const hostInstanceId = selection.regionEndpoint?.instanceId ?? host.serverInstanceId;
      const hostServerUrl = selection.regionEndpoint?.url ?? host.serverUrl;
      const hostRegion = selection.regionEndpoint?.region ?? host.region;
      const ticket: GlobalMatchTicket = {
        id: randomUUID(),
        gameMode,
        players: group,
        hostPlayerId: host.playerId,
        hostServerUrl,
        hostRegion,
        hostInstanceId,
        status: "assigned",
        createdAt: now
      };
      const playerIds = group.map(entry => entry.playerId);
      const script = `
        redis.call('SET', KEYS[3], ARGV[1], 'EX', ARGV[3])
        for i = 4, #ARGV do
          redis.call('ZREM', KEYS[1], ARGV[i])
          redis.call('HDEL', KEYS[2], ARGV[i])
          redis.call('DEL', 'hackathon:mm:player-queue:' .. ARGV[i])
          redis.call('SET', 'hackathon:mm:player-ticket:' .. ARGV[i], ARGV[2], 'EX', ARGV[3])
        end
        return 1
      `;
      await this.redis.eval(script, {
        keys: [this.queueKey(gameMode), this.dataKey(gameMode), this.ticketKey(ticket.id)],
        arguments: [JSON.stringify(ticket), ticket.id, String(this.ticketTtlSeconds), ...playerIds]
      });
      return ticket;
    } finally {
      await this.redis.eval(
        "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
        { keys: [lockKey], arguments: [token] }
      );
    }
  }

  async getPlayerTicket(playerId: string): Promise<GlobalMatchTicket | null> {
    if (!this.redis.isOpen) return null;
    const ticketId = await this.redis.get("hackathon:mm:player-ticket:" + playerId);
    if (typeof ticketId !== "string") return null;
    const raw = await this.redis.get(this.ticketKey(ticketId));
    if (typeof raw !== "string") return null;
    return JSON.parse(raw) as GlobalMatchTicket;
  }

  async claim(ticketId: string, playerId: string, serverInstanceId: string): Promise<
    { status: "waiting" | "ready" | "completed"; ticket: GlobalMatchTicket; lockToken?: string } |
    { status: "invalid"; error: string }
  > {
    if (!this.redis.isOpen) return { status: "invalid", error: "GLOBAL_QUEUE_UNAVAILABLE" };
    const raw = await this.redis.get(this.ticketKey(ticketId));
    if (typeof raw !== "string") return { status: "invalid", error: "MATCH_TICKET_EXPIRED" };
    const ticket = JSON.parse(raw) as GlobalMatchTicket;
    if (ticket.hostInstanceId !== serverInstanceId) return { status: "invalid", error: "WRONG_MATCH_REGION_INSTANCE" };
    if (!ticket.players.some(entry => entry.playerId === playerId)) return { status: "invalid", error: "PLAYER_NOT_IN_MATCH_TICKET" };
    if (ticket.status === "completed") return { status: "completed", ticket };
    if (ticket.status === "cancelled") return { status: "invalid", error: "MATCH_TICKET_CANCELLED" };
    const claimsKey = "hackathon:mm:claims:" + ticketId;
    await this.redis.sAdd(claimsKey, playerId);
    await this.redis.expire(claimsKey, this.ticketTtlSeconds);
    const count = Number(await this.redis.sCard(claimsKey));
    if (count < ticket.players.length) return { status: "waiting", ticket };
    const lockToken = randomUUID();
    const locked = await this.redis.set("hackathon:mm:create-lock:" + ticketId, lockToken, { NX: true, PX: 15_000 });
    if (!locked) return { status: "waiting", ticket };
    return { status: "ready", ticket, lockToken };
  }

  async complete(ticket: GlobalMatchTicket, lockToken: string, roomCode: string): Promise<void> {
    const lockKey = "hackathon:mm:create-lock:" + ticket.id;
    const stored = await this.redis.get(lockKey);
    if (stored !== lockToken) throw new Error("Match creation lock expired");
    const completed = { ...ticket, status: "completed" as const, roomCode };
    await this.redis.set(this.ticketKey(ticket.id), JSON.stringify(completed), { EX: this.ticketTtlSeconds });
    await this.redis.del(["hackathon:mm:claims:" + ticket.id, lockKey]);
  }

  async releaseCreateLock(ticketId: string, lockToken: string): Promise<void> {
    await this.redis.eval(
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
      { keys: ["hackathon:mm:create-lock:" + ticketId], arguments: [lockToken] }
    );
  }

  private queueKey(mode: MatchGameMode): string { return "hackathon:mm:queue:" + mode; }
  private dataKey(mode: MatchGameMode): string { return "hackathon:mm:data:" + mode; }
  private ticketKey(ticketId: string): string { return "hackathon:mm:ticket:" + ticketId; }
}
