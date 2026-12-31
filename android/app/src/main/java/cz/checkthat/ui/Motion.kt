package cz.checkthat.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.FastOutLinearInEasing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyItemScope
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.lerp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R

// How things move in the app, in one place: short, without bouncing, and never in the way of a tap. With
// animations switched off in the system Compose takes them all as finished at once.

/** A small change: a colour, a box, a word */
fun <T> small(): FiniteAnimationSpec<T> = tween(180)
fun <T> appearing(): FiniteAnimationSpec<T> = tween(280, easing = LinearOutSlowInEasing)
fun <T> leaving(): FiniteAnimationSpec<T> = tween(200, easing = FastOutLinearInEasing)

/** A changing height goes on smoothly, without cutting what is inside. */
private val resize = SizeTransform(clip = false) { _: IntSize, _: IntSize -> appearing() }

/** One thing after another in the same place: the old one goes, then the new one comes. */
fun fadeThrough(): ContentTransform =
    ContentTransform(fadeIn(tween(210, 70, LinearOutSlowInEasing)), fadeOut(tween(70)), sizeTransform = resize)

/** A word or a control in place of another */
fun crossfade(): ContentTransform = ContentTransform(fadeIn(small()), fadeOut(small()), sizeTransform = resize)

/** Whole screens: the next one comes a little from the right, the previous one from the left. */
fun screenChange(forward: Boolean, shift: Int): ContentTransform {
    val way = if (forward) shift else -shift
    return (fadeIn(tween(210, 70, LinearOutSlowInEasing)) + slideInHorizontally(appearing()) { way }) togetherWith
        (fadeOut(tween(140)) + slideOutHorizontally(leaving()) { -way })
}

/** Space opens for something in a column, and closes again. */
val opening: EnterTransition get() = fadeIn(appearing()) + expandVertically(appearing())
val closing: ExitTransition get() = fadeOut(leaving()) + shrinkVertically(leaving())

/** Rows of a list: a new one fades in, a deleted one fades out and the others slide to their places. */
fun LazyItemScope.row(): Modifier = Modifier.animateItem(appearing(), appearing(), leaving())

/** A problem in words; the space for it opens and closes. Its own gaps belong to the [modifier]. */
@Composable
fun Problem(text: String, modifier: Modifier = Modifier) {
    var said by remember { mutableStateOf(text) }
    if (text.isNotEmpty() && said != text) said = text
    AnimatedVisibility(text.isNotEmpty(), enter = opening, exit = closing) {
        // (read out by TalkBack when it appears)
        Text(said, modifier.semantics { liveRegion = LiveRegionMode.Polite }, fontSize = 13.sp, color = MaterialTheme.colorScheme.error)
    }
}

/** A list, or the dimmed logo and words in the middle when there is nothing in it; [rows] are null until loaded, which isn't animated. */
@Composable
fun <T> ListOrEmpty(rows: List<T>?, text: String, list: @Composable (List<T>) -> Unit) = ListOrEmpty(rows, {
    Column(Modifier.fillMaxSize(), Arrangement.spacedBy(14.dp, Alignment.CenterVertically), Alignment.CenterHorizontally) {
        Icon(painterResource(R.drawable.ic_logo), null, Modifier.size(64.dp), tint = MaterialTheme.colorScheme.outlineVariant)
        Text(text, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 16.sp)
    }
}, list)

/** The same with more than words in place of an empty list. */
@Composable
fun <T> ListOrEmpty(rows: List<T>?, empty: @Composable () -> Unit, list: @Composable (List<T>) -> Unit) {
    // The last rows stay while the list goes away
    var filled by remember { mutableStateOf(rows.orEmpty()) }
    if (!rows.isNullOrEmpty() && filled != rows) filled = rows
    AnimatedContent(rows?.isEmpty(), Modifier.fillMaxSize(), label = "list", transitionSpec = {
        if (initialState == null) EnterTransition.None togetherWith ExitTransition.None else fadeThrough()
    }) { nothing ->
        when (nothing) {
            null -> Box(Modifier.fillMaxSize())
            true -> empty()
            false -> list(filled)
        }
    }
}

/** How far something is ticked off, 0–1. */
@Composable
fun tickProgress(done: Boolean): Float = animateFloatAsState(if (done) 1f else 0f, small(), label = "tick").value

/** The box of a task: it fills and the tick is drawn as [progress] goes from 0 to 1. */
@Composable
fun TickBox(progress: Float, size: Dp, line: Dp, color: Color, description: String?) {
    val colors = MaterialTheme.colorScheme
    val path = remember { Path() }
    Canvas(Modifier.size(size).semantics { if (description != null) contentDescription = description }) {
        val width = line.toPx()
        val round = this.size.width * .3f
        if (progress < 1) drawRoundRect(color, Offset(width / 2, width / 2), Size(this.size.width - width, this.size.height - width),
            CornerRadius(round - width / 2), Stroke(width), alpha = 1 - progress)
        if (progress > 0) {
            drawRoundRect(colors.primary, cornerRadius = CornerRadius(round), alpha = progress)
            // The shape of ic_check at 70 % of the box; its short stroke is the first third
            val unit = this.size.width * .7f / 24
            fun point(x: Float, y: Float) = center + Offset(x - 12, y - 12) * unit
            val corner = point(10f, 17f)
            path.rewind()
            point(5f, 12f).let { path.moveTo(it.x, it.y) }
            lerp(point(5f, 12f), corner, (progress * 3).coerceAtMost(1f)).let { path.lineTo(it.x, it.y) }
            if (progress > 1 / 3f) lerp(corner, point(19f, 7f), (progress * 3 - 1) / 2).let { path.lineTo(it.x, it.y) }
            drawPath(path, colors.onPrimary, style = Stroke(3 * unit, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
    }
}
