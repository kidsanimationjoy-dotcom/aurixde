-- Persistent inventory for tournament entry cards.
CREATE TABLE IF NOT EXISTS player_store_card_inventory (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  card_id VARCHAR(64) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, card_id)
);

-- A player can consume at most one entry card for a given tournament.
-- The unique key makes reconnects and retried join messages idempotent.
CREATE TABLE IF NOT EXISTS player_tournament_card_redemptions (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  tournament_id VARCHAR(128) NOT NULL,
  card_id VARCHAR(64) NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, tournament_id)
);
CREATE INDEX IF NOT EXISTS player_tournament_card_redemptions_history_idx
  ON player_tournament_card_redemptions (player_id, redeemed_at DESC);
