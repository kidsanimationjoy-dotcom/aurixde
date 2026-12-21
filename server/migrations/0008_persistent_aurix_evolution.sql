-- Durable AURIX account evolution. Rank is server-owned and tied to the player's account.
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS aurix_level SMALLINT NOT NULL DEFAULT 1
    CHECK (aurix_level BETWEEN 1 AND 9),
  ADD COLUMN IF NOT EXISTS aurix_total_coins_spent BIGINT NOT NULL DEFAULT 0
    CHECK (aurix_total_coins_spent >= 0);

CREATE INDEX IF NOT EXISTS players_aurix_level_idx ON players (aurix_level DESC);
