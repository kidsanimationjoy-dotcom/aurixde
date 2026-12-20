export const AURIX_RANKS = ["Spark", "Builder", "Developer", "Architect", "Innovator", "Heroic", "Elite Heroic", "Legendary", "Supreme Legendary"] as const;
export type AurixRank = (typeof AURIX_RANKS)[number];
export type AurixLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export const AURIX_EVOLUTION_COSTS: Readonly<Record<Exclude<AurixLevel, 1>, number>> = { 2: 1000, 3: 2500, 4: 6000, 5: 15000, 6: 35000, 7: 80000, 8: 180000, 9: 400000 };
export interface AurixEvolutionProfile { playerId: string; level: AurixLevel; rank: AurixRank; totalCoinsSpent: number; updatedAt: number; }
export function rankForLevel(level: AurixLevel): AurixRank { return AURIX_RANKS[level - 1]; }

export class AurixEvolutionService {
  private profiles = new Map<string, AurixEvolutionProfile>();
  getProfile(playerId: string): AurixEvolutionProfile {
    const existing = this.profiles.get(playerId);
    if (existing) return { ...existing };
    const profile = { playerId, level: 1 as AurixLevel, rank: "Spark" as AurixRank, totalCoinsSpent: 0, updatedAt: Date.now() };
    this.profiles.set(playerId, profile);
    return { ...profile };
  }
  evolveWithCoins(playerId: string, spendCoins: (amount: number) => boolean, now = Date.now()):
    { ok: true; profile: AurixEvolutionProfile; coinsSpent: number } | { ok: false; error: string; requiredCoins?: number } {
    if (!playerId.trim()) return { ok: false, error: "Player identity is required" };
    const profile = this.profiles.get(playerId) ?? { playerId, level: 1 as AurixLevel, rank: "Spark" as AurixRank, totalCoinsSpent: 0, updatedAt: now };
    if (profile.level === 9) return { ok: false, error: "AURIX is already Supreme Legendary" };
    const nextLevel = (profile.level + 1) as Exclude<AurixLevel, 1>;
    const cost = AURIX_EVOLUTION_COSTS[nextLevel];
    if (!spendCoins(cost)) return { ok: false, error: "Not enough H-Coins", requiredCoins: cost };
    profile.level = nextLevel;
    profile.rank = rankForLevel(nextLevel);
    profile.totalCoinsSpent += cost;
    profile.updatedAt = now;
    this.profiles.set(playerId, profile);
    return { ok: true, profile: { ...profile }, coinsSpent: cost };
  }
}

export type WebsiteTournamentDivision = "open" | "architect" | "heroic" | "elite-heroic" | "legendary" | "supreme-legendary";
const DIVISION_MINIMUM: Record<WebsiteTournamentDivision, AurixLevel> = { open: 1, architect: 4, heroic: 6, "elite-heroic": 7, legendary: 8, "supreme-legendary": 9 };
export function canEnterWebsiteDivision(level: AurixLevel, division: WebsiteTournamentDivision): boolean { return level >= DIVISION_MINIMUM[division]; }
