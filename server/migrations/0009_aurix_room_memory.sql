-- Durable, private AURIX room memory. Entries belong to an authenticated player
-- and one specific room instance; room codes may be reused later.
CREATE TABLE IF NOT EXISTS aurix_room_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  room_code VARCHAR(6) NOT NULL CHECK (room_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  room_created_at BIGINT NOT NULL CHECK (room_created_at > 0),
  category VARCHAR(16) NOT NULL CHECK (category IN ('decision', 'requirement', 'progress', 'todo', 'reference')),
  content VARCHAR(2000) NOT NULL CHECK (length(btrim(content)) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS aurix_room_memory_lookup_idx
  ON aurix_room_memory (player_id, room_code, room_created_at, created_at DESC);
