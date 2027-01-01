package cz.checkthat.logic

import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.sin

// How a box is ticked off (docs/design/android/pohyb-a-vibrace.html): a pen writes the tick, a bang fills the box, and the
// ring of the bang settles round it as a clock that runs out. Pure, times in ms, in the logo's field of 24 × 24.

/** The pen touches down, turns, and ends with the bang */
const val TICK_DOWN = 60.0
private const val TICK_CORNER = 165.0
const val TICK_HIT = 330.0
const val TICK_LENGTH = 800.0
const val UNTICK_LENGTH = 200.0
/** A change nobody tapped here: a plain one, as everything small in the app */
const val TICK_QUIET = 180.0
/** How long a ticked row waits after the bang before it leaves */
const val TICK_WAIT = 5000L
/** The ring is settled and starts to run out */
private const val RING_SETTLED = 460.0
/** A row leaves and the gap closes; the next one follows a little later */
private const val AWAY = 260.0
private const val SHUT_FROM = 182.0
private const val SHUT = 240.0
private const val NEXT_AWAY = 45.0
/** A wrong field trembles */
const val SHAKE_LENGTH = 320.0

/** What is drawn at one moment; alphas and shares 0–1, lengths in the field's units. */
data class TickFrame(
    /** Of the box with the tick */
    val scale: Double = 1.0,
    /** The empty box */
    val edge: Double = 1.0,
    /** The filled one; it grows to [size] 1 */
    val fill: Double = 0.0,
    val size: Double = 1.0,
    /** The written part of the tick: x, y of each of its points */
    val pen: List<Double> = emptyList(),
    /** The tick over the filled box, in the colour that is read on it */
    val ink: Double = 0.0,
    val ring: Double = 0.0,
    val ringRadius: Double = 0.0,
    val ringWidth: Double = 0.0,
    val rays: Double = 0.0,
    val rayFrom: Double = 0.0,
    val rayLength: Double = 0.0,
    /** How much of the title is struck through */
    val strike: Double = 0.0,
    /** How far the row has gone grey */
    val grey: Double = 0.0,
)

private fun part(t: Double, from: Double, to: Double) = ((t - from) / (to - from)).coerceIn(0.0, 1.0)
private fun soft(x: Double) = x * x * (3 - 2 * x)
private fun out(x: Double) = 1 - (1 - x).pow(3)

/** One stroke of a pen: down by [a], a turn, and up by [b], [past] the end. */
private fun pen(a: Double, b: Double, past: Double = 0.0): List<Double> {
    if (a <= 0) return emptyList()
    val x = 19 + 2.6 * past
    val y = 7 - 2.9 * past
    val down = listOf(5.0, 12.0, 5 + 5 * a, 12 + 5 * a)
    return if (b > 0) down + listOf(10 + (x - 10) * b, 17 + (y - 17) * b) else down
}

/** The time [t] after a tap that ticked the box off. */
fun tickFrame(t: Double): TickFrame {
    if (t <= 0) return TickFrame()
    val after = t - TICK_HIT
    val hit = part(t, TICK_HIT, TICK_HIT + 70)
    val wave = part(t, TICK_HIT, TICK_HIT + 380)
    return TickFrame(
        scale = when {
            t >= TICK_LENGTH -> 1.0
            after < 0 -> 1 - 0.14 * out(part(t, 0.0, 110.0))
            else -> 1 + 0.24 * exp(-after / 95) * cos(after / 62 + 0.9) * (after / 40).coerceAtMost(1.0) - 0.14 * (1 - after / 40).coerceAtLeast(0.0)
        },
        edge = 1 - hit,
        fill = if (after > 0) 1.0 else 0.0,
        size = 0.3 + 0.7 * out(hit),
        // The flick starts slowly and runs a little past its end
        pen = pen(soft(part(t, TICK_DOWN, TICK_CORNER)), part(t, TICK_CORNER + 15, TICK_HIT).pow(1.9),
            part(t, 290.0, TICK_HIT) * (1 - out(part(t, TICK_HIT, TICK_HIT + 130)))),
        ink = if (after > 0) 1.0 else 0.0,
        ring = if (after > 0) 1 - 0.25 * wave else 0.0,
        ringRadius = 11 + 7.5 * out(part(t, TICK_HIT, TICK_HIT + 220)) - 3 * soft(part(t, TICK_HIT + 180, TICK_HIT + RING_SETTLED)),
        ringWidth = 1.7 + 1.5 * (1 - wave),
        rays = if (after > 0) 1 - wave else 0.0,
        rayFrom = 15 + 6 * out(wave),
        rayLength = 3.5 * (1 - wave),
        strike = out(part(t, TICK_HIT, TICK_HIT + 230)),
        grey = soft(part(t, TICK_HIT + 120, TICK_LENGTH)),
    )
}

/** The time [t] after the tick was taken back; it had got to [from] before. Calm: everything goes the way it came. */
fun untickFrame(t: Double, from: Double = TICK_LENGTH): TickFrame {
    if (t >= UNTICK_LENGTH) return TickFrame()
    val k = 1 - soft(part(t, 0.0, UNTICK_LENGTH))
    // Not filled yet: the pen goes back
    if (from <= TICK_HIT) return tickFrame(from * k)
    val was = tickFrame(from)
    return was.copy(
        scale = 1 + (was.scale - 1) * k - 0.08 * sin(PI * part(t, 0.0, UNTICK_LENGTH)),
        edge = 1 - (1 - was.edge) * k, fill = k, ink = k, pen = pen(part(k, 0.0, 0.35), part(k, 0.35, 1.0)),
        ring = was.ring * k, rays = was.rays * k, strike = was.strike * k, grey = was.grey * k,
    )
}

/** A short change without the bang, [k] 0–1: ticking in a selection, or a change from elsewhere. */
fun quietTickFrame(k: Double): TickFrame =
    if (k <= 0) TickFrame()
    else TickFrame(edge = 1 - k, fill = k, ink = 1.0, pen = pen(part(k, 0.0, 1 / 3.0), part(k, 1 / 3.0, 1.0)), strike = k, grey = k)

/** How far to the side a wrong field is the time [t] after the mistake, −1–1. */
fun shaken(t: Double): Double = if (t <= 0 || t >= SHAKE_LENGTH) 0.0 else sin(t / SHAKE_LENGTH * PI * 4) * (1 - t / SHAKE_LENGTH)

/**
 * The ticked rows that wait for a moment when they can still be taken back. All of them leave together, [wait] after the
 * last tick, so the list never moves while more are being ticked off.
 */
data class Waiting(val rows: Map<String, Row> = emptyMap(), val due: Long = 0, val wait: Long = TICK_WAIT) {
    /** The ring had [was] of itself left at [reset], when it started to fill up again. */
    data class Row(val was: Double, val reset: Long)

    fun ticked(id: String, now: Long, wait: Long = this.wait, still: Boolean = false) = Waiting(
        rows.mapValues { Row(left(it.key, now), now) } + (id to Row(1.0, now)),
        now + wait + if (still) 0 else TICK_HIT.toLong(), wait,
    )

    fun back(ids: Collection<String>) = copy(rows = rows - ids.toSet())

    /** How much of the ring of [id] is left, 0–1. */
    fun left(id: String, now: Long): Double {
        val row = rows[id] ?: return 0.0
        val real = ((due - now) / (wait - RING_SETTLED)).coerceIn(0.0, 1.0)
        return row.was + (real - row.was) * out(part((now - row.reset).toDouble(), 0.0, 220.0))
    }

    /** The same by whole seconds, with animations switched off. */
    fun leftBySeconds(id: String, now: Long): Double =
        if (id in rows) (ceil((due - now) / 1000.0) * 1000 / wait).coerceIn(0.0, 1.0) else 0.0

    /** One of the last whole seconds began between two moments; the one that begins with the bang isn't felt. */
    fun secondPassed(before: Long, now: Long): Boolean =
        rows.isNotEmpty() && (1..(if (wait > TICK_WAIT) TICK_WAIT else TICK_WAIT - 1) / 1000).any { before < due - it * 1000 && now >= due - it * 1000 }

    /** The ring swells a little with every second, as the phone ticks. */
    fun beat(now: Long): Double {
        val rest = due - now
        if (rows.isEmpty() || rest <= 0 || rest > TICK_WAIT - 1000) return 0.0
        return exp(-(1000 - ((rest - 1) % 1000 + 1)) / 110.0)
    }
}

/** How far the row number [i] of those that leave has gone to the side, and how far its gap has closed; [t] from the start. */
fun rowAway(t: Double, i: Int): Double = soft(part(t - i * NEXT_AWAY, 0.0, AWAY))
fun gapShut(t: Double, i: Int): Double = soft(part(t - i * NEXT_AWAY, SHUT_FROM, SHUT_FROM + SHUT))
fun leavingLength(rows: Int): Double = SHUT_FROM + SHUT + (rows - 1).coerceAtLeast(0) * NEXT_AWAY
