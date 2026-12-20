# AI generation contract

The AI workspace must create game content through a constrained pipeline.

1. A prompt is sent to a backend AI gateway, never directly from the APK with a provider secret.
2. The model returns a structured draft, not arbitrary code to execute in the match process.
3. The backend validates the draft against FighterSpec or ArenaSpec.
4. The player previews the draft and can request revisions.
5. A saved draft is attached to the player's account and selected for a room.
6. At match start, the server freezes the selected fighter and arena specs.

## Fighter generation output

- name: 1–24 characters
- style: balanced, agile, defender, or power
- ability: dash, shield, pulse, or repair
- color: six-digit hexadecimal color
- description: up to 180 characters

## Arena generation output

- name: up to 32 characters
- theme: neon, dojo, space, ruins, or custom
- palette: up to five six-digit hexadecimal colors
- description: up to 220 characters

The professional code editor is a separate creator tool. Generated source may be edited and run only in an isolated per-user preview sandbox with resource limits and no access to match-server secrets or other players. A safe build pipeline converts approved outputs into game assets and declarative specs.
