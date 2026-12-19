// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: bolt;

/**
 * AtherPulse — Minimal iPhone Home Screen & Lock Screen Widget (Scriptable)
 *
 * Supports:
 *   - Home Screen: small (2x2), medium (4x2), large (4x4)
 *   - Lock Screen: accessoryCircular (SoC ring), accessoryRectangular, accessoryInline
 *   - Full Ather lineup: 450X, 450X Overtones, 450S, 450 Apex, Rizta S/Z, Konarc
 *   - Auto Light / Dark Mode via Color.dynamic()
 *   - Last-synced timestamp + stale (>30m) amber indicator
 *   - Dynamic charging visuals (⚡ beside SoC + green bolt action icon)
 *   - Safe iCloud image offloading + aspect-ratio-preserving fit
 *   - Actionable deep links (opens Ather app / Maps pin)
 *
 * Design philosophy (for PMs / low battery impact):
 *   Read-only telemetry cached from cloud/bridge, refreshing every 15–30 min
 *   rather than waking the scooter constantly.
 *
 * ZERO CREDENTIALS / SAMPLE DATA MODE by default.
 * Store any future private bridge key in Scriptable Keychain — never hardcode OTPs/tokens.
 */

const CONFIG = {
  model: "450x",                // "450x" | "450x-overtones" | "450s" | "450-apex" | "rizta" | "konarc"
  colorway: "cosmic-black",
  mode: "Warp",
  hideLocation: false,          // Set true to hide "Home" on Lock/Home Screen
  deepLinkUrl: "ather://",      // Fallback deep link to open the official Ather app
  localImageFolder: "ather",    // iCloud Drive/Scriptable/ather/<asset>.png
  staleAfterMinutes: 30,        // Dot turns amber when data is older than 30 min
  dataEndpoint: "",             // Leave empty "" for safe sample-data mode
};

// Dynamic Light/Dark palette matching iOS system appearance
const THEME = {
  bgTop:       Color.dynamic(new Color("#f4f5f7"), new Color("#15161a")),
  bgBot:       Color.dynamic(new Color("#e9ecf1"), new Color("#16171b")),
  border:      Color.dynamic(new Color("#000000", 0.08), new Color("#ffffff", 0.1)),
  textPrimary: Color.dynamic(new Color("#111318"), new Color("#f5f5f7")),
  textMuted:   Color.dynamic(new Color("#3c3f47", 0.72), new Color("#ebebf5", 0.62)),
  textSubtle:  Color.dynamic(new Color("#4b505c", 0.56), new Color("#ebebf5", 0.44)),
  pillBg:      Color.dynamic(new Color("#000000", 0.05), new Color("#ffffff", 0.06)),
  pillBorder:  Color.dynamic(new Color("#000000", 0.08), new Color("#ffffff", 0.1)),
  trackBg:     Color.dynamic(new Color("#000000", 0.12), new Color("#ffffff", 0.14)),
  actionBg:    Color.dynamic(new Color("#000000", 0.04), new Color("#ffffff", 0.05)),
  actionTint:  Color.dynamic(new Color("#242833", 0.8), new Color("#ebebf5", 0.78)),
};

const FLEET = {
  "450x": {
    name: "Ather 450X",
    shortName: "450X",
    defaultAsset: "cosmic-black",
    meta: "3.7 kWh · Gen 3.1+",
    modes: { SmartEco: 110, Eco: 105, Ride: 90, Sport: 85, Warp: 75 },
    // Neutralized missing colorways: dark/matte shades use cosmic-black (never true-red!)
    assets: {
      "cosmic-black": "cosmic-black",
      "true-red": "true-red",
      "still-white": "still-white",
      "salt-green": "salt-green",
      "space-grey": "cosmic-black",
      "lunar-grey": "still-white",
      "stealth-blue": "cosmic-black",
      "hyper-sand": "cosmic-black",
    },
  },
  "450x-overtones": {
    name: "450X Overtones",
    shortName: "450X",
    defaultAsset: "cosmic-black",
    meta: "Overtones · 2025–26",
    modes: { SmartEco: 110, Eco: 105, Ride: 90, Sport: 85, Warp: 75 },
    assets: {
      "overtones-space-grey": "cosmic-black",
      "overtones-lunar-grey": "still-white",
      "overtones-still-white": "still-white",
    },
  },
  "450s": {
    name: "Ather 450S",
    shortName: "450S",
    defaultAsset: "cosmic-black",
    meta: "2.9 kWh · DeepView",
    modes: { SmartEco: 96, Eco: 90, Ride: 77, Sport: 70 },
    assets: {
      "cosmic-black": "cosmic-black",
      "true-red": "true-red",
      "still-white": "still-white",
      "stealth-blue": "cosmic-black",
      "hyper-sand": "cosmic-black",
    },
  },
  "450-apex": {
    name: "450 Apex",
    shortName: "Apex",
    defaultAsset: "450-apex-indium-blue",
    meta: "3.7 kWh · Flagship",
    modes: { SmartEco: 110, Eco: 105, Ride: 90, Sport: 85, "Warp+": 75 },
    assets: { "indium-blue": "450-apex-indium-blue" },
  },
  "rizta": {
    name: "Ather Rizta Z",
    shortName: "Rizta",
    defaultAsset: "rizta-pangong-blue-duo",
    meta: "3.7 kWh · Family",
    modes: { SmartEco: 125, Zip: 100 },
    assets: {
      "pangong-blue-duo": "rizta-pangong-blue-duo",
    },
  },
  "konarc": {
    name: "Ather Konarc",
    shortName: "Konarc",
    defaultAsset: "konarc-lumen-copper",
    meta: "3.5 kWh · EL Platform",
    modes: { Eco: 130, Normal: 112, Sport: 96 },
    assets: {
      "lumen-copper": "konarc-lumen-copper",
    },
  },
};

function formatAge(epochMs) {
  const mins = Math.max(0, Math.round((Date.now() - epochMs) / 60000));
  if (mins < 1) return { label: "just now", stale: false };
  if (mins < 60) return { label: `${mins}m ago`, stale: mins > CONFIG.staleAfterMinutes };
  const hrs = Math.floor(mins / 60);
  return { label: `${hrs}h ago`, stale: true };
}

function batteryHex(pct) {
  if (pct <= 12) return "#ff453a";
  if (pct <= 25) return "#f5a623";
  return "#2fd673";
}

function modeAccentHex(mode) {
  if (mode === "Warp+") return "#ff6b2b";
  if (mode === "Warp") return "#ff5c4d";
  return "#2fd673";
}

function mapsUrl(data) {
  if (typeof data.lat === "number" && typeof data.lng === "number") {
    return `maps://?q=${encodeURIComponent(data.modelDef.name)}&ll=${data.lat},${data.lng}`;
  }
  return CONFIG.deepLinkUrl;
}

async function loadTelemetry() {
  const modelDef = FLEET[CONFIG.model] || FLEET["450x"];
  const calcRange = (soc, mode) =>
    Math.round((soc / 100) * (modelDef.modes[mode] || Object.values(modelDef.modes)[0]));

  if (CONFIG.dataEndpoint) {
    try {
      const req = new Request(CONFIG.dataEndpoint);
      req.timeoutInterval = 8;
      // Optional Keychain auth header for your own private bridge:
      // if (Keychain.contains("ather_bridge_key")) {
      //   req.headers = { Authorization: `Bearer ${Keychain.get("ather_bridge_key")}` };
      // }
      const res = await req.loadJSON();
      const modelKey = FLEET[res.model] ? res.model : CONFIG.model;
      const m = FLEET[modelKey];
      const soc = Math.max(0, Math.min(100, Number(res.soc ?? 84)));
      const mode = res.mode || CONFIG.mode;
      const updatedAt = res.updatedAt ? Date.parse(res.updatedAt) : Date.now();
      return {
        modelKey,
        modelDef: m,
        colorway: res.colorway || CONFIG.colorway,
        soc,
        isCharging: Boolean(res.isCharging),
        etaMin: Number(res.etaMin ?? 0),
        rangeKm: Number(res.rangeKm ?? calcRange(soc, mode)),
        mode,
        location: res.location || "Home",
        odometerKm: Number(res.odometerKm ?? 0),
        lastRideKm: Number(res.lastRideKm ?? 0),
        tyres: res.tyres || "OK",
        lat: typeof res.lat === "number" ? res.lat : null,
        lng: typeof res.lng === "number" ? res.lng : null,
        updatedAt: Number.isNaN(updatedAt) ? Date.now() : updatedAt,
      };
    } catch (err) {
      console.warn("Endpoint unreachable, falling back to sample data: " + err);
    }
  }

  // Safe sample data (2 minutes ago so freshness indicator is demonstrated)
  const soc = 84;
  return {
    modelKey: CONFIG.model,
    modelDef,
    colorway: CONFIG.colorway,
    soc,
    isCharging: false,
    etaMin: 28,
    rangeKm: calcRange(soc, CONFIG.mode),
    mode: CONFIG.mode,
    location: "Home",
    odometerKm: 4820,
    lastRideKm: 14,
    tyres: "OK",
    lat: null,
    lng: null,
    updatedAt: Date.now() - 2 * 60 * 1000,
  };
}

/**
 * Safely loads scooter PNG from iCloud Drive/Scriptable/<folder>/
 * Handles iCloud offloading via downloadFileFromiCloud() and returns null
 * (clean SF Symbol fallback) for unmapped colourways instead of wrong colors.
 */
async function loadScooterImage(modelDef, colorway) {
  try {
    const assetName = Object.prototype.hasOwnProperty.call(modelDef.assets, colorway)
      ? modelDef.assets[colorway]
      : modelDef.defaultAsset;
    if (!assetName) return null;

    const fm = FileManager.iCloud();
    const dir = fm.joinPath(fm.documentsDirectory(), CONFIG.localImageFolder);
    const exactPath = fm.joinPath(dir, `${assetName}.png`);
    if (!fm.fileExists(exactPath)) return null;

    if (!fm.isFileDownloaded(exactPath)) {
      await fm.downloadFileFromiCloud(exactPath);
    }
    return fm.readImage(exactPath);
  } catch (err) {
    console.warn("Scooter image load skipped: " + err);
    return null;
  }
}

function drawBatteryBar(width, height, pct, fillHex) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const track = new Path();
  track.addRoundedRect(new Rect(0, 0, width, height), height / 2, height / 2);
  dc.setFillColor(new Color("#8e929c", 0.28));
  dc.addPath(track);
  dc.fillPath();

  const fillW = Math.max(height, (width * Math.max(0, Math.min(100, pct))) / 100);
  const fill = new Path();
  fill.addRoundedRect(new Rect(0, 0, fillW, height), height / 2, height / 2);
  dc.setFillColor(new Color(fillHex));
  dc.addPath(fill);
  dc.fillPath();
  return dc.getImage();
}

/** Draws circular Lock Screen SoC gauge ring (accessoryCircular) */
function drawCircularGauge(pct, isCharging) {
  const size = 120;
  const cx = size / 2;
  const cy = size / 2;
  const r = 46;
  const stroke = 10;

  const dc = new DrawContext();
  dc.size = new Size(size, size);
  dc.opaque = false;
  dc.respectScreenScale = true;

  // Base track ring
  dc.setStrokeColor(new Color("#ffffff", 0.22));
  dc.setLineWidth(stroke);
  dc.strokeEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));

  // Progress arc via polyline segments (starting at 12 o'clock)
  const steps = Math.max(2, Math.round((pct / 100) * 64));
  const arc = new Path();
  for (let i = 0; i <= steps; i++) {
    const angle = (-Math.PI / 2) + ((i / 64) * 2 * Math.PI);
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) arc.move(new Point(x, y));
    else arc.addLine(new Point(x, y));
  }
  dc.setStrokeColor(Color.white());
  dc.setLineWidth(stroke);
  dc.addPath(arc);
  dc.strokePath();

  // Center percentage text
  dc.setTextColor(Color.white());
  dc.setFont(Font.boldSystemFont(isCharging ? 24 : 28));
  dc.setTextAlignedCenter();
  dc.drawTextInRect(
    isCharging ? `⚡${pct}` : `${pct}%`,
    new Rect(0, cy - (isCharging ? 15 : 17), size, 34)
  );
  return dc.getImage();
}

function addActionIcon(parent, symbolName, label, showLabel, tintOverride, targetUrl) {
  const col = parent.addStack();
  col.layoutVertically();
  col.centerAlignContent();
  col.spacing = 4;
  col.url = targetUrl || CONFIG.deepLinkUrl;

  if (showLabel) {
    col.backgroundColor = THEME.actionBg;
    col.cornerRadius = 12;
    col.borderWidth = 1;
    col.borderColor = THEME.pillBorder;
    col.setPadding(9, 0, 9, 0);
  }

  const sym = SFSymbol.named(symbolName);
  sym.applyFont(Font.mediumSystemFont(15));
  const img = col.addImage(sym.image);
  img.imageSize = new Size(17, 17);
  img.tintColor = tintOverride || THEME.actionTint;

  if (showLabel) {
    const txt = col.addText(label);
    txt.font = Font.mediumSystemFont(10);
    txt.textColor = tintOverride || THEME.textMuted;
  }
}

function renderScooter(container, scooterImg, width, height, fallbackColor) {
  if (scooterImg) {
    const sImg = container.addImage(scooterImg);
    sImg.imageSize = new Size(width, height);
    sImg.applyFittingContentMode();
  } else {
    const sym = SFSymbol.named("scooter");
    sym.applyFont(Font.mediumSystemFont(Math.round(height * 0.48)));
    const fallback = container.addImage(sym.image);
    fallback.imageSize = new Size(Math.round(width * 0.62), Math.round(height * 0.62));
    fallback.applyFittingContentMode();
    fallback.tintColor = fallbackColor;
  }
}

async function buildWidget(family) {
  const data = await loadTelemetry();
  const age = formatAge(data.updatedAt);
  const batHex = batteryHex(data.soc);
  const modeHex = modeAccentHex(data.mode);
  const dotColor = age.stale
    ? new Color("#f5a623")
    : (data.isCharging ? new Color("#2fd673") : new Color(batHex));
  const chargeBoltTint = data.isCharging ? new Color("#2fd673") : null;
  const pctLabel = data.isCharging ? `${data.soc}% ⚡` : `${data.soc}%`;

  const w = new ListWidget();
  w.url = CONFIG.deepLinkUrl;
  // Low-battery-impact read-only cloud cache refresh (20 min target)
  w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);

  // ================= LOCK SCREEN: CIRCULAR =================
  if (family === "accessoryCircular") {
    const g = w.addImage(drawCircularGauge(data.soc, data.isCharging));
    g.applyFittingContentMode();
    return w;
  }

  // ================= LOCK SCREEN: INLINE =================
  if (family === "accessoryInline") {
    const t = w.addText(`${data.modelDef.shortName} · ${pctLabel} · ${data.rangeKm} km`);
    t.font = Font.mediumSystemFont(12);
    return w;
  }

  // ================= LOCK SCREEN: RECTANGULAR =================
  if (family === "accessoryRectangular") {
    const row = w.addStack();
    const title = row.addText(data.modelDef.shortName);
    title.font = Font.boldSystemFont(13);
    row.addSpacer();
    const ageTxt = row.addText(age.label);
    ageTxt.font = Font.mediumSystemFont(10.5);
    ageTxt.textOpacity = 0.7;

    const val = w.addText(`${pctLabel} · ${data.rangeKm} km`);
    val.font = Font.semiboldSystemFont(16);

    w.addSpacer(3);
    const b = w.addImage(drawBatteryBar(148, 6, data.soc, "#ffffff"));
    b.imageSize = new Size(148, 6);
    return w;
  }

  // ================= HOME SCREEN STYLING (Light/Dark Dynamic) =================
  const scooterImg = await loadScooterImage(data.modelDef, data.colorway);
  const bg = new LinearGradient();
  bg.colors = [THEME.bgTop, THEME.bgBot];
  bg.locations = [0, 1];
  w.backgroundGradient = bg;

  const statusText = data.isCharging
    ? (data.soc >= 100 ? `Fully charged · ${age.label}` : `Charging · ${data.etaMin}m left`)
    : (CONFIG.hideLocation
      ? `${age.stale ? "Stale" : "Parked"} · ${age.label}`
      : `${age.stale ? "Stale" : data.location} · ${age.label}`);

  // ================= SMALL (2x2) =================
  if (family === "small") {
    w.setPadding(14, 14, 12, 14);
    const titleRow = w.addStack();
    titleRow.centerAlignContent();
    const title = titleRow.addText(data.modelDef.shortName);
    title.font = Font.semiboldSystemFont(15);
    title.textColor = THEME.textPrimary;
    titleRow.addSpacer();
    const dot = titleRow.addText("●");
    dot.font = Font.systemFont(8);
    dot.textColor = dotColor;

    w.addSpacer(2);
    const meta = w.addText(`${pctLabel} · ${data.rangeKm} km`);
    meta.font = Font.mediumSystemFont(11);
    meta.textColor = data.isCharging ? new Color("#2fd673") : THEME.textMuted;

    w.addSpacer(5);
    const bar = w.addImage(drawBatteryBar(128, 7, data.soc, batHex));
    bar.imageSize = new Size(128, 7);

    w.addSpacer();
    const row = w.addStack();
    row.addSpacer();
    renderScooter(row, scooterImg, 108, 84, THEME.actionTint);
    return w;
  }

  // ================= LARGE (4x4) =================
  if (family === "large") {
    w.setPadding(18, 18, 16, 18);

    const header = w.addStack();
    const leftH = header.addStack();
    leftH.layoutVertically();
    const title = leftH.addText(data.modelDef.name);
    title.font = Font.semiboldSystemFont(18);
    title.textColor = THEME.textPrimary;

    const subRow = leftH.addStack();
    subRow.centerAlignContent();
    subRow.spacing = 5;
    const dot = subRow.addText("●");
    dot.font = Font.systemFont(7.5);
    dot.textColor = dotColor;
    const sub = subRow.addText(statusText);
    sub.font = Font.mediumSystemFont(11.5);
    sub.textColor = age.stale ? new Color("#f5a623") : (data.isCharging ? new Color("#2fd673") : THEME.textMuted);

    header.addSpacer();
    const pill = header.addStack();
    pill.backgroundColor = THEME.pillBg;
    pill.borderWidth = 1;
    pill.borderColor = THEME.pillBorder;
    pill.cornerRadius = 99;
    pill.setPadding(4, 10, 4, 10);
    pill.centerAlignContent();
    const pTxt = pill.addText(`● ${data.mode}`);
    pTxt.font = Font.semiboldSystemFont(10.5);
    pTxt.textColor = new Color(modeHex);

    w.addSpacer(14);
    const batRow = w.addStack();
    batRow.centerAlignContent();
    batRow.spacing = 10;
    const pct = batRow.addText(pctLabel);
    pct.font = Font.boldSystemFont(30);
    pct.textColor = THEME.textPrimary;
    const barImg = batRow.addImage(drawBatteryBar(148, 8, data.soc, batHex));
    barImg.imageSize = new Size(148, 8);
    const rng = batRow.addText(`${data.rangeKm} km`);
    rng.font = Font.mediumSystemFont(12);
    rng.textColor = THEME.textMuted;

    w.addSpacer();
    const hero = w.addStack();
    hero.addSpacer();
    renderScooter(hero, scooterImg, 214, 170, THEME.actionTint);
    hero.addSpacer();
    w.addSpacer();

    // Footer includes Odo, Last ride, and Tyres status
    const telem = w.addStack();
    const footerParts = [
      `Odo: ${data.odometerKm.toLocaleString()} km`,
      `Last: ${data.lastRideKm} km`,
      `Tyres: ${data.tyres}`,
    ];
    footerParts.forEach((label, idx) => {
      const t = telem.addText(label);
      t.font = Font.mediumSystemFont(10.5);
      t.textColor = THEME.textSubtle;
      if (idx < footerParts.length - 1) telem.addSpacer();
    });

    w.addSpacer(10);
    const actions = w.addStack();
    actions.spacing = 8;
    // Honest Ather actions only — boot pop is mechanical (physical key) & LockSafe is OTP-gated in-app
    addActionIcon(actions, "lock.shield", "LockSafe", true, null, CONFIG.deepLinkUrl);
    addActionIcon(actions, "mappin.and.ellipse", "Find", true, null, mapsUrl(data));
    addActionIcon(actions, "bolt", "Charge", true, chargeBoltTint, CONFIG.deepLinkUrl);
    addActionIcon(actions, "arrow.clockwise", "Sync", true, null, CONFIG.deepLinkUrl);
    return w;
  }

  // ================= MEDIUM (4x2 — Default Signature Card) =================
  w.setPadding(16, 16, 11, 16);
  const main = w.addStack();
  main.centerAlignContent();

  const left = main.addStack();
  left.layoutVertically();
  const title = left.addText(data.modelDef.name);
  title.font = Font.semiboldSystemFont(16.5);
  title.textColor = THEME.textPrimary;

  left.addSpacer(2);
  const subRow = left.addStack();
  subRow.centerAlignContent();
  subRow.spacing = 4;
  const dot = subRow.addText("●");
  dot.font = Font.systemFont(7);
  dot.textColor = dotColor;
  const sub = subRow.addText(statusText);
  sub.font = Font.mediumSystemFont(10.8);
  sub.textColor = age.stale ? new Color("#f5a623") : (data.isCharging ? new Color("#2fd673") : THEME.textMuted);

  left.addSpacer(11);
  const pct = left.addText(pctLabel);
  pct.font = Font.boldSystemFont(30);
  pct.textColor = THEME.textPrimary;

  left.addSpacer(4);
  const barRow = left.addStack();
  barRow.centerAlignContent();
  barRow.spacing = 8;
  const barImg = barRow.addImage(drawBatteryBar(66, 9, data.soc, batHex));
  barImg.imageSize = new Size(66, 9);
  const rng = barRow.addText(`${data.rangeKm} km`);
  rng.font = Font.mediumSystemFont(12);
  rng.textColor = THEME.textMuted;

  main.addSpacer();
  const right = main.addStack();
  right.centerAlignContent();
  renderScooter(right, scooterImg, 142, 112, THEME.actionTint);

  w.addSpacer(7);
  const actions = w.addStack();
  actions.centerAlignContent();
  addActionIcon(actions, "lock.shield", "", false, null, CONFIG.deepLinkUrl);
  actions.addSpacer();
  addActionIcon(actions, "mappin.and.ellipse", "", false, null, mapsUrl(data));
  actions.addSpacer();
  addActionIcon(actions, "bolt", "", false, chargeBoltTint, CONFIG.deepLinkUrl);
  actions.addSpacer();
  addActionIcon(actions, "arrow.clockwise", "", false, null, CONFIG.deepLinkUrl);
  return w;
}

const family = config.widgetFamily || "medium";
const widget = await buildWidget(family);
if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (family === "small") {
  await widget.presentSmall();
} else if (family === "large") {
  await widget.presentLarge();
} else if (family === "accessoryCircular") {
  await widget.presentAccessoryCircular();
} else if (family === "accessoryRectangular") {
  await widget.presentAccessoryRectangular();
} else {
  await widget.presentMedium();
}
Script.complete();
