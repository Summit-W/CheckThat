package cz.checkthat.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.R
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.logic.Bar
import cz.checkthat.logic.T
import cz.checkthat.logic.DayEntry
import cz.checkthat.logic.Row as AgendaRow
import cz.checkthat.logic.Tick
import cz.checkthat.logic.dayTitle
import cz.checkthat.logic.daysWith
import cz.checkthat.logic.monthTitle
import cz.checkthat.logic.monthWeeks
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.weekBars
import cz.checkthat.logic.withTicks
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.temporal.WeekFields
import kotlin.math.abs

// The month as in TickTick: each day with the titles of its items, longer items as bars
// across days. Tapping a day keeps only its week and lists the day below, to tick off or open.

@Composable
fun CalendarScreen(
    repo: Repo,
    selected: LocalDate?,
    onDay: (LocalDate?) -> Unit,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val version by repo.version.collectAsState()
    var items by remember { mutableStateOf(emptyList<Item>()) }
    var today by remember { mutableStateOf(LocalDate.now()) }
    var month by remember { mutableStateOf(YearMonth.from(selected ?: LocalDate.now())) }
    val ticked = remember { mutableStateMapOf<String, Tick>() }
    val scope = rememberCoroutineScope()
    val zone = ZoneId.systemDefault()
    LaunchedEffect(version) { items = repo.openItems() }
    LaunchedEffect(selected) { if (selected != null) month = YearMonth.from(selected) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { today = LocalDate.now() }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { ticked.clear() }
    BackHandler(enabled = selected != null) { onDay(null) }
    CalendarContent(
        items = withTicks(items, ticked.values), zone = zone, today = today, month = month, selected = selected,
        onMonth = { month = it; onDay(null) },
        onDay = onDay,
        onOpen = { id -> onOpen(ticked[id]?.previous?.id ?: id) },
        onToggle = { entry ->
            scope.launch {
                val tick = ticked[entry.itemId]
                if (tick != null) {
                    // Taken back: this tick and any later one of the same item
                    ticked.entries.filter { it.value.previous.id == tick.previous.id && it.value.order >= tick.order }
                        .forEach { ticked.remove(it.key) }
                    repo.restore(tick.previous)
                } else if (!entry.done) {
                    val previous = repo.complete(entry.itemId, entry.occurrence) ?: return@launch
                    val row = AgendaRow(entry.itemId, entry.title, "", "", false, false, entry.itemId, entry.occurrence)
                    val t = tickOf(row, previous, zone, Instant.now(), System.nanoTime())
                    ticked[t.shown.id] = t
                }
                repo.sync()
            }
        },
        modifier = modifier,
    )
}

@Composable
fun CalendarContent(
    items: List<Item>,
    zone: ZoneId,
    today: LocalDate,
    month: YearMonth,
    selected: LocalDate?,
    onMonth: (YearMonth) -> Unit,
    onDay: (LocalDate?) -> Unit,
    onOpen: (String) -> Unit,
    onToggle: (DayEntry) -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val weeks = remember(month) { monthWeeks(month) }
    var drag by remember { mutableStateOf(0f) }
    Column(
        modifier.fillMaxSize().pointerInput(month) {
            // A swipe sideways changes the month
            detectHorizontalDragGestures(
                onDragStart = { drag = 0f },
                onDragEnd = { if (abs(drag) > 120) onMonth(if (drag < 0) month.plusMonths(1) else month.minusMonths(1)) },
            ) { _, amount -> drag += amount }
        }
    ) {
        Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp, top = 28.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(monthTitle(month), Modifier.weight(1f).clickable { onMonth(YearMonth.from(today)) },
                fontSize = 28.sp, fontWeight = FontWeight.Bold)
            IconButton(onClick = { onMonth(month.minusMonths(1)) }) {
                Icon(painterResource(R.drawable.ic_chevron_left), T.previousMonth, Modifier.size(20.dp), tint = colors.onSurfaceVariant)
            }
            IconButton(onClick = { onMonth(month.plusMonths(1)) }) {
                Icon(painterResource(R.drawable.ic_chevron), T.nextMonth, Modifier.size(20.dp), tint = colors.onSurfaceVariant)
            }
        }
        Row(Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
            T.weekdaysShort.forEach {
                Text(it, Modifier.weight(1f), textAlign = TextAlign.Center, fontSize = 13.sp, color = colors.onSurfaceVariant)
            }
        }
        val selectedWeek = selected?.let { s -> weeks.firstOrNull { !s.isBefore(it) && s.isBefore(it.plusDays(7)) } }
        if (selected != null && selectedWeek != null) {
            WeekRow(items, zone, selectedWeek, month, today, selected, Modifier.height(150.dp), onDay)
            DayPanel(items, zone, selected, today, onOpen, onToggle, Modifier.weight(1f))
        } else {
            weeks.forEach { monday -> WeekRow(items, zone, monday, month, today, null, Modifier.weight(1f), onDay) }
        }
    }
}

private val NUMBER_HEIGHT = 46.dp
private val BAR_HEIGHT = 19.dp
private val BAR_GAP = 3.dp

@Composable
private fun WeekRow(
    items: List<Item>, zone: ZoneId, monday: LocalDate, month: YearMonth, today: LocalDate, selected: LocalDate?,
    modifier: Modifier, onDay: (LocalDate?) -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val bars = remember(items, monday) { weekBars(items, zone, monday) }
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val cell: Dp = maxWidth / 7
        val lanes = ((maxHeight - NUMBER_HEIGHT - 2.dp) / (BAR_HEIGHT + BAR_GAP)).toInt().coerceAtLeast(1)
        // Days with more than fits: the last row shows '+N' there instead of a bar
        val more = IntArray(7) { day ->
            val covering = bars.filter { day in it.from..it.to }
            if (covering.any { it.lane >= lanes }) covering.count { it.lane >= lanes - 1 } else 0
        }
        Row(Modifier.fillMaxSize()) {
            (0 until 7).forEach { i ->
                val day = monday.plusDays(i.toLong())
                val isSelected = day == selected
                val isToday = day == today
                Column(
                    Modifier.weight(1f).fillMaxSize()
                        .background(if (isSelected) colors.primaryContainer.copy(alpha = 0.3f) else colors.surface, RoundedCornerShape(10.dp))
                        .clickable { onDay(if (isSelected) null else day) },
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(Modifier.padding(top = 3.dp).size(30.dp).let { if (isToday) it.background(colors.primary, CircleShape) else it },
                        contentAlignment = Alignment.Center) {
                        Text(day.dayOfMonth.toString(), fontSize = 17.sp, fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal,
                            color = when {
                                isToday -> colors.onPrimary
                                YearMonth.from(day) != month -> colors.outline
                                else -> colors.onSurface
                            })
                    }
                    if (i == 0) Text(T.weekNumber(day.get(WeekFields.ISO.weekOfWeekBasedYear())), fontSize = 10.sp, lineHeight = 10.sp,
                        color = colors.onSurfaceVariant)
                }
            }
        }
        bars.filter { bar -> bar.lane < lanes - 1 || (bar.lane == lanes - 1 && (bar.from..bar.to).none { more[it] > 0 }) }
            .forEach { bar -> BarChip(bar, cell, monday.plusDays(bar.to.toLong()) < today) }
        more.forEachIndexed { i, count ->
            if (count > 0) Text("+$count",
                Modifier.offset(x = cell * i, y = NUMBER_HEIGHT + (BAR_HEIGHT + BAR_GAP) * (lanes - 1)).width(cell).height(BAR_HEIGHT),
                textAlign = TextAlign.Center, fontSize = 12.sp, color = colors.onSurfaceVariant)
        }
    }
}

@Composable
private fun BarChip(bar: Bar, cell: Dp, past: Boolean) {
    val colors = MaterialTheme.colorScheme
    val left = if (bar.openLeft) 0.dp else 2.dp
    val right = if (bar.openRight) 0.dp else 2.dp
    val shape = RoundedCornerShape(
        topStart = if (bar.openLeft) 0.dp else 4.dp, bottomStart = if (bar.openLeft) 0.dp else 4.dp,
        topEnd = if (bar.openRight) 0.dp else 4.dp, bottomEnd = if (bar.openRight) 0.dp else 4.dp,
    )
    Box(
        Modifier
            .offset(x = cell * bar.from + left, y = NUMBER_HEIGHT + (BAR_HEIGHT + BAR_GAP) * bar.lane)
            .width(cell * (bar.to - bar.from + 1) - left - right).height(BAR_HEIGHT)
            .alpha(if (past || bar.done) 0.5f else 1f)
            .background(colors.primaryContainer, shape)
            .padding(horizontal = 4.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        Text(bar.title, fontSize = 12.sp, lineHeight = 13.sp, maxLines = 1, softWrap = false, overflow = TextOverflow.Clip,
            color = colors.onPrimaryContainer, textDecoration = if (bar.done) TextDecoration.LineThrough else null)
    }
}

@Composable
private fun DayPanel(
    items: List<Item>, zone: ZoneId, day: LocalDate, today: LocalDate,
    onOpen: (String) -> Unit, onToggle: (DayEntry) -> Unit, modifier: Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val entries = remember(items, day) { daysWith(items, zone, day, day)[day].orEmpty() }
    Column(modifier.fillMaxWidth().padding(8.dp).background(colors.surfaceContainerHigh, RoundedCornerShape(22.dp))) {
        Text(dayTitle(day, today), Modifier.padding(start = 20.dp, top = 16.dp, bottom = 4.dp), fontSize = 15.sp,
            fontWeight = FontWeight.SemiBold, color = colors.onSurfaceVariant)
        if (entries.isEmpty()) Text(T.nothingPlanned, Modifier.padding(20.dp), fontSize = 15.sp, color = colors.onSurfaceVariant)
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 6.dp, end = 16.dp, bottom = 96.dp)) {
            items(entries, key = { "${it.itemId}/${it.occurrence}" }) { entry ->
                Row(Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable { onOpen(entry.itemId) }, verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(48.dp).clickable { onToggle(entry) }, contentAlignment = Alignment.Center) {
                        if (entry.done) {
                            Box(Modifier.size(20.dp).background(colors.primary, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
                                Icon(painterResource(R.drawable.ic_check), T.undo, Modifier.size(14.dp), tint = colors.onPrimary)
                            }
                        } else Box(Modifier.size(20.dp).border(1.8.dp, colors.outline, RoundedCornerShape(6.dp)))
                    }
                    Text(entry.title, Modifier.weight(1f), fontSize = 17.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        color = if (entry.done) colors.outline else colors.onSurface,
                        textDecoration = if (entry.done) TextDecoration.LineThrough else null)
                    Text(entry.time, Modifier.padding(start = 12.dp), fontSize = 15.sp,
                        color = if (day < today && !entry.done) colors.error else colors.primary)
                }
            }
        }
    }
}
