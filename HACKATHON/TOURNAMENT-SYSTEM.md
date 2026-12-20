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
The current `TournamentManager` supports creator events, joining, frozen JSON submissions, judging status and publishing results. It does **not** yet build websites, execute submissions in an isolated build service, host previews, score automated quality checks, manage creator rights, or deploy winners. Those require separate, testable production services and secure authorization.
