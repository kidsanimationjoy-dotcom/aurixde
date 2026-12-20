-- Persist the source region endpoint with each room invitation so friends
-- can reconnect to the correct regional room server before joining.
ALTER TABLE game_invites ADD COLUMN IF NOT EXISTS server_region VARCHAR(48);
ALTER TABLE game_invites ADD COLUMN IF NOT EXISTS server_url TEXT;
