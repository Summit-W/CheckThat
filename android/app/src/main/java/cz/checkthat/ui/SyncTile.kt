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
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalContext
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
import cz.checkthat.logic.LogoFrame
import cz.checkthat.logic.LogoRun
import cz.checkthat.logic.LogoShape
import cz.checkthat.logic.SyncTile
import cz.checkthat.logic.T
import cz.checkthat.logic.failed
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest

/** Keeps a [SyncTile] going: by the screen's frames while it moves, asleep otherwise. */
@Stable
class SyncTileState(status: SyncStatus, private val vibration: LogoVibration? = null) {
    var tile by mutableStateOf(SyncTile(status))
        private set

    /** Winds the logo up and then calls [sync]; does nothing while the tile is moving. */
    suspend fun tap(sync: () -> Unit) {
        val still = still()
        val start = withFrameMillis { now ->
            val before = tile.at(now)
            val tapped = before.tap(now, still)
            tile = tapped
            tapped !== before
        }
        if (!start) return
        if (!still) vibration?.windUp()
        sync()
    }

    suspend fun on(status: SyncStatus) {
        val still = still()
        withFrameMillis { move(tile.on(status, it, still)) }
    }

    suspend fun run() = snapshotFlow { tile.moving to tile.wakeAt }.collectLatest { (moving, wakeAt) ->
        if (moving) while (tile.moving) withFrameMillis { move(tile.at(it)) }
        else if (wakeAt != null) {
            delay(withFrameMillis { wakeAt - it })
            // (the frame can still be a little before the time)
            do withFrameMillis { move(tile.at(it)) } while (tile.wakeAt == wakeAt)
        }
    }

    private fun move(next: SyncTile) {
        val answered = next.run?.takeIf { it.answered && it.kind == LogoRun.Kind.Tap }
        if (answered != null && !answered.problem && tile.run?.answered == false) vibration?.bang()
        tile = next
    }

    /** Animations are switched off in the system. */
    private suspend fun still() = currentCoroutineContext()[MotionDurationScale]?.scaleFactor == 0f
}

@Composable
fun rememberSyncTile(status: SyncStatus): SyncTileState {
    val context = LocalContext.current
    val vibration = remember(context) { LogoVibration(context) }
    val state = remember { SyncTileState(status, vibration) }
    LaunchedEffect(status) { state.on(status) }
    LaunchedEffect(Unit) { state.run() }
    // (left in the middle of the winding up: the phone goes quiet too)
    DisposableEffect(vibration) { onDispose { if (state.tile.run?.let { it.kind == LogoRun.Kind.Tap && !it.answered } == true) vibration.stop() } }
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

/** In the round tile: the logo, crossed out when the last sync didn't go well; a number or '!' in the corner. */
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
            Modifier.fillMaxSize().clip(CircleShape)
                .clickable(role = Role.Button, onClickLabel = T.sync, onClick = onClick)
                .semantics { contentDescription = label }
        )
        LogoPicture(Modifier.align(Alignment.Center), colors.primary) { state.tile.frame }
        Canvas(Modifier.fillMaxSize()) {
            if (size > 0) {
                val unit = 1.dp.toPx()
                val middle = center + Offset(14f, -13f) * unit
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

/** The units around the logo's 24, with room for the ring and the rays: they reach over the tile and take no taps. */
private const val FIELD = 46
private val GREY = Color(0xFF9B9593)

/** The logo as [frame] says, read only while drawing: a step of the animation draws again and nothing more. */
@Composable
private fun LogoPicture(modifier: Modifier, accent: Color, frame: () -> LogoFrame) {
    val path = remember { Path() }
    // (a layer of its own, so the hands are cut out of the logo and not of what is under it)
    Canvas(modifier.requiredSize(FIELD.dp).graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
        val now = frame()
        val disc = lerp(lerp(accent, Color.White, now.bright.toFloat()), GREY, now.grey.toFloat())
        val unit = 1.dp.toPx()
        fun point(x: Double, y: Double) = center + Offset((x - 12).toFloat(), (y - 12).toFloat()) * unit
        for (shape in now.shapes) {
            val color = when (shape.tone) { LogoShape.Tone.Disc -> disc; LogoShape.Tone.Color -> accent; LogoShape.Tone.Cut -> Color.Black }
            val blend = if (shape.tone == LogoShape.Tone.Cut) BlendMode.DstOut else BlendMode.SrcOver
            val stroke = Stroke(shape.width.toFloat() * unit, cap = StrokeCap.Round)
            val lines = shape.lines
            if (lines != null) {
                path.rewind()
                for (i in lines.indices step 4) {
                    point(lines[i], lines[i + 1]).let { path.moveTo(it.x, it.y) }
                    point(lines[i + 2], lines[i + 3]).let { path.lineTo(it.x, it.y) }
                }
                drawPath(path, color, shape.alpha.toFloat(), stroke, blendMode = blend)
            } else drawCircle(color, shape.r.toFloat() * unit, point(shape.at!![0], shape.at[1]), shape.alpha.toFloat(),
                if (shape.width > 0) stroke else Fill, blendMode = blend)
        }
    }
}

private val ARRIVE = CubicBezierEasing(.05f, .7f, .1f, 1f)

/** The day's date, or what is wrong with the sync in its place. */
@Composable
fun DateOrProblem(state: SyncTileState, date: String) {
    val shown by remember { derivedStateOf { state.tile.shown } }
    val problem = when {
        shown.state == SyncStatus.State.Error -> T.serverError(shown.message)
        shown.message.isNotEmpty() -> T.serverRejected(shown.message)
        shown.state == SyncStatus.State.Offline -> T.offlineLong
        else -> null
    }
    val step = with(LocalDensity.current) { 6.dp.roundToPx() }
    AnimatedContent(
        (problem ?: date) to (problem != null), Modifier.fillMaxWidth(), label = "date or problem",
        transitionSpec = {
            // The problem comes from below, the date from above
            val way = if (targetState.second) 1 else -1
            val shift = step * way
            (fadeIn(tween(340, 160, ARRIVE)) + slideInVertically(tween(340, 160, ARRIVE)) { shift }) togetherWith
                (fadeOut(tween(220, easing = EaseIn)) + slideOutVertically(tween(220, easing = EaseIn)) { -shift }) using
                SizeTransform(clip = false) { _, _ -> tween(340) }
        },
    ) { (text, bad) -> HeaderLine(text, problem = bad) }
}
