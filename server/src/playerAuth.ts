import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { Pool, type PoolClient } from "pg";

function deriveKey(password: string, salt: Buffer, length: number, options: { N: number; r: number; p: number; maxmem: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, length, options, (error, derived) => {
      if (error) reject(error);
      else resolve(derived as Buffer);
    });
  });
}
const SCRYPT_N = 1 << 15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SESSION_BYTES = 32;
const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export interface AuthenticatedPlayer {
  id: string;
  username: string;
  displayName: string;
  nameCardsRemaining?: number;
  hCoins?: number;
}

export interface AuthResult {
  player: AuthenticatedPlayer;
  accessToken: string;
  expiresAt: string;
}

export class AuthError extends Error {
  constructor(public readonly code: "INVALID_INPUT" | "INVALID_CREDENTIALS" | "USERNAME_TAKEN" | "UNAUTHORIZED") {
    super(code);
    this.name = "AuthError";
  }
}

function normalizeUsername(value: unknown): string {
  const username = String(value ?? "").trim();
  if (!/^[A-Za-z0-9_]{3,24}$/.test(username)) throw new AuthError("INVALID_INPUT");
  return username;
}

function normalizePassword(value: unknown): string {
  const password = String(value ?? "");
  if (password.length < 10 || password.length > 128) throw new AuthError("INVALID_INPUT");
  return password;
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 64 * 1024 * 1024
  }) as Buffer;
  return ["scrypt", SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString("hex"), derived.toString("hex")].join("$");
}

async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, nText, rText, pText, saltHex, hashHex, extra] = encoded.split("$");
  if (algorithm !== "scrypt" || extra !== undefined || !saltHex || !hashHex) return false;
  const n = Number(nText), r = Number(rText), p = Number(pText);
  if (n !== SCRYPT_N || r !== SCRYPT_R || p !== SCRYPT_P || !/^[a-f0-9]{32}$/i.test(saltHex) || !/^[a-f0-9]{128}$/i.test(hashHex)) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await deriveKey(password, Buffer.from(saltHex, "hex"), expected.length, {
    N: n, r, p, maxmem: 64 * 1024 * 1024
  }) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function tokenHash(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

export class PlayerAuthService {
  readonly pool: Pool;
  private readonly ttlSeconds: number;

  constructor(databaseUrl: string, ttlSeconds = DEFAULT_SESSION_TTL_SECONDS) {
    if (!databaseUrl) throw new Error("DATABASE_URL is required");
    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined
    });
    this.ttlSeconds = Number.isInteger(ttlSeconds) && ttlSeconds >= 300 && ttlSeconds <= 60 * 60 * 24 * 90
      ? ttlSeconds : DEFAULT_SESSION_TTL_SECONDS;
  }

  async register(usernameInput: unknown, passwordInput: unknown, displayNameInput?: unknown): Promise<AuthResult> {
    const username = normalizeUsername(usernameInput);
    const password = normalizePassword(passwordInput);
    const displayName = String(displayNameInput ?? username).trim().slice(0, 24) || username;
    const passwordHash = await hashPassword(password);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query<AuthenticatedPlayer>(
        "INSERT INTO players (username, display_name, password_hash, auth_provider) VALUES ($1, $2, $3, 'local') RETURNING id, username, display_name AS \"displayName\", name_cards_remaining AS \"nameCardsRemaining\", aurix_level AS \"aurixLevel\", aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", h_coins AS \"hCoins\"",
        [username, displayName, passwordHash]
      );
      const result = await this.createSession(client, inserted.rows[0]);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      if ((error as { code?: string }).code === "23505") throw new AuthError("USERNAME_TAKEN");
      throw error;
    } finally {
      client.release();
    }
  }

  async login(usernameInput: unknown, passwordInput: unknown): Promise<AuthResult> {
    const username = normalizeUsername(usernameInput);
    const password = normalizePassword(passwordInput);
    const result = await this.pool.query<AuthenticatedPlayer & { passwordHash: string }>(
      "SELECT id, username, display_name AS \"displayName\", name_cards_remaining AS \"nameCardsRemaining\", aurix_level AS \"aurixLevel\", aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", h_coins AS \"hCoins\", password_hash AS \"passwordHash\" FROM players WHERE LOWER(username) = LOWER($1) AND auth_provider = 'local'",
      [username]
    );
    const row = result.rows[0];
    if (!row || !(await verifyPassword(password, row.passwordHash))) throw new AuthError("INVALID_CREDENTIALS");
    const { passwordHash: _passwordHash, ...player } = row;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const session = await this.createSession(client, player);
      await client.query("COMMIT");
      return session;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async createSession(client: PoolClient, player: AuthenticatedPlayer): Promise<AuthResult> {
    const accessToken = randomBytes(SESSION_BYTES).toString("base64url");
    const expiresAt = new Date(Date.now() + this.ttlSeconds * 1000).toISOString();
    await client.query(
      "INSERT INTO player_sessions (player_id, token_hash, expires_at) VALUES ($1, $2, $3)",
      [player.id, tokenHash(accessToken), expiresAt]
    );
    return { player, accessToken, expiresAt };
  }

  async authenticate(accessToken: unknown): Promise<AuthenticatedPlayer | null> {
    if (typeof accessToken !== "string" || accessToken.length < 40 || accessToken.length > 128) return null;
    const result = await this.pool.query<AuthenticatedPlayer>(
      "SELECT p.id, p.username, p.display_name AS \"displayName\", p.name_cards_remaining AS \"nameCardsRemaining\", p.aurix_level AS \"aurixLevel\", p.aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", p.h_coins AS \"hCoins\" FROM player_sessions s JOIN players p ON p.id = s.player_id WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()",
      [tokenHash(accessToken)]
    );
    if (!result.rows[0]) return null;
    await this.pool.query(
      "UPDATE player_sessions SET last_seen_at = NOW() WHERE token_hash = $1",
      [tokenHash(accessToken)]
    );
    return result.rows[0];
  }

  async revoke(accessToken: unknown): Promise<void> {
    if (typeof accessToken !== "string" || accessToken.length < 40 || accessToken.length > 128) return;
    await this.pool.query(
      "UPDATE player_sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL",
      [tokenHash(accessToken)]
    );
  }

  async findPlayerByUsername(usernameInput: unknown): Promise<AuthenticatedPlayer | null> {
    const username = normalizeUsername(usernameInput);
    const result = await this.pool.query<AuthenticatedPlayer>(
      "SELECT id, username, display_name AS \"displayName\" FROM players WHERE LOWER(username) = LOWER($1)",
      [username]
    );
    return result.rows[0] ?? null;
  }

  async sendFriendRequest(senderId: string, usernameInput: unknown) {
    const target = await this.findPlayerByUsername(usernameInput);
    if (!target || target.id === senderId) return { ok: false as const, error: "PLAYER_NOT_FOUND" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const blocked = await client.query(
        "SELECT 1 FROM player_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)",
        [senderId, target.id]
      );
      if (blocked.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "UNAVAILABLE" }; }
      const friendship = await client.query(
        "SELECT 1 FROM friendships WHERE player_low_id = LEAST($1::uuid, $2::uuid) AND player_high_id = GREATEST($1::uuid, $2::uuid)",
        [senderId, target.id]
      );
      if (friendship.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "ALREADY_FRIENDS" }; }
      const pending = await client.query(
        "SELECT id FROM friend_requests WHERE status = 'pending' AND ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))",
        [senderId, target.id]
      );
      if (pending.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "REQUEST_ALREADY_PENDING" }; }
      const created = await client.query(
        "INSERT INTO friend_requests (sender_id, receiver_id) VALUES ($1, $2) RETURNING id, status, created_at AS \"createdAt\"",
        [senderId, target.id]
      );
      await client.query("COMMIT");
      return { ok: true as const, request: created.rows[0], player: target };
    } catch (error) {
      await client.query("ROLLBACK");
      if ((error as { code?: string }).code === "23505") return { ok: false as const, error: "REQUEST_ALREADY_PENDING" };
      throw error;
    } finally { client.release(); }
  }

  async listFriendRequests(playerId: string) {
    const result = await this.pool.query(
      "SELECT r.id, r.status, r.created_at AS \"createdAt\", CASE WHEN r.sender_id = $1 THEN 'outgoing' ELSE 'incoming' END AS direction, p.id AS \"playerId\", p.username, p.display_name AS \"displayName\" FROM friend_requests r JOIN players p ON p.id = CASE WHEN r.sender_id = $1 THEN r.receiver_id ELSE r.sender_id END WHERE (r.sender_id = $1 OR r.receiver_id = $1) AND r.status = 'pending' ORDER BY r.created_at DESC LIMIT 100",
      [playerId]
    );
    return result.rows;
  }

  async respondFriendRequest(playerId: string, requestId: string, decision: unknown) {
    if (decision !== "accept" && decision !== "decline") return { ok: false as const, error: "INVALID_DECISION" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const request = await client.query<{ sender_id: string; receiver_id: string }>(
        "SELECT sender_id, receiver_id FROM friend_requests WHERE id = $1 AND receiver_id = $2 AND status = 'pending' FOR UPDATE",
        [requestId, playerId]
      );
      if (!request.rows[0]) { await client.query("ROLLBACK"); return { ok: false as const, error: "REQUEST_NOT_FOUND" }; }
      const { sender_id: senderId, receiver_id: receiverId } = request.rows[0];
      if (decision === "accept") {
        const blocked = await client.query(
          "SELECT 1 FROM player_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)",
          [senderId, receiverId]
        );
        if (blocked.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "UNAVAILABLE" }; }
        await client.query(
          "INSERT INTO friendships (player_low_id, player_high_id) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid)) ON CONFLICT DO NOTHING",
          [senderId, receiverId]
        );
      }
      await client.query("UPDATE friend_requests SET status = $2, updated_at = NOW() WHERE id = $1", [requestId, decision === "accept" ? "accepted" : "declined"]);
      await client.query("COMMIT");
      return { ok: true as const };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async listFriends(playerId: string) {
    const result = await this.pool.query(
      "SELECT p.id, p.username, p.display_name AS \"displayName\" FROM friendships f JOIN players p ON p.id = CASE WHEN f.player_low_id = $1 THEN f.player_high_id ELSE f.player_low_id END WHERE f.player_low_id = $1 OR f.player_high_id = $1 ORDER BY p.username",
      [playerId]
    );
    return result.rows;
  }

  async removeFriend(playerId: string, friendId: string): Promise<boolean> {
    const result = await this.pool.query(
      "DELETE FROM friendships WHERE player_low_id = LEAST($1::uuid, $2::uuid) AND player_high_id = GREATEST($1::uuid, $2::uuid)",
      [playerId, friendId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async blockPlayer(blockerId: string, blockedId: string): Promise<boolean> {
    if (blockerId === blockedId) return false;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const target = await client.query("SELECT 1 FROM players WHERE id = $1", [blockedId]);
      if (!target.rowCount) { await client.query("ROLLBACK"); return false; }
      await client.query("INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [blockerId, blockedId]);
      await client.query(
        "DELETE FROM friendships WHERE player_low_id = LEAST($1::uuid, $2::uuid) AND player_high_id = GREATEST($1::uuid, $2::uuid)",
        [blockerId, blockedId]
      );
      await client.query(
        "UPDATE friend_requests SET status = 'cancelled', updated_at = NOW() WHERE status = 'pending' AND ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))",
        [blockerId, blockedId]
      );
      await client.query(
        "UPDATE game_invites SET status = 'cancelled', responded_at = NOW() WHERE status = 'pending' AND ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))",
        [blockerId, blockedId]
      );
      await client.query("COMMIT");
      return true;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async unblockPlayer(blockerId: string, blockedId: string): Promise<boolean> {
    const result = await this.pool.query("DELETE FROM player_blocks WHERE blocker_id = $1 AND blocked_id = $2", [blockerId, blockedId]);
    return (result.rowCount ?? 0) > 0;
  }

  async sendRoomInvite(senderId: string, receiverUsernameInput: unknown, roomCode: string, serverRegion: string, serverUrl: string, serverInstanceId: string) {
    const receiver = await this.findPlayerByUsername(receiverUsernameInput);
    if (!receiver || receiver.id === senderId) return { ok: false as const, error: "PLAYER_NOT_FOUND" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const friendship = await client.query(
        "SELECT 1 FROM friendships WHERE player_low_id = LEAST($1::uuid, $2::uuid) AND player_high_id = GREATEST($1::uuid, $2::uuid) FOR UPDATE",
        [senderId, receiver.id]
      );
      if (!friendship.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "FRIENDS_ONLY" }; }
      const blocked = await client.query(
        "SELECT 1 FROM player_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)",
        [senderId, receiver.id]
      );
      if (blocked.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "UNAVAILABLE" }; }
      const invite = await client.query(
        "INSERT INTO game_invites (room_code, sender_id, receiver_id, expires_at, server_region, server_url, server_instance_id) VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes', $4, $5, $6) RETURNING id, room_code AS \"roomCode\", expires_at AS \"expiresAt\", server_region AS \"serverRegion\", server_url AS \"serverUrl\", server_instance_id AS \"serverInstanceId\"",
        [roomCode, senderId, receiver.id, serverRegion, serverUrl || null, serverInstanceId]
      );
      await client.query("COMMIT");
      return { ok: true as const, invite: invite.rows[0], receiver };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async listRoomInvites(playerId: string) {
    const result = await this.pool.query(
      "SELECT i.id, i.room_code AS \"roomCode\", i.server_region AS \"serverRegion\", i.server_url AS \"serverUrl\", i.server_instance_id AS \"serverInstanceId\", i.status, i.expires_at AS \"expiresAt\", i.created_at AS \"createdAt\", p.id AS \"senderId\", p.username AS \"senderUsername\", p.display_name AS \"senderDisplayName\" FROM game_invites i JOIN players p ON p.id = i.sender_id WHERE i.receiver_id = $1 AND i.status = 'pending' AND i.expires_at > NOW() ORDER BY i.created_at DESC LIMIT 50",
      [playerId]
    );
    return result.rows;
  }

  async respondRoomInvite(playerId: string, inviteId: string, decision: unknown) {
    if (decision !== "accept" && decision !== "decline") return { ok: false as const, error: "INVALID_DECISION" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const invite = await client.query<{ sender_id: string; room_code: string | null; server_region: string | null; server_url: string | null; server_instance_id: string | null }>(
        "SELECT sender_id, room_code, server_region, server_url, server_instance_id FROM game_invites WHERE id = $1 AND receiver_id = $2 AND status = 'pending' AND expires_at > NOW() FOR UPDATE",
        [inviteId, playerId]
      );
      if (!invite.rows[0]) { await client.query("ROLLBACK"); return { ok: false as const, error: "INVITE_NOT_FOUND_OR_EXPIRED" }; }
      if (decision === "accept") {
        const friendship = await client.query(
          "SELECT 1 FROM friendships WHERE player_low_id = LEAST($1::uuid, $2::uuid) AND player_high_id = GREATEST($1::uuid, $2::uuid) FOR UPDATE",
          [invite.rows[0].sender_id, playerId]
        );
        if (!friendship.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "UNAVAILABLE" }; }
        const blocked = await client.query(
          "SELECT 1 FROM player_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)",
          [invite.rows[0].sender_id, playerId]
        );
        if (blocked.rowCount) { await client.query("ROLLBACK"); return { ok: false as const, error: "UNAVAILABLE" }; }
      }
      await client.query(
        "UPDATE game_invites SET status = $2, responded_at = NOW() WHERE id = $1",
        [inviteId, decision === "accept" ? "accepted" : "declined"]
      );
      await client.query("COMMIT");
      return { ok: true as const, roomCode: invite.rows[0].room_code, serverRegion: invite.rows[0].server_region, serverUrl: invite.rows[0].server_url, serverInstanceId: invite.rows[0].server_instance_id };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async creditReward(playerId: string, eventId: string, amount: number, reason: "tournament-reward") {
    if (!eventId || eventId.length > 128 || !Number.isSafeInteger(amount) || amount < 0) throw new Error("Invalid competitive reward");
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const player = await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [playerId]);
      if (!player.rowCount) { await client.query("ROLLBACK"); return null; }
      let credited = false;
      if (amount > 0) {
        const inserted = await client.query(
          "INSERT INTO hcoin_transactions (player_id, amount, reason, event_id) VALUES ($1, $2, $3, $4) ON CONFLICT (player_id, reason, event_id) WHERE event_id IS NOT NULL DO NOTHING RETURNING id",
          [playerId, amount, reason, eventId]
        );
        credited = Boolean(inserted.rowCount);
        if (credited) await client.query("UPDATE players SET h_coins = h_coins + $2, updated_at = NOW() WHERE id = $1", [playerId, amount]);
      }
      const profile = await client.query(
        "SELECT id, display_name AS \"displayName\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\", EXTRACT(EPOCH FROM created_at) * 1000 AS \"createdAt\", EXTRACT(EPOCH FROM updated_at) * 1000 AS \"updatedAt\" FROM players WHERE id = $1",
        [playerId]
      );
      await client.query("COMMIT");
      const row = profile.rows[0];
      return { credited, profile: {
        ...row, xp: Number(row.xp), rankPoints: Number(row.rankPoints), hCoins: Number(row.hCoins),
        matchesPlayed: Number(row.matchesPlayed), wins: Number(row.wins),
        createdAt: Number(row.createdAt), updatedAt: Number(row.updatedAt)
      }};
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async leaderboard(limit = 100) {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const result = await this.pool.query(
      "SELECT id, username, display_name AS \"displayName\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\" FROM players ORDER BY rank_points DESC, xp DESC, username ASC LIMIT $1",
      [safeLimit]
    );
    return result.rows.map(row => ({
      ...row,
      xp: Number(row.xp),
      rankPoints: Number(row.rankPoints),
      hCoins: Number(row.hCoins),
      matchesPlayed: Number(row.matchesPlayed),
      wins: Number(row.wins)
    }));
  }

  async loadProgression(playerId: string) {
    const result = await this.pool.query(
      "SELECT id, display_name AS \"displayName\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\", EXTRACT(EPOCH FROM created_at) * 1000 AS \"createdAt\", EXTRACT(EPOCH FROM updated_at) * 1000 AS \"updatedAt\" FROM players WHERE id = $1",
      [playerId]
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      ...row,
      xp: Number(row.xp),
      rankPoints: Number(row.rankPoints),
      hCoins: Number(row.hCoins),
      matchesPlayed: Number(row.matchesPlayed),
      wins: Number(row.wins),
      createdAt: Number(row.createdAt),
      updatedAt: Number(row.updatedAt)
    };
  }

  async settleMatch(playerId: string, matchId: string, placementInput: number, won: boolean, hCoinReward: number) {
    if (!matchId || matchId.length > 128 || !Number.isSafeInteger(hCoinReward) || hCoinReward < 0) {
      throw new Error("Invalid match settlement");
    }
    const placement = Math.max(1, Math.floor(placementInput));
    const xpAwarded = 50 + Math.max(0, 25 - (placement - 1) * 3);
    const rankPointsAwarded = Math.max(2, 30 - (placement - 1) * 2);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const player = await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [playerId]);
      if (!player.rowCount) throw new Error("Player not found");
      const inserted = await client.query(
        "INSERT INTO player_match_results (player_id, match_id, placement, won, xp_awarded, rank_points_awarded, hcoins_awarded) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (player_id, match_id) DO NOTHING RETURNING id",
        [playerId, matchId, placement, won, xpAwarded, rankPointsAwarded, hCoinReward]
      );
      if (!inserted.rowCount) {
        const existing = await client.query(
          "SELECT id, display_name AS \"displayName\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\", EXTRACT(EPOCH FROM created_at) * 1000 AS \"createdAt\", EXTRACT(EPOCH FROM updated_at) * 1000 AS \"updatedAt\" FROM players WHERE id = $1",
          [playerId]
        );
        await client.query("COMMIT");
        const row = existing.rows[0];
        return {
          ...row, xp: Number(row.xp), rankPoints: Number(row.rankPoints), hCoins: Number(row.hCoins),
          matchesPlayed: Number(row.matchesPlayed), wins: Number(row.wins),
          createdAt: Number(row.createdAt), updatedAt: Number(row.updatedAt)
        };
      }
      if (hCoinReward > 0) {
        await client.query(
          "INSERT INTO hcoin_transactions (player_id, amount, reason, event_id) VALUES ($1, $2, 'match-reward', $3)",
          [playerId, hCoinReward, matchId]
        );
      }
      const updated = await client.query(
        "UPDATE players SET xp = xp + $2, rank_points = rank_points + $3, h_coins = h_coins + $4, matches_played = matches_played + 1, wins = wins + $5, rank_tier = CASE WHEN rank_points + $3 >= 9000 THEN 'Champion' WHEN rank_points + $3 >= 5000 THEN 'Diamond' WHEN rank_points + $3 >= 2500 THEN 'Platinum' WHEN rank_points + $3 >= 1200 THEN 'Gold' WHEN rank_points + $3 >= 500 THEN 'Silver' ELSE 'Bronze' END, updated_at = NOW() WHERE id = $1 RETURNING id, display_name AS \"displayName\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\", EXTRACT(EPOCH FROM created_at) * 1000 AS \"createdAt\", EXTRACT(EPOCH FROM updated_at) * 1000 AS \"updatedAt\"",
        [playerId, xpAwarded, rankPointsAwarded, hCoinReward, won ? 1 : 0]
      );
      await client.query("COMMIT");
      const row = updated.rows[0];
      return {
        ...row, xp: Number(row.xp), rankPoints: Number(row.rankPoints), hCoins: Number(row.hCoins),
        matchesPlayed: Number(row.matchesPlayed), wins: Number(row.wins),
        createdAt: Number(row.createdAt), updatedAt: Number(row.updatedAt)
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }



  async purchaseNameCard(playerId: string, price = 500) {
    if (!Number.isSafeInteger(price) || price <= 0) return { ok: false as const, error: "INVALID_PRICE" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const locked = await client.query<{ h_coins: string | number; name_cards_remaining: number }>(
        "SELECT h_coins, name_cards_remaining FROM players WHERE id = $1 FOR UPDATE",
        [playerId]
      );
      const current = locked.rows[0];
      if (!current) { await client.query("ROLLBACK"); return { ok: false as const, error: "PLAYER_NOT_FOUND" }; }
      if (Number(current.h_coins) < price) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "INSUFFICIENT_HACACOINS", required: price, balance: Number(current.h_coins) };
      }
      await client.query(
        "INSERT INTO hcoin_transactions (player_id, amount, reason) VALUES ($1, $2, 'name-card-purchase')",
        [playerId, -price]
      );
      const updated = await client.query(
        "UPDATE players SET h_coins = h_coins - $2, name_cards_remaining = name_cards_remaining + 1, updated_at = NOW() WHERE id = $1 RETURNING name_cards_remaining AS \"nameCardsRemaining\", aurix_level AS \"aurixLevel\", aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", h_coins AS \"hCoins\"",
        [playerId, price]
      );
      await client.query("COMMIT");
      return { ok: true as const, purchased: true, nameCardsRemaining: Number(updated.rows[0].nameCardsRemaining), hCoins: Number(updated.rows[0].hCoins), charged: price };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async listStoreInventory(playerId: string) {
    const result = await this.pool.query(
      "SELECT card_id AS \"cardId\", quantity FROM player_store_card_inventory WHERE player_id = $1 AND quantity > 0 ORDER BY card_id",
      [playerId]
    );
    return result.rows.map(row => ({ cardId: String(row.cardId), quantity: Number(row.quantity) }));
  }

  async purchaseStoreCard(playerId: string, cardId: string, price: number, requestId: string) {
    if (!/^[a-z0-9-]{3,64}$/.test(cardId) || !Number.isSafeInteger(price) || price <= 0 ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return { ok: false as const, error: "INVALID_PURCHASE" };
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const playerResult = await client.query<{ h_coins: string | number }>(
        "SELECT h_coins FROM players WHERE id = $1 FOR UPDATE", [playerId]
      );
      const player = playerResult.rows[0];
      if (!player) { await client.query("ROLLBACK"); return { ok: false as const, error: "PLAYER_NOT_FOUND" }; }
      const eventId = cardId + ":" + requestId;
      const previous = await client.query(
        "SELECT id FROM hcoin_transactions WHERE player_id = $1 AND reason = 'store-card-purchase' AND event_id = $2",
        [playerId, eventId]
      );
      if (previous.rows.length) {
        const inventory = await client.query(
          "SELECT quantity FROM player_store_card_inventory WHERE player_id = $1 AND card_id = $2",
          [playerId, cardId]
        );
        await client.query("COMMIT");
        return {
          ok: true as const, purchased: true, alreadyProcessed: true, charged: 0,
          hCoins: Number(player.h_coins), quantity: Number(inventory.rows[0]?.quantity ?? 0)
        };
      }
      if (Number(player.h_coins) < price) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "INSUFFICIENT_HACACOINS", required: price, balance: Number(player.h_coins) };
      }
      await client.query(
        "INSERT INTO hcoin_transactions (player_id, amount, reason, event_id) VALUES ($1, $2, 'store-card-purchase', $3)",
        [playerId, -price, eventId]
      );
      const updatedPlayer = await client.query(
        "UPDATE players SET h_coins = h_coins - $2, updated_at = NOW() WHERE id = $1 RETURNING h_coins AS \"hCoins\"",
        [playerId, price]
      );
      const updatedInventory = await client.query(
        "INSERT INTO player_store_card_inventory (player_id, card_id, quantity) VALUES ($1, $2, 1) ON CONFLICT (player_id, card_id) DO UPDATE SET quantity = player_store_card_inventory.quantity + 1, updated_at = NOW() RETURNING quantity",
        [playerId, cardId]
      );
      await client.query("COMMIT");
      return {
        ok: true as const, purchased: true, alreadyProcessed: false, charged: price,
        hCoins: Number(updatedPlayer.rows[0].hCoins), quantity: Number(updatedInventory.rows[0].quantity)
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async redeemTournamentCard(playerId: string, tournamentId: string, cardId: string) {
    if (!tournamentId || tournamentId.length > 128 || !/^[a-z0-9-]{3,64}$/.test(cardId)) {
      return { ok: false as const, error: "INVALID_REDEMPTION" };
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const existing = await client.query(
        "SELECT card_id AS \"cardId\" FROM player_tournament_card_redemptions WHERE player_id = $1 AND tournament_id = $2",
        [playerId, tournamentId]
      );
      if (existing.rows.length) {
        const sameCard = String(existing.rows[0].cardId) === cardId;
        await client.query("COMMIT");
        return sameCard
          ? { ok: true as const, alreadyRedeemed: true }
          : { ok: false as const, error: "TOURNAMENT_CARD_ALREADY_REDEEMED" };
      }
      const inventory = await client.query<{ quantity: number }>(
        "SELECT quantity FROM player_store_card_inventory WHERE player_id = $1 AND card_id = $2 FOR UPDATE",
        [playerId, cardId]
      );
      if (!inventory.rows[0] || Number(inventory.rows[0].quantity) < 1) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "TOURNAMENT_CARD_REQUIRED" };
      }
      await client.query(
        "UPDATE player_store_card_inventory SET quantity = quantity - 1, updated_at = NOW() WHERE player_id = $1 AND card_id = $2",
        [playerId, cardId]
      );
      await client.query(
        "INSERT INTO player_tournament_card_redemptions (player_id, tournament_id, card_id) VALUES ($1, $2, $3)",
        [playerId, tournamentId, cardId]
      );
      await client.query("COMMIT");
      return { ok: true as const, alreadyRedeemed: false };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async changeDisplayName(playerId: string, displayNameInput: unknown) {
    const displayName = String(displayNameInput ?? "").trim();
    if (!/^[A-Za-z0-9_ ]{3,20}$/.test(displayName)) {
      return { ok: false as const, error: "INVALID_DISPLAY_NAME" };
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const locked = await client.query<{ display_name: string; name_cards_remaining: number; h_coins: string | number }>(
        "SELECT display_name, name_cards_remaining, h_coins FROM players WHERE id = $1 FOR UPDATE",
        [playerId]
      );
      const current = locked.rows[0];
      if (!current) { await client.query("ROLLBACK"); return { ok: false as const, error: "PLAYER_NOT_FOUND" }; }
      if (current.display_name === displayName) {
        await client.query("COMMIT");
        return { ok: true as const, unchanged: true, displayName, nameCardsRemaining: current.name_cards_remaining, hCoins: Number(current.h_coins), charged: 0 };
      }
      if (Number(current.name_cards_remaining) < 1) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "NO_NAME_CARD", nameCardsRemaining: 0, hCoins: Number(current.h_coins) };
      }
      const updated = await client.query(
        "UPDATE players SET display_name = $2, name_cards_remaining = name_cards_remaining - 1, updated_at = NOW() WHERE id = $1 RETURNING id, username, display_name AS \"displayName\", name_cards_remaining AS \"nameCardsRemaining\", aurix_level AS \"aurixLevel\", aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", h_coins AS \"hCoins\"",
        [playerId, displayName]
      );
      await client.query("COMMIT");
      return { ok: true as const, ...updated.rows[0], nameCardsRemaining: Number(updated.rows[0].nameCardsRemaining), hCoins: Number(updated.rows[0].hCoins), charged: 0 };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }


  async evolveAurix(playerId: string, requestId: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return { ok: false as const, error: "INVALID_REQUEST_ID" };
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const locked = await client.query<{ aurix_level: number; aurix_total_coins_spent: string | number; h_coins: string | number }>(
        "SELECT aurix_level, aurix_total_coins_spent, h_coins FROM players WHERE id = $1 FOR UPDATE", [playerId]
      );
      const current = locked.rows[0];
      if (!current) { await client.query("ROLLBACK"); return { ok: false as const, error: "PLAYER_NOT_FOUND" }; }
      const eventId = "aurix-evolution:" + requestId;
      const previous = await client.query(
        "SELECT id FROM hcoin_transactions WHERE player_id = $1 AND reason = 'aurix-evolution' AND event_id = $2",
        [playerId, eventId]
      );
      if (previous.rowCount) {
        await client.query("COMMIT");
        const level = Math.max(1, Math.min(9, Number(current.aurix_level))) as 1|2|3|4|5|6|7|8|9;
        const ranks = ["Spark","Builder","Developer","Architect","Innovator","Heroic","Elite Heroic","Legendary","Supreme Legendary"];
        return { ok: true as const, alreadyProcessed: true, level, rank: ranks[level - 1], totalCoinsSpent: Number(current.aurix_total_coins_spent), hCoins: Number(current.h_coins), charged: 0 };
      }
      const level = Number(current.aurix_level);
      if (level >= 9) { await client.query("ROLLBACK"); return { ok: false as const, error: "MAX_RANK_REACHED" }; }
      const costs = [0, 1000, 2500, 6000, 15000, 35000, 80000, 180000, 400000];
      const cost = costs[level];
      if (Number(current.h_coins) < cost) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "INSUFFICIENT_HACACOINS", required: cost, balance: Number(current.h_coins) };
      }
      await client.query(
        "INSERT INTO hcoin_transactions (player_id, amount, reason, event_id) VALUES ($1, $2, 'aurix-evolution', $3)",
        [playerId, -cost, eventId]
      );
      const updated = await client.query(
        "UPDATE players SET h_coins = h_coins - $2, aurix_level = aurix_level + 1, aurix_total_coins_spent = aurix_total_coins_spent + $2, updated_at = NOW() WHERE id = $1 RETURNING aurix_level AS level, aurix_total_coins_spent AS total_coins_spent, h_coins AS h_coins",
        [playerId, cost]
      );
      await client.query("COMMIT");
      const nextLevel = Number(updated.rows[0].level);
      const ranks = ["Spark","Builder","Developer","Architect","Innovator","Heroic","Elite Heroic","Legendary","Supreme Legendary"];
      return { ok: true as const, alreadyProcessed: false, level: nextLevel, rank: ranks[nextLevel - 1], totalCoinsSpent: Number(updated.rows[0].total_coins_spent), hCoins: Number(updated.rows[0].h_coins), charged: cost };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async loadPlayerProfile(playerId: string) {
    const result = await this.pool.query(
      "SELECT id, username, display_name AS \"displayName\", name_cards_remaining AS \"nameCardsRemaining\", aurix_level AS \"aurixLevel\", aurix_total_coins_spent AS \"aurixTotalCoinsSpent\", xp, rank_points AS \"rankPoints\", h_coins AS \"hCoins\", matches_played AS \"matchesPlayed\", wins, rank_tier AS \"rankTier\" FROM players WHERE id = $1",
      [playerId]
    );
    const row = result.rows[0];
    if (!row) return null;
    return { ...row, nameCardsRemaining: Number(row.nameCardsRemaining), aurixLevel: Number(row.aurixLevel), aurixTotalCoinsSpent: Number(row.aurixTotalCoinsSpent), xp: Number(row.xp), rankPoints: Number(row.rankPoints), hCoins: Number(row.hCoins), matchesPlayed: Number(row.matchesPlayed), wins: Number(row.wins) };
  }

  async listAurixRoomMemory(playerId: string, roomCode: string, roomCreatedAt: number) {
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) || !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0) return [];
    const result = await this.pool.query(
      "SELECT id, category, content, (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS \"createdAt\" FROM aurix_room_memory WHERE player_id = $1 AND room_code = $2 AND room_created_at = $3 ORDER BY created_at ASC, id ASC LIMIT 30",
      [playerId, roomCode, roomCreatedAt]
    );
    return result.rows.map(row => ({ ...row, createdAt: Number(row.createdAt) }));
  }

  async addAurixRoomMemory(
    playerId: string,
    roomCode: string,
    roomCreatedAt: number,
    categoryInput: unknown,
    contentInput: unknown
  ) {
    const categories = ["decision", "requirement", "progress", "todo", "reference"] as const;
    const category = String(categoryInput ?? "");
    const content = typeof contentInput === "string" ? contentInput.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) ||
        !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0 ||
        !categories.includes(category as typeof categories[number]) || !content || content.length > 2000) {
      return { ok: false as const, error: "INVALID_ROOM_MEMORY" };
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", [
        playerId, roomCode + ":" + String(roomCreatedAt)
      ]);
      const count = await client.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM aurix_room_memory WHERE player_id = $1 AND room_code = $2 AND room_created_at = $3",
        [playerId, roomCode, roomCreatedAt]
      );
      if (Number(count.rows[0]?.count ?? 0) >= 30) {
        await client.query(
          "DELETE FROM aurix_room_memory WHERE id = (SELECT id FROM aurix_room_memory WHERE player_id = $1 AND room_code = $2 AND room_created_at = $3 ORDER BY created_at ASC, id ASC LIMIT 1)",
          [playerId, roomCode, roomCreatedAt]
        );
      }
      const inserted = await client.query(
        "INSERT INTO aurix_room_memory (player_id, room_code, room_created_at, category, content) VALUES ($1, $2, $3, $4, $5) RETURNING id, category, content, (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS \"createdAt\"",
        [playerId, roomCode, roomCreatedAt, category, content]
      );
      await client.query("COMMIT");
      return { ok: true as const, entry: { ...inserted.rows[0], createdAt: Number(inserted.rows[0].createdAt) } };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async deleteAurixRoomMemory(playerId: string, roomCode: string, roomCreatedAt: number, entryId: string): Promise<boolean> {
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) ||
        !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0 ||
        !/^[0-9a-f-]{36}$/i.test(entryId)) return false;
    const result = await this.pool.query(
      "DELETE FROM aurix_room_memory WHERE id = $1 AND player_id = $2 AND room_code = $3 AND room_created_at = $4",
      [entryId, playerId, roomCode, roomCreatedAt]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async saveAurixDraftVersion(
    playerId: string,
    roomCode: string,
    roomCreatedAt: number,
    rank: string,
    kind: string,
    draft: unknown,
    plan: unknown,
    providers: unknown,
    repaired: boolean,
    revisionOf?: string
  ) {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) ||
        !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0 ||
        !["Spark", "Builder", "Developer", "Architect", "Innovator", "Heroic", "Elite Heroic", "Legendary", "Supreme Legendary"].includes(rank) ||
        typeof kind !== "string" || kind.length > 32 || !draft || typeof draft !== "object" || Array.isArray(draft)) {
      return { ok: false as const, error: "INVALID_DRAFT_VERSION" };
    }
    if (revisionOf !== undefined && !uuidPattern.test(revisionOf)) return { ok: false as const, error: "INVALID_REVISION_TARGET" };
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", [
        playerId, roomCode + ":" + String(roomCreatedAt) + ":drafts"
      ]);
      let draftKey: string = randomUUID();
      if (revisionOf) {
        const parent = await client.query<{ draft_key: string }>(
          "SELECT draft_key FROM aurix_room_drafts WHERE id = $1 AND player_id = $2",
          [revisionOf, playerId]
        );
        if (!parent.rows[0]) {
          await client.query("ROLLBACK");
          return { ok: false as const, error: "REVISION_TARGET_NOT_FOUND" };
        }
        draftKey = parent.rows[0].draft_key;
      }
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", [draftKey, "aurix-draft-version"]);
      const latest = await client.query<{ version: number }>(
        "SELECT COALESCE(MAX(version), 0)::int AS version FROM aurix_room_drafts WHERE draft_key = $1",
        [draftKey]
      );
      const version = Number(latest.rows[0]?.version ?? 0) + 1;
      if (version > 100) {
        await client.query("ROLLBACK");
        return { ok: false as const, error: "DRAFT_VERSION_LIMIT_REACHED" };
      }
      const id = randomUUID();
      const inserted = await client.query(
        "INSERT INTO aurix_room_drafts (id, draft_key, version, player_id, room_code, room_created_at, aurix_rank, kind, draft, task_plan, providers, repaired) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, $12) RETURNING id, draft_key AS \"draftKey\", version, player_id AS \"createdBy\", room_code AS \"roomCode\", room_created_at AS \"roomCreatedAt\", aurix_rank AS \"aurixRank\", kind, draft, task_plan AS plan, providers, repaired, github_pull_request_number AS \"githubPullRequestNumber\", github_pull_request_draft_id AS \"githubPullRequestDraftId\", status, (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS \"createdAt\"",
        [id, draftKey, version, playerId, roomCode, roomCreatedAt, rank, kind, JSON.stringify(draft), plan ? JSON.stringify(plan) : null, JSON.stringify(Array.isArray(providers) ? providers : []), repaired]
      );
      if (revisionOf) {
        await client.query(
          "UPDATE aurix_room_drafts SET status = 'superseded' WHERE id = $1 AND player_id = $2 AND status = 'pending'",
          [revisionOf, playerId]
        );
      }
      await client.query("COMMIT");
      const row = inserted.rows[0];
      return { ok: true as const, version: { ...row, roomCreatedAt: Number(row.roomCreatedAt), version: Number(row.version), createdAt: Number(row.createdAt) } };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  async listAurixDraftVersions(playerId: string, roomCode: string, roomCreatedAt: number) {
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) ||
        !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0) return [];
    const result = await this.pool.query(
      "SELECT id, draft_key AS \"draftKey\", version, player_id AS \"createdBy\", room_code AS \"roomCode\", room_created_at AS \"roomCreatedAt\", aurix_rank AS \"aurixRank\", kind, draft, task_plan AS plan, providers, repaired, github_pull_request_number AS \"githubPullRequestNumber\", github_pull_request_draft_id AS \"githubPullRequestDraftId\", status, (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS \"createdAt\" FROM aurix_room_drafts WHERE player_id = $1 AND room_code = $2 AND room_created_at = $3 ORDER BY created_at DESC, version DESC LIMIT 50",
      [playerId, roomCode, roomCreatedAt]
    );
    return result.rows.map(row => ({ ...row, roomCreatedAt: Number(row.roomCreatedAt), version: Number(row.version), createdAt: Number(row.createdAt) }));
  }

  async getAurixDraftVersion(playerId: string, draftId: string) {
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[0-9a-f-]{36}$/i.test(draftId)) return null;
    const result = await this.pool.query(
      "SELECT id, draft_key AS \"draftKey\", version, kind, draft, task_plan AS \"plan\", providers, repaired, github_pull_request_number AS \"githubPullRequestNumber\", github_pull_request_draft_id AS \"githubPullRequestDraftId\", aurix_rank AS \"aurixRank\", status, room_code AS \"roomCode\", room_created_at AS \"roomCreatedAt\" FROM aurix_room_drafts WHERE id = $1 AND player_id = $2",
      [draftId, playerId]
    );
    const row = result.rows[0];
    return row ? { ...row, version: Number(row.version), roomCreatedAt: Number(row.roomCreatedAt) } : null;
  }

  async listRecentAurixDraftVersions(playerId: string, limit = 50) {
    if (!/^[0-9a-f-]{36}$/i.test(playerId)) return [];
    const safeLimit = Number.isInteger(limit) ? Math.max(1, Math.min(100, limit)) : 50;
    const result = await this.pool.query(
      "SELECT id, draft_key AS \"draftKey\", version, player_id AS \"createdBy\", room_code AS \"roomCode\", room_created_at AS \"roomCreatedAt\", aurix_rank AS \"aurixRank\", kind, draft, task_plan AS plan, providers, repaired, github_pull_request_number AS \"githubPullRequestNumber\", github_pull_request_draft_id AS \"githubPullRequestDraftId\", status, (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS \"createdAt\" FROM aurix_room_drafts WHERE player_id = $1 ORDER BY created_at DESC, version DESC LIMIT $2",
      [playerId, safeLimit]
    );
    return result.rows.map(row => ({ ...row, roomCreatedAt: Number(row.roomCreatedAt), version: Number(row.version), createdAt: Number(row.createdAt) }));
  }

  async setAurixDraftPullRequest(
    playerId: string,
    roomCode: string,
    roomCreatedAt: number,
    draftId: string,
    pullRequestNumber: number,
    branchDraftId: string
  ): Promise<boolean> {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(playerId) || !uuidPattern.test(draftId) || !uuidPattern.test(branchDraftId) ||
        !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) || !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0 ||
        !Number.isInteger(pullRequestNumber) || pullRequestNumber < 1) return false;
    const result = await this.pool.query(
      "UPDATE aurix_room_drafts SET github_pull_request_number = $5, github_pull_request_draft_id = $6 WHERE id = $1 AND player_id = $2 AND room_code = $3 AND room_created_at = $4 AND kind = 'workspace_change' AND EXISTS (SELECT 1 FROM aurix_room_drafts linked WHERE linked.id = $6 AND linked.player_id = $2 AND linked.kind = 'workspace_change')",
      [draftId, playerId, roomCode, roomCreatedAt, pullRequestNumber, branchDraftId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async setAurixDraftVersionStatus(
    playerId: string,
    roomCode: string,
    roomCreatedAt: number,
    draftId: string,
    status: "approved" | "rejected",
    allowHost = false
  ): Promise<boolean> {
    if (!/^[0-9a-f-]{36}$/i.test(playerId) || !/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) ||
        !Number.isSafeInteger(roomCreatedAt) || roomCreatedAt <= 0 ||
        !/^[0-9a-f-]{36}$/i.test(draftId)) return false;
    const result = await this.pool.query(
      "UPDATE aurix_room_drafts SET status = $5 WHERE id = $1 AND room_code = $2 AND room_created_at = $3 AND status = 'pending' AND (player_id = $4 OR $6 = TRUE)",
      [draftId, roomCode, roomCreatedAt, playerId, status, allowHost]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export { normalizeUsername, normalizePassword };
