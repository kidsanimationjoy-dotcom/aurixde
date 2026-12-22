-- Keep AURIX GitHub workspace pull-request links across server restarts and draft restores.
ALTER TABLE aurix_room_drafts
  ADD COLUMN IF NOT EXISTS github_pull_request_number INTEGER,
  ADD COLUMN IF NOT EXISTS github_pull_request_draft_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'aurix_room_drafts_github_pr_number_positive'
      AND conrelid = 'aurix_room_drafts'::regclass
  ) THEN
    ALTER TABLE aurix_room_drafts
      ADD CONSTRAINT aurix_room_drafts_github_pr_number_positive
      CHECK (github_pull_request_number IS NULL OR github_pull_request_number > 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS aurix_room_drafts_github_pr_idx
  ON aurix_room_drafts (player_id, github_pull_request_number)
  WHERE github_pull_request_number IS NOT NULL;
