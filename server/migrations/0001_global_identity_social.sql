-- HACKATHON global multiplayer identity and social foundation.
-- PostgreSQL 13+. This migration defines durable storage; the current server
-- does not use it until a database adapter and authenticated socket middleware
-- are implemented and configured.

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(24) NOT NULL,
  display_name VARCHAR(24) NOT NULL DEFAULT 'Player',
  password_hash TEXT,
  auth_provider VARCHAR(32) NOT NULL DEFAULT 'local',
  provider_subject VARCHAR(255),
  xp BIGINT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  rank_points BIGINT NOT NULL DEFAULT 0 CHECK (rank_points >= 0),
  h_coins BIGINT NOT NULL DEFAULT 0 CHECK (h_coins >= 0),
  matches_played BIGINT NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
  wins BIGINT NOT NULL DEFAULT 0 CHECK (wins >= 0 AND wins <= matches_played),
  rank_tier VARCHAR(32) NOT NULL DEFAULT 'Bronze',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT players_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'),
  CONSTRAINT players_auth_identity CHECK (
    (auth_provider = 'local' AND password_hash IS NOT NULL AND provider_subject IS NULL)
    OR
    (auth_provider <> 'local' AND provider_subject IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS players_username_ci_unique ON players (LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS players_provider_subject_unique
  ON players (auth_provider, provider_subject)
  WHERE provider_subject IS NOT NULL;

-- Store only hashes of opaque, high-entropy session tokens. Never store raw tokens.
CREATE TABLE IF NOT EXISTS player_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_label VARCHAR(80),
  CONSTRAINT player_sessions_expiry CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS player_sessions_player_active_idx
  ON player_sessions (player_id, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status VARCHAR(12) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT friend_requests_not_self CHECK (sender_id <> receiver_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS friend_requests_one_pending_direction
  ON friend_requests (sender_id, receiver_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS friend_requests_inbox_idx
  ON friend_requests (receiver_id, created_at DESC) WHERE status = 'pending';

-- Canonical ordering prevents duplicate A-B and B-A friendship rows.
CREATE TABLE IF NOT EXISTS friendships (
  player_low_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  player_high_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_low_id, player_high_id),
  CONSTRAINT friendships_canonical_pair CHECK (player_low_id < player_high_id)
);
CREATE INDEX IF NOT EXISTS friendships_high_player_idx ON friendships (player_high_id);

CREATE TABLE IF NOT EXISTS player_blocks (
  blocker_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT player_blocks_not_self CHECK (blocker_id <> blocked_id)
);

CREATE TABLE IF NOT EXISTS parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_player_id UUID NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  status VARCHAR(12) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'queued', 'in_match', 'closed')),
  max_members SMALLINT NOT NULL DEFAULT 4 CHECK (max_members BETWEEN 2 AND 8),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS party_members (
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  role VARCHAR(8) NOT NULL DEFAULT 'member' CHECK (role IN ('host', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (party_id, player_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS party_member_one_open_party
  ON party_members (player_id);

CREATE TABLE IF NOT EXISTS game_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID REFERENCES parties(id) ON DELETE CASCADE,
  room_code VARCHAR(12),
  sender_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status VARCHAR(12) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'expired', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  responded_at TIMESTAMPTZ,
  CONSTRAINT game_invites_target CHECK (party_id IS NOT NULL OR room_code IS NOT NULL),
  CONSTRAINT game_invites_not_self CHECK (sender_id <> receiver_id),
  CONSTRAINT game_invites_expiry CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS game_invites_inbox_idx
  ON game_invites (receiver_id, expires_at) WHERE status = 'pending';

-- Durable, auditable currency ledger. event_id makes match/tournament settlement
-- idempotent when combined with player_id and reason.
CREATE TABLE IF NOT EXISTS hcoin_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  amount BIGINT NOT NULL CHECK (amount <> 0),
  reason VARCHAR(40) NOT NULL,
  event_id VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS hcoin_transactions_event_unique
  ON hcoin_transactions (player_id, reason, event_id)
  WHERE event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS hcoin_transactions_player_history_idx
  ON hcoin_transactions (player_id, created_at DESC);
