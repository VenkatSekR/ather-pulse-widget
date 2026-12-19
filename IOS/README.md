# iOS Widget (`Scriptable`)

Zero-credential, read-only **AtherPulse Home Screen & Lock Screen widget** for the entire Ather scooter lineup (personal owner experiment).

## Quick Install (2 Minutes)
1. Install the free **Scriptable** app from the iOS App Store.
2. Create a new script named `Ather Widget` and paste [`AtherFleetWidget.js`](./AtherFleetWidget.js).
3. *(Optional for exact 3D renders)* Copy the PNGs from `../assets/` into `iCloud Drive/Scriptable/ather/`.
   - Uses `downloadFileFromiCloud()` safely if iCloud offloads a file.
   - Uses `applyFittingContentMode()` so Rizta, 450X, Apex, and Konarc keep their exact aspect ratios.
4. Add a **Scriptable** widget to your:
   - **Home Screen:** `Small (2×2)`, `Medium (4×2)`, or `Large (4×4)`
   - **Lock Screen:** `Circular` (SoC % ring), `Rectangular`, or `Inline`

## Built-In Polish
- **Last-synced timestamp & stale indicator:** Shows `Home · 2m ago`, and switches the dot to amber (`#f5a623`) if data is older than 30 minutes.
- **Dynamic charging visuals:** Adds `⚡` next to the percentage and tints the bolt icon emerald green (`#2fd673`).
- **Actionable deep links:** Tapping the widget or action icons jumps straight into `ather://` (or Apple Maps for `Find` when `lat`/`lng` exist).
- **Light & Dark auto-switching:** Powered by `Color.dynamic()`.
- **Neutral fallbacks:** Unrendered dark/matte colours (`stealth-blue`, `hyper-sand`, `space-grey`) fall back to neutral `cosmic-black`—never `true-red`.
- **Keychain-ready:** Leave `dataEndpoint: ""` for safe sample mode. When connecting a private bridge later, store any key via Scriptable `Keychain`.
