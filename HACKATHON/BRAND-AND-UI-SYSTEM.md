# HACKATHON Brand and UI System

## Logo
- Use the original text-free geometric HACKATHON emblem at `game/assets/branding/hackathon-emblem.svg`.
- Keep the symbol intact and preserve its aspect ratio; do not redraw it with emoji, text characters, or a generic placeholder.
- The word HACKATHON may appear separately as a wordmark beside or below the symbol, but it is not part of the emblem.
- Use the full-colour emblem on dark navy surfaces. Use a monochrome light version only when contrast requires it.

## Core palette
| Token | Hex | Purpose |
|---|---|---|
| Midnight Navy | `#080D20` | Main background |
| Deep Panel | `#111A35` | Panels and cards |
| Electric Violet | `#6547D9` | Primary brand accent |
| Neon Cyan | `#43E6F5` | Interactive highlights and active states |
| Warm Gold | `#E9BD62` | Premium details and important milestones |
| Cloud White | `#E8EEFF` | Primary text |
| Muted Blue Grey | `#A8B6D8` | Secondary text |

## Interface rules
- Maintain a cinematic dark-navy base with restrained violet and cyan light.
- Use gold sparingly for prestige, rewards, and milestone accents.
- Use rounded dark panels, subtle borders, readable text, and clear hover/focus/disabled states.
- Keep the same theme across onboarding, account, lobby, profile, store, rooms, tournaments, settings, and the in-game HUD.
- Do not use the emblem as a background texture or stretch it.
- Keep mobile controls touch-friendly and preserve safe spacing around the logo.

## Implementation status
The Godot startup and HUD now load the shared SVG emblem and a common theme resource. This is the first branding pass; individual screens still need to be separated, completed, and functionally tested.
