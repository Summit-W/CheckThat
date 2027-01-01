package cz.checkthat.ui

import androidx.compose.animation.core.VisibilityThreshold
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.lazy.LazyItemScope
import androidx.compose.foundation.lazy.LazyListItemInfo
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import cz.checkthat.logic.Touch
import cz.checkthat.logic.moved
import kotlinx.coroutines.launch

/**
 * Reordering rows of a LazyColumn by a handle: the others make way, and near an edge the list scrolls.
 * The rows are found by their keys, which are the ids in [order]; other items of the list stay where they are.
 */
class DragOrder(private val list: LazyListState, private val vibrations: Vibrations? = null) {
    /** The order while dragging; null otherwise. */
    var order by mutableStateOf<List<String>?>(null)
        private set
    /** Above the others; still while it settles after it is let go */
    var dragged by mutableStateOf<String?>(null)
        private set
    /** A finger holds it */
    var held by mutableStateOf(false)
        private set
    /** How far the dragged row is from its place in the list */
    var offset by mutableFloatStateOf(0f)
        private set

    fun start(id: String, ids: List<String>) {
        order = ids
        offset = 0f
        dragged = id
        held = true
        vibrations?.feel(Touch.Grab)
    }

    fun drag(by: Float) {
        offset += by
        swap()
    }

    /** Let go: what the order is now. The row still has to [settle]. */
    fun drop(): List<String>? = order.also {
        held = false
        vibrations?.feel(Touch.Drop)
    }

    /** The row comes down to its place; another one may be taken meanwhile. */
    suspend fun settle() {
        val id = dragged
        animate(offset, 0f, animationSpec = SPRING) { value, _ -> if (dragged == id && !held) offset = value }
        if (dragged == id && !held) end()
    }

    /** Nothing is dragged any more, at once. */
    fun end() {
        order = null
        dragged = null
        held = false
        offset = 0f
    }

    private fun place(id: String?): LazyListItemInfo? = list.layoutInfo.visibleItemsInfo.firstOrNull { it.key == id }

    /** Takes the place of the row the middle of the dragged one is over. */
    private fun swap() {
        val ids = order ?: return
        val row = place(dragged) ?: return
        val middle = row.offset + offset + row.size / 2f
        val over = list.layoutInfo.visibleItemsInfo.firstOrNull {
            it.key != dragged && it.key in ids && middle >= it.offset && middle < it.offset + it.size
        } ?: return
        val down = over.index > row.index
        val newPlace = if (down) over.offset + over.size - row.size else over.offset
        // Where the rows differ in height, wait until the dragged one would stay over its new place
        if (down && middle < newPlace || !down && middle >= newPlace + row.size) return
        order = ids.moved(ids.indexOf(dragged), ids.indexOf(over.key))
        vibrations?.feel(Touch.Step)
        offset -= newPlace - row.offset
        // The list holds on to its first row by the key: without this it would scroll along with it
        if (minOf(row.index, over.index) <= list.firstVisibleItemIndex)
            list.requestScrollToItem(list.firstVisibleItemIndex, list.firstVisibleItemScrollOffset)
    }

    /** Scrolls while the dragged row reaches past an edge; faster the farther it is. */
    suspend fun scrollAtEdges(edge: Float) {
        while (held) {
            withFrameNanos { }
            val row = place(dragged) ?: continue
            val top = row.offset + offset
            val above = list.layoutInfo.viewportStartOffset + edge - top
            val below = top + row.size - (list.layoutInfo.viewportEndOffset - edge)
            val by = when {
                above > 0 && below <= 0 -> -above
                below > 0 && above <= 0 -> below
                else -> continue
            }
            val scrolled = list.scrollBy((by / 5).coerceIn(-edge, edge))
            if (scrolled != 0f) {
                offset += scrolled
                swap()
            }
        }
    }
}

@Composable
fun rememberDragOrder(list: LazyListState): DragOrder {
    val vibrations = LocalVibrations.current
    val drag = remember(list) { DragOrder(list, vibrations) }
    val edge = with(LocalDensity.current) { 24.dp.toPx() }
    LaunchedEffect(drag, drag.held) { drag.scrollAtEdges(edge) }
    return drag
}

private val SPRING = spring<Float>(0.7f, 420f)

/** The card inside the row: the shadow belongs to it */
private val CARD = object : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline = with(density) {
        Outline.Rounded(RoundRect(ROW_MARGIN.toPx(), 0f, size.width - ROW_MARGIN.toPx(), size.height, CornerRadius(12.dp.toPx())))
    }
}

/** Of a row that can be dragged: it rises and follows the finger above the others, which spring aside. */
@Composable
fun LazyItemScope.draggedRow(drag: DragOrder, id: String): Modifier {
    val mine = drag.dragged == id
    val lift by animateFloatAsState(if (mine && drag.held) 1f else 0f, small(), label = "lift")
    return (if (mine) Modifier.zIndex(1f) else Modifier.animateItem(placementSpec = spring(0.75f, 420f, IntOffset.VisibilityThreshold)))
        .graphicsLayer {
            translationY = if (mine) drag.offset else 0f
            scaleX = 1 + 0.03f * lift
            scaleY = scaleX
            shadowElevation = 10.dp.toPx() * lift
            shape = CARD
        }
}

/** The handle of the row [id]; [ids] is the order now, [onOrder] gets the one after the row is let go. */
@Composable
fun Modifier.dragHandle(drag: DragOrder, id: String, ids: List<String>, onOrder: (List<String>) -> Unit): Modifier {
    val now by rememberUpdatedState(ids)
    val done by rememberUpdatedState(onOrder)
    val scope = rememberCoroutineScope()
    fun drop() {
        // A sync may have brought or taken a calendar meanwhile
        val order = drag.drop()?.let { it.filter(now::contains) + (now - it.toSet()) }
        if (order != null && order != now) done(order)
        scope.launch { drag.settle() }
    }
    // The row can go away under the finger (the selection ended, deleted elsewhere)
    DisposableEffect(drag, id) { onDispose { if (drag.dragged == id) drag.end() } }
    return pointerInput(drag, id) {
        detectDragGestures(
            onDragStart = { drag.start(id, now) },
            onDragEnd = { drop() },
            onDragCancel = { drag.end() },
        ) { change, amount ->
            change.consume()
            drag.drag(amount.y)
        }
    }
}
