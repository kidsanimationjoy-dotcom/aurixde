type PresenceRedisClient = {
  isOpen: boolean;
  zAdd: (...args: any[]) => Promise<any>;
  zRemRangeByScore: (...args: any[]) => Promise<any>;
  zRem: (...args: any[]) => Promise<any>;
  zCard: (...args: any[]) => Promise<any>;
  expire: (...args: any[]) => Promise<any>;
  del: (...args: any[]) => Promise<any>;
};

export interface PresenceChange {
  count: number;
  becameOnline: boolean;
  becameOffline: boolean;
}

export class PlayerPresence {
  private local = new Map<string, Map<string, number>>();

  constructor(
    private readonly redis?: PresenceRedisClient,
    private readonly ttlSeconds = 60,
    private readonly staleAfterMs = 45_000
  ) {}

  async connect(playerId: string, connectionId: string, now = Date.now()): Promise<PresenceChange> {
    const before = await this.count(playerId, now);
    if (this.redis?.isOpen) {
      const key = this.key(playerId);
      await this.redis.zAdd(key, [{ score: now, value: connectionId }]);
      await this.redis.expire(key, this.ttlSeconds);
    } else {
      const connections = this.local.get(playerId) ?? new Map<string, number>();
      connections.set(connectionId, now);
      this.local.set(playerId, connections);
    }
    const count = await this.count(playerId, now);
    return { count, becameOnline: before === 0 && count > 0, becameOffline: false };
  }

  async heartbeat(playerId: string, connectionId: string, now = Date.now()): Promise<void> {
    if (this.redis?.isOpen) {
      const key = this.key(playerId);
      await this.redis.zRemRangeByScore(key, "-inf", now - this.staleAfterMs);
      await this.redis.zAdd(key, [{ score: now, value: connectionId }]);
      await this.redis.expire(key, this.ttlSeconds);
      return;
    }
    const connections = this.local.get(playerId);
    if (connections?.has(connectionId)) connections.set(connectionId, now);
  }

  async disconnect(playerId: string, connectionId: string, now = Date.now()): Promise<PresenceChange> {
    if (this.redis?.isOpen) {
      const key = this.key(playerId);
      await this.redis.zRem(key, connectionId);
      await this.redis.zRemRangeByScore(key, "-inf", now - this.staleAfterMs);
      const count = await this.redis.zCard(key);
      if (count === 0) await this.redis.del(key);
      return { count, becameOnline: false, becameOffline: count === 0 };
    }
    const connections = this.local.get(playerId);
    connections?.delete(connectionId);
    if (connections) {
      for (const [id, lastSeen] of connections) if (now - lastSeen > this.staleAfterMs) connections.delete(id);
    }
    const count = connections?.size ?? 0;
    if (count === 0) this.local.delete(playerId);
    return { count, becameOnline: false, becameOffline: count === 0 };
  }

  async isOnline(playerId: string, now = Date.now()): Promise<boolean> {
    return (await this.count(playerId, now)) > 0;
  }

  private async count(playerId: string, now: number): Promise<number> {
    if (this.redis?.isOpen) {
      const key = this.key(playerId);
      await this.redis.zRemRangeByScore(key, "-inf", now - this.staleAfterMs);
      const count = await this.redis.zCard(key);
      if (count === 0) await this.redis.del(key);
      return count;
    }
    const connections = this.local.get(playerId);
    if (!connections) return 0;
    for (const [id, lastSeen] of connections) if (now - lastSeen > this.staleAfterMs) connections.delete(id);
    if (connections.size === 0) this.local.delete(playerId);
    return connections.size;
  }

  private key(playerId: string): string {
    return "hackathon:presence:" + playerId;
  }
}
