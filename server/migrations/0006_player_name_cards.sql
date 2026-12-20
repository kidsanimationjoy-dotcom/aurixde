-- Every account starts with one free display-name change card.
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS name_cards_remaining INTEGER NOT NULL DEFAULT 1
  CHECK (name_cards_remaining >= 0);
