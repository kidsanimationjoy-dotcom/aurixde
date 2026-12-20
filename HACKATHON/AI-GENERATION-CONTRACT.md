# Unified AI chat and safe generation contract

HACKATHON has exactly one player-facing AI chat. Do not create separate Fighter Studio, Map Studio or Ability Studio products. Players describe any supported creation in natural language. The same conversation can show code previews and structured game specifications.

## In-match chat
- The chat is an overlay over gameplay, not a separate screen.
- It can be collapsed to a floating edge tab and reopened without leaving the match.
- Text prompts are sent through the server-side AI gateway.
- Chat requests run asynchronously; the match continues while the AI works.
- The server keeps provider credentials. No API key is placed in the APK or desktop client.

## Evolving
The product term is **Evolving**, never "upgrading". A player can ask the AI to improve an approved character feature, ability presentation, movement profile or creative asset. The AI prepares a candidate while the player continues playing. Outputs must be validated and applied only at server-approved checkpoints. Ranked/tournament modes use fixed capability budgets.

## Repairing
Repairing is a background AI task. It may restore a limited amount of health or repair an approved character component. The player remains in control and can continue playing. The server controls effect, duration, cooldown and maximum health.

## Provider configuration
The realtime server supports an OpenAI-compatible chat-completions endpoint configured only through server environment variables:
- `AI_CHAT_ENABLED=true`
- `AI_PROVIDER_BASE_URL=https://...`
- `AI_PROVIDER_API_KEY=...`
- `AI_PROVIDER_MODEL=...`

See `server/.env.example`. The feature remains disabled unless explicitly enabled and all provider settings are present. Requests are limited to 8 per temporary player session per minute, with message and output size caps. Production requires authenticated accounts, per-account quotas, billing/usage controls and abuse monitoring.

## Safe generation pipeline
1. Prompt enters the server-side AI gateway.
2. The model returns text, structured content and/or code preview.
3. Schema, asset, performance and game-rule validation occurs.
4. Player previews and requests revisions in the same chat.
5. Approved content is saved as a versioned draft.
6. Competitive content is frozen at match/tournament checkpoints.

Never execute arbitrary player-generated source inside a live match server. Use isolated preview sandboxes with CPU, memory, network and time limits.
