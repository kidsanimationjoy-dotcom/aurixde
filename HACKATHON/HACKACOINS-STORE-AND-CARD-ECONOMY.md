# HACKATHON Hackacoins store and card economy

Hackacoins are the game's general progression currency, not an AURIX-only fee. Players can save them for AURIX evolution or spend them on useful cards that unlock identity options, creative capacity and personal-world capacity.

## Economy rules

- The same earned Hackacoins balance is used for evolution and store purchases.
- Every item shows its price and exact benefit before purchase.
- Consumable cards are added to player inventory; permanent unlock cards remain owned.
- A purchase is confirmed only after the server validates the balance and records the debit transactionally.
- No card may secretly change competitive match stats, damage, health, movement, matchmaking priority or tournament judging.
- Do not sell random loot boxes, paid competitive advantages or cards with undisclosed effects.
- The client must never grant a card or subtract currency locally; the authenticated server is authoritative.
- Players can continue earning and evolving without purchasing currency with real money.

## Card catalogue

Prices below are the initial design prices. Only cards marked **Available** are purchasable in the current build. Other cards are visible as planned items and must remain disabled until their benefit is fully implemented and tested.

| Card | Price | Benefit | Status |
|---|---:|---|---|
| Name Card | 5,000 | One public display-name change; login username and progress remain unchanged. | Available |
| Profile Frame Card | 3,000 | Permanently unlock one additional profile-frame cosmetic. | Coming soon |
| Banner Card | 4,000 | Permanently unlock one additional profile-banner cosmetic. | Coming soon |
| AURIX Memory Card | 8,000 | Add one persistent project-memory slot for AURIX. | Coming soon |
| Creator Blueprint Card | 6,000 | Add one reusable saved creator-blueprint slot. | Coming soon |
| World Slot Card | 10,000 | Add one personal saved-world slot. | Coming soon |

## Store API

- `GET /store/cards` requires an authenticated player and returns the catalogue, prices, benefits and availability.
- `POST /profile/name-card/purchase` purchases one Name Card for 5,000 Hackacoins.
- `POST /profile/name` consumes one owned Name Card to change the public display name.
- Coming-soon cards must not be purchasable until their inventory, entitlement, persistence and UI flows are implemented.

## Player experience

The store should have categories for Identity, Customization, AURIX & Creation, and Worlds. Each card should show its name, price, benefit, owned count (when inventory is implemented), and whether it is available. If the balance is too low, show the shortfall without changing the player's balance or inventory.

## Implementation boundary

The server catalogue and authenticated read endpoint are implemented. The Name Card is purchasable and usable through its dedicated authenticated endpoints. The other entries are catalogue previews only: their inventory and unlock effects are not yet implemented, so the client must display them as Coming Soon and must not offer a purchase action.
