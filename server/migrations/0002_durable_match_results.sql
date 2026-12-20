-- Durable match results and progression settlement.
CREATE TABLE IF NOT EXISTS player_match_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  match_id VARCHAR(128) NOT NULL,
  placement INTEGER NOT NULL CHECK (placement >= 1),
  won BOOLEAN NOT NULL DEFAULT FALSE,
  xp_awarded BIGINT NOT NULL CHECK (xp_awarded >= 0),
  rank_points_awarded BIGINT NOT NULL CHECK (rank_points_awarded >= 0),
  hcoins_awarded BIGINT NOT NULL CHECK (hcoins_awarded >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, match_id)
);
CREATE INDEX IF NOT EXISTS player_match_results_history_idx
  ON player_match_results (player_id, created_at DESC);
