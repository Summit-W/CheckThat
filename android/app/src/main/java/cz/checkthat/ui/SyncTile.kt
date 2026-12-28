package cz.checkthat.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.EaseIn
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.SyncTile
import cz.checkthat.logic.T
import cz.checkthat.logic.failed
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Keeps a [SyncTile] going: by the screen's frames while it moves, asleep otherwise. */
@Stable
class SyncTileState(status: SyncStatus) {
    var tile by mutableStateOf(SyncTile(status))
        private set

    /** Starts the turning and then [sync]; does nothing while the tile is moving. */
    suspend fun tap(sync: () -> Unit) {
        val start = still() || withFrameMillis { now ->
            val turning = tile.at(now).tap(now)
            (tile.phase == SyncTile.Phase.Rest).also { tile = turning }
        }
        if (start) sync()
    }

    suspend fun on(status: SyncStatus) {
        if (still()) tile = tile.still(status) else withFrameMillis { tile = tile.on(status, it) }
    }

    suspend fun run() = snapshotFlow { tile.moving to tile.wakeAt }.collectLatest { (moving, wakeAt) ->
        if (moving) while (tile.moving) withFrameMillis { tile = tile.at(it) }
        else if (wakeAt != null) {
            delay(withFrameMillis { wakeAt - it })
            // (the frame can still be a little before the time)
            do withFrameMillis { tile = tile.at(it) } while (tile.wakeAt == wakeAt)
        }
    }

    /** Animations are switched off in the system. */
    private suspend fun still() = currentCoroutineContext()[MotionDurationScale]?.scaleFactor == 0f
}

@Composable
fun rememberSyncTile(status: SyncStatus): SyncTileState {
    val state = remember { SyncTileState(status) }
    LaunchedEffect(status) { state.on(status) }
    LaunchedEffect(Unit) { state.run() }
    return state
}

/** The state in words, for a screen reader. */
private fun syncLabel(status: SyncStatus): String {
    val text = when (status.state) {
        SyncStatus.State.Syncing -> T.syncing
        SyncStatus.State.Offline -> T.offline
        SyncStatus.State.Error -> T.error
        SyncStatus.State.Ok, SyncStatus.State.Idle -> when {
            status.pending > 0 -> return T.pending(status.pending)
            status.message.isNotEmpty() -> T.error
            else -> if (status.state == SyncStatus.State.Ok) T.synced else T.sync
        }
    }
    return if (status.state == SyncStatus.State.Offline && status.pending > 0) "$text · ${T.pending(status.pending)}" else text
}

/** The round tile: two arrows, a tick inside after a sync, crossed out without a connection; a number or '!' in the corner. */
@Composable
fun SyncButton(state: SyncTileState, status: SyncStatus, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val shown by remember { derivedStateOf { state.tile.shown } }
    val badge = if (shown.failed) "!" else if (shown.pending > 9) "9+" else if (shown.pending > 0) shown.pending.toString() else ""
    // While it goes away, it keeps what it said
    var said by remember { mutableStateOf(badge to shown.failed) }
    if (badge.isNotEmpty() && said != badge to shown.failed) said = badge to shown.failed
    val size by animateFloatAsState(if (badge.isEmpty()) 0f else 1f, tween(240))
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    val number = remember(said, density) {
        measurer.measure(said.first, TextStyle(fontSize = 11.sp / density.fontScale, fontWeight = FontWeight.Medium))
    }
    val label = syncLabel(status)
    Box(Modifier.size(44.dp)) {
        Box(
            Modifier.fillMaxSize().clip(CircleShape).background(colors.surfaceContainerHigh)
                .clickable(role = Role.Button, onClickLabel = T.sync, onClick = onClick)
                .semantics { contentDescription = label }
        )
        val path = remember { Path() }
        Canvas(Modifier.fillMaxSize()) {
            // (read only here: a step of the animation draws again and nothing more)
            val pose = state.tile.pose
            val unit = 1.dp.toPx()
            val color = lerp(colors.primary, colors.outline, pose.slash)
            val line = Stroke(2.1f * unit, cap = StrokeCap.Round, join = StrokeJoin.Round)
            fun point(x: Float, y: Float) = center + Offset(x, y) * unit
            for (i in 0..1) {
                val start = pose.turn + i * 180 + 22
                drawArc(color, start, pose.span, false, point(-RADIUS, -RADIUS), Size(2 * RADIUS * unit, 2 * RADIUS * unit), style = line)
                if (pose.head > .03f) {
                    val end = (start + pose.span) * PI.toFloat() / 180
                    val x = RADIUS * cos(end)
                    val y = RADIUS * sin(end)
                    val along = end + PI.toFloat() / 2 - .22f
                    fun side(k: Float) = point(x - 4.6f * pose.head * cos(along + k), y - 4.6f * pose.head * sin(along + k))
                    val tip = point(x, y)
                    drawLine(color, side(-.78f), tip, line.width, StrokeCap.Round)
                    drawLine(color, tip, side(.78f), line.width, StrokeCap.Round)
                }
            }
            if (pose.check > 0) {
                // The short stroke is the first third
                val a = point(-6.5f * TICK, .5f * TICK)
                val b = point(-2f * TICK, 5f * TICK)
                val c = point(7f * TICK, -4.5f * TICK)
                path.rewind()
                path.moveTo(a.x, a.y)
                val first = androidx.compose.ui.geometry.lerp(a, b, (pose.check * 3).coerceAtMost(1f))
                path.lineTo(first.x, first.y)
                if (pose.check > 1 / 3f) androidx.compose.ui.geometry.lerp(b, c, (pose.check * 3 - 1) / 2).let { path.lineTo(it.x, it.y) }
                drawPath(path, color, style = Stroke(2.3f * unit, cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
            if (pose.slash > 0) {
                val from = point(-9.5f, -9.5f)
                val to = point(-9.5f + 19 * pose.slash, -9.5f + 19 * pose.slash)
                drawLine(colors.surfaceContainerHigh, from, to, 5 * unit, StrokeCap.Round)
                drawLine(color, from, to, line.width, StrokeCap.Round)
            }
            if (size > 0) {
                val middle = point(14f, -13f)
                scale(size, pivot = middle) {
                    drawCircle(colors.surface, 9.5f * unit, middle, alpha = size)
                    drawCircle(if (said.second) colors.error else colors.tertiary, 7.5f * unit, middle, alpha = size)
                    drawText(number, if (said.second) colors.onError else colors.onTertiary,
                        middle - Offset(number.size.width / 2f, number.size.height / 2f), alpha = size)
                }
            }
        }
    }
}

private const val RADIUS = 8.5f
private const val TICK = .62f
private val ARRIVE = CubicBezierEasing(.05f, .7f, .1f, 1f)

/** The day's date, or what is wrong with the sync in its place. */
@Composable
fun DateOrProblem(state: SyncTileState, date: String, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val shown by remember { derivedStateOf { state.tile.shown } }
    val problem = when {
        shown.state == SyncStatus.State.Error -> T.serverError(shown.message)
        shown.message.isNotEmpty() -> T.serverRejected(shown.message)
        shown.state == SyncStatus.State.Offline -> T.offlineLong
        else -> null
    }
    val step = with(LocalDensity.current) { 6.dp.roundToPx() }
    AnimatedContent(
        (problem ?: date) to (problem != null), modifier.fillMaxWidth(), label = "date or problem",
        transitionSpec = {
            // The problem comes from below, the date from above
            val way = if (targetState.second) 1 else -1
            val shift = step * way
            (fadeIn(tween(340, 160, ARRIVE)) + slideInVertically(tween(340, 160, ARRIVE)) { shift }) togetherWith
                (fadeOut(tween(220, easing = EaseIn)) + slideOutVertically(tween(220, easing = EaseIn)) { -shift }) using
                SizeTransform(clip = false) { _, _ -> tween(340) }
        },
    ) { (text, bad) -> Text(text, fontSize = 14.sp, color = if (bad) colors.error else colors.onSurfaceVariant) }
}
