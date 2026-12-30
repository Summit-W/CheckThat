package cz.checkthat.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.util.lerp
import cz.checkthat.R
import cz.checkthat.logic.T
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.collectLatest
import kotlin.math.abs

// The top of every page (docs/design/android/nastaveni.html): a title with round tiles beside it and one line
// under them. The sizes are only here, so nothing moves when the pages change.

private val TILE = 44.dp
private val TILE_GAP = 8.dp
/** Between the back tile and the title */
private val BACK_GAP = 12.dp
/** What is seen (a tile, a box) is this far from the edge of the screen; texts begin at [TEXT_MARGIN] */
private val EDGE = ROW_MARGIN + ROW_PADDING

/** What a main page has in the header: the title, the line under it and what is in the tile before Settings. */
class PageTop(val title: String, val tile: (@Composable () -> Unit)? = null, val line: @Composable () -> Unit)

/**
 * The header of the three main pages. With [pager] it stays in place over all of them and follows the finger:
 * [top] of the page being left fades out by the middle of the way, then the next one's fades in.
 */
@Composable
fun PageHeader(top: PageTop?, onSettings: (() -> Unit)?, pager: PagerState? = null) {
    val page = pager?.currentPage ?: 0
    // (null until the page says what it has)
    val shown = top ?: PageTop(" ") { HeaderLine("") }
    val shade = Modifier.graphicsLayer { alpha = 1 - 2 * abs(pager?.currentPageOffsetFraction ?: 0f) }
    Column(Modifier.padding(top = 28.dp, bottom = 8.dp)) {
        HeaderRow {
            key(page) {
                // (the month in the calendar changes)
                AnimatedContent(shown.title, shade.weight(1f), label = "title", transitionSpec = { crossfade() }) { Title(it, 30.sp, Modifier.fillMaxWidth()) }
            }
            shown.tile?.let { tile ->
                // The tile stays between two pages that both have one, only what is in it changes
                val ground = MaterialTheme.colorScheme.surfaceContainerHigh
                Box(Modifier.size(TILE).drawBehind {
                    val way = pager?.currentPageOffsetFraction ?: 0f
                    drawCircle(ground, alpha = if (pager == null || page + way <= LAST_WITH_TILE) 1f else 1 - 2 * abs(way))
                }) { key(page) { Box(shade) { tile() } } }
            }
            if (onSettings != null) HeaderTile(R.drawable.ic_settings, T.settings, onSettings)
        }
        // A long problem takes more lines on its page; the pages below move with the finger too
        val heights = remember { IntArray(Tab.entries.size) }
        val one = with(LocalDensity.current) { 20.sp.roundToPx() }
        Box(shade.padding(start = TEXT_MARGIN, end = TEXT_MARGIN).layout { measurable, constraints ->
            val line = measurable.measure(constraints)
            heights[page] = line.height
            val way = pager?.currentPageOffsetFraction ?: 0f
            val beside = heights.getOrNull(if (way > 0) page + 1 else page - 1)?.takeIf { it > 0 } ?: one
            layout(line.width, if (way == 0f) line.height else lerp(line.height, beside, abs(way))) { line.place(0, 0) }
        }) { key(page) { shown.line() } }
    }
}

/** Agenda and Calendar have a tile before Settings, Countdowns after them does not. */
private const val LAST_WITH_TILE = 1

/** The header of a page opened from another one. Null [selection] shows the back tile and the title. */
@Composable
fun SubpageHeader(title: String, subtitle: String, onBack: () -> Unit, selection: (@Composable RowScope.() -> Unit)? = null) = Column(Modifier.padding(top = 28.dp, bottom = 8.dp)) {
    AnimatedContent(selection, contentKey = { it != null }, label = "header", transitionSpec = { crossfade() }) { selecting ->
        if (selecting != null) HeaderRow(selecting)
        else HeaderRow {
            HeaderTile(R.drawable.ic_chevron_left, T.back, onBack)
            SubpageTitle(title)
        }
    }
    HeaderLine(subtitle, Modifier.padding(start = EDGE + TILE + BACK_GAP - TEXT_GAP, end = TEXT_MARGIN))
}

@Composable
private fun HeaderRow(content: @Composable RowScope.() -> Unit) =
    Row(Modifier.fillMaxWidth().padding(start = EDGE, end = EDGE).heightIn(min = 50.dp),
        Arrangement.spacedBy(TILE_GAP), Alignment.CenterVertically, content)

@Composable
fun RowScope.SubpageTitle(text: String) = Title(text, 22.sp, Modifier.weight(1f).padding(start = BACK_GAP - TILE_GAP))

/** A long one gets smaller instead of being cut; the row keeps its height. */
@Composable
private fun Title(text: String, size: TextUnit, modifier: Modifier) = Text(
    text, modifier.semantics { heading() }, lineHeight = 38.sp, fontWeight = FontWeight.Bold, maxLines = 1, softWrap = false,
    autoSize = TextAutoSize.StepBased(minFontSize = 12.sp, maxFontSize = size, stepSize = 0.5.sp),
)

/** The line under the title; an empty one takes the same space. */
@Composable
fun HeaderLine(text: String, modifier: Modifier = Modifier, problem: Boolean = false) = Text(
    text, modifier, fontSize = 15.sp, lineHeight = 20.sp, maxLines = if (problem) Int.MAX_VALUE else 1, overflow = TextOverflow.Ellipsis,
    color = if (problem) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
)

@Composable
fun HeaderTile(icon: Int, description: String, onClick: () -> Unit) =
    Box(Modifier.background(MaterialTheme.colorScheme.surfaceContainerHigh, CircleShape)) { TileIcon(icon, description, onClick) }

/** A tile without its circle, for [PageTop.tile] */
@Composable
fun TileIcon(icon: Int, description: String, onClick: () -> Unit) = Box(
    Modifier.size(TILE).clip(CircleShape).clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = description },
    contentAlignment = Alignment.Center,
) { Icon(painterResource(icon), null, Modifier.size(22.dp), tint = MaterialTheme.colorScheme.primary) }

/** Runs [action] whenever the page is tapped in the bottom bar while it is already open. */
@Composable
fun OnTappedAgain(taps: Flow<Unit>, action: suspend () -> Unit) {
    val current by rememberUpdatedState(action)
    // (a finger on the list cancels the scrolling, with collectLatest only that and not the listening)
    LaunchedEffect(taps) { taps.collectLatest { current() } }
}

/** Scrolls smoothly to a row; from further than [near] rows it first jumps that close. */
suspend fun LazyListState.glideTo(index: Int, near: Int) {
    // (nothing on the screen to scroll: words stand in place of an empty list)
    if (layoutInfo.totalItemsCount == 0) return
    if (firstVisibleItemIndex > index + near) scrollToItem(index + near)
    else if (firstVisibleItemIndex < index - near) scrollToItem(index - near)
    animateScrollToItem(index)
}
