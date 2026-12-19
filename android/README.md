# Android Widget (`Jetpack Glance` + XML Fallback)

Read-only **AtherPulse Android Home Screen widget** mirroring the iOS Scriptable widget, covering the full Ather scooter lineup (personal owner experiment).

## Files
- [`AtherFleetWidget.kt`](./AtherFleetWidget.kt) — Responsive Jetpack Glance widget (`Small`, `Medium`, `Large`)
- [`res/xml/ather_widget_info.xml`](./res/xml/ather_widget_info.xml) — AppWidget metadata (`updatePeriodMillis="1800000"` = 30 min cloud-cached refresh)
- [`res/layout/ather_widget_medium.xml`](./res/layout/ather_widget_medium.xml) — Standard XML initial/fallback layout
- [`res/values/colors.xml`](./res/values/colors.xml) & [`res/values-night/colors.xml`](./res/values-night/colors.xml) — Automatic Light / Dark mode tokens

## Integrate Into an Android Studio Project
1. Enable Jetpack Glance in `app/build.gradle.kts`:
   ```kotlin
   implementation("androidx.glance:glance-appwidget:1.1.0")
   ```
2. Copy the files from `android/` into your app module (`res/` + `src/main/java/com/atherwidget/ui/`).
3. Copy the PNGs from `../assets/` into `app/src/main/res/drawable-nodpi/` (note Android resource names use underscores):
   - `cosmic_black.png`, `true_red.png`, `still_white.png`, `salt_green.png`
   - `apex_indium_blue.png`, `rizta_pangong_blue_duo.png`, `konarc_lumen_copper.png`
4. Register `AtherFleetWidgetReceiver` in `AndroidManifest.xml`:
   ```xml
   <receiver android:name="com.atherwidget.ui.AtherFleetWidgetReceiver" android:exported="true">
       <intent-filter>
           <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
       </intent-filter>
       <meta-data
           android:name="android.appwidget.provider"
           android:resource="@xml/ather_widget_info" />
   </receiver>
   ```

## Security & Battery Notes
- **Zero credentials in sample mode:** `AtherTelemetry()` uses read-only placeholder data.
- When connecting a private bridge later (e.g., Home Assistant over Tailscale/VPN), store any API key in **EncryptedSharedPreferences / Android Keystore** and update cached state via `WorkManager` every 15–30 minutes—never wake the scooter constantly.
