# AURIXDE

Autonomous Android game-assistance software.

**Current milestone: 0.1.0-alpha source snapshot.** AURIXDE currently provides foreground-app detection, user-approved screen capture, on-device OCR, visible level parsing, configurable stop conditions, a virtual cursor overlay, and an accessibility gesture engine that can submit coordinated pointer paths. It is a working foundation for game-specific agents, not yet a universal self-playing AI.

## Download and open the Android project

The complete Android Studio project is stored in [source-snapshot/AURIXDE-Android-Source.tar.gz](source-snapshot/AURIXDE-Android-Source.tar.gz).

1. Download that archive from this repository.
2. Extract it. It contains an `AURIXDE/` project directory.
3. Open the extracted `AURIXDE` directory in Android Studio.
4. Use JDK 17, Gradle 8.7, and Android SDK Platform 35.
5. Build with `gradle assembleDebug testDebugUnitTest`.

The debug APK output path is `app/build/outputs/apk/debug/app-debug.apk`.

## What this alpha contains

- Kotlin Android app and dark AURIXDE dashboard.
- Accessibility service for foreground-app identification and permitted gesture dispatch.
- User-approved MediaProjection capture and on-device ML Kit text recognition.
- On-device text-state analysis and a level parser for visible indicators such as `Level 12` or `12 / 80`.
- Progress counters and stop rules: at game start, at a selected level, on detected final completion, after a timer, or manual stop.
- Visible virtual cursor overlay and a multi-pointer gesture API (up to five requested pointer paths, subject to Android/device/game support).
- Optional HTTPS OpenAI-compatible advice endpoint with API key encrypted using Android Keystore.
- Game-strategy interfaces for adding and testing game-specific play logic.

## Important limits

AURIXDE does **not** yet contain a general AI that can reliably master nearly every Android game. The current offline analyser identifies some visible UI states; actual gameplay logic must be developed and tested for each game or compatible game family. The current automatic interaction is limited to the opt-in exact-label Play/Start/Resume helper; the multi-touch engine is ready for explicit strategies but no game strategy is bundled yet.

Screen capture requires Android's explicit approval for each session. Keep the game foregrounded and the display awake during observation; device locking can stop screen projection on newer Android versions. Multi-pointer gesture support varies by Android version, device and game. Some games prohibit automation; use only supported game modes. AURIXDE does not hide automation or bypass anti-cheat systems.

This alpha has not been built into an APK in the development container. The GitHub Actions workflow in this repository builds the extracted Android project and uploads a debug APK artifact when the repository is updated.

## License

MIT. See [LICENSE](LICENSE).
