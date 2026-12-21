-- Immutable, owner-scoped AURIX creation versions for each room instance.
CREATE TABLE IF NOT EXISTS aurix_room_drafts (
  id UUID PRIMARY KEY,
  draft_key UUID NOT NULL,
  version INTEGER NOT NULL CHECK (version BETWEEN 1 AND 100),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  room_code VARCHAR(6) NOT NULL CHECK (room_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  room_created_at BIGINT NOT NULL CHECK (room_created_at > 0),
  aurix_rank VARCHAR(32) NOT NULL,
  kind VARCHAR(32) NOT NULL,
  draft JSONB NOT NULL,
  task_plan JSONB,
  providers JSONB NOT NULL DEFAULT '[]'::jsonb,
  repaired BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'superseded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (draft_key, version)
);
CREATE INDEX IF NOT EXISTS aurix_room_drafts_history_idx
  ON aurix_room_drafts (player_id, room_code, room_created_at, created_at DESC);
CREATE INDEX IF NOT EXISTS aurix_room_drafts_key_idx
  ON aurix_room_drafts (draft_key, version DESC);
