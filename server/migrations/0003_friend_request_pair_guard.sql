-- Keep the oldest pending request when legacy reciprocal duplicates exist.
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id)
           ORDER BY created_at ASC, id ASC
         ) AS pair_position
  FROM friend_requests
  WHERE status = 'pending'
)
UPDATE friend_requests
SET status = 'cancelled', updated_at = NOW()
WHERE id IN (SELECT id FROM ranked WHERE pair_position > 1);

-- Prevent simultaneous reciprocal pending requests for the same pair.
CREATE UNIQUE INDEX IF NOT EXISTS friend_requests_pending_pair_unique
  ON friend_requests (LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id))
  WHERE status = 'pending';
