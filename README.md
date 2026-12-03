# AURIXDE

**Android game automation assistant — version 0.5.0 alpha**

Basic accessibility-based navigation can be tried without downloading the large visual model. The Gemma model is optional and enables screenshot-based game reasoning.

AURIXDE is a native Android app with an on-device vision-language game brain. It captures the foreground game with Android MediaProjection, reads visible UI text with ML Kit, asks Gemma 4 E2B to reason over the screenshot, then validates and dispatches a bounded touch plan through Android Accessibility.

## Local game brain

- Model: litert-community/gemma-4-E2B-it-litert-lm
- File: gemma-4-E2B-it.litertlm
- Runtime: Google LiteRT-LM Kotlin API 0.18.0
- Model file size: 2,588,147,712 bytes (about 2.59 GB)
- Model licence: Apache 2.0
- Official SHA-256: 181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c

The app downloads the model directly to private app storage, supports resuming an interrupted download, checks the exact file size and SHA-256 before accepting it, and loads it on a background thread. After the model is installed, vision inference runs locally; game screenshots are not sent to a cloud model by the local brain.

The app checks for at least 8 GB physical RAM and approximately 4.1 GB available storage before offering the model download. It also checks available RAM again before model loading. Extended/virtual RAM is not counted as physical RAM.

## Agent loop

Each local decision uses a fresh screenshot and visible UI text. A prompt guides four stages:

1. **Manager:** identify the objective, current game state, controls, obstacles and progress.
2. **Reflector:** compare the current screenshot with the previous action and saved game notes; do not repeat a failed move blindly.
3. **Executor:** return a bounded tap, swipe, wait or stop plan.
4. **Notetaker:** retain short game-specific notes such as objectives, controls, successful moves and failed attempts.

The app stores compact memory per game package. It supports up to five separate touch paths from one vision decision, with a visible marker at each path's screen position. The offline navigation fallback can still click explicit Play, Start, Continue, Resume, Next and Retry controls.

## Other Android features

- Native dashboard with Start Autoplay, Stop Now, status and progress.
- Foreground-app detection runs while idle so the user can approve a game before arming automation.
- Basic mode can use supported accessible game controls without the local Gemma model; full visual-AI decisions require the model to be downloaded and loaded.
- Game detection using Android application category, with explicit user approval for games whose category is missing.
- User-approved MediaProjection and on-device ML Kit OCR.
- Level parsing for text such as Level 12, Stage 4 and 12 / 80.
- Stop conditions: at the start screen, at a target level, when whole-game completion is recognised, after a time limit or manual stop.
- Per-game pointer-count profiles.
- Purchase, ad, subscription and payment terms are treated as blocked UI; unclear model decisions result in no action.
- Optional online fallback remains disabled unless the user configures an HTTPS model endpoint and separately consents to screenshot sharing.

## Important limitations

This is an **alpha game-playing agent, not a guarantee that every game can be completed**. Gemma 4 E2B is a general vision-language model, not a game-specific reinforcement-learning model trained on every game's mechanics. It reasons about screenshots and adapts using short game-specific notes, but it can still misunderstand unfamiliar mechanics or make a poor move. Game-specific strategies, skill evaluation and verified completion for arbitrary games are not implemented.

On-device speed and memory use depend heavily on the phone's chipset and available RAM. Google's published Gemma 4 E2B benchmark is from a Samsung S26 Ultra; it is not a benchmark for a Tecno Spark 20. The model can run on CPU, but an older or mid-range phone may infer slowly, heat up or run out of memory when a game is also open. AURIXDE checks RAM before loading, but actual sustained performance must be established on the target phone.

For unattended sessions, the game must remain foregrounded and the phone display awake. Android may stop screen projection when the display is locked. Keep the phone plugged in and monitor temperature during long sessions. AURIXDE does not hide automation or bypass anti-cheat systems; only use it where automation is allowed.

## Build

Requirements:

- Android Studio with JDK 17
- Android SDK Platform 35
- Gradle 8.9
- Kotlin 2.4.21
- Android Gradle Plugin 8.7.3

Open the android/ directory in Android Studio. Build output: android/app/build/outputs/apk/debug/app-debug.apk

The .litertlm model is deliberately not bundled in the APK; it is too large. Download it from the in-app Local Offline Game Brain section after installation. GitHub Actions builds the debug APK, runs JVM unit tests, uploads the artifact, and launches an Android emulator smoke test.

## First setup

1. Install AURIXDE.
2. Enable AURIXDE Game Control in Android Accessibility settings.
3. Grant overlay permission for visible touch markers.
4. Press Start Screen Analysis and accept Android's screen-capture prompt.
5. Start Screen Analysis and accept Android's capture prompt. This enables OCR and screenshot capture.
6. Choose a stop condition and pointer count, then press Start Autoplay. Basic mode can navigate supported accessible controls without downloading Gemma.
7. Open the game. If Android does not classify it as a game, return to AURIXDE and use Approve Last Detected App as a Game.
8. For full screenshot-based visual AI, download Gemma 4 E2B (2.59 GB) in Local Offline Game Brain, then tap Load / Check Local Brain. Use Wi-Fi and keep AURIXDE open during download.
9. Keep the game foregrounded and the display awake. Press Stop Now to end the session.

The first model download requires internet. Once the model is verified and installed, local screenshot reasoning works without an API key or cloud inference.

## Licence

AURIXDE source code: MIT. See LICENSE.

Gemma 4 E2B model weights: Apache 2.0, distributed separately by LiteRT Community.