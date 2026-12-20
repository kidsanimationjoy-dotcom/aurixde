import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server, Socket } from "socket.io";
import { DEFAULT_ARENA, DEFAULT_FIGHTER, PlayerState, RoomState, validateArena, validateFighter } from "./gameTypes.js";
import { TournamentManager, type TournamentResult } from "./tournaments.js";
import { AiGateway } from "./aiGateway.js";
import { FalAssetGateway } from "./falAssets.js";
import { ProgressionService } from "./progression.js";

const app = express();
app.use(cors({ origin: process.env.ALLOWED_ORIGIN?.split(",") ?? "*" }));
app.use(express.json({ limit: "32kb" }));
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.ALLOWED_ORIGIN?.split(",") ?? "*", methods: ["GET", "POST"] },
  transports: ["websocket", "polling"]
});

const rooms = new Map<string, RoomState>();
const tournaments = new TournamentManager();
const progression = new ProgressionService();
const aiGateway = new AiGateway({
  enabled: process.env.AI_CHAT_ENABLED === "true",
  maxRequestsPerMinute: 8,
  providers: [
    {
      id: "primary",
      kind: process.env.AI_PROVIDER_KIND === "anthropic" ? "anthropic" : "openai-compatible",
      baseUrl: process.env.AI_PROVIDER_BASE_URL ?? "https://api.openai.com/v1",
      apiKey: process.env.AI_PROVIDER_API_KEY ?? "",
      model: process.env.AI_PROVIDER_MODEL ?? "",
      enabled: process.env.AI_PROVIDER_ENABLED !== "false",
      specialists: ["general", "code", "visual", "world"]
    },
    {
      id: "anthropic-specialist",
      kind: "anthropic",
      baseUrl: process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com",
      apiKey: process.env.ANTHROPIC_API_KEY ?? "",
      model: process.env.ANTHROPIC_MODEL ?? "",
      enabled: process.env.ANTHROPIC_ENABLED === "true",
      specialists: ["general", "code"]
    }
  ]
});
const falAssets = new FalAssetGateway({
  enabled: process.env.FAL_ENABLED === "true",
  apiKey: process.env.FAL_KEY ?? "",
  imageModel: process.env.FAL_IMAGE_MODEL ?? "fal-ai/nano-banana-2",
  model3dModel: process.env.FAL_3D_MODEL ?? "tripo3d/h3.1/text-to-3d"
});
const MAX_ROOM_PLAYERS = 50;
const ATTACK_COOLDOWN_MS = 900;
const REPAIR_COOLDOWN_MS = 15000;
const REPAIR_AMOUNT = 20;
const EVOLVE_COOLDOWN_MS = 30000;
const AI_REPAIR_COOLDOWN_MS = 20000;
const MOVE_SPEED_LIMIT = 10;
const activeAiTasks = new Map<string, { kind: "evolving" | "repairing"; startedAt: number; durationMs: number; timer: ReturnType<typeof setInterval> }>();
const lastEvolveAt = new Map<string, number>();
const lastAiRepairAt = new Map<string, number>();
const evolutionLevels = new Map<string, number>();
const matchIntervals = new Map<string, ReturnType<typeof setInterval>>();
const matchTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

const roomCode = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
};

const publicRoom = (room: RoomState) => ({
  code: room.code,
  hostId: room.hostId,
  status: room.status,
  maxPlayers: room.maxPlayers,
  durationSeconds: room.durationSeconds,
  gameMode: room.gameMode,
  safeZoneRadius: room.safeZoneRadius,
  arena: room.arena,
  players: [...room.players.values()].map(({ lastAttackAt, lastRepairAt, lastMoveAt, ...player }) => player),
  endsAt: room.endsAt
});

const emitRoom = (room: RoomState) => io.to(room.code).emit("room:state", publicRoom(room));
const playerFor = (room: RoomState, id: string) => room.players.get(id);
const sendError = (socket: Socket, message: string) => socket.emit("game:error", { message });

function newPlayer(id: string, displayName: string): PlayerState {
  const cleanName = String(displayName || "Player").trim().slice(0, 20) || "Player";
  const profile = progression.getOrCreate(id, cleanName);
  return {
    id,
    displayName: cleanName,
    ready: false,
    health: 100,
    fighter: DEFAULT_FIGHTER,
    lastAttackAt: 0,
    lastRepairAt: 0,
    score: 0,
    positionX: 0,
    positionZ: 0,
    lastMoveAt: Date.now(),
    squad: 0,
    xp: profile.xp,
    rankPoints: profile.rankPoints,
    hCoins: profile.hCoins,
    matchesPlayed: profile.matchesPlayed,
    wins: profile.wins,
    rankTier: profile.rankTier
  };
}

function createRoom(hostId: string, displayName: string, gameMode: "solo" | "duo" | "squad" = "squad", maxPlayers = MAX_ROOM_PLAYERS): RoomState {
  let code = roomCode();
  while (rooms.has(code)) code = roomCode();
  const room: RoomState = {
    code,
    hostId,
    status: "lobby",
    maxPlayers: Math.max(2, Math.min(MAX_ROOM_PLAYERS, maxPlayers)),
    durationSeconds: 600,
    gameMode,
    safeZoneRadius: 115,
    createdAt: Date.now(),
    startedAt: null,
    endsAt: null,
    arena: DEFAULT_ARENA,
    players: new Map()
  };
  room.players.set(hostId, newPlayer(hostId, displayName));
  rooms.set(code, room);
  return room;
}

function clearPlayerAiTask(playerId: string): void {
  const task = activeAiTasks.get(playerId);
  if (task) clearInterval(task.timer);
  activeAiTasks.delete(playerId);
}

function finishRoom(room: RoomState, reason: string): void {
  if (room.status === "finished") return;
  room.status = "finished";
  const ticker = matchIntervals.get(room.code);
  if (ticker) clearInterval(ticker);
  matchIntervals.delete(room.code);
  const timeout = matchTimeouts.get(room.code);
  if (timeout) clearTimeout(timeout);
  matchTimeouts.delete(room.code);
  for (const player of room.players.values()) clearPlayerAiTask(player.id);

  const squadTotals = new Map<number, number>();
  for (const player of room.players.values()) {
    if (player.health > 0) squadTotals.set(player.squad, (squadTotals.get(player.squad) ?? 0) + player.score + player.health);
  }
  const winningSquad = [...squadTotals.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const ordered = [...room.players.values()].sort((a, b) =>
    Number(b.squad === winningSquad) - Number(a.squad === winningSquad) ||
    b.score - a.score ||
    b.health - a.health
  );
  const standings = ordered.map((player, index) => {
    const profile = progression.awardMatch(player.id, player.displayName, index + 1, player.squad === winningSquad);
    Object.assign(player, {
      xp: profile.xp,
      rankPoints: profile.rankPoints,
      hCoins: profile.hCoins,
      matchesPlayed: profile.matchesPlayed,
      wins: profile.wins,
      rankTier: profile.rankTier
    });
    io.to(player.id).emit("profile:update", profile);
    return {
      playerId: player.id,
      displayName: player.displayName,
      squad: player.squad,
      place: index + 1,
      health: player.health,
      score: player.score,
      xp: profile.xp,
      rankPoints: profile.rankPoints,
      hCoins: profile.hCoins,
      rankTier: profile.rankTier
    };
  });
  io.to(room.code).emit("match:finished", { reason, winningSquad, standings });
  io.emit("leaderboard:update", progression.leaderboard(20));
  emitRoom(room);
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "hackathon-realtime", rooms: rooms.size }));
app.get("/ai/status", (_req, res) => res.json({ chat: aiGateway.status(), assets: falAssets.status() }));
app.get("/leaderboards", (_req, res) => res.json({ leaders: progression.leaderboard(100) }));
app.get("/profiles/:id", (req, res) => {
  const profile = progression.getProfile(req.params.id);
  if (!profile) return res.status(404).json({ error: "Profile not found" });
  return res.json({ profile, hCoinTransactions: progression.transactions(req.params.id) });
});
app.get("/tournaments", (_req, res) => res.json({ tournaments: tournaments.list() }));
app.get("/tournaments/:id", (req, res) => {
  const tournament = tournaments.get(req.params.id);
  if (!tournament) return res.status(404).json({ error: "Tournament not found" });
  return res.json(tournament);
});
const isTournamentAdmin = (req: express.Request) => Boolean(process.env.TOURNAMENT_ADMIN_KEY) && req.header("x-admin-key") === process.env.TOURNAMENT_ADMIN_KEY;
app.post("/tournaments", (req, res) => {
  if (!process.env.TOURNAMENT_ADMIN_KEY) return res.status(503).json({ error: "Tournament administration is not configured" });
  if (!isTournamentAdmin(req)) return res.status(401).json({ error: "Admin authorization required" });
  const tournament = tournaments.create(req.body);
  if (!tournament) return res.status(400).json({ error: "Provide a title, brief and supported mode" });
  return res.status(201).json(tournaments.get(tournament.id));
});
app.post("/tournaments/:id/results", (req, res) => {
  if (!process.env.TOURNAMENT_ADMIN_KEY) return res.status(503).json({ error: "Tournament administration is not configured" });
  if (!isTournamentAdmin(req)) return res.status(401).json({ error: "Admin authorization required" });
  const results = Array.isArray(req.body?.results) ? req.body.results as TournamentResult[] : [];
  const published = tournaments.publishResults(req.params.id, results);
  if (!published.ok) return res.status(400).json({ error: published.error });
  for (const result of published.results) {
    const profile = progression.creditTournament(result.participantId, result.rewardCoins);
    if (profile) io.to(result.participantId).emit("profile:update", profile);
  }
  io.emit("leaderboard:update", progression.leaderboard(20));
  io.emit("tournament:results", { tournamentId: req.params.id, results: published.results });
  return res.json(published);
});
app.get("/rooms/:code", (req, res) => {
  const room = rooms.get(req.params.code.toUpperCase());
  if (!room) return res.status(404).json({ error: "Room not found" });
  return res.json(publicRoom(room));
});

io.on("connection", socket => {
  const sessionProfile = progression.getOrCreate(socket.id, "Player");
  socket.emit("session:welcome", { playerId: socket.id, profile: sessionProfile });

  socket.on("ai:chat", async (payload: { messages?: unknown; specialist?: "general" | "code" | "visual" | "world" }, ack?: (value: unknown) => void) => {
    const result = await aiGateway.chat(socket.id, payload?.messages, Date.now(), payload?.specialist ?? "general");
    ack?.(result);
  });

  socket.on("ai:asset:generate", async (payload: { kind?: "image" | "model3d"; prompt?: unknown }, ack?: (value: unknown) => void) => {
    const kind = payload?.kind === "model3d" ? "model3d" : "image";
    const result = await falAssets.submit(socket.id, kind, payload?.prompt);
    ack?.(result);
  });

  socket.on("ai:asset:status", async (payload: { jobId?: string }, ack?: (value: unknown) => void) => {
    const result = await falAssets.getStatus(socket.id, payload?.jobId);
    ack?.(result);
  });

  socket.on("tournament:join", (payload: { tournamentId?: string; displayName?: string; teamId?: string }, ack?: (value: unknown) => void) => {
    const displayName = payload?.displayName ?? "Player";
    progression.getOrCreate(socket.id, displayName);
    const result = tournaments.join(String(payload?.tournamentId ?? ""), socket.id, displayName, payload?.teamId ?? null);
    ack?.(result);
  });

  socket.on("tournament:submit", (payload: { tournamentId?: string; content?: unknown }, ack?: (value: unknown) => void) => {
    const result = tournaments.submit(String(payload?.tournamentId ?? ""), socket.id, payload?.content);
    ack?.(result);
  });

  socket.on("room:create", (payload: { displayName?: string; gameMode?: string; maxPlayers?: number }, ack?: (value: unknown) => void) => {
    const gameMode = payload?.gameMode === "solo" || payload?.gameMode === "duo" ? payload.gameMode : "squad";
    const maxPlayers = Number.isInteger(payload?.maxPlayers) ? Number(payload?.maxPlayers) : MAX_ROOM_PLAYERS;
    const room = createRoom(socket.id, payload?.displayName ?? "Host", gameMode, maxPlayers);
    socket.join(room.code);
    io.to(socket.id).emit("profile:update", progression.getProfile(socket.id));
    emitRoom(room);
    ack?.({ ok: true, room: publicRoom(room) });
  });

  socket.on("room:join", (payload: { code?: string; displayName?: string }, ack?: (value: unknown) => void) => {
    const code = String(payload?.code ?? "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return ack?.({ ok: false, error: "Room not found" });
    if (room.status !== "lobby") return ack?.({ ok: false, error: "This match has already started" });
    if (room.players.size >= room.maxPlayers) return ack?.({ ok: false, error: "Room is full" });
    room.players.set(socket.id, newPlayer(socket.id, payload?.displayName ?? "Player"));
    socket.join(code);
    io.to(socket.id).emit("profile:update", progression.getProfile(socket.id));
    emitRoom(room);
    ack?.({ ok: true, room: publicRoom(room) });
  });

  socket.on("player:ready", (ready: boolean) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    if (!room || room.status !== "lobby") return;
    const player = playerFor(room, socket.id);
    if (!player) return;
    player.ready = Boolean(ready);
    emitRoom(room);
  });

  socket.on("fighter:update", (input: unknown) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    const player = room && playerFor(room, socket.id);
    if (!room || !player || room.status !== "lobby") return sendError(socket, "Fighters can only be edited in the lobby.");
    player.fighter = validateFighter(input);
    player.ready = false;
    emitRoom(room);
  });

  socket.on("arena:update", (input: unknown) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    if (!room || room.hostId !== socket.id || room.status !== "lobby") return sendError(socket, "Only the host can edit the arena before a match.");
    room.arena = validateArena(input);
    emitRoom(room);
  });

  socket.on("room:settings", (input: { maxPlayers?: number; durationSeconds?: number; gameMode?: string }) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    if (!room || room.hostId !== socket.id || room.status !== "lobby") return sendError(socket, "Only the host can change lobby settings.");
    if (Number.isInteger(input?.maxPlayers)) room.maxPlayers = Math.max(2, Math.min(MAX_ROOM_PLAYERS, input.maxPlayers!));
    if (Number.isInteger(input?.durationSeconds)) room.durationSeconds = Math.max(60, Math.min(1800, input.durationSeconds!));
    if (input?.gameMode === "solo" || input?.gameMode === "duo" || input?.gameMode === "squad") room.gameMode = input.gameMode;
    emitRoom(room);
  });

  socket.on("match:start", () => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    if (!room || room.hostId !== socket.id || room.status !== "lobby") return sendError(socket, "Only the host can start this lobby.");
    if (room.players.size < 2) return sendError(socket, "At least two players are required.");
    if ([...room.players.values()].some(player => !player.ready && player.id !== room.hostId)) {
      return sendError(socket, "Every joining player must be ready.");
    }

    const teamSize = room.gameMode === "solo" ? 1 : room.gameMode === "duo" ? 2 : 4;
    const teamCount = Math.max(2, Math.ceil(room.players.size / teamSize));
    let index = 0;
    for (const player of room.players.values()) {
      player.squad = index % teamCount;
      const angle = (index / Math.max(1, room.players.size)) * Math.PI * 2;
      const radius = 22 + (index % 5) * 3;
      player.positionX = Math.cos(angle) * radius;
      player.positionZ = Math.sin(angle) * radius;
      player.health = 100;
      player.lastMoveAt = Date.now();
      index++;
    }

    room.safeZoneRadius = 115;
    room.status = "countdown";
    emitRoom(room);
    io.to(room.code).emit("match:countdown", { seconds: 3 });
    setTimeout(() => {
      if (room.status !== "countdown") return;
      room.status = "active";
      room.startedAt = Date.now();
      room.endsAt = room.startedAt + room.durationSeconds * 1000;
      emitRoom(room);
      io.to(room.code).emit("match:started", {
        endsAt: room.endsAt,
        safeZoneRadius: room.safeZoneRadius,
        gameMode: room.gameMode
      });
      for (const player of room.players.values()) {
        io.to(player.id).emit("match:spawn", { x: player.positionX, z: player.positionZ, squad: player.squad });
      }

      const startedAt = Date.now();
      const ticker = setInterval(() => {
        if (room.status !== "active") {
          clearInterval(ticker);
          matchIntervals.delete(room.code);
          return;
        }
        const elapsed = (Date.now() - startedAt) / 1000;
        if (elapsed > 30) room.safeZoneRadius = Math.max(12, 115 - (elapsed - 30) * 0.42);
        const outside = [...room.players.values()].filter(
          player => player.health > 0 && Math.hypot(player.positionX, player.positionZ) > room.safeZoneRadius
        );
        for (const player of outside) player.health = Math.max(0, player.health - 3);
        if (outside.length) {
          io.to(room.code).emit("zone:damage", {
            playerIds: outside.map(player => player.id),
            damage: 3,
            radius: room.safeZoneRadius
          });
        }
        io.to(room.code).emit("zone:state", { radius: room.safeZoneRadius, elapsedSeconds: Math.floor(elapsed) });
        emitRoom(room);
        const aliveSquads = new Set([...room.players.values()].filter(p => p.health > 0).map(p => p.squad));
        if (aliveSquads.size <= 1) finishRoom(room, "last-squad-standing");
      }, 1000);
      matchIntervals.set(room.code, ticker);
      const timeout = setTimeout(() => finishRoom(room, "time"), room.durationSeconds * 1000);
      matchTimeouts.set(room.code, timeout);
    }, 3000);
  });

  socket.on("player:move", (input: { x?: number; z?: number }) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    const player = room && playerFor(room, socket.id);
    if (!room || room.status !== "active" || !player || player.health <= 0) return;
    const x = Number(input?.x);
    const z = Number(input?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 140 || Math.abs(z) > 140) return;
    const now = Date.now();
    const elapsed = Math.max(0.05, Math.min(1, (now - player.lastMoveAt) / 1000));
    const distance = Math.hypot(x - player.positionX, z - player.positionZ);
    if (distance > MOVE_SPEED_LIMIT * elapsed + 2.5) return sendError(socket, "Movement update rejected by server speed validation.");
    player.positionX = x;
    player.positionZ = z;
    player.lastMoveAt = now;
    socket.to(room.code).emit("player:moved", { playerId: player.id, x, z, squad: player.squad });
  });

  socket.on("combat:attack", (targetId: string) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    const attacker = room && playerFor(room, socket.id);
    const target = room && playerFor(room, String(targetId));
    if (!room || room.status !== "active" || !attacker || !target || target.id === attacker.id || target.health <= 0) return;
    if (attacker.squad === target.squad) return sendError(socket, "Friendly fire is disabled.");
    if (Math.hypot(attacker.positionX - target.positionX, attacker.positionZ - target.positionZ) > 20) {
      return sendError(socket, "Target is outside attack range.");
    }
    const now = Date.now();
    if (now - attacker.lastAttackAt < ATTACK_COOLDOWN_MS) return sendError(socket, "Attack is cooling down.");
    attacker.lastAttackAt = now;
    const damage = attacker.fighter.style === "power" ? 14 : attacker.fighter.style === "agile" ? 8 : 10;
    target.health = Math.max(0, target.health - damage);
    attacker.score += damage;
    io.to(room.code).emit("combat:hit", {
      attackerId: attacker.id,
      targetId: target.id,
      damage,
      targetHealth: target.health
    });
    emitRoom(room);
    const aliveSquads = new Set([...room.players.values()].filter(p => p.health > 0).map(p => p.squad));
    if (aliveSquads.size <= 1) finishRoom(room, "last-squad-standing");
  });

  socket.on("ai:task:start", (payload: { kind?: string }) => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    const player = room && playerFor(room, socket.id);
    if (!room || room.status !== "active" || !player) return sendError(socket, "AI tasks are available during an active match only.");
    if (player.health <= 0) return sendError(socket, "A defeated player cannot start an AI task.");
    if (activeAiTasks.has(socket.id)) return sendError(socket, "Your AI is already working on a task.");
    const kind = payload?.kind;
    if (kind !== "evolving" && kind !== "repairing") return sendError(socket, "Choose Evolving or Repairing.");
    const now = Date.now();
    const lastStarted = kind === "evolving" ? (lastEvolveAt.get(socket.id) ?? 0) : (lastAiRepairAt.get(socket.id) ?? 0);
    const cooldown = kind === "evolving" ? EVOLVE_COOLDOWN_MS : AI_REPAIR_COOLDOWN_MS;
    if (now - lastStarted < cooldown) return sendError(socket, "That AI task is cooling down.");
    if (kind === "repairing" && player.health >= 100) return sendError(socket, "Your character does not need repairing.");
    if (kind === "evolving") lastEvolveAt.set(socket.id, now);
    else lastAiRepairAt.set(socket.id, now);

    const durationMs = kind === "evolving" ? 8000 : 6000;
    const task = {
      kind,
      startedAt: now,
      durationMs,
      timer: setInterval(() => {}, 1000)
    } as {
      kind: "evolving" | "repairing";
      startedAt: number;
      durationMs: number;
      timer: ReturnType<typeof setInterval>;
    };
    clearInterval(task.timer);
    task.timer = setInterval(() => {
      if (!activeAiTasks.has(socket.id) || room.status !== "active") {
        clearInterval(task.timer);
        activeAiTasks.delete(socket.id);
        return;
      }
      const progress = Math.min(100, Math.floor(((Date.now() - task.startedAt) / task.durationMs) * 100));
      io.to(room.code).emit("ai:task:progress", {
        playerId: socket.id,
        kind,
        progress,
        gameplayPaused: false
      });
      if (progress < 100) return;
      clearInterval(task.timer);
      activeAiTasks.delete(socket.id);
      if (kind === "repairing") {
        const restored = Math.min(REPAIR_AMOUNT, 100 - player.health);
        player.health = Math.min(100, player.health + restored);
        io.to(room.code).emit("ai:task:completed", {
          playerId: socket.id,
          kind,
          restoredHealth: restored,
          health: player.health,
          gameplayPaused: false
        });
        emitRoom(room);
      } else {
        const level = (evolutionLevels.get(socket.id) ?? 0) + 1;
        evolutionLevels.set(socket.id, level);
        io.to(room.code).emit("ai:task:completed", {
          playerId: socket.id,
          kind,
          evolutionLevel: level,
          effect: "approved-cosmetic-or-preview-only",
          gameplayPaused: false
        });
      }
    }, 500);
    activeAiTasks.set(socket.id, task);
    io.to(room.code).emit("ai:task:started", {
      playerId: socket.id,
      kind,
      durationMs,
      gameplayPaused: false
    });
  });

  socket.on("combat:repair", () => {
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    const player = room && playerFor(room, socket.id);
    if (!room || room.status !== "active" || !player) return;
    const now = Date.now();
    if (now - player.lastRepairAt < REPAIR_COOLDOWN_MS) return sendError(socket, "Repair ability is cooling down.");
    if (player.health <= 0 || player.health >= 100) return sendError(socket, "Repair is unavailable at current health.");
    player.lastRepairAt = now;
    player.health = Math.min(100, player.health + REPAIR_AMOUNT);
    io.to(room.code).emit("combat:repaired", {
      playerId: player.id,
      amount: REPAIR_AMOUNT,
      health: player.health
    });
    emitRoom(room);
  });

  socket.on("disconnect", () => {
    aiGateway.clearPlayer(socket.id);
    clearPlayerAiTask(socket.id);
    lastEvolveAt.delete(socket.id);
    lastAiRepairAt.delete(socket.id);
    evolutionLevels.delete(socket.id);
    const room = [...rooms.values()].find(candidate => candidate.players.has(socket.id));
    if (!room) return;
    room.players.delete(socket.id);
    if (room.players.size === 0) {
      const ticker = matchIntervals.get(room.code);
      if (ticker) clearInterval(ticker);
      matchIntervals.delete(room.code);
      const timeout = matchTimeouts.get(room.code);
      if (timeout) clearTimeout(timeout);
      matchTimeouts.delete(room.code);
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === socket.id) room.hostId = room.players.keys().next().value as string;
    emitRoom(room);
    if (room.status === "active") {
      const aliveSquads = new Set([...room.players.values()].filter(p => p.health > 0).map(p => p.squad));
      if (aliveSquads.size <= 1) finishRoom(room, "opponent-left");
    }
  });
});

const port = Number(process.env.PORT ?? 3001);
httpServer.listen(port, "0.0.0.0", () => console.log("HACKATHON realtime server listening on :" + port));
