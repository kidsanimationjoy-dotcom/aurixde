# Generated content and match integrity

1. Player prompts produce structured fighter/arena specifications, not executable server code.
2. A future AI gateway must call official provider APIs from the backend. Never embed provider secrets in the Android client.
3. The game client is untrusted. The server owns health, damage, cooldowns, match time, room membership, results and currency.
4. Freeze fighter and arena specifications when the match starts. Changes during a match are limited to approved ability activations.
5. Repair is a bounded ability with a cooldown and health cap. It cannot rewrite damage, cooldowns or match rules.
6. Validate and moderate names, descriptions, generated images and imported assets before publishing.
7. Competitive tournaments use standardized model budgets and approved capability sets so paid model access does not create a combat advantage.
8. Hackacoins are a server-side ledger. Paid purchases may unlock cosmetics or creation capacity, never stronger competitive stats.
9. Keep tournament rules, judging criteria, creator attribution, consent and licensing clear before publishing winning creations.
