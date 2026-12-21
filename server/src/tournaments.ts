import { createHash, randomUUID } from "node:crypto";

export type TournamentMode = "creator" | "battle-royale" | "team-creator";
export type TournamentStatus = "scheduled" | "live" | "judging" | "completed";

export interface TournamentSubmission {
  participantId: string;
  content: unknown;
  contentHash: string;
  submittedAt: number;
}

interface Participant {
  id: string;
  displayName: string;
  teamId: string | null;
  joinedAt: number;
}

export interface TournamentResult {
  participantId: string;
  place: number;
  score: number;
  rewardCoins: number;
}

interface Tournament {
  id: string;
  title: string;
  brief: string;
  mode: TournamentMode;
  startsAt: number;
  endsAt: number;
  maxParticipants: number;
  rewardCoins: number;
  cupType: "open" | "duo" | null;
  entryCardId: "tournament-entry-card" | "open-cup-entry-card" | "duo-cup-entry-card" | null;
  status: TournamentStatus;
  participants: Map<string, Participant>;
  submissions: Map<string, TournamentSubmission>;
  results: TournamentResult[];
}

export interface CreateTournamentInput {
  title?: string;
  brief?: string;
  mode?: string;
  startsAt?: number;
  durationMinutes?: number;
  maxParticipants?: number;
  rewardCoins?: number;
  cupType?: "open" | "duo";
  entryCardId?: string;
}

export class TournamentManager {
  private tournaments = new Map<string, Tournament>();

  create(input: CreateTournamentInput, now = Date.now()): Tournament | null {
    const title = String(input.title ?? "").trim().slice(0, 80);
    const brief = String(input.brief ?? "").trim().slice(0, 2000);
    const mode = input.mode;
    if (!title || !brief || (mode !== "creator" && mode !== "battle-royale" && mode !== "team-creator")) return null;
    const cupType = input.cupType === "open" || input.cupType === "duo" ? input.cupType : null;
    const entryCardId =
      input.entryCardId === "tournament-entry-card" ||
      input.entryCardId === "open-cup-entry-card" ||
      input.entryCardId === "duo-cup-entry-card"
        ? input.entryCardId
        : null;
    if (input.entryCardId && !entryCardId) return null;
    if (entryCardId === "open-cup-entry-card" && cupType !== "open") return null;
    if (entryCardId === "duo-cup-entry-card" && (cupType !== "duo" || mode !== "battle-royale")) return null;
    if (cupType === "duo" && mode !== "battle-royale") return null;
    const startsAt = Number.isFinite(input.startsAt) ? Number(input.startsAt) : now;
    const durationMinutes = Math.max(5, Math.min(240, Number(input.durationMinutes) || 30));
    const maxParticipants = Math.max(2, Math.min(5000, Math.floor(Number(input.maxParticipants) || 100)));
    const rewardCoins = Math.max(0, Math.min(100000, Math.floor(Number(input.rewardCoins) || 0)));
    const tournament: Tournament = {
      id: randomUUID(),
      title,
      brief,
      mode,
      startsAt,
      endsAt: startsAt + durationMinutes * 60_000,
      maxParticipants,
      rewardCoins,
      cupType,
      entryCardId,
      status: startsAt <= now ? "live" : "scheduled",
      participants: new Map(),
      submissions: new Map(),
      results: []
    };
    this.tournaments.set(tournament.id, tournament);
    return tournament;
  }

  private refresh(tournament: Tournament, now = Date.now()): void {
    if (tournament.status === "scheduled" && now >= tournament.startsAt) tournament.status = "live";
    if (tournament.status === "live" && now >= tournament.endsAt) tournament.status = "judging";
  }

  list(now = Date.now()) {
    for (const tournament of this.tournaments.values()) this.refresh(tournament, now);
    return [...this.tournaments.values()].map(tournament => this.snapshot(tournament));
  }

  get(id: string, now = Date.now()) {
    const tournament = this.tournaments.get(id);
    if (!tournament) return null;
    this.refresh(tournament, now);
    return this.snapshot(tournament);
  }

  join(id: string, participantId: string, displayName: string, teamId: string | null = null, now = Date.now()) {
    const tournament = this.tournaments.get(id);
    if (!tournament) return { ok: false as const, error: "Tournament not found" };
    this.refresh(tournament, now);
    if (tournament.status !== "live" || now >= tournament.endsAt) return { ok: false as const, error: "Tournament entry is closed" };
    if (tournament.participants.has(participantId)) return { ok: true as const, participantCount: tournament.participants.size };
    if (tournament.participants.size >= tournament.maxParticipants) return { ok: false as const, error: "Tournament is full" };
    tournament.participants.set(participantId, {
      id: participantId,
      displayName: String(displayName || "Player").trim().slice(0, 24) || "Player",
      teamId: (tournament.mode === "team-creator" || tournament.cupType === "duo") ? String(teamId || "solo").slice(0, 48) : null,
      joinedAt: now
    });
    return { ok: true as const, participantCount: tournament.participants.size };
  }

  hasParticipant(id: string, participantId: string): boolean {
    return this.tournaments.get(id)?.participants.has(participantId) ?? false;
  }

  removeParticipant(id: string, participantId: string): boolean {
    const tournament = this.tournaments.get(id);
    if (!tournament) return false;
    tournament.submissions.delete(participantId);
    return tournament.participants.delete(participantId);
  }

  submit(id: string, participantId: string, content: unknown, now = Date.now()) {
    const tournament = this.tournaments.get(id);
    if (!tournament) return { ok: false as const, error: "Tournament not found" };
    this.refresh(tournament, now);
    if (tournament.status !== "live" || now >= tournament.endsAt) return { ok: false as const, error: "Submission deadline has passed" };
    if (!tournament.participants.has(participantId)) return { ok: false as const, error: "Join this tournament before submitting" };
    if (tournament.submissions.has(participantId)) return { ok: false as const, error: "Your submission is already frozen" };
    const serialized = JSON.stringify(content);
    if (!serialized || serialized.length > 12000) return { ok: false as const, error: "Submission must be valid JSON under 12 KB" };
    const contentHash = createHash("sha256").update(serialized).digest("hex");
    const frozenContent = JSON.parse(serialized) as unknown;
    tournament.submissions.set(participantId, { participantId, content: frozenContent, contentHash, submittedAt: now });
    return { ok: true as const, contentHash, frozen: true as const };
  }

  publishResults(id: string, results: TournamentResult[], now = Date.now()) {
    const tournament = this.tournaments.get(id);
    if (!tournament) return { ok: false as const, error: "Tournament not found" };
    this.refresh(tournament, now);
    if (tournament.status === "completed") {
      const sameResults = results.length === tournament.results.length && results.every(result => {
        const existing = tournament.results.find(item => item.participantId === result.participantId);
        return Boolean(existing && existing.place === result.place && existing.score === result.score && existing.rewardCoins === result.rewardCoins);
      });
      return sameResults
        ? { ok: true as const, results: tournament.results }
        : { ok: false as const, error: "Tournament results are already published and cannot be changed" };
    }
    if (tournament.status !== "judging") return { ok: false as const, error: "Tournament must be in judging before results can be published" };
    if (tournament.submissions.size === 0 || results.length === 0) {
      return { ok: false as const, error: "At least one frozen submission must be judged before results can be published" };
    }
    const seen = new Set<string>();
    const places = new Set<number>();
    let totalRewards = 0;
    for (const result of results) {
      if (!tournament.participants.has(result.participantId) || seen.has(result.participantId) || !tournament.submissions.has(result.participantId)) {
        return { ok: false as const, error: "Results must reference unique participants with frozen submissions" };
      }
      if (!Number.isInteger(result.place) || result.place < 1 || places.has(result.place) || !Number.isFinite(result.score) || result.score < 0 ||
          !Number.isInteger(result.rewardCoins) || result.rewardCoins < 0 || result.score > 100) {
        return { ok: false as const, error: "Invalid result values" };
      }
      seen.add(result.participantId);
      places.add(result.place);
      totalRewards += result.rewardCoins;
    }
    if (totalRewards > tournament.rewardCoins) return { ok: false as const, error: "Published rewards exceed the event reward budget" };
    tournament.results = results.map(result => ({ ...result }));
    tournament.status = "completed";
    return { ok: true as const, results: tournament.results };
  }

  exportState(): unknown {
    return [...this.tournaments.values()].map(tournament => ({
      ...tournament,
      participants: [...tournament.participants.values()],
      submissions: [...tournament.submissions.values()]
    }));
  }

  restoreState(value: unknown): void {
    if (!Array.isArray(value)) throw new Error("Invalid persisted tournament state");
    const restored = new Map<string, Tournament>();
    for (const raw of value) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const id = String(item.id ?? "");
      const mode = item.mode;
      const statusText = String(item.status ?? "");
      if (!id || (mode !== "creator" && mode !== "battle-royale" && mode !== "team-creator") ||
          !["scheduled", "live", "judging", "completed"].includes(statusText)) continue;
      const status = statusText as TournamentStatus;
      const participants = new Map<string, Participant>();
      if (Array.isArray(item.participants)) {
        for (const entry of item.participants) {
          if (!entry || typeof entry !== "object") continue;
          const p = entry as Record<string, unknown>;
          const participantId = String(p.id ?? "");
          if (!participantId) continue;
          participants.set(participantId, {
            id: participantId,
            displayName: String(p.displayName ?? "Player").slice(0, 24),
            teamId: p.teamId == null ? null : String(p.teamId).slice(0, 48),
            joinedAt: Number(p.joinedAt) || 0
          });
        }
      }
      const submissions = new Map<string, TournamentSubmission>();
      if (Array.isArray(item.submissions)) {
        for (const entry of item.submissions) {
          if (!entry || typeof entry !== "object") continue;
          const submission = entry as Record<string, unknown>;
          const participantId = String(submission.participantId ?? "");
          if (!participantId || !participants.has(participantId) || typeof submission.contentHash !== "string") continue;
          submissions.set(participantId, {
            participantId,
            content: submission.content,
            contentHash: submission.contentHash,
            submittedAt: Number(submission.submittedAt) || 0
          });
        }
      }
      const results = Array.isArray(item.results) ? item.results.filter((entry): entry is TournamentResult =>
        Boolean(entry && typeof entry === "object" &&
          typeof (entry as TournamentResult).participantId === "string" &&
          Number.isInteger((entry as TournamentResult).place) &&
          Number.isFinite((entry as TournamentResult).score) &&
          Number.isInteger((entry as TournamentResult).rewardCoins))
      ).map(result => ({ ...result })) : [];
      restored.set(id, {
        id,
        title: String(item.title ?? "Tournament").slice(0, 80),
        brief: String(item.brief ?? "").slice(0, 2000),
        mode,
        startsAt: Number(item.startsAt) || 0,
        endsAt: Number(item.endsAt) || 0,
        maxParticipants: Math.max(2, Math.min(5000, Number(item.maxParticipants) || 100)),
        rewardCoins: Math.max(0, Math.min(100000, Number(item.rewardCoins) || 0)),
        cupType: item.cupType === "open" || item.cupType === "duo" ? item.cupType : null,
        entryCardId: item.entryCardId === "tournament-entry-card" || item.entryCardId === "open-cup-entry-card" || item.entryCardId === "duo-cup-entry-card" ? item.entryCardId : null,
        status,
        participants,
        submissions,
        results
      });
    }
    this.tournaments = restored;
  }

  removeSubmission(id: string, participantId: string): boolean {
    return this.tournaments.get(id)?.submissions.delete(participantId) ?? false;
  }

  private snapshot(tournament: Tournament) {
    return {
      id: tournament.id,
      title: tournament.title,
      brief: tournament.brief,
      mode: tournament.mode,
      startsAt: tournament.startsAt,
      endsAt: tournament.endsAt,
      maxParticipants: tournament.maxParticipants,
      rewardCoins: tournament.rewardCoins,
      cupType: tournament.cupType,
      entryCardId: tournament.entryCardId,
      status: tournament.status,
      participantCount: tournament.participants.size,
      submissionCount: tournament.submissions.size,
      participants: [...tournament.participants.values()],
      submissions: [...tournament.submissions.values()].map(({ content, ...metadata }) => metadata),
      results: tournament.results.map(result => ({ ...result }))
    };
  }
}
