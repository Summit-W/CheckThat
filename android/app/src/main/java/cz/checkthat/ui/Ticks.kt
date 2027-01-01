package cz.checkthat.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.logic.SHAKE_LENGTH
import cz.checkthat.logic.T
import cz.checkthat.logic.TICK_LENGTH
import cz.checkthat.logic.TICK_QUIET
import cz.checkthat.logic.TickFrame
import cz.checkthat.logic.Touch
import cz.checkthat.logic.UNTICK_LENGTH
import cz.checkthat.logic.Waiting
import cz.checkthat.logic.gapShut
import cz.checkthat.logic.leavingLength
import cz.checkthat.logic.quietTickFrame
import cz.checkthat.logic.rowAway
import cz.checkthat.logic.shaken
import cz.checkthat.logic.tickFrame
import cz.checkthat.logic.untickFrame
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

// Ticking off and what belongs to it: the box, the ticked rows that wait and leave, saving and a wrong field. What is
// drawn at which time is in logic/Ticking.kt; here it is only kept going, by the screen's frames and only while it moves.

/** Animations are switched off in the system. */
val CoroutineScope.still: Boolean get() = coroutineContext[MotionDurationScale]?.scaleFactor == 0f

/** One box: whether it is ticked and how it gets there. A tap moves it at once, without waiting for what it changes. */
@Stable
class TickMotion(done: Boolean, private val scope: CoroutineScope, private val vibrations: Vibrations?) {
    private enum class Kind { Tick, Untick, Quiet }
    private class Run(val kind: Kind, val from: Double = TICK_LENGTH) {
        val length get() = when (kind) { Kind.Tick -> TICK_LENGTH; Kind.Untick -> UNTICK_LENGTH; Kind.Quiet -> TICK_QUIET }
    }

    var done by mutableStateOf(done)
        private set
    private var run by mutableStateOf<Run?>(null)
    private var time by mutableDoubleStateOf(0.0)
    /** Tapped, and what it changes has not come back yet */
    private var tapped = false

    /** What to draw now; read only while drawing */
    val frame: TickFrame get() {
        val run = run ?: return if (done) TICKED else EMPTY
        return when (run.kind) {
            Kind.Tick -> tickFrame(time)
            Kind.Untick -> untickFrame(time, run.from)
            Kind.Quiet -> quietTickFrame(smooth(time / TICK_QUIET).let { if (done) it else 1 - it })
        }
    }

    fun tap() {
        val from = if (run?.kind == Kind.Tick) time else TICK_LENGTH
        tapped = true
        done = !done
        if (done) vibrations?.tick(scope.still) else vibrations?.stop()
        start(Run(if (done) Kind.Tick else Kind.Untick, from))
    }

    /** The data say [now]; they may be a moment behind a tap. */
    suspend fun follow(now: Boolean) {
        if (now == done) { tapped = false; return }
        if (tapped) delay(1000)
        tapped = false
        done = now
        start(Run(Kind.Quiet))
    }

    private fun start(next: Run) {
        time = 0.0
        run = if (scope.still) null else next
    }

    suspend fun keepGoing() = snapshotFlow { run }.collectLatest { now ->
        if (now == null) return@collectLatest
        val start = withFrameMillis { it }
        do withFrameMillis { time = (it - start).toDouble() } while (time < now.length)
        run = null
    }

    private companion object {
        val EMPTY = TickFrame()
        val TICKED = tickFrame(TICK_LENGTH)
        fun smooth(x: Double) = x.coerceIn(0.0, 1.0).let { it * it * (3 - 2 * it) }
    }
}

@Composable
fun rememberTickMotion(done: Boolean): TickMotion {
    val scope = rememberCoroutineScope()
    val vibrations = LocalVibrations.current
    val motion = remember { TickMotion(done, scope, vibrations) }
    LaunchedEffect(done, motion.done) { motion.follow(done) }
    LaunchedEffect(Unit) { motion.keepGoing() }
    return motion
}

/** The units of the field the box takes up, and its parts as in the design */
private const val BOX = 21.7f
private const val BOX_LINE = 1.9f
private const val PEN = 2.7f

/**
 * The box of a task, [size] wide; the ring and the rays reach over it and take no place. [left] is how much of the time
 * to take it back is left: null without such a time, and then the ring goes with the rays. [fades]: done means faded.
 */
@Composable
fun TickBox(frame: () -> TickFrame, size: Dp, color: Color, fades: Boolean = false, left: (() -> Double)? = null, beat: () -> Double = { 0.0 }) {
    val colors = MaterialTheme.colorScheme
    val path = remember { Path() }
    val faded = remember { Paint() }
    Canvas(Modifier.size(size)) {
        val now = frame()
        val unit = this.size.width / BOX
        val ring = if (left == null) now.rays else if (left() > 0) now.ring else 0.0
        if (ring > 0) {
            val radius = now.ringRadius.toFloat() * unit
            val share = left?.invoke() ?: 1.0
            // (it runs out clockwise: what is left ends at the top)
            drawArc(colors.primary, -90f + 360 * (1 - share).toFloat(), 360 * share.toFloat(), false, center - Offset(radius, radius),
                Size(radius * 2, radius * 2), ring.toFloat(), Stroke((now.ringWidth + 1.3 * beat()).toFloat() * unit))
        }
        if (now.rays > 0) for (i in 0 until 8) rotated(i) { way ->
            drawLine(colors.primary, center + way * (now.rayFrom.toFloat() * unit), center + way * ((now.rayFrom + now.rayLength).toFloat() * unit),
                1.6f * unit, StrokeCap.Round, alpha = now.rays.toFloat())
        }
        val fade = if (fades) 1 - 0.4f * now.grey.toFloat() else 1f
        if (fade < 1) drawContext.canvas.saveLayer(Rect(Offset.Zero, this.size).inflate(4 * unit), faded.apply { alpha = fade })
        scale(now.scale.toFloat()) {
            val line = BOX_LINE * unit
            if (now.edge > 0) drawRoundRect(color, Offset(line / 2, line / 2), Size(this.size.width - line, this.size.height - line),
                CornerRadius(6 * unit), Stroke(line), alpha = now.edge.toFloat())
            val tick = if (now.pen.isEmpty()) null else path.also { written(it, now.pen, unit) }
            val stroke = Stroke(PEN * unit, cap = StrokeCap.Round, join = StrokeJoin.Round)
            if (tick != null && now.ink < 1) drawPath(tick, colors.primary, style = stroke)
            if (now.fill > 0) {
                val side = this.size.width * now.size.toFloat()
                drawRoundRect(colors.primary, center - Offset(side / 2, side / 2), Size(side, side),
                    CornerRadius(6.8f * unit * now.size.toFloat()), alpha = now.fill.toFloat())
            }
            if (tick != null && now.ink > 0) drawPath(tick, colors.onPrimary, now.ink.toFloat(), stroke)
        }
        if (fade < 1) drawContext.canvas.restore()
    }
}

private inline fun rotated(i: Int, draw: (Offset) -> Unit) {
    val angle = (i + 0.5) * Math.PI / 4
    draw(Offset(cos(angle).toFloat(), sin(angle).toFloat()))
}

/** The points of a pen round the middle of what is drawn. */
private fun DrawScope.written(path: Path, pen: List<Double>, unit: Float) {
    path.rewind()
    for (i in pen.indices step 2) {
        val at = center + Offset((pen[i] - 12).toFloat(), (pen[i + 1] - 12).toFloat()) * unit
        if (i == 0) path.moveTo(at.x, at.y) else path.lineTo(at.x, at.y)
    }
}

/** A box for the finger, [target] wide, that ticks a task off and takes it back. */
@Composable
fun TaskTick(motion: TickMotion, target: Dp, size: Dp, color: Color, onTap: () -> Unit, fades: Boolean = false, left: (() -> Double)? = null, beat: () -> Double = { 0.0 }) = Box(
    Modifier.size(target).clip(CircleShape)
        .clickable(role = Role.Checkbox, onClickLabel = if (motion.done) T.undo else T.markDone, onClick = onTap)
        // (TalkBack says it when it changes)
        .semantics {
            toggleableState = ToggleableState(motion.done)
            if (motion.done) stateDescription = T.completed
        },
    contentAlignment = Alignment.Center,
) { TickBox({ motion.frame }, size, color, fades, left, beat) }

/** The ticked rows of a list that wait to be taken back, and those that leave. Rows are known by their keys. */
@Stable
class WaitingRows(private val vibrations: Vibrations? = null) {
    private class Leaving(val keys: List<String>, val start: Long)

    private var waiting by mutableStateOf(Waiting())
    private var leaving by mutableStateOf<Leaving?>(null)
    private var now by mutableLongStateOf(0)
    /** As [CoroutineScope.still], when the waiting began */
    private var stands = false
    /** Taps since the last frame: their time starts with the next one */
    private var fresh by mutableStateOf<List<String>>(emptyList())

    val moving: Boolean get() = leaving != null
    fun isLeaving(key: String) = leaving?.keys?.contains(key) == true

    fun ticked(key: String) { fresh = fresh - key + key }
    fun back(keys: Collection<String>) {
        fresh = fresh - keys.toSet()
        waiting = waiting.back(keys)
    }
    /** The screen was left: nothing waits any more. */
    fun clear() {
        fresh = emptyList()
        waiting = Waiting()
        leaving = null
    }

    fun left(key: String): Double = if (key in fresh) 1.0 else if (stands) waiting.leftBySeconds(key, now) else waiting.left(key, now)
    fun beat(): Double = if (stands) 0.0 else waiting.beat(now)
    fun away(key: String): Float = leaving?.let { l -> l.keys.indexOf(key).let { if (it < 0) 0.0 else rowAway((now - l.start).toDouble(), it) } }?.toFloat() ?: 0f
    fun shut(key: String): Float = leaving?.let { l -> l.keys.indexOf(key).let { if (it < 0) 0.0 else gapShut((now - l.start).toDouble(), it) } }?.toFloat() ?: 0f

    /**
     * Keeps the time. The rows leave once the list is not [busy] (nothing moves under the finger), in the [order] they
     * are listed in; [onGone] takes them out of the list.
     */
    suspend fun run(wait: Long, busy: () -> Boolean, order: () -> List<String>, onGone: (List<String>) -> Unit) = coroutineScope {
        launch {
            snapshotFlow { waiting.rows.isNotEmpty() || fresh.isNotEmpty() }.collectLatest { while (waiting.rows.isNotEmpty() || fresh.isNotEmpty()) keepTime(wait, busy, order, onGone) }
        }
        launch {
            snapshotFlow { leaving }.collectLatest { l ->
                if (l == null) return@collectLatest
                if (!stands) do withFrameMillis { now = it } while (now - l.start < leavingLength(l.keys.size))
                onGone(l.keys)
                leaving = null
            }
        }
    }

    private suspend fun CoroutineScope.keepTime(wait: Long, busy: () -> Boolean, order: () -> List<String>, onGone: (List<String>) -> Unit) {
        stands = still
        while (true) {
            val before = now
            withFrameMillis { now = it }
            for (key in fresh) waiting = waiting.ticked(key, now, wait, stands)
            fresh = emptyList()
            if (waiting.rows.isEmpty()) return
            if (!stands && waiting.secondPassed(before, now)) vibrations?.second()
            if (now >= waiting.due) {
                // (one group after another)
                if (!busy() && leaving == null) {
                    // (without animations only the tick itself is felt)
                    if (!stands) vibrations?.leave()
                    val keys = waiting.rows.keys
                    leaving = Leaving(order().filter { it in keys } + (keys - order().toSet()), now)
                    waiting = Waiting()
                    return
                }
                snapshotFlow { !busy() && leaving == null || fresh.isNotEmpty() || waiting.rows.isEmpty() }.first { it }
            } else if (stands) {
                // Only whole seconds are shown then
                val next = (waiting.due - now - 1) % 1000 + 1
                withTimeoutOrNull(next) { snapshotFlow { fresh.isNotEmpty() || waiting.rows.isEmpty() }.first { it } }
            }
        }
    }
}

/** A row that goes to the side by [away] and closes the gap after itself by [shut]. */
fun Modifier.leaving(away: () -> Float, shut: () -> Float) = layout { measurable, constraints ->
    val row = measurable.measure(constraints)
    layout(row.width, (row.height * (1 - shut())).roundToInt()) {
        row.placeWithLayer(0, 0) {
            translationX = 130.dp.toPx() * away()
            alpha = 1 - away()
        }
    }
}

/** A field that trembles when a mistake in it is found after something the user did; [busy] while it is being looked for. */
@Composable
fun Modifier.trembling(problem: String, busy: Boolean = false): Modifier {
    val vibrations = LocalVibrations.current
    var time by remember { mutableDoubleStateOf(0.0) }
    // (a problem that was there from the start is nothing new)
    var known by remember { mutableStateOf(problem) }
    LaunchedEffect(problem, busy) {
        if (busy) { known = ""; time = 0.0 }
        else if (problem.isEmpty() || problem == known) { known = problem; time = 0.0 }
        else {
            known = problem
            vibrations?.feel(Touch.Problem)
            if (still) return@LaunchedEffect
            val start = withFrameMillis { it }
            do withFrameMillis { time = (it - start).toDouble() } while (time < SHAKE_LENGTH)
        }
    }
    return graphicsLayer { translationX = 9.dp.toPx() * shaken(time).toFloat() }
}

/**
 * The main button of a form: its word turns into a tick as the form goes away, which doesn't wait for it.
 * [saved] says that it went through where that takes a while; otherwise the tap itself does.
 */
@Composable
fun SaveButton(text: String, enabled: Boolean, busy: Boolean = false, saved: Boolean? = null, onClick: () -> Unit) {
    val scope = rememberCoroutineScope()
    val vibrations = LocalVibrations.current
    var tapped by remember { mutableStateOf(false) }
    var time by remember { mutableDoubleStateOf(0.0) }
    val path = remember { Path() }
    val done = saved ?: tapped
    LaunchedEffect(done) {
        if (!done) { time = 0.0; return@LaunchedEffect }
        vibrations?.feel(Touch.Saved)
        if (scope.still) { time = TICK_LENGTH; return@LaunchedEffect }
        val start = withFrameMillis { it }
        do withFrameMillis { time = (it - start).toDouble() } while (time < TICK_LENGTH)
    }
    Button(
        { if (!done) { if (saved == null) tapped = true; onClick() } },
        Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).height(52.dp), enabled = enabled || done, shape = RoundedCornerShape(16.dp),
    ) {
        if (busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
        else Box(contentAlignment = Alignment.Center) {
            Text(text, Modifier.graphicsLayer { alpha = (1 - time / 60).coerceAtLeast(0.0).toFloat() }, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            val ink = LocalContentColor.current
            Canvas(Modifier.size(24.dp)) {
                val now = tickFrame(time)
                if (now.pen.isEmpty()) return@Canvas
                val unit = 1.4.dp.toPx()
                written(path, now.pen, unit)
                scale(now.scale.toFloat()) { drawPath(path, ink, style = Stroke(3 * unit, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
            }
        }
    }
}

/** What a switch does, felt under the finger; also for the row around it. */
@Composable
fun felt(onChange: (Boolean) -> Unit): (Boolean) -> Unit {
    val vibrations = LocalVibrations.current
    return { on -> vibrations?.feel(if (on) Touch.On else Touch.Off); onChange(on) }
}
