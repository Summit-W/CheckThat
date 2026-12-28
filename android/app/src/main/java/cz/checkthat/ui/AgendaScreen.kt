package cz.checkthat.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.R
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.T
import cz.checkthat.logic.Row as AgendaRow
import cz.checkthat.logic.Section
import cz.checkthat.logic.agenda
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.Tick
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.withTicks
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

@Composable
fun AgendaScreen(
    repo: Repo,
    onServerSettings: () -> Unit,
    onCalendars: () -> Unit,
    onOpen: (String) -> Unit,
    onEvent: (BgEntry) -> Unit,
    modifier: Modifier = Modifier,
) {
    val version by repo.version.collectAsState()
    val status by repo.status.collectAsState()
    var items by remember { mutableStateOf(emptyList<Item>()) }
    var background by remember { mutableStateOf(emptyList<BgEntry>()) }
    val ticked = remember { mutableStateMapOf<String, Tick>() }
    var now by remember { mutableStateOf(LocalDateTime.now()) }
    val scope = rememberCoroutineScope()
    val zone = ZoneId.systemDefault()

    LaunchedEffect(version) {
        items = repo.openItems()
        background = repo.backgroundEntries()
    }
    LaunchedEffect(Unit) {
        while (true) {
            delay(60_000)
            now = LocalDateTime.now()
        }
    }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        now = LocalDateTime.now()
        scope.launch { repo.sync() }
    }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { ticked.clear() }

    AgendaContent(
        today = now.toLocalDate(),
        sections = agenda(withTicks(items, ticked.values), now, zone, background = background),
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
        onSync = { scope.launch { repo.sync() } },
        onServerSettings = onServerSettings,
        onCalendars = onCalendars,
        modifier = modifier,
    )
}

@Composable
fun AgendaContent(
    today: LocalDate,
    sections: List<Section>,
    status: SyncStatus,
    onToggle: (AgendaRow) -> Unit,
    onOpen: (AgendaRow) -> Unit,
    onSync: () -> Unit,
    onServerSettings: () -> Unit,
    modifier: Modifier = Modifier,
    onCalendars: () -> Unit = {},
) {
    val colors = MaterialTheme.colorScheme
    Column(modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(start = TEXT_MARGIN, end = 9.dp, top = 28.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(T.agenda, Modifier.weight(1f), fontSize = 30.sp, fontWeight = FontWeight.Bold, maxLines = 1)
            StatusPill(status, onSync)
            var menu by remember { mutableStateOf(false) }
            Box {
                IconButton(onClick = { menu = true }) {
                    Icon(painterResource(R.drawable.ic_more), T.moreOptions, tint = colors.onSurfaceVariant)
                }
                DropdownMenu(menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(text = { Text(T.sync) }, onClick = { menu = false; onSync() })
                    DropdownMenuItem(text = { Text(T.backgroundCalendars) }, onClick = { menu = false; onCalendars() })
                    DropdownMenuItem(text = { Text(T.serverAndToken) }, onClick = { menu = false; onServerSettings() })
                }
            }
        }
        // On a line of its own, so the date never wraps beside the sync state
        Text(T.longDate(today), Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 8.dp), fontSize = 14.sp, color = colors.onSurfaceVariant)
        statusMessage(status)?.let {
            Text(it, Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 13.sp, color = colors.error)
        }
        if (sections.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(T.nothingPlanned, color = colors.onSurfaceVariant, fontSize = 16.sp)
            }
            return@Column
        }
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 96.dp)) {
            sections.forEach { section ->
                item(key = "section:${section.key}") {
                    Text(section.label, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 14.dp, bottom = 2.dp),
                        fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = colors.onSurfaceVariant)
                }
                items(section.rows, key = { it.id }) { row -> AgendaItem(row, onToggle, onOpen) }
            }
        }
    }
}

private fun statusMessage(status: SyncStatus): String? = when {
    status.state == SyncStatus.State.Error -> T.serverError(status.message)
    status.message.isNotEmpty() -> T.serverRejected(status.message)
    else -> null
}

@Composable
private fun StatusPill(status: SyncStatus, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val (dot, text) = when (status.state) {
        SyncStatus.State.Syncing -> colors.tertiary to T.syncing
        SyncStatus.State.Offline -> colors.outline to T.offline
        SyncStatus.State.Error -> colors.error to T.error
        SyncStatus.State.Ok, SyncStatus.State.Idle ->
            if (status.pending > 0) colors.tertiary to T.pending(status.pending)
            else if (status.state == SyncStatus.State.Ok) colors.primary to T.synced
            else colors.outline to T.sync
    }
    val label = if (status.state == SyncStatus.State.Offline && status.pending > 0) "$text · ${status.pending}" else text
    Row(
        Modifier.height(44.dp).clip(RoundedCornerShape(22.dp)).background(colors.surfaceContainerHigh)
            .clickable(onClick = onClick).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(Modifier.size(8.dp).background(dot, CircleShape))
        Text(label, fontSize = 13.sp, color = colors.onSurfaceVariant)
    }
}

@Composable
private fun AgendaItem(row: AgendaRow, onToggle: (AgendaRow) -> Unit, onOpen: (AgendaRow) -> Unit) {
    val colors = MaterialTheme.colorScheme
    // (the 20 dp box is in the middle of 44 dp for the finger; the stripe starts where the box does)
    Row(Modifier.tile(Modifier.clickable { onOpen(row) }, startGap = 12.dp).heightIn(min = 52.dp), verticalAlignment = Alignment.CenterVertically) {
        // A background event: a stripe in its calendar's colour, nothing to tick
        if (row.bg != null) Box(Modifier.size(44.dp).padding(start = 12.dp), contentAlignment = Alignment.CenterStart) { BgStripe(row.bg.color) }
        else Box(Modifier.size(44.dp).clip(CircleShape).clickable { onToggle(row) }, contentAlignment = Alignment.Center) {
            if (row.done) {
                Box(Modifier.size(20.dp).background(colors.primary, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
                    Icon(painterResource(R.drawable.ic_check), T.done, Modifier.size(14.dp), tint = colors.onPrimary)
                }
            } else {
                Box(Modifier.size(20.dp).border(1.8.dp, colors.outline, RoundedCornerShape(6.dp)))
            }
        }
        Column(Modifier.weight(1f).padding(vertical = 6.dp)) {
            Text(
                row.title, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                color = when {
                    row.done -> colors.outline
                    row.bg != null -> colors.onSurface.copy(alpha = 0.82f)
                    else -> colors.onSurface
                },
                textDecoration = if (row.done) TextDecoration.LineThrough else null,
            )
            if (row.note.isNotEmpty())
                Text(row.note, fontSize = 13.sp, color = colors.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (row.time.isNotEmpty()) Text(row.time, Modifier.padding(start = 12.dp), fontSize = 14.sp, maxLines = 1,
            color = if (row.overdue && !row.done) colors.error else colors.onSurfaceVariant)
    }
}
