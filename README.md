# AURIXDE

**Android game automation assistant — version 0.4.0 alpha**

AURIXDE is a native Android app that watches a game the user opens, analyses accessible UI text and (with user approval) screenshots, and can issue validated touch actions. It includes a dashboard, stop conditions, level tracking, per-game pointer profiles and an optional vision-model connection.

## Current Android project

The maintained Android Studio project is in the `android/` directory.

- Native dashboard with Start Autoplay, Stop Now, stop conditions and live status.
- Foreground app identification. Apps marked as games by Android are recognised automatically; an app Android does not classify as a game must be explicitly approved by the user before AURIXDE sends actions.
- User-approved MediaProjection with on-device ML Kit OCR and line coordinates for simple canvas buttons.
- Level parsing for labels such as `Level 12`, `Stage 4` and `12 / 80`.
- Stop conditions: at the game start screen, at a target level, when whole-game completion text is recognised, after a time limit (including while the game is not foregrounded), or manual stop.
- Up to five independent touch paths can be sent to separate screen positions in one vision decision. Visible pointer markers are drawn at each path's actual screen position. Offline menu navigation can still cluster multi-touch around one button.
- Per-game pointer profiles are remembered; a saved profile is used when the same game is detected again.
- Offline navigation rules for clear Play, Start, Continue, Resume, Next and Retry controls.
- Optional screenshot-based vision actions through an OpenAI-compatible HTTPS chat-completions endpoint. A vision-capable model may return a bounded tap, swipe, wait or stop action. The response is parsed and validated before the gesture is sent.
- Screenshot sharing is **off by default**. It requires both an online endpoint/key and the separate screenshot-consent checkbox. Frames are stored in the app's private cache during capture and deleted when screen analysis stops.
- API tokens are encrypted with Android Keystore.
- Unit tests cover level parsing, whole-game versus level completion, action validation, pointer-safe coordinates and forbidden purchase/ad actions. CI also launches the dashboard in an Android emulator.

## Important limitations

This is an **alpha, not a universal game-playing AI**. Offline mode handles visible navigation controls; it does not understand arbitrary real-time gameplay such as platform movement, aiming, racing, combat or complex puzzle solving. Vision mode can help with games that a configured vision model can interpret, but it depends on the selected provider/model, network latency and API usage limits. A vision model can still make mistakes; the coordinate and action validator limits what it can send but cannot guarantee that a gameplay decision is correct.

The optional vision mode needs the user to supply an HTTPS-compatible chat-completions endpoint, a vision-capable model name and an API key. The provider may charge for image inference. No key or paid service is bundled. Without this setup, AURIXDE only uses its offline text-navigation rules.

The multiple-pointer feature supports up to five simultaneous touch paths at independent coordinates when the configured vision model returns a multi-action plan. It is one AI agent controlling several touch points, not five separate AI brains. A saved pointer limit can be configured per game.

Android's app category metadata is not always accurate. AURIXDE will not send touches to an unclassified app until the user explicitly approves the last detected app as a game. Some games expose no useful text or controls, so OCR and Accessibility may not be sufficient. Game-specific strategies and user-trained action profiles are not implemented yet.

For unattended sessions, the game must remain foregrounded and the phone display awake. Android may stop screen projection when the display is locked. AURIXDE cannot guarantee overnight play with the phone locked or guarantee successful completion in an arbitrary game. Keep the phone plugged in and monitor device temperature during long sessions.

Use automation only in game modes where it is allowed. AURIXDE does not hide automation or bypass anti-cheat systems.

## Build the Android app

Requirements:

- Android Studio with JDK 17
- Android SDK Platform 35
- Gradle 8.9 (GitHub Actions configures this)

Open the `android/` directory in Android Studio and build the app. The debug APK is generated at:

    android/app/build/outputs/apk/debug/app-debug.apk

GitHub Actions builds the module, runs JVM unit tests, launches an Android emulator smoke test and uploads the `aurixde-android-debug-apk` artifact. The APK is a debug build, not a Play Store release or signed production package.

## First-use setup

1. Install AURIXDE and open it.
2. Enable **AURIXDE Game Control** in Android Accessibility settings.
3. Grant overlay permission if you want visible pointer markers.
4. Press **Start Screen Analysis** and accept Android's screen-capture prompt. This is needed for games with canvas-only controls.
5. Configure an HTTPS vision model endpoint and enable the separate screenshot-consent checkbox only if you want vision-based gameplay decisions. This is optional; offline mode still recognises supported text navigation buttons.
6. Choose a stop condition and pointer count, then press **Start Autoplay**.
7. Open a game. If Android does not classify it as a game, return to AURIXDE and use **Approve Last Detected App as a Game**.
8. Keep the game foregrounded and the display awake. Press **Stop Now** to end the session; automatic stop conditions also stop screen capture and delete the cached frame.

Screen capture requires user approval each session. OCR runs on-device. Screenshot frames are sent to the configured provider only when the separate consent option is enabled.

## License

MIT. See LICENSE.
