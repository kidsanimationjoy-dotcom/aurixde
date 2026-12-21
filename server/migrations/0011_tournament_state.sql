-- Durable tournament snapshots. The single-row snapshot keeps the manager's
-- participant/submission/result lifecycle consistent across server restarts.
CREATE TABLE IF NOT EXISTS tournament_state (
  singleton_id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (singleton_id = 1),
  state JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
