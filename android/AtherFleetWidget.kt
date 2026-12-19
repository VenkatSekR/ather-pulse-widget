package com.atherwidget.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import androidx.glance.color.ColorProvider as DayNightColorProvider
import com.atherwidget.R
import java.text.NumberFormat
import java.util.Locale

/**
 * AtherPulse — Minimal Android Home Screen Widget (Jetpack Glance)
 *
 * Mirror of IOS/AtherFleetWidget.js:
 * - Responsive Small (2x2), Medium (4x2), Large (4x4)
 * - Auto Light / Dark theme via DayNight ColorProviders
 * - Read-only cached state (30-min refresh budget, zero scooter wake-ups)
 * - Last-synced timestamp + amber dot when data is stale (>30 mins)
 * - Dynamic charging indicator (⚡ + emerald green bolt tint)
 * - Actionable deep links to Ather app or Google Maps
 * - Neutral fallback drawables for unmapped colourways (never wrong red!)
 */

data class AtherTelemetry(
    val modelKey: String = "450x",
    val colorway: String = "cosmic-black",
    val soc: Int = 84,
    val isCharging: Boolean = false,
    val etaMin: Int = 28,
    val mode: String = "Warp",
    val location: String = "Home",
    val hideLocation: Boolean = false,
    val odometerKm: Int = 4820,
    val lastRideKm: Int = 14,
    val tyres: String = "OK",
    val lat: Double? = null,
    val lng: Double? = null,
    val updatedAtEpochMs: Long = System.currentTimeMillis() - 2 * 60 * 1000L,
)

data class ModelSpec(
    val name: String,
    val shortName: String,
    val defaultDrawableRes: Int,
    val modeRangeAt100: Map<String, Int>,
)

object AtherFleetCatalog {
    val models: Map<String, ModelSpec> = mapOf(
        "450x" to ModelSpec(
            name = "Ather 450X",
            shortName = "450X",
            defaultDrawableRes = R.drawable.cosmic_black,
            modeRangeAt100 = mapOf("SmartEco" to 110, "Eco" to 105, "Ride" to 90, "Sport" to 85, "Warp" to 75),
        ),
        "450x-overtones" to ModelSpec(
            name = "450X Overtones",
            shortName = "450X",
            defaultDrawableRes = R.drawable.cosmic_black,
            modeRangeAt100 = mapOf("SmartEco" to 110, "Eco" to 105, "Ride" to 90, "Sport" to 85, "Warp" to 75),
        ),
        "450s" to ModelSpec(
            name = "Ather 450S",
            shortName = "450S",
            defaultDrawableRes = R.drawable.cosmic_black,
            modeRangeAt100 = mapOf("SmartEco" to 96, "Eco" to 90, "Ride" to 77, "Sport" to 70),
        ),
        "450-apex" to ModelSpec(
            name = "450 Apex",
            shortName = "Apex",
            defaultDrawableRes = R.drawable.apex_indium_blue,
            modeRangeAt100 = mapOf("SmartEco" to 110, "Eco" to 105, "Ride" to 90, "Sport" to 85, "Warp+" to 75),
        ),
        "rizta" to ModelSpec(
            name = "Ather Rizta Z",
            shortName = "Rizta",
            defaultDrawableRes = R.drawable.rizta_pangong_blue_duo,
            modeRangeAt100 = mapOf("SmartEco" to 125, "Zip" to 100),
        ),
        "konarc" to ModelSpec(
            name = "Ather Konarc",
            shortName = "Konarc",
            defaultDrawableRes = R.drawable.konarc_lumen_copper,
            modeRangeAt100 = mapOf("Eco" to 130, "Normal" to 112, "Sport" to 96),
        ),
    )

    // Neutralized missing colorways — dark/matte shades fall back to cosmic_black, never true_red
    fun resolveDrawable(modelKey: String, colorway: String): Int {
        val model = models[modelKey] ?: return R.drawable.cosmic_black
        return when (colorway) {
            "cosmic-black", "space-grey", "stealth-blue", "hyper-sand", "overtones-space-grey" ->
                if (modelKey.startsWith("450")) R.drawable.cosmic_black else model.defaultDrawableRes
            "true-red" -> if (modelKey.startsWith("450")) R.drawable.true_red else model.defaultDrawableRes
            "still-white", "lunar-grey", "overtones-lunar-grey", "overtones-still-white" ->
                if (modelKey.startsWith("450")) R.drawable.still_white else model.defaultDrawableRes
            "salt-green" -> R.drawable.salt_green
            "indium-blue" -> R.drawable.apex_indium_blue
            "pangong-blue-duo" -> R.drawable.rizta_pangong_blue_duo
            "lumen-copper" -> R.drawable.konarc_lumen_copper
            else -> model.defaultDrawableRes
        }
    }
}

private object AtherTheme {
    val bgCard = DayNightColorProvider(day = Color(0xFFF3F5F8), night = Color(0xFF15161A))
    val textPrimary = DayNightColorProvider(day = Color(0xFF111318), night = Color(0xFFF5F5F7))
    val textMuted = DayNightColorProvider(day = Color(0xB33C3F47), night = Color(0x9EEBEBF5))
    val textSubtle = DayNightColorProvider(day = Color(0x8A4B505C), night = Color(0x70EBEBF5))
    val pillBg = DayNightColorProvider(day = Color(0x0D000000), night = Color(0x12FFFFFF))
    val trackBg = DayNightColorProvider(day = Color(0x1F000000), night = Color(0x24FFFFFF))
    val emerald = Color(0xFF2FD673)
    val amber = Color(0xFFF5A623)
    val red = Color(0xFFFF453A)
    val warp = Color(0xFFFF5C4D)
    val warpPlus = Color(0xFFFF6B2B)
}

class AtherFleetWidget : GlanceAppWidget() {

    companion object {
        private val SMALL_SIZE = DpSize(140.dp, 140.dp)
        private val MEDIUM_SIZE = DpSize(280.dp, 140.dp)
        private val LARGE_SIZE = DpSize(280.dp, 280.dp)
        private const val STALE_AFTER_MS = 30 * 60 * 1000L
        private const val ATHER_DEEP_LINK = "ather://"
    }

    override val sizeMode: SizeMode = SizeMode.Responsive(setOf(SMALL_SIZE, MEDIUM_SIZE, LARGE_SIZE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        // Sample read-only payload; replace with DataStore / EncryptedSharedPreferences cache
        val data = AtherTelemetry()
        provideContent {
            GlanceTheme {
                WidgetRoot(data)
            }
        }
    }

    private fun openAtherIntent(): Intent =
        Intent(Intent.ACTION_VIEW, Uri.parse(ATHER_DEEP_LINK)).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }

    private fun openMapsIntent(data: AtherTelemetry, modelName: String): Intent {
        val uri = if (data.lat != null && data.lng != null) {
            Uri.parse("geo:${data.lat},${data.lng}?q=${data.lat},${data.lng}(${Uri.encode(modelName)})")
        } else {
            Uri.parse(ATHER_DEEP_LINK)
        }
        return Intent(Intent.ACTION_VIEW, uri).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK }
    }

    private fun formatAge(updatedAtMs: Long): Pair<String, Boolean> {
        val mins = ((System.currentTimeMillis() - updatedAtMs) / 60000L).coerceAtLeast(0L)
        return when {
            mins < 1L -> "just now" to false
            mins < 60L -> "${mins}m ago" to (mins > 30L)
            else -> "${mins / 60L}h ago" to true
        }
    }

    private fun batteryColor(soc: Int): Color = when {
        soc <= 12 -> AtherTheme.red
        soc <= 25 -> AtherTheme.amber
        else -> AtherTheme.emerald
    }

    private fun modeColor(mode: String): Color = when (mode) {
        "Warp+" -> AtherTheme.warpPlus
        "Warp" -> AtherTheme.warp
        else -> AtherTheme.emerald
    }

    @Composable
    private fun WidgetRoot(data: AtherTelemetry) {
        val size = LocalSize.current
        val model = AtherFleetCatalog.models[data.modelKey] ?: AtherFleetCatalog.models.getValue("450x")
        val maxRange = model.modeRangeAt100[data.mode] ?: model.modeRangeAt100.values.first()
        val rangeKm = ((data.soc / 100f) * maxRange).toInt()
        val (ageLabel, isStale) = formatAge(data.updatedAtEpochMs)
        val dotColor = if (isStale) AtherTheme.amber else batteryColor(data.soc)
        val pctLabel = if (data.isCharging) "${data.soc}% ⚡" else "${data.soc}%"
        val statusText = when {
            data.isCharging && data.soc >= 100 -> "Fully charged · $ageLabel"
            data.isCharging -> "Charging · ${data.etaMin}m left"
            data.hideLocation -> "${if (isStale) "Stale" else "Parked"} · $ageLabel"
            else -> "${if (isStale) "Stale" else data.location} · $ageLabel"
        }
        val scooterRes = AtherFleetCatalog.resolveDrawable(data.modelKey, data.colorway)

        Box(
            modifier = GlanceModifier
                .fillMaxSize()
                .cornerRadius(24.dp)
                .background(AtherTheme.bgCard)
                .clickable(actionStartActivity(openAtherIntent()))
                .padding(14.dp),
        ) {
            when {
                size.width < 220.dp -> SmallLayout(model, pctLabel, rangeKm, data.soc, dotColor, scooterRes)
                size.height >= 240.dp -> LargeLayout(data, model, statusText, pctLabel, rangeKm, dotColor, scooterRes)
                else -> MediumLayout(data, model, statusText, pctLabel, rangeKm, dotColor, scooterRes)
            }
        }
    }

    @Composable
    private fun SmallLayout(
        model: ModelSpec,
        pctLabel: String,
        rangeKm: Int,
        soc: Int,
        dotColor: Color,
        scooterRes: Int,
    ) {
        Column(modifier = GlanceModifier.fillMaxSize()) {
            Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = model.shortName,
                    style = TextStyle(color = AtherTheme.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                )
                Spacer(modifier = GlanceModifier.defaultWeight())
                Text(text = "●", style = TextStyle(color = ColorProvider(dotColor), fontSize = 9.sp))
            }
            Text(
                text = "$pctLabel · $rangeKm km",
                style = TextStyle(color = AtherTheme.textMuted, fontSize = 11.sp),
            )
            Spacer(modifier = GlanceModifier.height(6.dp))
            BatteryBar(soc = soc, widthDp = 116)
            Spacer(modifier = GlanceModifier.defaultWeight())
            Row(modifier = GlanceModifier.fillMaxWidth(), horizontalAlignment = Alignment.End) {
                Image(
                    provider = ImageProvider(scooterRes),
                    contentDescription = model.name,
                    contentScale = ContentScale.Fit,
                    modifier = GlanceModifier.width(104.dp).height(76.dp),
                )
            }
        }
    }

    @Composable
    private fun MediumLayout(
        data: AtherTelemetry,
        model: ModelSpec,
        statusText: String,
        pctLabel: String,
        rangeKm: Int,
        dotColor: Color,
        scooterRes: Int,
    ) {
        Column(modifier = GlanceModifier.fillMaxSize()) {
            Row(modifier = GlanceModifier.fillMaxWidth().defaultWeight(), verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = model.name,
                        style = TextStyle(color = AtherTheme.textPrimary, fontSize = 16.sp, fontWeight = FontWeight.Bold),
                    )
                    Text(
                        text = "● $statusText",
                        style = TextStyle(color = if (data.isCharging) ColorProvider(AtherTheme.emerald) else AtherTheme.textMuted, fontSize = 10.5.sp),
                    )
                    Spacer(modifier = GlanceModifier.height(10.dp))
                    Text(
                        text = pctLabel,
                        style = TextStyle(color = AtherTheme.textPrimary, fontSize = 28.sp, fontWeight = FontWeight.Bold),
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        BatteryBar(soc = data.soc, widthDp = 62)
                        Spacer(modifier = GlanceModifier.width(7.dp))
                        Text(
                            text = "$rangeKm km",
                            style = TextStyle(color = AtherTheme.textMuted, fontSize = 11.sp),
                        )
                    }
                }
                Image(
                    provider = ImageProvider(scooterRes),
                    contentDescription = model.name,
                    contentScale = ContentScale.Fit,
                    modifier = GlanceModifier.width(136.dp).height(104.dp),
                )
            }
            Spacer(modifier = GlanceModifier.height(6.dp))
            ActionStrip(data, model.name, compact = true)
        }
    }

    @Composable
    private fun LargeLayout(
        data: AtherTelemetry,
        model: ModelSpec,
        statusText: String,
        pctLabel: String,
        rangeKm: Int,
        dotColor: Color,
        scooterRes: Int,
    ) {
        val odoFmt = NumberFormat.getIntegerInstance(Locale.getDefault()).format(data.odometerKm)
        Column(modifier = GlanceModifier.fillMaxSize()) {
            Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = model.name,
                        style = TextStyle(color = AtherTheme.textPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold),
                    )
                    Text(
                        text = "● $statusText",
                        style = TextStyle(color = ColorProvider(dotColor), fontSize = 11.sp),
                    )
                }
                Box(
                    modifier = GlanceModifier
                        .cornerRadius(99.dp)
                        .background(AtherTheme.pillBg)
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                ) {
                    Text(
                        text = "● ${data.mode}",
                        style = TextStyle(color = ColorProvider(modeColor(data.mode)), fontSize = 10.5.sp, fontWeight = FontWeight.Medium),
                    )
                }
            }
            Spacer(modifier = GlanceModifier.height(10.dp))
            Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = pctLabel,
                    style = TextStyle(color = AtherTheme.textPrimary, fontSize = 30.sp, fontWeight = FontWeight.Bold),
                )
                Spacer(modifier = GlanceModifier.width(10.dp))
                BatteryBar(soc = data.soc, widthDp = 128)
                Spacer(modifier = GlanceModifier.width(10.dp))
                Text(
                    text = "$rangeKm km",
                    style = TextStyle(color = AtherTheme.textMuted, fontSize = 12.sp),
                )
            }
            Spacer(modifier = GlanceModifier.defaultWeight())
            Row(modifier = GlanceModifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Image(
                    provider = ImageProvider(scooterRes),
                    contentDescription = model.name,
                    contentScale = ContentScale.Fit,
                    modifier = GlanceModifier.width(210.dp).height(152.dp),
                )
            }
            Spacer(modifier = GlanceModifier.defaultWeight())
            Row(modifier = GlanceModifier.fillMaxWidth()) {
                Text("Odo: $odoFmt km", style = TextStyle(color = AtherTheme.textSubtle, fontSize = 10.5.sp))
                Spacer(modifier = GlanceModifier.defaultWeight())
                Text("Last: ${data.lastRideKm} km", style = TextStyle(color = AtherTheme.textSubtle, fontSize = 10.5.sp))
                Spacer(modifier = GlanceModifier.defaultWeight())
                Text("Tyres: ${data.tyres}", style = TextStyle(color = AtherTheme.textSubtle, fontSize = 10.5.sp))
            }
            Spacer(modifier = GlanceModifier.height(10.dp))
            ActionStrip(data, model.name, compact = false)
        }
    }

    @Composable
    private fun BatteryBar(soc: Int, widthDp: Int) {
        val fillDp = ((soc.coerceIn(4, 100) / 100f) * widthDp).dp
        Box(
            modifier = GlanceModifier
                .width(widthDp.dp)
                .height(8.dp)
                .cornerRadius(99.dp)
                .background(AtherTheme.trackBg),
        ) {
            Box(
                modifier = GlanceModifier
                    .width(fillDp)
                    .height(8.dp)
                    .cornerRadius(99.dp)
                    .background(batteryColor(soc)),
            ) {}
        }
    }

    @Composable
    private fun ActionStrip(data: AtherTelemetry, modelName: String, compact: Boolean) {
        // Real Ather-supported actions only (boot latch is mechanical; LockSafe opens the Ather app OTP flow)
        val items = listOf(
            Triple("LockSafe", "🛡", openAtherIntent()),
            Triple("Find", "📍", openMapsIntent(data, modelName)),
            Triple("Charge", "⚡", openAtherIntent()),
            Triple("Sync", "↻", openAtherIntent()),
        )
        Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            items.forEachIndexed { idx, (label, glyph, intent) ->
                val isActiveCharge = label == "Charge" && data.isCharging
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = GlanceModifier
                        .defaultWeight()
                        .height(if (compact) 28.dp else 44.dp)
                        .cornerRadius(if (compact) 8.dp else 12.dp)
                        .background(if (!compact) AtherTheme.pillBg else ColorProvider(Color.Transparent))
                        .clickable(actionStartActivity(intent)),
                ) {
                    Text(
                        text = if (compact) glyph else "$glyph $label",
                        style = TextStyle(
                            color = if (isActiveCharge) ColorProvider(AtherTheme.emerald) else AtherTheme.textMuted,
                            fontSize = if (compact) 13.sp else 11.sp,
                            fontWeight = FontWeight.Medium,
                        ),
                    )
                }
                if (idx < items.lastIndex && !compact) Spacer(modifier = GlanceModifier.width(6.dp))
            }
        }
    }
}

class AtherFleetWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = AtherFleetWidget()
}
