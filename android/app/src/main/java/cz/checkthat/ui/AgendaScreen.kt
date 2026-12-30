package cz.checkthat.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.T
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.Row as AgendaRow
import cz.checkthat.logic.Section
import cz.checkthat.logic.agenda
import cz.checkthat.logic.Tick
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.withTicks
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

@Composable
fun AgendaScreen(
    repo: Repo,
    header: @Composable (PageTop) -> Unit,
    /** The page is the one on the screen */
    active: Boolean,
    onOpen: (String) -> Unit,
    onEvent: (BgEntry) -> Unit,
    modifier: Modifier = Modifier,
    tappedAgain: Flow<Unit> = emptyFlow(),
) {
    val version by repo.version.collectAsState()
    val status by repo.status.collectAsState()
    // (null until loaded)
    var data by remember { mutableStateOf<Pair<List<Item>, List<BgEntry>>?>(null) }
    var visibility by remember { mutableStateOf(repo.agendaVisibility) }
    val ticked = remember { mutableStateMapOf<String, Tick>() }
    var now by remember { mutableStateOf(LocalDateTime.now()) }
    val scope = rememberCoroutineScope()
    val zone = ZoneId.systemDefault()

    LaunchedEffect(version) {
        visibility = repo.agendaVisibility
        data = repo.openItems() to repo.backgroundEntries()
    }
    LaunchedEffect(Unit) {
        while (true) {
            delay(60_000)
            now = LocalDateTime.now()
        }
    }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        now = LocalDateTime.now()
        repo.scope.launch { repo.sync() }
    }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { ticked.clear() }
    LaunchedEffect(active) { if (!active) ticked.clear() }

    AgendaContent(
        today = now.toLocalDate(),
        sections = data?.let { (items, background) -> 
            agenda(withTicks(items, ticked.values), now, zone, visibility.tasks.lastDay(now.toLocalDate()),
                if (visibility.background == null) emptyList() else background, visibility.background?.lastDay(now.toLocalDate()))
        },
        status = status,
        onToggle = { row ->
            scope.launch {
                val tick = ticked[row.id]
                if (tick != null) {
                    // Taken back: this tick and any later one of the same item
                    ticked.entries.filter { it.value.previous.id == tick.previous.id && it.value.order >= tick.order }
                        .forEach { ticked.remove(it.key) }
                    repo.restore(tick.previous)
                } else if (!row.done) {
                    val previous = repo.complete(row.itemId, row.day) ?: return@launch
                    val tick = tickOf(row, previous, zone, Instant.now(), System.nanoTime())
                    ticked[tick.shown.id] = tick
                }
                repo.sync()
            }
        },
        onOpen = { row ->
            when {
                row.bg != null -> onEvent(row.bg)
                else -> ticked[row.id]?.let { onOpen(it.previous.id) } ?: onOpen(row.itemId)
            }
        },
        // (finished even when the screen is left)
        onSync = { repo.scope.launch { repo.sync() } },
        header = header,
        tappedAgain = tappedAgain,
        modifier = modifier,
    )
}

@Composable
fun AgendaContent(
    today: LocalDate,
    /** null until loaded */
    sections: List<Section>?,
    status: SyncStatus,
    onToggle: (AgendaRow) -> Unit,
    onOpen: (AgendaRow) -> Unit,
    onSync: () -> Unit,
    modifier: Modifier = Modifier,
    header: @Composable (PageTop) -> Unit = { PageHeader(it, {}) },
    tappedAgain: Flow<Unit> = emptyFlow(),
) {
    val colors = MaterialTheme.colorScheme
    val tile = rememberSyncTile(status)
    val scope = rememberCoroutineScope()
    Column(modifier.fillMaxSize()) {
        header(PageTop(T.agenda, { SyncButton(tile, status) { scope.launch { tile.tap(onSync) } } }) { DateOrProblem(tile, T.longDate(today).capitalized()) })
        val list = rememberLazyListState()
        OnTappedAgain(tappedAgain) { list.glideTo(0, 12) }
        ListOrEmpty(sections, T.nothingPlanned) { filled -> LazyColumn(Modifier.fillMaxSize(), list, contentPadding = PaddingValues(bottom = 96.dp)) {
            filled.forEach { section ->
                item(key = "section:${section.key}") {
                    Text(section.label, row().padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 14.dp, bottom = 2.dp),
                        fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = colors.onSurfaceVariant)
                }
                items(section.rows, key = { it.id }) { row -> AgendaItem(row, onToggle, onOpen, row()) }
            }
        } }
    }
}

@Composable
private fun AgendaItem(row: AgendaRow, onToggle: (AgendaRow) -> Unit, onOpen: (AgendaRow) -> Unit, modifier: Modifier) {
    val colors = MaterialTheme.colorScheme
    // (the 20 dp box is in the middle of 44 dp for the finger, and so is the stripe)
    val done = tickProgress(row.done)
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    Row(modifier.tile(Modifier.clickable { onOpen(row) }, startGap = 12.dp).heightIn(min = 52.dp), verticalAlignment = Alignment.CenterVertically) {
        // A background event: a stripe in its calendar's colour, nothing to tick
        if (row.bg != null) Box(Modifier.size(44.dp), contentAlignment = Alignment.Center) { BgStripe(row.bg.color) }
        else Box(Modifier.size(44.dp).clip(CircleShape).clickable { onToggle(row) }, contentAlignment = Alignment.Center) {
            TickBox(done, 20.dp, 1.8.dp, colors.outline, if (row.done) T.done else null)
        }
        Column(Modifier.weight(1f).padding(vertical = 6.dp)) {
            Text(
                row.title, Modifier.drawWithContent {
                    drawContent()
                    // Struck through as the tick is drawn
                    val text = layout
                    if (done > 0 && text != null) {
                        val y = text.getLineBaseline(0) - 5.dp.toPx() * fontScale
                        drawLine(colors.outline, Offset(0f, y), Offset(text.getLineRight(0) * done, y), 1.2.dp.toPx())
                    }
                }, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, onTextLayout = { layout = it },
                color = if (row.bg != null) colors.onSurface.copy(alpha = 0.82f) else lerp(colors.onSurface, colors.outline, done),
            )
            if (row.note.isNotEmpty())
                Text(row.note, fontSize = 13.sp, color = colors.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (row.time.isNotEmpty()) Text(row.time, Modifier.padding(start = 12.dp), fontSize = 14.sp, maxLines = 1,
            color = if (row.overdue && !row.done) colors.error else colors.onSurfaceVariant)
    }
}
