# HACKATHON Hackacoins store

The HACKATHON store is intentionally small: it contains only six cards in two categories.

## Identity cards

| Card | Price | Benefit | Availability |
|---|---:|---|---|
| Name Card | 500 | Change your public display name without changing login or progress. Every new player receives one free Name Card. | Available |
| Name Style Card | 200 | Unlock one additional approved display-name style. | Coming Soon |
| Profile Title Card | 250 | Unlock one title for the player profile. | Coming Soon |

## Tournament cards

| Card | Price | Benefit | Availability |
|---|---:|---|---|
| Tournament Entry Card | 500 | One entry into an eligible tournament that accepts this card. | Coming Soon |
| Open Cup Entry Card | 300 | One eligible Open Cup entry. | Coming Soon |
| Duo Cup Entry Card | 400 | One eligible Duo Cup entry with a teammate. | Coming Soon |

## Store rules

- Only the Name Card is currently purchasable through the implemented purchase flow.
- All new players receive one free Name Card. Additional Name Cards cost 500 Hackacoins.
- The other five cards remain Coming Soon until inventory, purchase, redemption, eligibility checks and their actual benefits are implemented and tested.
- Tournament entry cards are entry passes, not qualification bypasses. Competitive rank and event eligibility rules still apply.
- The server is authoritative for balances, ownership and redemption.
- Cards do not evolve AURIX, grant AURIX rank or provide hidden competitive advantages.
- No real-money purchase is required to use the in-game currency.

## Current API

- `GET /store/cards` — authenticated six-card catalogue.
- `POST /profile/name-card/purchase` — authenticated purchase of an additional Name Card for 500 Hackacoins.
- `POST /profile/name` — uses an owned Name Card to change the public display name.

Tournament-card redemption and Name Style/Profile Title benefits are not yet live.


## Tournament card purchase and entry redemption

The store now offers the three tournament entry cards for purchase with Hackacoins:

| Card | Price | Event requirement |
|---|---:|---|
| Tournament Entry Card | 500 | Any event that explicitly requires this card |
| Open Cup Entry Card | 300 | An event configured as an Open Cup |
| Duo Cup Entry Card | 400 | A Duo Cup configured for the battle-royale tournament format |

Authenticated players can view their inventory at `GET /store/inventory` and buy an available tournament card with `POST /store/cards/purchase`, passing `cardId` and a UUID `requestId`. Repeating the same request ID does not charge the player twice.

Tournament administrators can set `entryCardId` when creating an event. Open Cup and Duo Cup cards must match the event's `cupType`; Duo Cup events must use the battle-royale format. The socket `tournament:join` flow checks the authenticated player's persistent inventory and consumes one card only after the event accepts the entry. A player cannot use a card to bypass the event's open/closed status, capacity, or other tournament rules. Reconnect/retry redemptions are idempotent per player and tournament.

Inventory and redemption records are stored in PostgreSQL by migration `0007_tournament_card_inventory.sql`. The tournament definitions and participant list are still held by the current in-memory `TournamentManager`; persistent tournament scheduling and recovery remain future work. Name Style Card and Profile Title Card remain Coming Soon.
