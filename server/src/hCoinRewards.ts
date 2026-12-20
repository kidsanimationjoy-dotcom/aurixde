import type { AurixLevel } from "./aurixEvolution.js";

export type CompetitiveMode = "1v1" | "2v2" | "4v4" | "team-duel" | "solo-match" | "battle-royale";
export type MatchOutcome = "win" | "loss";
export type TournamentPlacement = "champion" | "runner-up" | "third" | "top-8" | "qualified" | "completed";

const RANK_MULTIPLIERS: Readonly<Record<AurixLevel, number>> = {
  1: 1, 2: 1.05, 3: 1.1, 4: 1.15, 5: 1.2, 6: 1.25, 7: 1.3, 8: 1.35, 9: 1.4
};
const DUEL_REWARDS: Readonly<Record<Exclude<CompetitiveMode, "battle-royale">, Readonly<Record<MatchOutcome, number>>>> = {
  "1v1": { win: 30, loss: 12 },
  "2v2": { win: 40, loss: 16 },
  "4v4": { win: 50, loss: 20 },
  "team-duel": { win: 60, loss: 25 },
  "solo-match": { win: 50, loss: 20 }
};
const BATTLE_ROYALE_PLACEMENT: Readonly<Record<number, number>> = {
  1: 150, 2: 100, 3: 80, 4: 60, 5: 60,
  6: 40, 7: 40, 8: 40, 9: 40, 10: 40
};
const TOURNAMENT_REWARDS: Readonly<Record<TournamentPlacement, number>> = {
  champion: 1000, "runner-up": 600, third: 400, "top-8": 200, qualified: 75, completed: 30
};

function applyRankMultiplier(base: number, level: AurixLevel): number {
  return Math.floor(base * RANK_MULTIPLIERS[level]);
}

export function calculateMatchReward(
  mode: CompetitiveMode,
  result: { outcome?: MatchOutcome; placement?: number; completed: boolean },
  aurixLevel: AurixLevel = 1
): number {
  if (!result.completed) return 0;
  if (mode === "battle-royale") {
    const placement = Number.isSafeInteger(result.placement) ? Number(result.placement) : 0;
    if (placement < 1) return 0;
    const base = BATTLE_ROYALE_PLACEMENT[placement] ?? 20;
    return applyRankMultiplier(base, aurixLevel);
  }
  if (!result.outcome) return 0;
  return applyRankMultiplier(DUEL_REWARDS[mode][result.outcome], aurixLevel);
}

export function calculateTournamentReward(
  placement: TournamentPlacement,
  aurixLevel: AurixLevel = 1
): number {
  return applyRankMultiplier(TOURNAMENT_REWARDS[placement], aurixLevel);
}

export const HCOIN_REWARD_SCHEDULE = {
  rankMultipliers: RANK_MULTIPLIERS,
  match: DUEL_REWARDS,
  battleRoyale: BATTLE_ROYALE_PLACEMENT,
  tournament: TOURNAMENT_REWARDS
} as const;
