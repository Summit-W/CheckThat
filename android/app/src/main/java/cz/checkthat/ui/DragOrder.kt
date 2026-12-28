package cz.checkthat.ui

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
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import cz.checkthat.logic.moved

/**
 * Reordering rows of a LazyColumn by a handle: the others make way, and near an edge the list scrolls.
 * The rows are found by their keys, which are the ids in [order]; other items of the list stay where they are.
 */
class DragOrder(private val list: LazyListState) {
    /** The order while dragging; null otherwise. */
    var order by mutableStateOf<List<String>?>(null)
        private set
    var dragged by mutableStateOf<String?>(null)
        private set
    /** How far the dragged row is from its place in the list */
    var offset by mutableFloatStateOf(0f)
        private set

    fun start(id: String, ids: List<String>) {
        order = ids
        offset = 0f
        dragged = id
    }

    fun drag(by: Float) {
        offset += by
        swap()
    }

    /** Ends the dragging; returns the new order. */
    fun end(): List<String>? = order.also {
        order = null
        dragged = null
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
        offset -= newPlace - row.offset
        // The list holds on to its first row by the key: without this it would scroll along with it
        if (minOf(row.index, over.index) <= list.firstVisibleItemIndex)
            list.requestScrollToItem(list.firstVisibleItemIndex, list.firstVisibleItemScrollOffset)
    }

    /** Scrolls while the dragged row reaches past an edge; faster the farther it is. */
    suspend fun scrollAtEdges(edge: Float) {
        while (dragged != null) {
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
    val drag = remember(list) { DragOrder(list) }
    val edge = with(LocalDensity.current) { 24.dp.toPx() }
    LaunchedEffect(drag, drag.dragged) { drag.scrollAtEdges(edge) }
    return drag
}

/** Of a row that can be dragged: it follows the finger above the others, which slide aside. */
fun LazyItemScope.draggedRow(drag: DragOrder, id: String): Modifier =
    if (drag.dragged == id) Modifier.zIndex(1f).graphicsLayer { translationY = drag.offset } else Modifier.animateItem()

/** The handle of the row [id]; [ids] is the order now, [onOrder] gets the one after the row is let go. */
@Composable
fun Modifier.dragHandle(drag: DragOrder, id: String, ids: List<String>, onOrder: (List<String>) -> Unit): Modifier {
    val now by rememberUpdatedState(ids)
    val done by rememberUpdatedState(onOrder)
    fun drop() {
        // A sync may have brought or taken a calendar meanwhile
        val order = drag.end()?.let { it.filter(now::contains) + (now - it.toSet()) }
        if (order != null && order != now) done(order)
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
