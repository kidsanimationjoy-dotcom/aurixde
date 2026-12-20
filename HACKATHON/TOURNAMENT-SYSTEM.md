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

## AURIX evolution eligibility for website tournaments

Players qualify their AURIX through demonstrated creator skills. The rank ladder is a progression of unlocked workflows and verified achievements—not a purchase of intelligence or a claim that a small model has become a larger one.

### AURIX creator evolution ladder

| Level | Rank | Unlocked capability and qualification |
|---|---|---|
| 1 | Spark | Understand a brief, brainstorm and outline a simple page. Earned by completing AURIX onboarding. |
| 2 | Builder | Create a multi-section responsive website draft. Earned through a guided landing-page project. |
| 3 | Developer | Build a multi-page site with working navigation and forms. Earned by passing a practical build challenge. |
| 4 | Architect | Plan and build a complete, tested website against a detailed brief. Requires a capstone covering responsive design, accessibility, validation, security basics and reliable build output. |
| 5 | Innovator | Handle complex briefs, iterate from feedback and prepare a production-quality handoff. Requires an advanced capstone and reviewed portfolio. |
| 6 | Heroic | Deliver excellent end-to-end solutions across different project types, meet demanding quality criteria and successfully revise work after expert feedback. Requires a higher-difficulty portfolio review. |
| 7 | Elite Heroic | Consistently deliver several exceptionally complex projects, diagnose difficult build failures, improve quality from test results and explain important technical decisions. Requires multiple independently verified advanced project challenges. |
| 8 | Legendary | Demonstrate exceptional consistency, originality, accessibility, reliability and maintainability across a series of advanced projects. Requires a Legendary trial and verified portfolio. |
| 9 | Supreme Legendary | The highest AURIX creator rank. Reserved for sustained exceptional work across multiple advanced challenges, outstanding quality and a final Supreme trial reviewed against a published rubric. |

### How evolution works
- AURIX gains rank only after the player completes the required practical challenges and the server records verified passing results.
- Each rank unlocks progressively more advanced project workflows, planning depth, validation tools and project-management assistance as those features are actually implemented.
- Higher rank does not secretly change the underlying model weights or guarantee better answers. Model/runtime upgrades are separate, measured engineering changes.
- H-Coins cannot buy a rank, skip a challenge, change a result or improve a tournament score.
- Players can practise, receive clear feedback and retake challenges. A failed attempt never permanently blocks progression.
- Rank qualification is server-verified from authenticated player identity and challenge records. The client cannot submit its own rank as proof.
- Hardware and model differences must be disclosed and handled with fair brackets or standardized build resources.

### Tournament eligibility
- The advanced Global Website Innovation Championship requires at least **Level 4 — Architect**.
- Higher-level divisions may be introduced for Heroic, Elite Heroic, Legendary and Supreme Legendary creators, with tougher briefs and judging rubrics published before registration.
- Supreme Legendary is the highest prestige rank; it is not required for ordinary participation.
- Players below Architect can enter practice challenges and events designed for their current rank, so the wider game remains accessible.
- Organizers cannot change a tournament's published minimum rank after registration opens.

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
The current `TournamentManager` supports creator events, joining, frozen JSON submissions, judging status and publishing results. It does **not** yet build websites, execute submissions in an isolated build service, host previews, score automated quality checks, manage creator rights, or deploy winners. The AURIX rank ladder now has an initial server-side code foundation in `server/src/aurixEvolution.ts`, with challenge definitions, verified-assessment recording, rank calculation and division eligibility helpers plus tests. This first version is in-memory only and is not yet wired to authenticated player identity, persistent storage, an automated website assessment pipeline or the live tournament join route. The assessment-recording method must remain server-only until a trusted evaluator and authorization layer are connected. Production still requires durable records, trusted assessment, and live tournament enforcement.
