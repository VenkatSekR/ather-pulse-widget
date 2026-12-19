# Ather Community Forum Post Draft

**Title:** I built a minimal iOS & Android widget concept for the entire Ather lineup (open-source prototype + interactive demo)

Hey Ather community 👋

As a **Cosmic Black 450X** owner, I started experimenting with what a super clean, glanceable **home screen widget** could look like for Ather scooters—not just for the 450X, but automatically adapting across the **entire lineup**: **450X, 450X Overtones, 450S, 450 Apex, Rizta S/Z, and Konarc**.

I packaged the interactive preview and clean starter code for **both iOS (Scriptable)** and **Android (Jetpack Glance)** here:
- **GitHub:** https://github.com/VenkatSekR/ather-pulse-widget
- **Live Interactive Demo:** https://venkatsekr.github.io/ather-pulse-widget/

*(Attach `docs/demo.gif` right here!)*

### What I Experimented With
- **Dynamic model & colour matching:** Automatically swaps the scooter silhouette, ride modes (`Warp+`, `Warp`, `Zip`, `SmartEco`, `Eco`), and estimated range math based on your configured vehicle.
- **Only real Ather-supported actions:** I intentionally left out fake 1-tap boot pops (since the boot latch is mechanical on 450/Rizta) and fake unlock toggles. Instead, the action strip sticks to **`LockSafe`** *(opens the Ather app's OTP-gated security flow)*, **`Find`** *(Maps GPS pin)*, **`Charge`** *(live status)*, and **`Sync`**.
- **At-a-glance status cues:** Last-synced timestamp (`Home · 2m ago`), an amber dot if cached data goes stale (`>30m`), and `⚡` + green bolt icon while charging.
- **Auto Light & Dark mode:** Matches iOS/Android appearance automatically (`Color.dynamic()` on iOS, `DayNightColorProvider` on Android).
- **Bonus Lock Screen ring (iOS):** Circular SoC % gauge concept for quick glances without unlocking.

### A Quick Note for the Ather Product Team
This prototype is intentionally **read-only**, **zero-credential** (runs on sample data), and built around a **15–30 minute cached cloud refresh budget** rather than waking the scooter constantly—keeping both scooter battery drain and cloud load minimal.

### Feedback Welcome!
Would love to know what other owners would want if Ather ships an official widget—TPMS pressure, charging Live Activity / Dynamic Island, or a quick Ride-Mode efficiency summary?
