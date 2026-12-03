# AURIXDE

**Autonomous Android game assistant — version 0.2.0 alpha**

AURIXDE is a native Android app that watches a game the user opens, identifies its package/name, reads accessible UI text and optional on-device OCR, tracks visible level indicators, and can activate a small set of recognised navigation actions. The user explicitly enables Accessibility, screen capture and (optionally) the cursor overlay.

## Current Android project

The maintained Android Studio project is in the android/ directory.

- Native dark dashboard and game session controls.
- Foreground game/package identification through Android Accessibility.
- User-approved MediaProjection screen capture and bundled ML Kit text recognition.
- Visible level parsing from labels such as Level 12, Stage 4 and 12 / 80.
- Configurable stop rules: at the game start screen, at a target level, on recognised completion text, after a time limit, or manual stop.
- Virtual cursor HUD showing a configurable 1–5 pointer set.
- Accessibility gesture dispatch, including simultaneous pointer paths where Android and the game support them.
- Offline rule-based navigation agent for visible Play, Start, Continue, Resume, Next and Retry controls.
- Optional OpenAI-compatible HTTPS advice endpoint. Only visible text is sent; screenshots are not uploaded. The supplied API token is encrypted with Android Keystore.

## Important limitations

This is an **alpha**, not a universal game-playing AI. The offline agent currently handles visible navigation and level transitions; it does not yet understand arbitrary real-time mechanics such as aiming, platform movement, puzzle solving, racing or combat. Games rendered entirely into a canvas may expose no accessible button labels, and level counts may not be visible. In those cases AURIXDE waits instead of making random taps. Game-specific strategies and user-trained action profiles are future work.

Touch automation is permission-gated and may be restricted by a device or a game. Use it only in game modes where automation is allowed. AURIXDE does not hide automation or bypass anti-cheat systems.

For unattended sessions, the game must remain foregrounded and the phone display awake. Android can stop screen projection when the screen is locked; the app cannot guarantee overnight play with the phone locked.

## Build the Android app

Requirements:

- Android Studio with JDK 17
- Android SDK Platform 35
- Gradle 8.9 (the GitHub Actions workflow configures this)

Open the android/ directory in Android Studio, then build the app configuration. The debug APK is generated at:

    android/app/build/outputs/apk/debug/app-debug.apk

GitHub Actions builds this module and uploads the aurixde-android-debug-apk artifact when the build succeeds. The artifact is a debug build, not a Play Store release or a signed production package.

## First-use setup

1. Install AURIXDE and open it.
2. Enable AURIXDE Game Control under Android Accessibility settings.
3. Grant overlay permission only if you want the cursor HUD.
4. Start Screen Analysis and accept Android's screen-capture prompt.
5. Choose a stop condition and pointer count, then press Start Autoplay.
6. Open a game that permits automation. Keep the game foregrounded and the display awake.

Screen capture is user-approved for each session. Screen text is processed on-device. Online advice remains off until the user supplies an HTTPS endpoint, model and API token.

## License

MIT. See LICENSE.
