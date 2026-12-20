# Unified AI chat and safe generation contract

HACKATHON has exactly one player-facing AI chat. Do not create separate Fighter Studio, Map Studio or Ability Studio products. Players describe any supported creation in natural language. The same chat can expose an optional professional code editor, file explorer and isolated preview when code-level work is requested.

## In-match chat
- The chat is an overlay over gameplay, not a separate screen.
- It can be collapsed to a floating edge tab and reopened without leaving the match.
- Text/voice prompts and generation jobs run asynchronously.
- Closing or collapsing the panel does not cancel a job.
- Task progress, completion and validation messages return to the same conversation.

## Evolving
The product term is **Evolving**, never "upgrading". A player can ask the AI to improve an approved character feature, ability presentation, movement profile or creative asset. The AI prepares a candidate while the player continues playing. It must be validated and applied only at server-approved checkpoints. Ranked/tournament modes use fixed capability budgets and cannot gain an unbalanced mid-match advantage.

## Repairing
Repairing is a background AI task. It may restore a limited amount of health or repair an approved cosmetic/character component. The player remains in control and can continue moving, aiming and playing. The server controls the effect, duration, cooldown and maximum health. No client can directly set health.

## Safe generation pipeline
1. Prompt enters a server-side AI gateway. Provider secrets never ship in the APK.
2. The model returns structured content and/or source for an isolated preview sandbox.
3. Schemas, asset limits, performance budgets and game rules are validated.
4. Player previews and requests revisions in the same chat.
5. Approved content is saved as a versioned draft.
6. At match start, competitive content is frozen. In-match changes are limited to server-approved non-competitive or bounded effects.

Never execute arbitrary player-generated source inside a live match server. Use per-user isolated sandboxes with CPU, memory, network and time limits.

## Tournament submission
Tournament challenges specify a prompt, constraints, allowed tools, time limit and scoring rubric. Submission freezes at the deadline and records an immutable version/hash. Automated tests check functionality and rule compliance; judges score originality, usefulness and execution. Results include score breakdowns and an appeal/review process. Publishing a winning creation requires creator consent, attribution and clear licensing.
