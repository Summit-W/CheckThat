package cz.checkthat.ui

import android.app.Application
import android.content.res.Resources
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.core.graphics.ColorUtils
import cz.checkthat.logic.Wallpaper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.math.abs

/**
 * The palettes a phone makes from a wallpaper of this [hue]. Asking for anything but a palette fails: the roles
 * (system_primary_dark, …) stay blue on Samsung whatever the wallpaper is.
 */
fun paletteOf(hue: Float): SystemColors = { id ->
    val name = Resources.getSystem().getResourceEntryName(id)
    val (palette, number) = Regex("system_(accent[123]|neutral[12])_(\\d+)").matchEntire(name)?.destructured
        ?: error("$name is not a palette")
    val (shift, chroma) = when (palette) {
        "accent1" -> 0f to 36f
        "accent2" -> 0f to 16f
        "accent3" -> 60f to 24f
        "neutral1" -> 0f to 6f
        else -> 0f to 8f
    }
    Color(ColorUtils.M3HCTToColor((hue + shift) % 360, chroma, 100 - number.toInt() / 10f))
}

/** The accents of the same wallpaper, as the calendars' colours are made from them. */
fun wallpaperOf(hue: Float): Wallpaper = paletteOf(hue).let { palette ->
    Wallpaper(palette(android.R.color.system_accent1_200).toArgb(), palette(android.R.color.system_accent2_200).toArgb(),
        palette(android.R.color.system_accent3_200).toArgb())
}

const val PINK = 25f
const val BLUE = 275f

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35])
class ThemeTest {
    @Test fun schemeComesFromThePalettes() {
        for (hue in listOf(PINK, BLUE)) {
            val palette = paletteOf(hue)
            val scheme = wallpaperScheme(palette)
            assertEquals(palette(android.R.color.system_accent1_200), scheme.primary)
            assertEquals(palette(android.R.color.system_accent1_800), scheme.onPrimary)
            assertEquals(palette(android.R.color.system_accent3_700), scheme.tertiaryContainer)
            // The tones a palette lacks, in its hue
            for ((color, tone) in listOf(scheme.surface to 6f, scheme.surfaceContainer to 12f, scheme.surfaceContainerHighest to 22f)) {
                val hct = FloatArray(3)
                ColorUtils.colorToM3HCT(color.toArgb(), hct)
                assertEquals(tone, hct[2], 0.6f)
                assertTrue("hue ${hct[0]}", abs(hct[0] - hue) < 15)
            }
        }
    }
}
