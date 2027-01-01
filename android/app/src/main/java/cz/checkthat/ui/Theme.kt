package cz.checkthat.ui

import android.content.Context
import androidx.annotation.ColorRes
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.graphics.ColorUtils

// One spacing for every row and tile (docs/design/android/odsazeni.html): the highlight or the tile is
// [ROW_MARGIN] from the edge of the screen, and what is seen in it (a box, a stripe, the last digit) starts and
// ends [ROW_PADDING] from its sides. Headings start on the same line.

/** The corners of a tile and of the highlight of a pressed row */
val ROW_SHAPE = RoundedCornerShape(12.dp)
val ROW_MARGIN = 8.dp
val ROW_PADDING = 23.5.dp

/** The empty space a font leaves beside a letter or a digit */
val TEXT_GAP = 0.8.dp

/** From the edge of the screen to a text that is on a line with the content of the rows */
val TEXT_MARGIN = ROW_MARGIN + ROW_PADDING - TEXT_GAP

/** Of text fields and buttons, and of the lines between rows: they end where the highlight's corners do */
val FIELD_MARGIN = ROW_MARGIN + 12.dp

/**
 * A row across the screen with the common spacing. [click] is what makes it clickable. [startGap] and [endGap] are
 * the empty space the first and the last thing in it have around what is seen (around a check box for the finger).
 */
fun Modifier.tile(click: Modifier = Modifier, startGap: Dp = TEXT_GAP, endGap: Dp = TEXT_GAP, fill: Color = Color.Transparent): Modifier =
    fillMaxWidth().padding(horizontal = ROW_MARGIN).clip(ROW_SHAPE).background(fill).then(click)
        .padding(start = ROW_PADDING - startGap, end = ROW_PADDING - endGap)

/** The line between two rows */
@Composable
fun RowLine() = HorizontalDivider(Modifier.padding(horizontal = FIELD_MARGIN), color = MaterialTheme.colorScheme.outlineVariant)

/** Close to the canvas design, for tests and previews; on the phone the colours come from the wallpaper. */
val SampleColors: ColorScheme = darkColorScheme(
    primary = Color(0xFF4A5FD0), onPrimary = Color.White,
    secondaryContainer = Color(0xFF343A66), onSecondaryContainer = Color(0xFFDCE2FF),
    surface = Color(0xFF17151B), onSurface = Color(0xFFF4F2F7), onSurfaceVariant = Color(0xFFADA7B8),
    surfaceContainer = Color(0xFF1F1C24), surfaceContainerHigh = Color(0xFF221F28),
    surfaceContainerHighest = Color(0xFF2E2A35), outline = Color(0xFF8F889B), outlineVariant = Color(0xFF2E2A35),
    background = Color(0xFF17151B), error = Color(0xFFFFB4AB),
)

/** The colours of the system's palettes (android.R.color.system_accent1_200, …) as the wallpaper sets them. */
typealias SystemColors = (Int) -> Color

fun systemColors(context: Context): SystemColors = { id: Int -> Color(context.getColor(id)) }

/** A colour of the same palette in another [tone] (0 black – 100 white), for the ones the system doesn't have. */
fun Color.withTone(tone: Float): Color {
    val hct = FloatArray(3)
    ColorUtils.colorToM3HCT(toArgb(), hct)
    return Color(ColorUtils.M3HCTToColor(hct[0], hct[1], tone))
}

/**
 * The dark scheme made from the wallpaper's palettes, as Material 3 does on Android 12 (dynamicDarkColorScheme31).
 * Not dynamicDarkColorScheme(): from Android 14 it reads the ready-made roles (system_primary_dark, …), which
 * Samsung leaves in the default blue whatever the wallpaper. A palette's number is 1000 - 10 × its tone.
 */
fun wallpaperScheme(system: SystemColors): ColorScheme {
    fun at(@ColorRes id: Int) = system(id)
    val neutral = at(android.R.color.system_neutral2_500)
    val primary = at(android.R.color.system_accent1_200)
    val surface = neutral.withTone(6f)
    val onSurface = at(android.R.color.system_neutral2_100)
    return darkColorScheme(
        primary = primary, onPrimary = at(android.R.color.system_accent1_800),
        primaryContainer = at(android.R.color.system_accent1_700), onPrimaryContainer = at(android.R.color.system_accent1_100),
        inversePrimary = at(android.R.color.system_accent1_600),
        secondary = at(android.R.color.system_accent2_200), onSecondary = at(android.R.color.system_accent2_800),
        secondaryContainer = at(android.R.color.system_accent2_700), onSecondaryContainer = at(android.R.color.system_accent2_100),
        tertiary = at(android.R.color.system_accent3_200), onTertiary = at(android.R.color.system_accent3_800),
        tertiaryContainer = at(android.R.color.system_accent3_700), onTertiaryContainer = at(android.R.color.system_accent3_100),
        background = surface, onBackground = onSurface, surface = surface, onSurface = onSurface,
        surfaceVariant = at(android.R.color.system_neutral2_700), onSurfaceVariant = at(android.R.color.system_neutral2_200),
        surfaceTint = primary, inverseSurface = onSurface, inverseOnSurface = at(android.R.color.system_neutral2_800),
        outline = at(android.R.color.system_neutral2_400), outlineVariant = at(android.R.color.system_neutral2_700),
        surfaceDim = surface, surfaceBright = neutral.withTone(24f), surfaceContainerLowest = neutral.withTone(4f),
        surfaceContainerLow = at(android.R.color.system_neutral2_900), surfaceContainer = neutral.withTone(12f),
        surfaceContainerHigh = neutral.withTone(17f), surfaceContainerHighest = neutral.withTone(22f),
    )
}

/** Made again only when the palette changes (the activity is recreated then anyway). */
@Composable
private fun wallpaperColors(): ColorScheme {
    val context = LocalContext.current
    return remember(context, LocalConfiguration.current) { wallpaperScheme(systemColors(context)) }
}

/** Always dark, colours from the wallpaper (Material You). */
@Composable
fun CheckThatTheme(colors: ColorScheme? = null, content: @Composable () -> Unit) {
    val scheme = colors ?: if (LocalInspectionMode.current) SampleColors else wallpaperColors()
    val view = LocalView.current
    val vibrations = remember(view) { PhoneVibrations(view) }
    MaterialTheme(colorScheme = scheme) {
        CompositionLocalProvider(LocalContentColor provides scheme.onSurface, LocalVibrations provides vibrations, content = content)
    }
}
