# AURIXDE

**Android game assistant — version 0.3.0 alpha**

AURIXDE is a native Android app that can identify supported foreground games, read visible interface text, recognise a limited set of navigation controls and track visible level counters. The user explicitly enables Android Accessibility and, when needed, screen capture and the visible touch-pointer HUD.

## Current Android project

The maintained Android Studio project is in the `android/` directory.

- Native dashboard with Start Autoplay, Stop Now, stop conditions and progress status.
- Foreground package identification. For safety, automated actions are sent only to apps Android categorises as games; other foreground apps are observed but not clicked.
- User-approved MediaProjection with on-device ML Kit OCR. OCR line text and screen coordinates are used to find explicit canvas buttons.
- Visible level parsing for labels such as `Level 12`, `Stage 4` and `12 / 80`.
- Stop conditions: stop at the game start screen, at a target level, on recognised completion text, after a time limit, or manual stop.
- Visible pointer markers follow the last recognised touch action.
- One to five simultaneous touch points can be dispatched within the same recognised button area. These are multi-touch inputs to one control, not independent agents navigating different parts of a game.
- Offline navigation rules for explicit Play, Start, Continue, Resume, Next and Retry controls.
- Optional OpenAI-compatible HTTPS text advisor. Only visible text is sent; screenshots are not uploaded. The supplied API token is encrypted using Android Keystore.
- Unit tests cover text/level parsing, completion detection and purchase/ad-action filtering.

## Important limitations

This is an **alpha game assistant, not a universal autonomous game player**. It can automate supported navigation screens and simple games that expose clear button labels or visible text buttons. It does not yet understand arbitrary real-time game mechanics such as aiming, platform movement, puzzle solving, racing or combat, and it does not learn strategies by itself. Game-specific strategies and user-trained action profiles are not implemented.

Android's app-category metadata is used as a safety boundary. Some games are not labelled as games by their developers; those apps will be detected as a foreground app but AURIXDE will not send taps to them. Accessibility/OCR can also miss stylised text, small labels, animations and controls without clear text.

The multiple pointer setting sends simultaneous touches around the same recognised control. It does not create several independent AI cursors. Device and game support vary. Use automation only in games and modes where it is allowed; AURIXDE does not hide automation or bypass anti-cheat systems.

For unattended sessions, the game must remain foregrounded and the phone display awake. Android may stop screen projection when the display is locked, and AURIXDE cannot guarantee overnight play with the phone locked. Keep the phone plugged in and monitor temperature during long sessions.

## Build the Android app

Requirements:

- Android Studio with JDK 17
- Android SDK Platform 35
- Gradle 8.9 (GitHub Actions configures this)

Open the `android/` directory in Android Studio and build the app. The debug APK is generated at:

    android/app/build/outputs/apk/debug/app-debug.apk

GitHub Actions builds the module, runs unit tests and uploads the `aurixde-android-debug-apk` artifact. The debug APK is for testing; it is not a Play Store release or a signed production package.

## First-use setup

1. Install AURIXDE and open it.
2. Enable **AURIXDE Game Control** in Android Accessibility settings.
3. Grant overlay permission if you want the visible touch markers.
4. Press **Start Screen Analysis** and accept Android's screen-capture prompt. This is needed for games whose buttons are drawn on a canvas.
5. Choose a stop condition and pointer count, then press **Start Autoplay**.
6. Open a game. AURIXDE will act only when Android classifies the foreground app as a game and a supported control is recognised.
7. Press **Stop Now** to end the session.

Screen capture requires user approval each session. OCR runs on-device. The online advisor is off until the user supplies an HTTPS endpoint, model and API token.

## License

MIT. See LICENSE.
