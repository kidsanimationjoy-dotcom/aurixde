# HACKATHON tournament system

Tournaments are a game mode and creator competition system inside HACKATHON, not a separate app.

## Tournament types
- Battle Royale cups: solo, duo and squad brackets.
- Creator challenges: a prompt asks players to build a character feature, environment element, movement concept or other approved game content through the single AI chat.
- Team build challenges: teams collaborate in the same challenge room with shared submission ownership and attribution.
- Seasonal championships: points accumulate across scheduled events and leaderboards.

## Challenge setup
Every event defines:
- title, description and example goal;
- eligible modes, team size and entry requirements;
- start/end time and countdown;
- allowed AI tools/model capability budget;
- content/performance/safety constraints;
- scoring rubric and tie-break rules;
- reward schedule and appeal window.

## Submission lifecycle
1. Drafting: players use the unified AI chat and optional embedded code editor.
2. Validation: the isolated build pipeline checks schema, performance budgets, compatibility and prohibited content.
3. Freeze: at the deadline, the server closes edits and records an immutable submission version and content hash.
4. Testing: automated tests execute in isolated sandboxes, never in a live match server.
5. Judging: a transparent rubric scores requirement completion, functionality, originality and presentation.
6. Results: publish placements, score breakdowns and judge notes; allow a defined appeal/review window.
7. Production: selected winning work can be polished and included in the game only after creator consent, attribution and licensing are recorded.

## Fairness
- Equal time windows and standardized AI budgets for competitors in the same bracket.
- No paid model tier, Hackacoins purchase or cosmetic purchase grants a competitive scoring advantage.
- Submissions are version-locked at the deadline.
- Plagiarism, copied proprietary game assets and attempts to bypass sandbox rules are disqualified.
- Judge conflicts and tie-break rules are disclosed before the event.
- Rewards are fixed and disclosed; tournaments are skill/creation competitions, not wagering.

## Rewards and progression
Rewards may include Hackacoins, XP, rank points, profile titles, cosmetics and creator credits. Competitive reward ledgers are server-authoritative. Hackacoins purchases must use verified payment callbacks and must not create pay-to-win combat stats.

## AURIX evolution eligibility for website tournaments

Players evolve AURIX by spending earned Hackacoins. Each purchase advances AURIX one rank and unlocks the next tier of creator workflows. This is progression and feature unlocking; it does not magically change underlying model weights.

### AURIX creator evolution ladder

| Level | Rank | Unlocked capability |
|---|---|---|
| 1 | Spark | Understand a brief, brainstorm and outline a simple page. |
| 2 | Builder | Create a multi-section responsive website draft. |
| 3 | Developer | Build a multi-page site with working navigation and forms. |
| 4 | Architect | Plan and build a complete, tested website against a detailed brief. |
| 5 | Innovator | Handle complex briefs, iterate from feedback and prepare a production-quality handoff. |
| 6 | Heroic | Deliver excellent end-to-end solutions across different project types, meet demanding quality criteria and successfully revise work after expert feedback. |
| 7 | Elite Heroic | Consistently deliver several exceptionally complex projects, diagnose difficult build failures, improve quality from test results and explain important technical decisions. |
| 8 | Legendary | Demonstrate exceptional consistency, originality, accessibility, reliability and maintainability across a series of advanced projects. |
| 9 | Supreme Legendary | The highest AURIX creator rank. |

### Hackacoins evolution prices (revised economy proposal)
| Upgrade | Hackacoins |
|---|---:|
| Spark → Builder | 1,000 |
| Builder → Developer | 2,500 |
| Developer → Architect | 6,000 |
| Architect → Innovator | 15,000 |
| Innovator → Heroic | 35,000 |
| Heroic → Elite Heroic | 80,000 |
| Elite Heroic → Legendary | 180,000 |
| Legendary → Supreme Legendary | 400,000 |

### How evolution works
- Players spend Hackacoins to purchase the next AURIX evolution tier, one rank at a time.
- The server checks the authenticated player's balance, debits the exact price and records the transaction before confirming the upgrade.
- If the player cannot afford the upgrade, their balance and rank remain unchanged.
- Evolution unlocks additional creation workflows and tools as those features are implemented; it does not magically alter model weights or guarantee better answers.
- Tournament entry requirements are separate from the purchase process. Players buy evolution ranks; tournament divisions may still require the relevant rank.
- Hackacoins cannot directly buy tournament scores or victories.
- Hardware and model differences must be disclosed and handled with fair brackets or standardized build resources.

### Tournament eligibility
- The advanced Global Website Innovation Championship requires at least **Level 4 — Architect**.
- Higher-level divisions may be introduced for Heroic, Elite Heroic, Legendary and Supreme Legendary creators, with tougher briefs and judging rubrics published before registration.
- Supreme Legendary is the highest prestige rank; it is not required for ordinary participation.
- Players below Architect can enter practice challenges and events designed for their current rank, so the wider game remains accessible.
- Organizers cannot change a tournament's published minimum rank after registration opens.

## Hackacoins match and tournament reward schedule

The server reward calculator uses these Spark-rank base rewards. Completed matches only earn match rewards; an incomplete match earns zero.

| Mode | Win | Loss |
|---|---:|---:|
| 1v1 | 30 | 12 |
| 2v2 | 40 | 16 |
| 4v4 | 50 | 20 |
| Team Duel | 60 | 25 |
| Solo Match | 50 | 20 |

Battle Royale rewards are based on final placement: 1st 150; 2nd 100; 3rd 80; 4th–5th 60; 6th–10th 40; other completed placements 20. Invalid placements and unfinished matches earn zero.

Tournament base rewards: champion 1,000; runner-up 600; third 400; top 8 200; qualified 75; other completed participants 30. Tournament administrators publish a fixed reward budget and individual results must stay within it.

The reward calculator supports AURIX rank multipliers: Spark 1.00×, Builder 1.05×, Developer 1.10×, Architect 1.15×, Innovator 1.20×, Heroic 1.25×, Elite Heroic 1.30×, Legendary 1.35×, Supreme Legendary 1.40×. Rewards are rounded down to whole Hackacoins. The current live room-finish path uses the Spark multiplier because player AURIX evolution is not yet connected to stable identity. Tournament publishing currently pays its server-published event amounts without applying the rank multiplier. These are modest progression bonuses, not combat-stat advantages.

The reward engine and idempotent ledger-credit method are implemented and unit-tested. The current live room-finish path maps its existing solo/duo/squad room variants to Battle Royale placement rewards at Spark multiplier. The 1v1, 2v2, 4v4 and Team Duel calculators are ready, but those distinct room types are not yet exposed by the current room-creation protocol. Tournament results continue to use the event's server-published reward amounts within its declared budget; duplicate ledger credits are rejected in-process.

## Global Website Innovation Championship

This is a flagship creator-tournament format. It is a website-building competition inside HACKATHON, using the single AURIX chat.

### Challenge brief
- Organizers publish a real-world problem statement, intended audience, required outcomes, constraints, judging rubric, submission deadline and permitted tools.
- Players or registered teams use AURIX to plan, design, build and test a website that addresses the problem.
- Each competitor receives the same brief, time window and declared AI/tool budget.
- AURIX helps with the project, but each participant remains responsible for reviewing and submitting their work.
- Entries include a runnable website project, a live preview or reproducible build, a short explanation of the solution, and a declaration of original work and third-party assets.

### Review and winner selection
- Automated checks run in an isolated build environment: build success, broken links, accessibility basics, responsive layouts, security checks, performance budgets and required-feature tests.
- Qualified human judges review usefulness, originality, usability, reliability, accessibility and presentation against the published rubric.
- Scores, judge notes, conflicts of interest and the appeal window are recorded. Automated checks support judging; they do not secretly decide the winner.
- The result is a provisional winner until identity, rights, security and technical checks are complete.

### Winner-to-world production pathway
1. **Selection:** publish the winner and score breakdown after the appeal window.
2. **Rights and consent:** confirm the creator's permission, ownership/licences for all code, content, fonts, images and dependencies, and agree in writing on attribution and any production partnership. Winning does not silently transfer ownership.
3. **Production hardening:** a review team fixes issues with the creator, adds monitoring, backups, privacy disclosures, accessibility checks, security review and operational documentation.
4. **Staging:** test the production candidate with realistic traffic and a rollback plan; never expose secrets or untrusted builds.
5. **Launch approval:** obtain creator approval and a named release owner's sign-off.
6. **Global publication:** deploy the approved website to a public domain or hosting platform, with a public project page crediting the creator and linking to the live result.
7. **Ongoing support:** define who maintains it, pays hosting costs, handles user data and security reports, and approves future changes.

A tournament win is a path into production, not a promise that an unreviewed submission is immediately deployed. If an entry cannot pass review or the creator does not consent, the team works with the next eligible finalist or announces that no entry is ready.

### Implementation boundary
The current `TournamentManager` supports creator events, joining, frozen JSON submissions, judging status and publishing results. It does **not** yet build websites, execute submissions in an isolated build service, host previews, score automated quality checks, manage creator rights, or deploy winners. The AURIX evolution foundation now supports one-rank-at-a-time Hackacoins purchases through a server-side debit callback, with a debit ledger entry and tests. It remains in-memory and is not yet wired to authenticated player identity, persistent storage or a live purchase route. Rank-based tournament division helpers exist but are not yet enforced by the live tournament join route.
