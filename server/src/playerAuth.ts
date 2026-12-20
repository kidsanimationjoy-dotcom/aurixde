import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Pool, type PoolClient } from "pg";

const scrypt = promisify(scryptCallback);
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
  const derived = await scrypt(password, salt, KEY_LENGTH, {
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
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length, {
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
        "INSERT INTO players (username, display_name, password_hash, auth_provider) VALUES ($1, $2, $3, 'local') RETURNING id, username, display_name AS \"displayName\"",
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
      "SELECT id, username, display_name AS \"displayName\", password_hash AS \"passwordHash\" FROM players WHERE LOWER(username) = LOWER($1) AND auth_provider = 'local'",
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
      "SELECT p.id, p.username, p.display_name AS \"displayName\" FROM player_sessions s JOIN players p ON p.id = s.player_id WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()",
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

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export { normalizeUsername, normalizePassword };
