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
import androidx.compose.foundation.lazy.LazyItemScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalAccessibilityManager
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
import cz.checkthat.logic.Section
import cz.checkthat.logic.T
import cz.checkthat.logic.TICK_WAIT
import cz.checkthat.logic.Tick
import cz.checkthat.logic.agenda
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.key
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.withTicks
import cz.checkthat.logic.withoutTwins
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import cz.checkthat.logic.Row as AgendaRow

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

    val vibrations = LocalVibrations.current
    val waiting = remember { WaitingRows(vibrations) }
    // One tap after another, and none of them between reading the items and showing them
    val turn = remember { Mutex() }
    // Counts the times the screen was left: a tick saved only after that doesn't wait any more
    val visit = remember { intArrayOf(0) }
    fun leave() { visit[0]++; ticked.clear(); waiting.clear() }

    LaunchedEffect(version) {
        turn.withLock {
            visibility = repo.agendaVisibility
            data = repo.openItems() to repo.backgroundEntries()
        }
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
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { leave() }
    LaunchedEffect(active) { if (!active) leave() }

    AgendaContent(
        today = now.toLocalDate(),
        sections = data?.let { (items, background) -> 
            withoutTwins(agenda(withTicks(items, ticked.values), now, zone, visibility.tasks.lastDay(now.toLocalDate()),
                if (visibility.background == null) emptyList() else background, visibility.background?.lastDay(now.toLocalDate())))
        },
        status = status,
        onToggle = { row ->
            val now = visit[0]
            // (saved even when the screen is left at once)
            scope.launch(NonCancellable, CoroutineStart.UNDISPATCHED) {
                turn.withLock {
                    val tick = ticked[row.key]
                    if (tick != null) {
                        // Taken back: this tick and any later one of the same item
                        val back = ticked.filter { it.value.previous.id == tick.previous.id && it.value.order >= tick.order }.keys
                        repo.restore(tick.previous)
                        val items = repo.openItems()
                        ticked -= back
                        waiting.back(back)
                        data = items to data?.second.orEmpty()
                    } else if (!row.done) {
                        val previous = repo.complete(row.itemId, row.day)
                        if (previous == null) { waiting.back(listOf(row.key)); return@launch }
                        val items = repo.openItems()
                        if (now == visit[0]) ticked[row.key] = tickOf(row, previous, zone, Instant.now(), System.nanoTime())
                        data = items to data?.second.orEmpty()
                    }
                }
                repo.scope.launch { repo.sync() }
            }
        },
        onOpen = { row ->
            when {
                row.bg != null -> onEvent(row.bg)
                else -> ticked[row.key]?.let { onOpen(it.previous.id) } ?: onOpen(row.itemId)
            }
        },
        // (finished even when the screen is left)
        onSync = { repo.scope.launch { repo.sync() } },
        header = header,
        tappedAgain = tappedAgain,
        modifier = modifier,
        waiting = waiting,
        onGone = { ticked -= it.toSet() },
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
    waiting: WaitingRows = remember { WaitingRows() },
    /** The ticked rows with these keys have left */
    onGone: (List<String>) -> Unit = {},
) {
    val colors = MaterialTheme.colorScheme
    val tile = rememberSyncTile(status)
    val scope = rememberCoroutineScope()
    Column(modifier.fillMaxSize()) {
        header(PageTop(T.agenda, { SyncButton(tile, status) { scope.launch { tile.tap(onSync) } } }) { DateOrProblem(tile, T.longDate(today).capitalized()) })
        val list = rememberLazyListState()
        OnTappedAgain(tappedAgain) { list.glideTo(0, 12) }
        var finger by remember { mutableStateOf(false) }
        val rows by rememberUpdatedState(sections.orEmpty().flatMap { it.rows })
        val gone by rememberUpdatedState(onGone)
        // (longer for those who have asked the system for more time; "without an end" is an hour, as a time has to come out of it)
        val wait = (LocalAccessibilityManager.current?.calculateRecommendedTimeoutMillis(TICK_WAIT, containsIcons = true, containsControls = true) ?: TICK_WAIT)
            .coerceAtMost(3_600_000)
        LaunchedEffect(waiting, list, wait) {
            waiting.run(wait, busy = { finger || list.isScrollInProgress }, order = { rows.map { it.key } }, onGone = { gone(it) })
        }
        ListOrEmpty(sections, T.nothingPlanned) { filled -> LazyColumn(Modifier.fillMaxSize().watchFinger { finger = it }, list, contentPadding = PaddingValues(bottom = 96.dp)) {
            fun LazyItemScope.place() = if (waiting.moving) rowBelowGap() else row()
            filled.forEach { section ->
                item(key = "section:${section.key}") {
                    Text(section.label, place().leaving({ section.rows.minOf { waiting.away(it.key) } }, { section.rows.minOf { waiting.shut(it.key) } })
                        .padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 14.dp, bottom = 2.dp),
                        fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = colors.onSurfaceVariant)
                }
                items(section.rows, key = { it.key }) { row -> AgendaItem(row, waiting, onToggle, onOpen, place()) }
            }
        } }
    }
}

@Composable
private fun AgendaItem(row: AgendaRow, waiting: WaitingRows, onToggle: (AgendaRow) -> Unit, onOpen: (AgendaRow) -> Unit, modifier: Modifier) {
    val colors = MaterialTheme.colorScheme
    // (the 20 dp box is in the middle of 44 dp for the finger, and so is the stripe)
    val motion = rememberTickMotion(row.done)
    val grey by remember { derivedStateOf { motion.frame.grey.toFloat() } }
    val key = row.key
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    Row(modifier.leaving({ waiting.away(key) }, { waiting.shut(key) }).tile(Modifier.clickable { onOpen(row) }, startGap = 12.dp).heightIn(min = 52.dp), verticalAlignment = Alignment.CenterVertically) {
        // A background event: a stripe in its calendar's colour, nothing to tick
        if (row.bg != null) Box(Modifier.size(44.dp), contentAlignment = Alignment.Center) { BgStripe(row.bg.color) }
        else TaskTick(motion, 44.dp, 20.dp, colors.outline, onTap = {
            if (!waiting.isLeaving(key)) {
                motion.tap()
                if (motion.done) waiting.ticked(key) else waiting.back(listOf(key))
                onToggle(row)
            }
        }, fades = true, left = { waiting.left(key) }, beat = waiting::beat)
        Column(Modifier.weight(1f).padding(vertical = 6.dp)) {
            Text(
                row.title, Modifier.drawWithContent {
                    drawContent()
                    // Struck through right after the bang
                    val done = motion.frame.strike.toFloat()
                    val text = layout
                    if (done > 0 && text != null) {
                        val y = text.getLineBaseline(0) - 5.dp.toPx() * fontScale
                        drawLine(colors.outline, Offset(0f, y), Offset(text.getLineRight(0) * done, y), 1.2.dp.toPx())
                    }
                }, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, onTextLayout = { layout = it },
                color = if (row.bg != null) colors.onSurface.copy(alpha = 0.82f) else lerp(colors.onSurface, colors.outline, grey),
            )
            if (row.note.isNotEmpty())
                Text(row.note, fontSize = 13.sp, color = lerp(colors.onSurfaceVariant, colors.outline, grey), maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (row.time.isNotEmpty()) Text(row.time, Modifier.padding(start = 12.dp), fontSize = 14.sp, maxLines = 1,
            color = lerp(if (row.overdue) colors.error else colors.onSurfaceVariant, colors.outline, grey))
    }
}

/** Whether a finger is on the list, whatever it does there. */
private fun Modifier.watchFinger(onChange: (Boolean) -> Unit) = pointerInput(Unit) {
    try {
        awaitPointerEventScope { while (true) onChange(awaitPointerEvent(PointerEventPass.Initial).changes.any { it.pressed }) }
    } finally {
        onChange(false)
    }
}
