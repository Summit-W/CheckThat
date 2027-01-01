package cz.checkthat.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.gestures.snapping.SnapPosition
import androidx.compose.foundation.gestures.snapping.rememberSnapFlingBehavior
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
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
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.R
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.logic.Bar
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.DayEntry
import cz.checkthat.logic.T
import cz.checkthat.logic.Tick
import cz.checkthat.logic.Touch
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.dayTitle
import cz.checkthat.logic.daysWith
import cz.checkthat.logic.fitWeek
import cz.checkthat.logic.key
import cz.checkthat.logic.withoutTwinsOfDay
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.weekBars
import cz.checkthat.logic.withTicks
import cz.checkthat.logic.within
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters
import java.time.temporal.WeekFields
import kotlin.math.roundToInt
import cz.checkthat.logic.Row as AgendaRow

// The calendar (docs/design/podklady/kalendar.html): weeks scrolling up and down, snapping to the start of
// a week, each day with the titles of its items and background events, longer ones as bars across days.
// Ticked-off items and past events stay faded as history. Tapping a day opens its list from below.

/** How far the calendar reaches around today, in weeks. */
private const val WEEKS_AROUND = 53

@Composable
fun CalendarScreen(
    repo: Repo,
    selected: LocalDate?,
    onDay: (LocalDate?) -> Unit,
    onOpen: (String) -> Unit,
    onEvent: (BgEntry) -> Unit,
    onCalendars: () -> Unit,
    header: @Composable (PageTop) -> Unit,
    /** The page is the one on the screen */
    active: Boolean,
    modifier: Modifier = Modifier,
    tappedAgain: Flow<Unit> = emptyFlow(),
) {
    val version by repo.version.collectAsState()
    var items by remember { mutableStateOf(emptyList<Item>()) }
    var background by remember { mutableStateOf(emptyList<BgEntry>()) }
    var now by remember { mutableStateOf(LocalDateTime.now()) }
    var range by remember { mutableStateOf(repo.calendarBackground) }
    val ticked = remember { mutableStateMapOf<String, Tick>() }
    val scope = rememberCoroutineScope()
    val zone = ZoneId.systemDefault()
    // One tap after another, and none of them between reading the items and showing them
    val turn = remember { Mutex() }
    LaunchedEffect(version) {
        turn.withLock {
            val loaded = repo.openItems() + repo.doneItems()
            range = repo.calendarBackground
            background = repo.backgroundEntries()
            items = loaded
        }
    }
    LaunchedEffect(Unit) {
        while (true) {
            delay(60_000)
            now = LocalDateTime.now()
        }
    }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { now = LocalDateTime.now() }
    // Counts the times the screen was left: a tick saved only after that isn't kept
    val visit = remember { intArrayOf(0) }
    fun leave() { visit[0]++; ticked.clear() }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { leave() }
    LaunchedEffect(active) { if (!active) leave() }
    BackHandler(enabled = active && selected != null) { onDay(null) }
    val shown = remember(background, range, now.toLocalDate()) { background.within(range, now.toLocalDate(), zone) }
    CalendarContent(
        items = withTicks(items, ticked.values), background = shown, zone = zone, now = now, selected = selected,
        onDay = onDay,
        onOpen = { entry -> if (entry.bg != null) onEvent(entry.bg) else onOpen(ticked[entry.key]?.previous?.id ?: entry.itemId) },
        onToggle = { entry ->
            val visited = visit[0]
            // (saved even when the screen is left at once)
            scope.launch(NonCancellable, CoroutineStart.UNDISPATCHED) {
                turn.withLock {
                    val tick = ticked[entry.key]
                    when {
                        tick != null -> {
                            // Taken back: this tick and any later one of the same item
                            val back = ticked.filter { it.value.previous.id == tick.previous.id && it.value.order >= tick.order }.keys
                            repo.restore(tick.previous)
                            val loaded = repo.openItems() + repo.doneItems()
                            ticked -= back
                            items = loaded
                        }
                        entry.done -> repo.setDone(entry.itemId, false)
                        else -> {
                            val previous = repo.complete(entry.itemId, entry.occurrence) ?: return@launch
                            val loaded = repo.openItems() + repo.doneItems()
                            val row = AgendaRow(entry.itemId, entry.title, "", "", false, false, entry.itemId, entry.occurrence)
                            if (visited == visit[0]) ticked[entry.key] = tickOf(row, previous, zone, Instant.now(), System.nanoTime())
                            items = loaded
                        }
                    }
                }
                repo.scope.launch { repo.sync() }
            }
        },
        modifier = modifier,
        onCalendars = onCalendars,
        header = header,
        tappedAgain = tappedAgain,
    )
}

/** Under the month and the day's circle comes the week's number, as tall as the font size set in the system makes it. */
private val weekNumberHeight: Dp @Composable get() = with(LocalDensity.current) { 12.sp.toDp() }
private val chipsTop: Dp @Composable get() = 49.dp + weekNumberHeight
private val weekHeight: Dp @Composable get() = chipsTop + 67.dp
private val CHIP_HEIGHT = 18.dp
private val CHIP_GAP = 3.dp
private const val LANES = 3

private fun mondayOf(day: LocalDate): LocalDate = day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))

@Composable
fun CalendarContent(
    items: List<Item>,
    background: List<BgEntry>,
    zone: ZoneId,
    now: LocalDateTime,
    selected: LocalDate?,
    onDay: (LocalDate?) -> Unit,
    onOpen: (DayEntry) -> Unit,
    onToggle: (DayEntry) -> Unit,
    modifier: Modifier = Modifier,
    state: LazyListState? = null,
    onCalendars: () -> Unit = {},
    header: @Composable (PageTop) -> Unit = { PageHeader(it, {}) },
    tappedAgain: Flow<Unit> = emptyFlow(),
) {
    val colors = MaterialTheme.colorScheme
    val today = now.toLocalDate()
    val first = remember(today) { mondayOf(today).minusWeeks(WEEKS_AROUND.toLong()) }
    val weeks = remember(first) { (0..WEEKS_AROUND * 2).map { first.plusWeeks(it.toLong()) } }
    fun indexOf(day: LocalDate) = ChronoUnit.WEEKS.between(first, mondayOf(day)).toInt().coerceIn(0, weeks.lastIndex)
    val list = state ?: rememberLazyListState(initialFirstVisibleItemIndex = indexOf(selected ?: today))
    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    // The month of the week at the top (its Thursday), once it is more than half in view
    val height = weekHeight
    val topWeek by remember(weeks, height) {
        derivedStateOf {
            val half = with(density) { height.toPx() } / 2
            weeks[(list.firstVisibleItemIndex + if (list.firstVisibleItemScrollOffset > half) 1 else 0).coerceAtMost(weeks.lastIndex)]
        }
    }
    val month = YearMonth.from(topWeek.plusDays(3))
    // A day chosen from outside (a widget), or one hidden under the day's list: bring its week to the top
    LaunchedEffect(selected) {
        if (selected == null) return@LaunchedEffect
        val index = indexOf(selected)
        if (index !in list.firstVisibleItemIndex..list.firstVisibleItemIndex + 2) list.animateScrollToItem(index)
    }
    OnTappedAgain(tappedAgain) {
        onDay(null)
        list.glideTo(indexOf(today), 4)
    }
    Box(modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            header(PageTop(T.months[month.monthValue - 1].capitalized(), { TileIcon(R.drawable.ic_calendar_link, T.backgroundCalendars, onCalendars) }) {
                AnimatedContent(month.year, label = "year", transitionSpec = { crossfade() }) { HeaderLine(it.toString(), Modifier.fillMaxWidth()) }
            })
            Row(Modifier.fillMaxWidth().padding(bottom = 4.dp)) {
                T.weekdaysShort.forEach {
                    Text(it, Modifier.weight(1f), textAlign = TextAlign.Center, fontSize = 13.sp, color = colors.onSurfaceVariant)
                }
            }
            // (makes room together with the panel)
            val room = animateDpAsState(if (selected != null) 360.dp else 0.dp, if (selected != null) appearing() else leaving(), label = "room")
            LazyColumn(
                Modifier.fillMaxSize(), state = list,
                flingBehavior = rememberSnapFlingBehavior(list, SnapPosition.Start),
                contentPadding = remember(room) { BottomRoom(room) },
            ) {
                items(weeks, key = { it.toEpochDay() }) { monday ->
                    WeekRow(items, background, zone, now, monday, month, selected, onDay)
                }
            }
        }
        // While it goes away, it shows the day it was opened with
        var day by remember { mutableStateOf(selected ?: today) }
        if (selected != null && day != selected) day = selected
        AnimatedVisibility(selected != null, Modifier.align(Alignment.BottomCenter),
            enter = slideInVertically(appearing()) { it }, exit = slideOutVertically(leaving()) { it }) {
            DayPanel(items, background, zone, now, day, open = selected != null, onDay, onOpen, onToggle)
        }
    }
}

@Composable
private fun WeekRow(
    items: List<Item>, background: List<BgEntry>, zone: ZoneId, now: LocalDateTime, monday: LocalDate, month: YearMonth,
    selected: LocalDate?, onDay: (LocalDate?) -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val today = now.toLocalDate()
    val bars = remember(items, background, monday, now.toLocalDate(), now.hour, now.minute / 15) {
        weekBars(items, zone, monday, background, now)
    }
    val startsMonth = (0L..6L).any { monday.plusDays(it).dayOfMonth == 1 }
    BoxWithConstraints(Modifier.fillMaxWidth().height(weekHeight)) {
        val cell: Dp = maxWidth / 7
        val top = chipsTop
        Box(Modifier.fillMaxWidth().height(1.dp).background(if (startsMonth) colors.outlineVariant else colors.surfaceContainerHigh))
        Row(Modifier.fillMaxSize()) {
            (0 until 7).forEach { i ->
                val day = monday.plusDays(i.toLong())
                val isToday = day == today
                // The whole field takes the tap, the highlight stays clear of the week's lines and the days beside
                val press = remember { MutableInteractionSource() }
                val ring by animateFloatAsState(if (day == selected && !isToday) 1f else 0f, small(), label = "ring")
                Column(
                    Modifier.weight(1f).fillMaxSize().clickable(press, indication = null) { onDay(if (day == selected) null else day) }
                        .padding(start = 2.dp, end = 2.dp, top = 3.dp, bottom = 2.dp).clip(ROW_SHAPE).indication(press, LocalIndication.current)
                        .padding(top = 1.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(if (day.dayOfMonth == 1) T.monthsShort[day.monthValue - 1] else "", Modifier.height(12.dp),
                        fontSize = 9.sp, lineHeight = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.4.sp, color = colors.primary)
                    Box(
                        Modifier.size(30.dp)
                            .let { if (isToday) it.background(colors.primary, CircleShape) else it }
                            .let { if (ring > 0) it.border(2.dp, colors.primary.copy(alpha = ring), CircleShape) else it },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(day.dayOfMonth.toString(), fontSize = 17.sp, fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal,
                            color = when {
                                isToday -> colors.onPrimary
                                YearMonth.from(day) != month -> colors.outline
                                else -> colors.onSurface
                            })
                    }
                    if (i == 0) Text(T.weekNumber(day.get(WeekFields.ISO.weekOfWeekBasedYear())), Modifier.height(weekNumberHeight),
                        fontSize = 10.sp, lineHeight = 12.sp, color = colors.onSurfaceVariant)
                }
            }
        }
        val fit = fitWeek(bars, LANES)
        fit.shown.forEach { bar -> BarChip(bar, cell, top) }
        fit.more.forEachIndexed { i, (count, ownHidden) ->
            // Something of the user's own among the hidden ones: the '+N' stands out in their colour
            if (count > 0) Text("+$count",
                Modifier.offset(x = cell * i, y = top + (CHIP_HEIGHT + CHIP_GAP) * (LANES - 1)).width(cell).height(CHIP_HEIGHT)
                    .let { if (ownHidden) it.padding(horizontal = 2.dp).background(colors.primary, RoundedCornerShape(4.dp)) else it },
                textAlign = TextAlign.Center, fontSize = 11.sp, lineHeight = 18.sp,
                fontWeight = if (ownHidden) FontWeight.SemiBold else FontWeight.Normal,
                color = if (ownHidden) colors.onPrimary else colors.onSurfaceVariant)
        }
    }
}

@Composable
private fun BarChip(bar: Bar, cell: Dp, top: Dp) {
    val colors = MaterialTheme.colorScheme
    val left = if (bar.openLeft) 0.dp else 2.dp
    val right = if (bar.openRight) 0.dp else 2.dp
    val shape = RoundedCornerShape(
        topStart = if (bar.openLeft) 0.dp else 4.dp, bottomStart = if (bar.openLeft) 0.dp else 4.dp,
        topEnd = if (bar.openRight) 0.dp else 4.dp, bottomEnd = if (bar.openRight) 0.dp else 4.dp,
    )
    val (fill, text) = if (bar.bg != null) Color(bar.bg.color).let { it to textOn(it) } else colors.primary to colors.onPrimary
    Box(
        Modifier
            .offset(x = cell * bar.from + left, y = top + (CHIP_HEIGHT + CHIP_GAP) * bar.lane)
            .width(cell * (bar.to - bar.from + 1) - left - right).height(CHIP_HEIGHT)
            .alpha(if (bar.dim) 0.4f else 1f)
            .background(fill, shape)
            .padding(horizontal = 4.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        Text(bar.title, fontSize = 11.sp, lineHeight = 13.sp, maxLines = 1, softWrap = false, overflow = TextOverflow.Clip, color = text)
    }
}

/** The day's list, from below: time, check box or stripe, title and where it comes from. */
@Composable
private fun DayPanel(
    items: List<Item>, background: List<BgEntry>, zone: ZoneId, now: LocalDateTime, day: LocalDate, open: Boolean,
    onDay: (LocalDate?) -> Unit, onOpen: (DayEntry) -> Unit, onToggle: (DayEntry) -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val today = now.toLocalDate()
    val timeWidth = timeWidth()
    var drag by remember { mutableFloatStateOf(0f) }
    var settling by remember { mutableStateOf<Job?>(null) }
    val scope = rememberCoroutineScope()
    fun settle() {
        settling?.cancel()
        settling = scope.launch { animate(drag, 0f, animationSpec = small()) { value, _ -> drag = value } }
    }
    // Opened again on its way down: back from where it is
    LaunchedEffect(open) { if (open && drag > 0) settle() }
    val vibrations = LocalVibrations.current
    val closeAt = with(LocalDensity.current) { 96.dp.toPx() }
    Column(
        Modifier.fillMaxWidth().heightIn(max = 360.dp)
            .offset { IntOffset(0, drag.roundToInt()) }
            .background(colors.surfaceContainerHigh, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
    ) {
        Row(
            Modifier.fillMaxWidth()
                .draggable(
                    rememberDraggableState { delta ->
                        val before = drag
                        drag = (drag + delta).coerceAtLeast(0f)
                        // Let go from here on, it closes
                        if (before <= closeAt && drag > closeAt) vibrations?.feel(Touch.Edge)
                    },
                    Orientation.Vertical,
                    onDragStarted = { settling?.cancel() },
                    // Let go far enough down, it goes on from there
                    onDragStopped = { if (drag > closeAt) onDay(null) else settle() },
                )
                .padding(start = TEXT_MARGIN, end = 12.75.dp, top = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AnimatedContent(day, Modifier.weight(1f), label = "title", transitionSpec = { crossfade() }) {
                Text(dayTitle(it, today), Modifier.fillMaxWidth(), fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            }
            IconButton(onClick = { onDay(null) }) {
                Icon(painterResource(R.drawable.ic_close), T.close, Modifier.size(18.dp), tint = colors.onSurfaceVariant)
            }
        }
        fun entriesOf(day: LocalDate) = daysWith(items, zone, day, day, background, now)[day].orEmpty().let(::withoutTwinsOfDay)
        val empty = remember(items, background, day, now) { entriesOf(day).isEmpty() }
        // Another day, or its last item gone: what is inside changes and the height follows
        AnimatedContent(day to empty, label = "day", transitionSpec = { fadeThrough() }) { (shown, nothing) ->
            if (nothing) Text(T.nothingPlanned, Modifier.fillMaxWidth().padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 8.dp, bottom = 96.dp),
                fontSize = 15.sp, color = colors.onSurfaceVariant)
            else {
                val entries = remember(items, background, shown, now) { entriesOf(shown) }
                LazyColumn(Modifier.fillMaxWidth(), contentPadding = PaddingValues(bottom = 88.dp)) {
                    items(entries, key = { it.key }) { entry -> DayPanelRow(entry, timeWidth, shown, today, onOpen, onToggle, row()) }
                }
            }
        }
    }
}

private val TIME_STYLE = TextStyle(fontSize = 13.sp, lineHeight = 17.sp)

/** The width for the time, the same in all rows: two of the longest clocks shifted past each other, or the longest word of 'all day'. */
@Composable
private fun timeWidth(): Dp {
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    val style = LocalTextStyle.current.merge(TIME_STYLE)
    val clocks = listOf(LocalTime.of(0, 0), LocalTime.of(20, 0), LocalTime.of(22, 58)).map(T::clock)
    val allDay = T.allDay
    return remember(density, style, clocks, allDay) {
        fun width(text: String) = with(density) { measurer.measure(text, style).size.width.toDp() }
        maxOf(clocks.maxOf(::width) + 28.dp, allDay.split(' ').maxOf(::width) + 1.dp)
    }
}

@Composable
private fun DayPanelRow(entry: DayEntry, timeWidth: Dp, day: LocalDate, today: LocalDate, onOpen: (DayEntry) -> Unit, onToggle: (DayEntry) -> Unit, modifier: Modifier) {
    val colors = MaterialTheme.colorScheme
    val motion = rememberTickMotion(entry.done)
    val over by animateFloatAsState(if (entry.bg != null && entry.dim) 0.45f else 1f, small(), label = "dim")
    val missed = entry.bg == null && !entry.done && day < today
    val source = when {
        entry.bg != null -> entry.bg.calendarName + if (entry.dim) " · ${T.over}" else ""
        entry.done -> T.doneLower
        missed -> T.overdue
        else -> ""
    }
    Row(
        modifier.tile(Modifier.clickable { onOpen(entry) }).heightIn(min = 50.dp)
            .graphicsLayer { alpha = over * (1 - 0.55f * motion.frame.grey.toFloat()); compositingStrategy = CompositingStrategy.ModulateAlpha },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        // From above on the left, to below on the right; a clock never breaks in the middle
        Column(Modifier.width(timeWidth)) {
            Text(entry.time, style = TIME_STYLE, color = colors.onSurfaceVariant, softWrap = entry.allDay, maxLines = if (entry.allDay) 2 else 1)
            if (entry.until.isNotEmpty()) Text(entry.until, Modifier.align(Alignment.End), style = TIME_STYLE,
                color = colors.onSurfaceVariant, softWrap = false, maxLines = 1)
        }
        if (entry.bg != null) Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { BgStripe(entry.bg.color, height = 24.dp) }
        // (nothing runs out here: the day keeps what was done, and it can be taken back any time)
        else TaskTick(motion, 40.dp, 18.dp, if (missed) colors.error else colors.outline, onTap = { motion.tap(); onToggle(entry) })
        Column(Modifier.weight(1f).padding(vertical = 4.dp)) {
            Text(entry.title, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, color = colors.onSurface)
            AnimatedContent(source to missed, label = "source", transitionSpec = { crossfade() }) { (text, bad) ->
                if (text.isNotEmpty()) Text(text, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    color = if (bad) colors.error else colors.onSurfaceVariant)
            }
        }
    }
}

/** Space under the list, read only while it is laid out, so its changes don't recompose the calendar. */
private class BottomRoom(private val room: State<Dp>) : PaddingValues {
    override fun calculateLeftPadding(layoutDirection: LayoutDirection) = 0.dp
    override fun calculateTopPadding() = 0.dp
    override fun calculateRightPadding(layoutDirection: LayoutDirection) = 0.dp
    override fun calculateBottomPadding() = room.value
}
