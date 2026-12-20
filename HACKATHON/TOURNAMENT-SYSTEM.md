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
- No paid model tier, H-Coins purchase or cosmetic purchase grants a competitive scoring advantage.
- Submissions are version-locked at the deadline.
- Plagiarism, copied proprietary game assets and attempts to bypass sandbox rules are disqualified.
- Judge conflicts and tie-break rules are disclosed before the event.
- Rewards are fixed and disclosed; tournaments are skill/creation competitions, not wagering.

## Rewards and progression
Rewards may include H-Coins, XP, rank points, profile titles, cosmetics and creator credits. Competitive reward ledgers are server-authoritative. H-Coins purchases must use verified payment callbacks and must not create pay-to-win combat stats.
