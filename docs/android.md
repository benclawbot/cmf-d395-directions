# Android Google Maps input (optional, USB to your computer)

Leave the stock watch and its phone pairing alone. This source runs on the **Android phone**, not the watch. You can skip the Android part entirely to try the desktop sender.

1. Install Android Studio with Android SDK 35, Build Tools, Android SDK Platform-Tools and JDK 17+. Open the `android` folder using a compatible Gradle 8.9 installation (no Gradle wrapper, binary APK or signing key is included). Build the debug app with Android Studio's **Build APK(s)** or from that folder: `gradle :app:assembleDebug`.
2. Open the display: run `node desktop/bridge.mjs` from the repository root on the PC. The bridge binds only IPv4 loopback. Its temporary session code stays in memory; do not share it.
3. On your phone, turn on USB debugging and approve only your own computer. From the repository root:
   ```powershell
   adb install android/app/build/outputs/apk/debug/app-debug.apk
   adb reverse tcp:8787 tcp:8787
   ```
4. Open **Vela Maps Lab** and review Android's **notification access** prompt. Android grants a broad permission. The app only processes ongoing navigation from the Google Maps package while a session is enabled. If you don't want that permission, use the desktop sender instead. Enter the local code, tap **Start / pair** and start a navigation route in Maps while stationary. This is local app pairing, not Bluetooth pairing.
5. Watch the **computer's display tab**. The parser recognizes a subset of English/French maneuvers and distances and drops ambiguous/unknown input. Raw street names, coordinates and notification text aren't sent to the display. Navigation fields, source labels and local session/sequence data travel over USB loopback. It does not route directions to a physical watch. No Maps key, Bluetooth, location permission, cloud upload or analytics.
6. Tap **Stop sharing**, revoke notification access, run `adb reverse --remove tcp:8787`, turn USB debugging off when finished, then stop Node. If the old debug install was signed with a different test key, don't remove an unrelated app; either keep the old version or uninstall only your prior Vela Maps Lab test package before installing the new one.

Android or Maps versions, notification settings and locale affect support. A blank screen is better than a fabricated turn. Tested with synthetic notification fields, not with your phone or live Maps. API: [NotificationListenerService](https://developer.android.com/reference/android/service/notification/NotificationListenerService). Windows developers can use the Gradle/Android Studio build; the fixture script `bash android/test.sh` requires Bash, Node and a JDK.
