package cz.checkthat.logic

import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

// How the logo moves as the sync button, the same as in logic.js (docs/design/logo/logo-a-synchronizace.html):
// a disc with two clock hands cut out of it, in a field of 24 × 24; times in ms, angles in degrees clockwise
// from the right. When it moves is in SyncTile.

internal const val LOGO_CHARGE = 2100.0
internal const val LOGO_BOOM = 620.0
internal const val LOGO_HOLD = 620.0
internal const val LOGO_BACK = 460.0
internal const val LOGO_BRAKE = 1600.0
internal const val LOGO_CROSS = 340.0
internal const val LOGO_PATIENCE = 1000.0
/** The full speed of the hands in degrees per ms, and what a display can still show of it */
private val TOP = doubleArrayOf(5.2, 3.7)
private val CALM = doubleArrayOf(0.3, 0.4)
private val TAIL = doubleArrayOf(1.75, 1.2)

private class Hands(val la: Double, val lb: Double, val x: Double, val y: Double, val w: Double) {
    fun to(q: Hands, k: Double) = Hands(mix(la, q.la, k), mix(lb, q.lb, k), mix(x, q.x, k), mix(y, q.y, k), mix(w, q.w, k))
}
private val REST = Hands(4.4, 11.4, 11.6, 12.3, 3.0)
private val SPIN = Hands(4.8, 6.2, 12.0, 12.0, 2.7)
private val TICK = Hands(3.8, 7.4, 10.5, 15.0, 2.8)

/** Something that goes on with the logo. */
data class LogoRun(
    val kind: Kind,
    /** Crossed out before */
    val was: Boolean = false,
    /** When the server answered, ms from the start; -1 not yet */
    val answer: Double = -1.0,
    /** Ends crossed out */
    val problem: Boolean = false,
) {
    /** Quiet: a sync nobody asked for; Cross: only the line comes or goes; Still: a tap with animations switched off. */
    enum class Kind { Rest, Tap, Quiet, Cross, Still }

    val answered: Boolean get() = answer >= 0
    val length: Double get() = when {
        kind == Kind.Rest -> 0.0
        kind == Kind.Cross -> LOGO_CROSS
        !answered -> Double.POSITIVE_INFINITY
        kind == Kind.Still -> answer + if (problem) 0.0 else LOGO_BOOM + LOGO_HOLD
        problem -> answer + LOGO_BRAKE + LOGO_CROSS
        kind == Kind.Tap -> answer + LOGO_BOOM + LOGO_HOLD + LOGO_BACK
        else -> answer + LOGO_BRAKE
    }
}

/**
 * What the logo is drawn from, one over another: a circle ([width] 0: filled) or lines with round ends, all of them as
 * one shape (x1, y1, x2, y2 one after another).
 */
class LogoShape(val tone: Tone, val alpha: Double, val width: Double, val at: DoubleArray?, val r: Double, val lines: DoubleArray?) {
    /** Cut takes away what is under it */
    enum class Tone { Disc, Color, Cut }
}

/** [bright] and [grey] (0–1) mix white and then grey into the colour of the disc. */
class LogoFrame(val bright: Double, val grey: Double, val shapes: List<LogoShape>)

private fun part(x: Double) = x.coerceIn(0.0, 1.0)
private fun mix(a: Double, b: Double, k: Double) = a + (b - a) * k
private fun easeInOut(x: Double) = part(x).let { if (it < 0.5) 4 * it * it * it else 1 - (-2 * it + 2).pow(3) / 2 }

/** How far hand [i] has turned after a tap: faster and faster, then at the full speed. */
private fun woundUp(i: Int, t: Double): Double {
    val c = min(t, LOGO_CHARGE)
    return TOP[i] * c * c * c * c / (4 * LOGO_CHARGE * LOGO_CHARGE * LOGO_CHARGE) + TOP[i] * (t - c)
}

private fun turnedCalmly(i: Int, t: Double) = CALM[i] * (t - 200 * (1 - exp(-t / 200)))

/** Braking from [speed], having turned by [over]: always forward, slower and slower, and it stops exactly at rest. The angle and the speed. */
private fun braked(speed: Double, over: Double, p: Double, calm: Boolean): Pair<Double, Double> {
    val left = speed * LOGO_BRAKE
    val from = over % 360
    val way = (if (calm) ceil((left / 4 + from) / 360) else floor((left / 3 + from) / 360 + 0.5)) * 360 - from
    val e = left / way
    return from + way * (1 - (1 - p).pow(e)) to (1 - p).pow(e - 1)
}

private class LogoPose {
    var hands = REST
    var a = -90.0
    var b = 0.0
    var bright = 0.0
    var shake = 0.0
    var scale = 1.0
    var fan = 0.0
    val sweep = doubleArrayOf(0.0, 0.0)
    var blur = 0.0
    val tails = doubleArrayOf(0.0, 0.0)
    var ring = 0.0
    var slash = 0.0
    var grey = 0.0

    fun sweep(a: Double, b: Double) { sweep[0] = TOP[0] * a * 45; sweep[1] = TOP[1] * b * 45 }
    fun tick() { hands = TICK; a = -135.0; b = -45.0 }
    /** The crossing line of the last time goes as something new starts */
    fun leaving(was: Boolean, t: Double) {
        slash = if (was) 1 - easeInOut(t / 240) else 0.0
        grey = if (was) 1 - easeInOut(t / 320) else 0.0
    }
    fun arriving(s: Double) {
        slash = easeInOut(s / LOGO_CROSS)
        grey = easeInOut(s / LOGO_CROSS * 1.2)
    }
    /** Waiting at the full speed: a slow breath in the light and in the shaking, no loop and no seam */
    fun strain(w: Double) {
        val k = easeInOut(w / 500) * (0.5 - 0.5 * cos(w / 1900 * PI * 2))
        bright = 0.96 - 0.26 * k
        shake = 0.95 - 0.4 * k
        scale = 0.87 + 0.04 * k
    }
}

/** Where everything is at the time [t] of a run. */
private fun logoPose(run: LogoRun, t: Double) = LogoPose().apply {
    val answered = run.answered && t >= run.answer
    val s = t - run.answer
    when (run.kind) {
        LogoRun.Kind.Rest -> if (run.problem) { slash = 1.0; grey = 1.0 }
        LogoRun.Kind.Still -> if (answered && run.problem) { slash = 1.0; grey = 1.0 } else if (answered) tick()
        LogoRun.Kind.Cross -> if (run.problem) arriving(t) else leaving(run.was, t)
        LogoRun.Kind.Quiet ->
            if (!answered) {
                hands = REST.to(SPIN, easeInOut(t / 260))
                a += turnedCalmly(0, t)
                b += turnedCalmly(1, t)
                leaving(run.was, t)
            } else {
                val p = part(s / LOGO_BRAKE)
                hands = SPIN.to(REST, easeInOut((p - 0.62) / 0.38))
                a += braked(CALM[0], turnedCalmly(0, run.answer), p, true).first
                b += braked(CALM[1], turnedCalmly(1, run.answer), p, true).first
                if (run.problem) arriving(s - LOGO_BRAKE)
            }
        LogoRun.Kind.Tap ->
            if (t < LOGO_CHARGE) {
                // Winding up: faster and faster, shaking more and more, turning white. From the middle the
                // hands are smeared by the way they make in a frame, or they would seem to jump
                val k = t / LOGO_CHARGE
                hands = REST.to(SPIN, easeInOut(t / 260))
                a += woundUp(0, t)
                b += woundUp(1, t)
                bright = 0.96 * k.pow(3.2)
                shake = 0.95 * k.pow(2.6)
                scale = 1 - 0.13 * k.pow(4)
                fan = part((k - 0.45) / 0.45)
                sweep(k * k * k, k * k * k)
                leaving(run.was, t)
            } else {
                // At the full speed the hands would seem to stand or go back on a display: a smeared disc
                // with two slower tails takes their place
                val wait = (if (answered) run.answer else t) - LOGO_CHARGE
                fun tails() { for (i in 0..1) tails[i] = woundUp(i, LOGO_CHARGE) - (if (i == 0) 90 else 0) + TAIL[i] * (t - LOGO_CHARGE) }
                if (!answered) {
                    hands = SPIN
                    a += woundUp(0, t)
                    b += woundUp(1, t)
                    strain(wait)
                    fan = 1.0
                    sweep(1.0, 1.0)
                    blur = part(wait / 180)
                    tails()
                } else if (run.problem) {
                    val p = part(s / LOGO_BRAKE)
                    val (turnA, speedA) = braked(TOP[0], woundUp(0, run.answer), p, false)
                    val (turnB, speedB) = braked(TOP[1], woundUp(1, run.answer), p, false)
                    hands = SPIN.to(REST, easeInOut((p - 0.62) / 0.38))
                    a += turnA
                    b += turnB
                    strain(wait)
                    bright *= (1 - p).pow(2.2)
                    shake *= (1 - p).pow(4)
                    scale = mix(scale, 1.0, easeInOut(p * 1.6))
                    fan = part((speedA - 0.09) / 0.5)
                    sweep(speedA, speedB)
                    blur = part(wait / 180) * (1 - part(s / 260))
                    tails()
                    arriving(s - LOGO_BRAKE)
                } else if (s < LOGO_BOOM) {
                    // The bang: the tick is there at once, the disc jumps and settles, one ring runs out
                    val o = s / LOGO_BOOM
                    tick()
                    bright = (1 - o).pow(2.4)
                    scale = 1 + 0.36 * exp(-5.2 * o) * cos(o * 15)
                    ring = part(o + 0.02)
                    shake = 0.7 * exp(-9 * o) * part(s / 90)
                } else {
                    val r = easeInOut((s - LOGO_BOOM - LOGO_HOLD) / LOGO_BACK)
                    hands = TICK.to(REST, r)
                    a = mix(-135.0, -90.0, r)
                    b = mix(-45.0, 0.0, r)
                }
            }
    }
}

private fun thousandths(x: Double) = floor(x * 1000 + 0.5) / 1000

/** What to draw at the time [t] of a run. */
fun logoFrame(run: LogoRun, t: Double): LogoFrame {
    val pose = logoPose(run, t)
    val shapes = mutableListOf<LogoShape>()
    val h = pose.hands
    val rad = PI / 180
    // The whole logo shakes, turns a little and changes its size
    val dx = pose.shake * (sin(t * 0.151) + 0.6 * sin(t * 0.267 + 1))
    val dy = pose.shake * (sin(t * 0.173 + 2) + 0.6 * sin(t * 0.241))
    val turn = pose.shake * 5 * sin(t * 0.133 + 0.5) * rad
    val cos = cos(turn) * pose.scale
    val sin = sin(turn) * pose.scale
    fun movedX(x: Double, y: Double) = thousandths(12 + dx + (x - 12) * cos - (y - 12) * sin)
    fun movedY(x: Double, y: Double) = thousandths(12 + dy + (x - 12) * sin + (y - 12) * cos)
    fun circle(tone: LogoShape.Tone, x: Double, y: Double, r: Double, width: Double, alpha: Double) {
        if (alpha > 0.001) shapes += LogoShape(tone, thousandths(alpha), thousandths(width), doubleArrayOf(x, y), thousandths(r), null)
    }
    fun lines(tone: LogoShape.Tone, list: List<Double>, width: Double, alpha: Double) {
        if (alpha > 0.001 && list.isNotEmpty()) shapes += LogoShape(tone, thousandths(alpha), thousandths(width), null, 0.0, list.toDoubleArray())
    }
    fun line(x1: Double, y1: Double, x2: Double, y2: Double) = listOf(movedX(x1, y1), movedY(x1, y1), movedX(x2, y2), movedY(x2, y2))
    fun hand(deg: Double, length: Double) = line(h.x, h.y, h.x + length * cos(deg * rad), h.y + length * sin(deg * rad))
    // The way of a hand, as lines close to each other
    fun fan(deg: Double, length: Double, sweep: Double) =
        if (sweep < 4) emptyList() else (0..ceil(sweep / 9).toInt()).flatMap { hand(deg - min(sweep, it * 9.0), length) }

    circle(LogoShape.Tone.Disc, 12.0, 12.0, 8.6 + 3.4 * pose.bright, 0.0, 0.3 * pose.bright)
    if (pose.ring > 0) {
        val left = 1 - pose.ring
        val reach = 1 - left * left * left
        circle(LogoShape.Tone.Color, 12.0, 12.0, 8.6 + 8.5 * reach, 0.2 + 1.8 * left, 0.7 * left * left)
        lines(LogoShape.Tone.Color, (0 until 12).flatMap { i ->
            val way = (i * 30 + 15) * rad
            val from = 10 + (if (i % 2 == 1) 10 else 7) * reach
            val to = from + 6 * left * min(1.0, pose.ring * 6)
            listOf(from * cos(way), from * sin(way), to * cos(way), to * sin(way)).map { thousandths(12 + it) }
        }, 0.7, 1 - pose.ring * pose.ring)
    }
    val x = movedX(12.0, 12.0)
    val y = movedY(12.0, 12.0)
    circle(LogoShape.Tone.Disc, x, y, 8.6 * pose.scale, 0.0, 1.0)
    val sharp = 1 - pose.blur
    lines(LogoShape.Tone.Cut, fan(pose.a, h.la, pose.sweep[0]), 2.7 * pose.scale, 0.5 * pose.fan * sharp)
    lines(LogoShape.Tone.Cut, fan(pose.b, h.lb, pose.sweep[1]), 2.7 * pose.scale, 0.5 * pose.fan * sharp)
    if (pose.blur > 0) {
        circle(LogoShape.Tone.Cut, x, y, 7.3 * pose.scale, 0.0, 0.2 * pose.blur)
        circle(LogoShape.Tone.Cut, x, y, 4.6 * pose.scale, 0.0, 0.16 * pose.blur)
        for (sweep in listOf(150.0, 105.0, 62.0, 24.0))
            lines(LogoShape.Tone.Cut, fan(pose.tails[0], h.la, sweep) + fan(pose.tails[1], h.lb, sweep), 2.7 * pose.scale, 0.16 * pose.blur)
    }
    lines(LogoShape.Tone.Cut, hand(pose.a, h.la) + hand(pose.b, h.lb), h.w * pose.scale, (1 - 0.72 * pose.fan) * sharp)
    if (pose.slash > 0) {
        val end = mix(4.6, 19.4, pose.slash)
        lines(LogoShape.Tone.Cut, line(4.6, 4.6, end, end), 4.4 * pose.scale, 1.0)
        lines(LogoShape.Tone.Disc, line(4.6, 4.6, end, end), 1.7 * pose.scale, 1.0)
    }
    return LogoFrame(thousandths(pose.bright), thousandths(pose.grey), shapes)
}

/**
 * The taps the phone makes with the winding up: when (ms) and how strong (0–1), weak and closer and closer together.
 * The bang is one strong tap of its own.
 */
val LOGO_TAPS: List<Pair<Long, Float>> = buildList {
    var t = 60.0
    while (t < LOGO_CHARGE - 40) {
        val k = t / LOGO_CHARGE
        add(t.toLong() to (0.12 + 0.5 * k * k).toFloat())
        t += max(45.0, 260 - 235 * k)
    }
}
