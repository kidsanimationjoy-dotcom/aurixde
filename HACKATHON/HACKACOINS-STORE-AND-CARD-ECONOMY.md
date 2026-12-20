# HACKATHON Hackacoins store and card economy

Hackacoins are the game's shared earned currency. Players can spend them on cards, room experiences, tournament access, customisation and useful player tools. Cards are separate from AURIX progression: **no store card evolves AURIX, grants AURIX rank, or substitutes for the separate AURIX evolution system.**

## Core rules

- The catalogue contains at least 100 distinct card designs across ten categories.
- Every card displays its cost, exact benefit, availability and any required player rank.
- The server is authoritative for balance, card ownership, eligibility and redemption.
- No card grants a hidden competitive stat advantage or bypasses fair matchmaking.
- Cards do not evolve AURIX. AURIX evolution remains its own progression path.
- No random loot boxes or undisclosed card effects.
- Players earn Hackacoins through play; real-money purchases are not required.

## Main card groups

1. Gameplay utility: replay storage, practice challenges, match summaries, saved controls and personal HUD presets.
2. Room creation: Game Room Vibe Card and supporting room-configuration cards. These unlock supported Vibe Coding capabilities inside a single HACKATHON room session; they do not unlock separate games or alter the entire HACKATHON game.
3. Tournament entry: tournament entry cards and event-specific entry cards.
4. Identity and customisation: profile frames, banners, titles, name styling, outfits, emotes and profile effects.
5. Creation: blueprints, scene layouts, character/map draft slots and creator templates.
6. Worlds: saved-world slots, world themes, props, publishing and backups.
7. Social: clubs, friend capacity, group events and team presets.
8. Convenience: accessibility, audio, camera, history and settings presets.
9. Events: seasonal and community event entry cards.

## Game Room Vibe Coding

The **Game Room Vibe Card** is the main entitlement for Vibe Coding a custom room inside HACKATHON. It is not a separate football, racing or other standalone game card, and it does not create or modify the entire HACKATHON game.

The intended flow is:
1. A player meets the room-creation eligibility rules and owns the required Game Room Vibe Card.
2. The player creates a HACKATHON room and uses the single AURIX chat to describe the experience they want in that room.
3. AURIX translates the request into supported, validated room settings such as environment theme, objectives, session rules and available activities.
4. Friends join and play that custom experience within the room.
5. The custom configuration applies only to that room session. It does not become a separate game title or change other rooms or the main game.

Sports-style, racing-style, puzzle, social and obstacle-course ideas are examples of experiences that may be configured inside a room when the relevant safe systems are implemented. They are not individual mode cards. Supporting room cards may expand settings, themes or session options, but must have distinct, implemented benefits.

No competitive player-rank threshold is hard-coded by this catalogue. Any rank requirement must use the separate competitive player-rank system and be explicitly defined there; AURIX progression ranks must never be treated as player ranks. A card is only an entitlement: every supported room feature must be implemented, validated and available before its card becomes purchasable. Room owners cannot upload unsafe or unreviewed executable content.

## Tournament entry

Players must own and redeem a valid Tournament Entry Card (or an event-specific entry card) to enter tournaments that require it. The event page must show:
- exact card required and price,
- rank/qualification requirements,
- tournament format and start time,
- whether the card is consumed on entry,
- refund handling if the event is cancelled.

The card is an entry pass, not a qualification bypass. Rank, eligibility and tournament rules still apply.

## Initial prices and availability

The catalogue has 100+ distinct entries. The currently implemented purchase path is only the Name Card (5,000 Hackacoins). All other cards remain **Coming Soon** until their server-side inventory, purchase/redemption, eligibility checks, user interface and actual benefit are implemented and tested. In particular, tournament entry and alternate game-mode cards must not be sold before those flows exist.

## Current API

- `GET /store/cards` — authenticated catalogue read.
- `POST /profile/name-card/purchase` — authenticated Name Card purchase for 5,000 Hackacoins.
- `POST /profile/name` — consumes an owned Name Card to change public display name.

## Implementation boundary

The 100+ card catalogue is defined for product planning and discovery. The Name Card remains the only purchasable card in the current backend. Generic card inventory, generic checkout, room-creation entitlements and room Vibe Coding systems and tournament entry redemption are future implementation work; the UI must not imply they are live.
