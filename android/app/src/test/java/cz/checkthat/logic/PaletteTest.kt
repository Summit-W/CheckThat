package cz.checkthat.logic

import android.app.Application
import android.graphics.Color
import androidx.core.graphics.ColorUtils
import cz.checkthat.data.BG_COLORS
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.bgArgb
import cz.checkthat.ui.PINK
import cz.checkthat.ui.textOn
import cz.checkthat.ui.wallpaperOf
import cz.checkthat.widget.chipColor
import androidx.compose.ui.graphics.toArgb
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35])
class PaletteTest {
    private val hues = (0 until 360 step 15).map { it.toFloat() }
    private fun argb(hex: String) = bgArgb(hex).toInt()
    private fun calendar(color: String, palette: Int? = null, hidden: Boolean = false) =
        BgCalendar(id = color, name = color, color = color, palette = palette, hidden = hidden)

    @Test fun distanceIsCiede2000() {
        // Known pairs (Sharma et al. give Lab values; these are the same formula on sRGB)
        assertEquals(0.0, colorDistance(Color.RED, Color.RED), 1e-6)
        assertEquals(100.0, colorDistance(Color.BLACK, Color.WHITE), 0.01)
        assertEquals(52.88, colorDistance(Color.RED, Color.BLUE), 0.1)
        assertEquals(86.6, colorDistance(Color.RED, Color.GREEN), 0.1)
    }

    @Test fun firstEightAreFarApart() {
        for (hue in hues) {
            val wallpaper = wallpaperOf(hue)
            val colors = listOf(wallpaper.accent1) + (1..8).map { argb(wallpaper.colorAt(it)) }
            for (i in colors.indices) for (j in 0 until i) {
                val distance = colorDistance(colors[i], colors[j])
                assertTrue("hue $hue: places $j and $i are $distance apart", distance >= 16.5)
            }
        }
    }

    @Test fun textReadsOnAllOfThem() {
        for (hue in hues) for (place in 1..PALETTE_SIZE) for (darker in listOf(false, true)) {
            val fill = chipColor(bgArgb(wallpaperOf(hue).colorAt(place)), darker)
            val contrast = ColorUtils.calculateContrast(textOn(fill).toArgb(), fill.toArgb())
            assertTrue("hue $hue, place $place, darker $darker: $contrast", contrast >= 4.3)
        }
        // Dark on all the fixed ones but burgundy
        for (hex in BG_COLORS) assertEquals(hex, hex != "#B04A6E", darkTextOn(argb(hex)))
    }

    @Test fun newCalendarAvoidsWhatIsThere() {
        val pink = wallpaperOf(PINK)
        assertEquals(1, pink.freePlace(emptyList()))
        // Gold and blue are too close to the fixed yellow and light blue, hidden or not
        assertEquals(3, pink.freePlace(listOf(calendar("#C9A43A"), calendar("#5BB8E8", hidden = true))))
        assertEquals(1, pink.freePlace(listOf(calendar("#C9A43A").copy(deletedAt = "x"))))
        // With all places taken, still some place
        val all = (1..PALETTE_SIZE).map { calendar(pink.colorAt(it), it) }
        assertTrue(pink.freePlace(all) in 1..PALETTE_SIZE)
        assertEquals("#C9A43A", nearestFixed(pink.colorAt(1)))
    }
}
