package cz.checkthat.logic

import android.graphics.Color
import androidx.core.graphics.ColorUtils
import cz.checkthat.data.BG_COLORS
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.bgArgb
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// The colours of background calendars made from the wallpaper (Material You). The phone counts them and
// sends the real colour to the server, so every device shows the same one.

/** The wallpaper's three accents (system_accent1_200, …) as ARGB; accent1 is the colour of the user's own items. */
data class Wallpaper(val accent1: Int, val accent2: Int, val accent3: Int)

/** How many colours a wallpaper gives. */
const val PALETTE_SIZE = 16

/** Places 1–8: hues around the circle from accent1 (its own tones are too close to the user's items), with the tone. */
private val HUES = listOf(60 to 70, 195 to 70, 270 to 70, 120 to 70, 330 to 55, 150 to 55, 225 to 55, 30 to 55)
/** Places 9–16: the palettes themselves in other tones; closer to each other, so mostly to pick by hand. */
private val TONES = listOf(3 to 80, 3 to 60, 3 to 45, 2 to 80, 2 to 60, 2 to 45, 1 to 60, 1 to 45)
private const val CHROMA = 48f

/** A new calendar's colour should be at least this far (ΔE2000) from the user's items and from the other calendars. */
private const val FAR_ENOUGH = 15.0

/** The colour at [place] (1–16) of the palette this wallpaper gives, as '#RRGGBB'. */
fun Wallpaper.colorAt(place: Int): String {
    fun hct(argb: Int) = FloatArray(3).also { ColorUtils.colorToM3HCT(argb, it) }
    val argb = if (place <= HUES.size) {
        val (shift, tone) = HUES[place - 1]
        ColorUtils.M3HCTToColor((hct(accent1)[0] + shift) % 360, CHROMA, tone.toFloat())
    } else {
        val (palette, tone) = TONES[place - 1 - HUES.size]
        val (hue, chroma) = hct(when (palette) { 1 -> accent1; 2 -> accent2; else -> accent3 })
        ColorUtils.M3HCTToColor(hue, chroma, tone.toFloat())
    }
    return "#%06X".format(argb and 0xFFFFFF)
}

/**
 * The place offered to a new calendar: the first one far enough from the user's own items and from the real colours
 * of all [calendars] (fixed and hidden ones too); when none is, the one that is farthest.
 */
fun Wallpaper.freePlace(calendars: List<BgCalendar>): Int {
    val taken = calendars.filter { it.deletedAt == null }.map { it.argb.toInt() } + accent1
    val distance = (1..PALETTE_SIZE).associateWith { place ->
        val color = bgArgb(colorAt(place)).toInt()
        taken.minOf { colorDistance(color, it) }
    }
    return distance.entries.firstOrNull { it.value >= FAR_ENOUGH }?.key ?: distance.maxBy { it.value }.key
}

/** The fixed colour closest to [hex], for a server that knows no others. */
fun nearestFixed(hex: String): String = BG_COLORS.minBy { colorDistance(bgArgb(it).toInt(), bgArgb(hex).toInt()) }

/** Whether dark text reads better on this colour than white. */
fun darkTextOn(argb: Int): Boolean = ColorUtils.calculateContrast(DARK_TEXT, argb) >= ColorUtils.calculateContrast(Color.WHITE, argb)
const val DARK_TEXT = 0xFF101014.toInt()

/** How different two colours look: CIEDE2000 (1 is barely visible, 10 clear at a glance). */
fun colorDistance(a: Int, b: Int): Double {
    val (l1, a1, b1) = DoubleArray(3).also { ColorUtils.colorToLAB(a, it) }
    val (l2, a2, b2) = DoubleArray(3).also { ColorUtils.colorToLAB(b, it) }
    fun rad(degrees: Double) = Math.toRadians(degrees)
    val meanC7 = ((hypot(a1, b1) + hypot(a2, b2)) / 2).pow(7)
    val g = 1 + 0.5 * (1 - sqrt(meanC7 / (meanC7 + 25.0.pow(7))))
    val c1 = hypot(a1 * g, b1)
    val c2 = hypot(a2 * g, b2)
    fun hue(x: Double, y: Double) = if (x == 0.0 && y == 0.0) 0.0 else (Math.toDegrees(atan2(y, x)) + 360) % 360
    val h1 = hue(a1 * g, b1)
    val h2 = hue(a2 * g, b2)
    val grey = c1 * c2 == 0.0
    val dh = when {
        grey -> 0.0
        abs(h2 - h1) <= 180 -> h2 - h1
        h2 > h1 -> h2 - h1 - 360
        else -> h2 - h1 + 360
    }
    val meanH = when {
        grey -> h1 + h2
        abs(h2 - h1) <= 180 -> (h1 + h2) / 2
        h1 + h2 < 360 -> (h1 + h2 + 360) / 2
        else -> (h1 + h2 - 360) / 2
    }
    val meanL = (l1 + l2) / 2
    val meanC = (c1 + c2) / 2
    val t = 1 - 0.17 * cos(rad(meanH - 30)) + 0.24 * cos(rad(2 * meanH)) + 0.32 * cos(rad(3 * meanH + 6)) - 0.20 * cos(rad(4 * meanH - 63))
    val dL = (l2 - l1) / (1 + 0.015 * (meanL - 50).pow(2) / sqrt(20 + (meanL - 50).pow(2)))
    val dC = (c2 - c1) / (1 + 0.045 * meanC)
    val dH = 2 * sqrt(c1 * c2) * sin(rad(dh / 2)) / (1 + 0.015 * meanC * t)
    val rotation = -2 * sqrt(meanC.pow(7) / (meanC.pow(7) + 25.0.pow(7))) * sin(rad(60 * exp(-((meanH - 275) / 25).pow(2))))
    return sqrt(dL * dL + dC * dC + dH * dH + rotation * dC * dH)
}
