export type MatchStatus = "lobby" | "countdown" | "active" | "finished";

export interface FighterSpec {
  name: string;
  style: "balanced" | "agile" | "defender" | "power";
  color: string;
  ability: "dash" | "shield" | "pulse" | "repair";
  description: string;
}

export interface ArenaSpec {
  name: string;
  theme: "neon" | "dojo" | "space" | "ruins" | "custom";
  palette: string[];
  description: string;
}

export interface PlayerState {
  id: string;
  displayName: string;
  ready: boolean;
  health: number;
  fighter: FighterSpec;
  lastAttackAt: number;
  lastRepairAt: number;
  score: number;
  positionX: number;
  positionZ: number;
  lastMoveAt: number;
  squad: number;
  xp: number;
  rankPoints: number;
  hCoins: number;
  matchesPlayed: number;
  wins: number;
  rankTier: string;
}

export interface RoomState {
  code: string;
  hostId: string;
  status: MatchStatus;
  maxPlayers: number;
  durationSeconds: number;
  gameMode: "solo" | "duo" | "squad";
  safeZoneRadius: number;
  createdAt: number;
  startedAt: number | null;
  endsAt: number | null;
  arena: ArenaSpec;
  players: Map<string, PlayerState>;
}

export const DEFAULT_FIGHTER: FighterSpec = {
  name: "Rookie",
  style: "balanced",
  color: "#38BDF8",
  ability: "shield",
  description: "A newly-created arena challenger."
};

export const DEFAULT_ARENA: ArenaSpec = {
  name: "Neon Training Grid",
  theme: "neon",
  palette: ["#0B1020", "#22D3EE", "#A78BFA"],
  description: "A bright, original training arena."
};

const cleanText = (value: unknown, max: number, fallback: string): string =>
  typeof value === "string" ? value.trim().replace(/[<>]/g, "").slice(0, max) || fallback : fallback;

export function validateFighter(input: unknown): FighterSpec {
  const value = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const styles = ["balanced", "agile", "defender", "power"] as const;
  const abilities = ["dash", "shield", "pulse", "repair"] as const;
  const style = styles.includes(value.style as typeof styles[number]) ? value.style as FighterSpec["style"] : "balanced";
  const ability = abilities.includes(value.ability as typeof abilities[number]) ? value.ability as FighterSpec["ability"] : "shield";
  const color = typeof value.color === "string" && /^#[0-9a-fA-F]{6}$/.test(value.color) ? value.color : DEFAULT_FIGHTER.color;
  return {
    name: cleanText(value.name, 24, "Rookie"),
    style,
    ability,
    color,
    description: cleanText(value.description, 180, "An original arena challenger.")
  };
}

export function validateArena(input: unknown): ArenaSpec {
  const value = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const themes = ["neon", "dojo", "space", "ruins", "custom"] as const;
  const theme = themes.includes(value.theme as typeof themes[number]) ? value.theme as ArenaSpec["theme"] : "neon";
  const palette = Array.isArray(value.palette)
    ? value.palette.filter((item): item is string => typeof item === "string" && /^#[0-9a-fA-F]{6}$/.test(item)).slice(0, 5)
    : [];
  return {
    name: cleanText(value.name, 32, "Custom Arena"),
    theme,
    palette: palette.length ? palette : DEFAULT_ARENA.palette,
    description: cleanText(value.description, 220, "A custom arena created by the host.")
  };
}
