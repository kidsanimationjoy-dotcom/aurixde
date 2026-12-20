# HACKATHON Hackacoins store

The HACKATHON store is intentionally small: it contains only six cards in two categories.

## Identity cards

| Card | Price | Benefit | Availability |
|---|---:|---|---|
| Name Card | 5,000 | Change your public display name without changing login or progress. Every new player receives one free Name Card. | Available |
| Name Style Card | 2,200 | Unlock one additional approved display-name style. | Coming Soon |
| Profile Title Card | 2,600 | Unlock one title for the player profile. | Coming Soon |

## Tournament cards

| Card | Price | Benefit | Availability |
|---|---:|---|---|
| Tournament Entry Card | 5,000 | One entry into an eligible tournament that accepts this card. | Coming Soon |
| Open Cup Entry Card | 3,500 | One eligible Open Cup entry. | Coming Soon |
| Duo Cup Entry Card | 4,500 | One eligible Duo Cup entry with a teammate. | Coming Soon |

## Store rules

- Only the Name Card is currently purchasable through the implemented purchase flow.
- All new players receive one free Name Card. Additional Name Cards cost 5,000 Hackacoins.
- The other five cards remain Coming Soon until inventory, purchase, redemption, eligibility checks and their actual benefits are implemented and tested.
- Tournament entry cards are entry passes, not qualification bypasses. Competitive rank and event eligibility rules still apply.
- The server is authoritative for balances, ownership and redemption.
- Cards do not evolve AURIX, grant AURIX rank or provide hidden competitive advantages.
- No real-money purchase is required to use the in-game currency.

## Current API

- `GET /store/cards` — authenticated six-card catalogue.
- `POST /profile/name-card/purchase` — authenticated purchase of an additional Name Card for 5,000 Hackacoins.
- `POST /profile/name` — uses an owned Name Card to change the public display name.

Tournament-card redemption and Name Style/Profile Title benefits are not yet live.
