# AURIX rank power and creation boundaries

These are AURIX's nine AI evolution ranks, not the player's competitive rank. Evolution is purchased with Hackacoins. Rank unlocks apply only to AURIX-assisted creation inside the active HACKATHON game room; they do not grant ownership of the entire game or alter other rooms.

| AURIX rank | Unlocks |
|---|---|
| Spark | Create an original character from the start, with up to 3 cosmetic traits; basic peaceful room/environment concepts |
| Builder | Spark abilities plus up to 5 character cosmetic traits and more detailed appearance choices |
| Developer | Builder abilities plus up to 7 character cosmetic traits, UI components and non-combat interactions |
| Architect | Developer abilities plus structured graphics profiles and code previews up to 2,000 characters |
| Innovator | Architect abilities plus multi-step room-build planning and code previews up to 4,000 characters |
| Heroic | Innovator abilities plus more complex room plans and code previews up to 6,000 characters |
| Elite Heroic | Heroic abilities plus reusable room-template proposals and code previews up to 8,000 characters |
| Legendary | Elite Heroic abilities, with more advanced room-template planning and refinement |
| Supreme Legendary | Full supported room-creation proposal set, maximum 8,000-character code previews and advanced refinement |

## Restrictions at every rank

No rank can:
- Execute generated code, scripts or shaders in the live game or server.
- Change global game rules, other players' rooms, account balances, ranks, purchases or tournament results.
- Create or assist real-world weapons, violence, attacks, evasion or harmful instructions.
- Bypass authentication, moderation, privacy, payment, anti-cheat or server-authoritative validation.
- Import arbitrary files, run shell commands, access player devices or expose secrets.
- Copy protected characters, maps, logos, sounds, textures or other proprietary game assets.

All generated changes remain proposals. They require schema validation, content moderation, performance/licence checks where relevant, and explicit room-owner approval before application. A higher rank increases creative scope; it never removes safety or security gates.

## Implementation status

- [x] Rank policy definitions and unit tests exist in `server/src/aurixRankPolicy.ts`.
- [x] Policy helper checks creation kind and rank-specific code-preview length.
- [ ] Wire the policy into authenticated `ai:chat` and creation-draft endpoints using the player's persisted AURIX evolution rank.
- [ ] Persist evolution rank and room-scoped approved drafts across reconnects/servers.
- [ ] Add approval, revision, rollback and sandboxed execution infrastructure (generated code must remain non-executable until a separately audited sandbox exists).

**Important:** the policy module is implemented and tested as a standalone permission layer. Until the pending integration steps are complete, the live chat must not be described as enforcing every rank restriction.


## Character creation limits

Spark can create an original character immediately, limited to three cosmetic traits in a draft. Builder allows five, Developer seven, Architect nine, Innovator ten, Heroic eleven, Elite Heroic twelve, Legendary fourteen and Supreme Legendary sixteen. These are proposal limits; the client and server still need to connect the count to the live creation workflow before they are enforced in-game.
