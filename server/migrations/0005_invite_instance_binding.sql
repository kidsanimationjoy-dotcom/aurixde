-- Bind a persisted room invitation to the exact in-memory room-owning server process.
ALTER TABLE game_invites ADD COLUMN IF NOT EXISTS server_instance_id VARCHAR(100);
