-- Daily mission progress is account-backed and UTC-day scoped.
CREATE TABLE IF NOT EXISTS player_daily_missions (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mission_day DATE NOT NULL,
  mission_id VARCHAR(48) NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, mission_day, mission_id)
);
CREATE INDEX IF NOT EXISTS player_daily_missions_day_idx ON player_daily_missions (mission_day, mission_id);

-- Prevent duplicate match settlement/reconnect events from increasing daily progress twice.
CREATE TABLE IF NOT EXISTS player_mission_match_events (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  match_id VARCHAR(128) NOT NULL,
  mission_day DATE NOT NULL,
  placement INTEGER NOT NULL CHECK (placement > 0),
  won BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, match_id)
);
