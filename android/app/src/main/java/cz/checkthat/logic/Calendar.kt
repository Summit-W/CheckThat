package cz.checkthat.logic

import cz.checkthat.data.Item
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.temporal.TemporalAdjusters

// The calendar (docs/android-design/kalendar.html) and the week widget: what is on
// each day, repeating items included. Pure, so it runs in JVM tests.

/** The 42 days of a month's grid, from the Monday on or before the 1st. */
fun monthGrid(month: YearMonth): List<LocalDate> {
    val first = month.atDay(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
    return (0 until 42).map { first.plusDays(it.toLong()) }
}

data class DayEntry(
    val itemId: String,
    val title: String,
    /** '13:30', 'celý den', '8:00 →' on the first day of a longer one, '→ 16:00' on its last, '→' in between */
    val time: String,
    val allDay: Boolean,
    /** The first day of an item over more days, a day in its middle, its last day. */
    val part: Part,
    /** The day of this occurrence of a repeating item (for ticking it off); null for other items. */
    val occurrence: LocalDate? = null,
    val done: Boolean = false,
    /** A background event instead of an item */
    val bg: BgEntry? = null,
    /** Shown faded: a ticked-off item, or a background event that is over (history in the calendar) */
    val dim: Boolean = false,
) {
    enum class Part { Whole, First, Middle, Last }
}

/**
 * What is on each day from [from] to [to]: the items (open, or ticked off for the history), the occurrences
 * of repeating ones and the [background] events. With [now], events that are over are marked [DayEntry.dim].
 */
fun daysWith(
    items: List<Item>, zone: ZoneId, from: LocalDate, to: LocalDate,
    background: List<BgEntry> = emptyList(), now: java.time.LocalDateTime? = null,
): Map<LocalDate, List<DayEntry>> {
    val out = HashMap<LocalDate, MutableList<Pair<DayEntry, java.time.LocalDateTime>>>()
    val events = background.associateBy { it.id }
    for (occ in occurrencesBetween(items + background.map { it.asItem() }, zone, from, to)) {
        val m = moments(occ, zone) ?: continue
        val occurrence = if (occ.doneAt == null && isRepeating(occ, zone)) startDay(occ, zone) else null
        val first = m.start.toLocalDate()
        val last = (m.end ?: m.start).toLocalDate().let { if (it < first) first else it }
        var day = if (first < from) from else first
        val end = if (last > to) to else last
        while (day <= end) {
            val part = when {
                first == last -> DayEntry.Part.Whole
                day == first -> DayEntry.Part.First
                day == last -> DayEntry.Part.Last
                else -> DayEntry.Part.Middle
            }
            val time = when {
                m.allDay -> T.allDay
                part == DayEntry.Part.Whole && m.end != null && m.end > m.start ->
                    T.clock(m.start.toLocalTime()) + "–" + T.clock(m.end.toLocalTime())
                part == DayEntry.Part.Whole -> T.clock(m.start.toLocalTime())
                part == DayEntry.Part.First -> T.clock(m.start.toLocalTime()) + " →"
                part == DayEntry.Part.Last -> "→ " + T.clock(m.end!!.toLocalTime())
                else -> "→"
            }
            val bg = events[occ.id]
            val dim = if (bg != null) now != null && endsAt(m) <= now else occ.doneAt != null
            out.getOrPut(day) { mutableListOf() } += DayEntry(occ.id, occ.title, time, m.allDay, part, occurrence, occ.doneAt != null, bg, dim) to m.start
            day = day.plusDays(1)
        }
    }
    return out.mapValues { (_, list) ->
        list.sortedWith(compareBy({ if (it.first.allDay || it.first.part == DayEntry.Part.Middle) 0 else 1 }, { it.second }, { it.first.title.lowercase() }))
            .map { it.first }
    }
}

/** The weeks of a month: from the Monday on or before the 1st to the Sunday on or after its last day. */
fun monthWeeks(month: YearMonth): List<LocalDate> {
    val first = month.atDay(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
    val last = month.atEndOfMonth()
    return generateSequence(first) { it.plusWeeks(1) }.takeWhile { it <= last }.toList()
}

/**
 * One bar in a week of the month view, as in TickTick: an item over the days [from]–[to]
 * (0 = Monday) in the row [lane]. [openLeft]/[openRight]: it goes on before/after this week.
 */
data class Bar(
    val itemId: String,
    val title: String,
    val from: Int,
    val to: Int,
    val lane: Int,
    val openLeft: Boolean,
    val openRight: Boolean,
    val done: Boolean,
    /** A background event: in its calendar's colour */
    val bg: BgEntry? = null,
    /** Faded: ticked off, or an event that is over */
    val dim: Boolean = false,
)

/**
 * The bars of the week from [monday], each in the lowest free row: the user's own items first (so background
 * events never push them out of sight), then longer ones before shorter.
 */
fun weekBars(
    items: List<Item>, zone: ZoneId, monday: LocalDate,
    background: List<BgEntry> = emptyList(), now: java.time.LocalDateTime? = null,
): List<Bar> {
    val sunday = monday.plusDays(6)
    val events = background.associateBy { it.id }
    val weekEvents = background.filter { bg ->
        val m = moments(bg.asItem(), zone) ?: return@filter false
        m.start.toLocalDate() <= sunday && (m.end ?: m.start).toLocalDate() >= monday
    }
    data class Span(val item: Item, val from: Int, val to: Int, val openLeft: Boolean, val openRight: Boolean, val m: Moments)
    val spans = occurrencesBetween(items + weekEvents.map { it.asItem() }, zone, monday, sunday).mapNotNull { occ ->
        val m = moments(occ, zone) ?: return@mapNotNull null
        val first = m.start.toLocalDate()
        val last = (m.end ?: m.start).toLocalDate().let { if (it < first) first else it }
        if (last < monday || first > sunday) return@mapNotNull null
        Span(occ, java.time.temporal.ChronoUnit.DAYS.between(monday, maxOf(first, monday)).toInt(),
            java.time.temporal.ChronoUnit.DAYS.between(monday, minOf(last, sunday)).toInt(), (first < monday), (last > sunday), m)
    }.sortedWith(compareBy<Span>({ if (events.containsKey(it.item.id)) 1 else 0 }, { -(it.to - it.from) }, { it.from }, { if (it.m.allDay) 0 else 1 }, { it.m.start }, { it.item.title.lowercase() }))
    val taken = mutableListOf<BooleanArray>()
    return spans.map { span ->
        var lane = taken.indexOfFirst { row -> (span.from..span.to).none { row[it] } }
        if (lane < 0) { taken += BooleanArray(7); lane = taken.size - 1 }
        for (c in span.from..span.to) taken[lane][c] = true
        val bg = events[span.item.id]
        val dim = if (bg != null) now != null && endsAt(span.m) <= now else span.item.doneAt != null
        Bar(span.item.id, span.item.title, span.from, span.to, lane, span.openLeft, span.openRight, span.item.doneAt != null, bg, dim)
    }
}

/** 'Úterý 24. listopadu · dnes' */
fun dayTitle(day: LocalDate, today: LocalDate): String =
    T.longDate(day).capitalized() + if (day == today) " · ${T.todayLower}" else ""

/** 'Listopad 2026' */
fun monthTitle(month: YearMonth): String = T.monthTitle(month)

/**
 * What fits in a day with room for [room] chips: all when they fit, else [room] - 1 of them and a '+N' (the count
 * returned). The user's own items get the room first, so a background calendar never hides them; the order stays.
 */
fun fitDay(entries: List<DayEntry>, room: Int): Pair<List<DayEntry>, Int> {
    if (entries.size <= room) return entries to 0
    val keep = (room - 1).coerceAtLeast(0)
    val own = entries.filter { it.bg == null }.take(keep).toSet()
    val events = entries.filter { it.bg != null }.take(keep - own.size).toSet()
    val shown = entries.filter { it in own || it in events }
    return shown to entries.size - shown.size
}
