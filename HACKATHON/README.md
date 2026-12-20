# HACKATHON

HACKATHON is an original mobile battle-royale game with one unified, in-game AI coding chat. It takes inspiration from the broad battle-royale format of games such as Free Fire without copying protected characters, maps, assets or branding.

## Core experience
- Battle royale: solo, duo and squad matches, large maps, loot, a shrinking safe zone and last-player/team-standing victory.
- One AI chat: players type what they want to create or code. The same conversation can generate and revise fighters, abilities, equipment props, environments, arena elements and game logic.
- Collapsible chat: the AI panel can be minimized to a floating edge tab during gameplay and reopened without leaving the match. AI work runs asynchronously.
- Evolving: the player asks their AI to improve approved capabilities or creative features. This is called Evolving, never upgrading.
- Repairing: AI-assisted repair runs in the background while the player continues moving and playing.
- Tournaments: timed creation challenges, individual/team entries, frozen submissions, judging, rankings, creator credits and a reviewed publishing pipeline.
- Progression: XP, ranks, tournament history and H-Coins. Purchases must not grant unfair competitive power.

## Evolving and Repairing rules
- Neither operation pauses, freezes or exits the match.
- The client shows task status and progress in the unified AI chat.
- The authoritative server controls cooldowns, duration, health and approved effects.
- Evolving outputs are staged and validated; gameplay-affecting changes apply only at safe server-approved checkpoints. Tournament and ranked rules use standardized capability budgets.
- Repairing restores health through a server-controlled effect, with limits and cooldowns. Players remain able to move and play during the task.
- Player-generated code is never executed directly in a live match server.

## Tournament flow
1. Publish a challenge brief, rules, scoring rubric and deadline.
2. Players create a solution using the one AI chat.
3. Submission is frozen at the deadline and assigned a version/hash.
4. Automated tests check functionality, compatibility and rule compliance.
5. Human/transparent rubric judging evaluates originality, usefulness and execution.
6. Results publish with score breakdowns, creator credit and appeal/review path.
7. Winners' creations enter a permission-based review and publishing pipeline.

## Current status
This repository began as AURIXDE and is being converted to HACKATHON. The Android native lobby and Socket.IO room server are foundations only. A full 3D battle royale, AI provider integration, live chat overlay, tournament service, persistence, authentication and production deployment are not yet complete.

## Architecture
- Android client: Kotlin; 3D runtime selection/integration is a separate engineering milestone.
- Realtime service: Node.js + TypeScript + Socket.IO in server/.
- Match authority: server owns room membership, readiness, health, cooldowns, timer and results.
- Generated content: constrained declarative specs and isolated preview sandboxes.
- AI: server-side provider adapters; provider keys never ship in the APK.
- Scale: regional matchmaking and room-sharded match servers. One million global concurrent users is a future load-tested target, not a current guarantee.

## Local server
    cd server
    npm install
    npm run dev

The current service is a prototype, not production-hardened. Add authentication, durable persistence, anti-cheat, spatial simulation, reconnect/resume, abuse controls, observability and load tests before public launch.
