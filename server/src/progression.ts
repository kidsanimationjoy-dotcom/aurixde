import { randomUUID } from "node:crypto";

export interface PlayerProfile {
  id: string;
  displayName: string;
  xp: number;
  rankPoints: number;
  hCoins: number;
  matchesPlayed: number;
  wins: number;
  rankTier: string;
  createdAt: number;
  updatedAt: number;
}

export interface HCoinTransaction {
  id: string;
  playerId: string;
  amount: number;
  reason: string;
  createdAt: number;
}

export function rankTier(points: number): string {
  if (points >= 9000) return "Champion";
  if (points >= 5000) return "Diamond";
  if (points >= 2500) return "Platinum";
  if (points >= 1200) return "Gold";
  if (points >= 500) return "Silver";
  return "Bronze";
}

export class ProgressionService {
  private profiles = new Map<string, PlayerProfile>();
  private ledger: HCoinTransaction[] = [];
  private rewardedEvents = new Set<string>();

  getOrCreate(id: string, displayName = "Player", now = Date.now()): PlayerProfile {
    const existing = this.profiles.get(id);
    if (existing) {
      existing.displayName = String(displayName || existing.displayName).trim().slice(0, 24) || existing.displayName;
      existing.updatedAt = now;
      return { ...existing };
    }
    const profile: PlayerProfile = {
      id,
      displayName: String(displayName || "Player").trim().slice(0, 24) || "Player",
      xp: 0,
      rankPoints: 0,
      hCoins: 0,
      matchesPlayed: 0,
      wins: 0,
      rankTier: "Bronze",
      createdAt: now,
      updatedAt: now
    };
    this.profiles.set(id, profile);
    return { ...profile };
  }

  awardMatch(id: string, displayName: string, placement: number, won: boolean, now = Date.now(), reward?: { eventId: string; hCoinReward: number }): PlayerProfile {
    let profile = this.profiles.get(id);
    if (!profile) {
      this.getOrCreate(id, displayName, now);
      profile = this.profiles.get(id)!;
    }
    const place = Math.max(1, Math.floor(placement));
    const xp = 50 + Math.max(0, 25 - (place - 1) * 3);
    const rankPoints = Math.max(2, 30 - (place - 1) * 2);
    const coins = place === 1 ? 50 : place === 2 ? 30 : place === 3 ? 20 : 5;
    profile.xp += xp;
    profile.rankPoints += rankPoints;
    profile.matchesPlayed += 1;
    if (won) profile.wins += 1;
    profile.rankTier = rankTier(profile.rankPoints);
    profile.updatedAt = now;
    if (reward) this.creditCompetitiveReward(id, reward.eventId, reward.hCoinReward, "match-reward", now);
    else this.credit(id, coins, "match-placement", now);
    return { ...profile };
  }

  creditCompetitiveReward(id: string, eventId: string, amount: number, reason: "match-reward" | "tournament-reward", now = Date.now()):
    { profile: PlayerProfile; credited: boolean; amount: number } | null {
    const profile = this.profiles.get(id);
    if (!profile || !eventId.trim() || eventId.length > 128 || !Number.isSafeInteger(amount) || amount < 0) return null;
    const key = `${reason}:${eventId}:${id}`;
    if (this.rewardedEvents.has(key)) return { profile: { ...profile }, credited: false, amount: 0 };
    this.rewardedEvents.add(key);
    if (amount > 0) this.credit(id, amount, reason, now);
    profile.updatedAt = now;
    return { profile: { ...profile }, credited: amount > 0, amount };
  }

  debit(id: string, amount: number, now = Date.now()): boolean {
    const profile = this.profiles.get(id);
    if (!profile || !Number.isSafeInteger(amount) || amount <= 0 || profile.hCoins < amount) return false;
    profile.hCoins -= amount;
    profile.updatedAt = now;
    this.ledger.push({ id: randomUUID(), playerId: id, amount: -amount, reason: "aurix-evolution", createdAt: now });
    if (this.ledger.length > 10000) this.ledger.splice(0, this.ledger.length - 10000);
    return true;
  }

  creditTournament(id: string, amount: number, now = Date.now()): PlayerProfile | null {
    const profile = this.profiles.get(id);
    if (!profile || !Number.isInteger(amount) || amount <= 0) return profile ? { ...profile } : null;
    this.credit(id, amount, "tournament-reward", now);
    profile.updatedAt = now;
    return { ...profile };
  }

  private credit(id: string, amount: number, reason: string, now: number): void {
    if (!Number.isInteger(amount) || amount <= 0) return;
    const profile = this.profiles.get(id);
    if (!profile) return;
    profile.hCoins += amount;
    this.ledger.push({ id: randomUUID(), playerId: id, amount, reason, createdAt: now });
    if (this.ledger.length > 10000) this.ledger.splice(0, this.ledger.length - 10000);
  }

  leaderboard(limit = 100) {
    return [...this.profiles.values()]
      .sort((a, b) => b.rankPoints - a.rankPoints || b.xp - a.xp || a.displayName.localeCompare(b.displayName))
      .slice(0, Math.max(1, Math.min(100, limit)))
      .map(profile => ({ ...profile }));
  }

  restoreProfile(profile: PlayerProfile): PlayerProfile {
    const restored = { ...profile };
    this.profiles.set(profile.id, restored);
    return { ...restored };
  }

  getProfile(id: string) {
    const profile = this.profiles.get(id);
    return profile ? { ...profile } : null;
  }

  transactions(id: string) {
    return this.ledger.filter(entry => entry.playerId === id).map(entry => ({ ...entry }));
  }
}
