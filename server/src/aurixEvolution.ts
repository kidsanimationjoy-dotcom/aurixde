export const AURIX_RANKS = [
  "Spark",
  "Builder",
  "Developer",
  "Architect",
  "Innovator",
  "Heroic",
  "Elite Heroic",
  "Legendary",
  "Supreme Legendary"
] as const;

export type AurixRank = (typeof AURIX_RANKS)[number];
export type AurixLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface AurixChallengeDefinition {
  id: string;
  targetLevel: Exclude<AurixLevel, 1>;
  title: string;
  requiredPasses: number;
}

export interface AurixAssessment {
  challengeId: string;
  attemptId: string;
  passed: boolean;
  assessedAt: number;
}

export interface AurixEvolutionProfile {
  playerId: string;
  level: AurixLevel;
  rank: AurixRank;
  assessments: AurixAssessment[];
  updatedAt: number;
}

export const AURIX_CHALLENGES: readonly AurixChallengeDefinition[] = [
  { id: "builder-landing-page", targetLevel: 2, title: "Responsive landing page", requiredPasses: 1 },
  { id: "developer-multipage-site", targetLevel: 3, title: "Multi-page website", requiredPasses: 1 },
  { id: "architect-tested-website", targetLevel: 4, title: "Tested complete website", requiredPasses: 1 },
  { id: "innovator-feedback-iteration", targetLevel: 5, title: "Advanced project iteration", requiredPasses: 1 },
  { id: "heroic-cross-project-portfolio", targetLevel: 6, title: "Heroic cross-project portfolio", requiredPasses: 2 },
  { id: "elite-heroic-advanced-projects", targetLevel: 7, title: "Elite Heroic advanced projects", requiredPasses: 3 },
  { id: "legendary-quality-portfolio", targetLevel: 8, title: "Legendary quality portfolio", requiredPasses: 3 },
  { id: "supreme-legendary-final-trial", targetLevel: 9, title: "Supreme Legendary final trial", requiredPasses: 1 }
] as const;

const challengeById = new Map(AURIX_CHALLENGES.map(challenge => [challenge.id, challenge]));

export function rankForLevel(level: AurixLevel): AurixRank {
  return AURIX_RANKS[level - 1];
}

export function requiredPasses(level: AurixLevel): number {
  if (level <= 5) return 1;
  return AURIX_CHALLENGES.find(challenge => challenge.targetLevel === level)?.requiredPasses ?? 1;
}

/**
 * In-memory evolution foundation. Call recordVerifiedAssessment only from a trusted
 * server-side assessment pipeline after it has validated the submitted project.
 * Never expose this method directly to an untrusted client.
 */
export class AurixEvolutionService {
  private profiles = new Map<string, AurixEvolutionProfile>();

  getProfile(playerId: string): AurixEvolutionProfile {
    const existing = this.profiles.get(playerId);
    if (existing) return this.snapshot(existing);
    const profile: AurixEvolutionProfile = {
      playerId,
      level: 1,
      rank: "Spark",
      assessments: [],
      updatedAt: Date.now()
    };
    this.profiles.set(playerId, profile);
    return this.snapshot(profile);
  }

  recordVerifiedAssessment(
    playerId: string,
    assessment: AurixAssessment
  ): { ok: true; profile: AurixEvolutionProfile } | { ok: false; error: string } {
    const definition = challengeById.get(assessment.challengeId);
    if (!playerId.trim() || !definition) return { ok: false, error: "Unknown player or challenge" };
    if (!assessment.attemptId.trim() || !Number.isFinite(assessment.assessedAt)) {
      return { ok: false, error: "Assessment metadata is invalid" };
    }
    const profile = this.profiles.get(playerId) ?? {
      playerId,
      level: 1 as AurixLevel,
      rank: "Spark" as AurixRank,
      assessments: [],
      updatedAt: assessment.assessedAt
    };
    if (profile.assessments.some(item => item.attemptId === assessment.attemptId)) {
      return { ok: false, error: "Assessment attempt has already been recorded" };
    }
    profile.assessments.push({ ...assessment });
    profile.updatedAt = assessment.assessedAt;
    this.recalculate(profile);
    this.profiles.set(playerId, profile);
    return { ok: true, profile: this.snapshot(profile) };
  }

  private recalculate(profile: AurixEvolutionProfile): void {
    let level: AurixLevel = 1;
    for (let next = 2 as AurixLevel; next <= 9; next = (next + 1) as AurixLevel) {
      const challenge = AURIX_CHALLENGES.find(item => item.targetLevel === next)!;
      const passes = profile.assessments.filter(item => item.challengeId === challenge.id && item.passed).length;
      if (passes < challenge.requiredPasses) break;
      level = next;
    }
    profile.level = level;
    profile.rank = rankForLevel(level);
  }

  private snapshot(profile: AurixEvolutionProfile): AurixEvolutionProfile {
    return { ...profile, assessments: profile.assessments.map(item => ({ ...item })) };
  }
}

export type WebsiteTournamentDivision = "open" | "architect" | "heroic" | "elite-heroic" | "legendary" | "supreme-legendary";

const DIVISION_MINIMUM: Record<WebsiteTournamentDivision, AurixLevel> = {
  open: 1,
  architect: 4,
  heroic: 6,
  "elite-heroic": 7,
  legendary: 8,
  "supreme-legendary": 9
};

export function canEnterWebsiteDivision(level: AurixLevel, division: WebsiteTournamentDivision): boolean {
  return level >= DIVISION_MINIMUM[division];
}
