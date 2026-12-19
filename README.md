# AtherPulse — Minimal Home Screen Widget Concept (`iOS` & `Android`)

A personal owner-built experiment exploring what clean, glanceable **iOS & Android widgets** could look like for the **entire Ather Energy scooter lineup** (`450X`, `450X Overtones`, `450S`, `450 Apex`, `Rizta S/Z`, and `Konarc`).

**Live Interactive Demo:** https://venkatsekr.github.io/ather-pulse-widget/ *(once GitHub Pages is enabled in Settings → Pages)*  
**Repository:** https://github.com/VenkatSekR/ather-pulse-widget

![AtherPulse Interactive Widget Studio Demo](docs/demo.gif)

> **Disclaimer:** Unofficial community experiment—not affiliated with Ather Energy. Runs entirely on **zero-credential, read-only sample data**.

## Highlights
- **Auto-matching scooter render:** Adapts model silhouette, paint finish, ride modes (`Warp+`, `Warp`, `Zip`, `SmartEco`, `Eco`), and estimated range per vehicle.
- **Honest Ather actions only:** `LockSafe` *(deep-links to Ather's OTP-gated immobilizer flow)*, `Find` *(Maps GPS pin)*, `Charge` *(live charging status)*, and `Sync` *(refresh cached state)*. No fake remote boot pop (boot latch is mechanical on 450/Rizta).
- **At-a-glance status:** `Home · 2m ago` freshness timestamp, amber stale indicator (`>30m`), `⚡` + green bolt icon while charging, and `Tyres · Odo · Last` telemetry on Large.
- **Auto Light & Dark mode:** Native `Color.dynamic()` on iOS and `DayNightColorProvider` + `values`/`values-night` on Android.
- **Bonus iOS Lock Screen Ring:** Circular SoC % gauge (`accessoryCircular`), plus `accessoryRectangular` & `accessoryInline`.

## Repository Layout
```text
ather-pulse-widget/
├── IOS/
│   ├── AtherFleetWidget.js     # Scriptable widget (Small, Medium, Large + Lock Screen Ring)
│   └── README.md               # iPhone setup, iCloud offloading & Keychain notes
├── android/
│   ├── AtherFleetWidget.kt     # Jetpack Glance responsive widget (Small, Medium, Large)
│   ├── res/                    # XML layout, widget metadata, Light/Dark color tokens
│   └── README.md               # Android Studio Glance integration guide
├── shared/
│   └── fleet-catalog.json      # Shared models, modes & colorway catalog
├── assets/                     # 7 transparent studio PNG renders
├── index.html                  # Interactive iPhone/Android preview studio
├── FORUM_POST.md               # Ready-to-post community forum draft
├── .gitignore
└── LICENSE                     # MIT
```

## Run the Interactive Preview Locally
```bash
python3 -m http.server 8765
```
Open **http://localhost:8765** to toggle **iPhone / Android**, **Dark / Light**, **Bundle (`Medium` + `Small` + `Lock Screen Ring`)**, stale sync (`>30m`), charging `⚡`, and every Ather model & colourway.

## Design & Security Principles
- **Read-only & low battery impact:** Designed around a **15–30 minute cached refresh budget** (never wakes the scooter constantly).
- **Zero hardcoded credentials:** Sample data by default. Keep any future personal bridge behind LAN/VPN (e.g., Tailscale) with keys stored in **iOS Keychain** or **Android EncryptedSharedPreferences**.

## License
MIT — see [LICENSE](./LICENSE).
