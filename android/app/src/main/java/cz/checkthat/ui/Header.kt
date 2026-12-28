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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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
import cz.checkthat.R
import cz.checkthat.logic.T
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.collectLatest

// The top of every page (docs/design/android/nastaveni.html): a title with round tiles beside it and one line
// under them. The sizes are only here, so nothing moves when the pages change.

private val TILE = 44.dp
private val TILE_GAP = 8.dp
/** Between the back tile and the title */
private val BACK_GAP = 12.dp
/** What is seen (a tile, a box) is this far from the edge of the screen; texts begin at [TEXT_MARGIN] */
private val EDGE = ROW_MARGIN + ROW_PADDING

/** The header of the three main pages. */
@Composable
fun PageHeader(title: String, subtitle: @Composable () -> Unit, tiles: @Composable RowScope.() -> Unit) = Column(Modifier.padding(top = 28.dp, bottom = 8.dp)) {
    HeaderRow {
        // (the month in the calendar changes)
        AnimatedContent(title, Modifier.weight(1f), label = "title", transitionSpec = { crossfade() }) { Title(it, 30.sp, Modifier.fillMaxWidth()) }
        tiles()
    }
    Box(Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN)) { subtitle() }
}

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
fun HeaderTile(icon: Int, description: String, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Box(
        Modifier.size(TILE).clip(CircleShape).background(colors.surfaceContainerHigh).clickable(role = Role.Button, onClick = onClick)
            .semantics { contentDescription = description },
        contentAlignment = Alignment.Center,
    ) { Icon(painterResource(icon), null, Modifier.size(22.dp), tint = colors.primary) }
}

/** The last tile of every main page */
@Composable
fun SettingsTile(onClick: () -> Unit) = HeaderTile(R.drawable.ic_settings, T.settings, onClick)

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
