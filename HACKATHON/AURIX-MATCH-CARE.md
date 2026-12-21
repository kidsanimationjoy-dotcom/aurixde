# AURIX Match Care and Scheduled Messages

## Scheduled instructions

During an active match, a player can schedule a short message to AURIX for 3–600 seconds in the future. Each player may hold up to five pending messages per match. The server sends the message only if the player is still in the same active room when the timer expires. The message is routed through the local AURIX gateway in fast mode; no paid AI provider is used.

Socket event:
- `aurix:schedule` with `{ delaySeconds, message }`
- acknowledgement returns a schedule ID and the scheduled delay
- `aurix:scheduled:sent` confirms delivery
- `aurix:scheduled:result` carries AURIX's response

Timers are in-memory and are cleared when the match ends or the room changes. They are not persistent across server restarts.

## Automatic damage care

Automatic Match Care is opt-in. The client sends `aurix:care:configure` with `{ enabled: true|false }`.

When server-authoritative combat or safe-zone damage changes a player's health, the server emits a private `aurix:care:damage` event to that player's current server instance. If automatic care is enabled, the player is alive and below full health, no AURIX task is already running, the recovery cooldown has elapsed and the player has not used both automatic recoveries, AURIX starts the existing six-second `repairing` task.

- Maximum recovery: 20 health per completed task.
- Maximum automatic recoveries: two per match.
- Existing AURIX repair cooldown remains in force.
- If the player is defeated before completion, the task is cancelled.
- The match continues during recovery; this is not invulnerability or damage prevention.
- The server remains authoritative for health and recovery.

This first implementation uses the existing AURIX repair mechanic; it does not yet consume a separate inventory item. Any future consumable-based healing economy must be enforced server-side before release.

## Current scope

The scheduled message path and automatic damage event path are implemented in the realtime server and exposed in the in-game AURIX panel. Scheduling is match-relative (a delay from now), not an absolute wall-clock appointment. The state is per active server process and does not survive a server restart. Validate server and Godot CI before release.

## Scheduled message management

The in-match AURIX panel supports a pending-message list. Players can refresh the list, select a pending message, and cancel it before its timer fires. The server returns only the current player's scheduled messages, including remaining seconds, and verifies that a cancellation belongs to the player's active room.

The list is updated when a message is created, cancelled, or dispatched. Scheduled messages remain limited to five per player per active match and are cleared when the match ends. They are currently held in server memory, so a server restart clears pending schedules; durable storage and reconnect restoration remain future work.
