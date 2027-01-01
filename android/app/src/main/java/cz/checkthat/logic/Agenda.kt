package cz.checkthat.logic

import cz.checkthat.data.Item
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.temporal.ChronoUnit

// The agenda: open items grouped by day as in docs/design/android/agenda.html,
// with the short date/time on the right of each row. Pure, so it runs in JVM tests.

/** An item's start and end in local time; all-day items start at midnight. Null without a (readable) start. */
data class Moments(val allDay: Boolean, val start: LocalDateTime, val end: LocalDateTime?)

fun moments(item: Item, zone: ZoneId): Moments? {
    val start = item.start ?: return null
    fun parse(text: String): LocalDateTime =
        if (item.allDay) LocalDate.parse(text.take(10)).atStartOfDay()
        else OffsetDateTime.parse(text).atZoneSameInstant(zone).toLocalDateTime()
    return runCatching { Moments(item.allDay, parse(start), item.end?.let(::parse)) }.getOrNull()
}

sealed interface SectionKey {
    data object Overdue : SectionKey
    data class Day(val day: LocalDate) : SectionKey
    data class Month(val month: YearMonth) : SectionKey
    data object NoDate : SectionKey
}

data class Row(
    /** Unique in the list: the item's id, with the day for an occurrence of a repeating item. */
    val id: String,
    val title: String,
    val note: String,
    val time: String,
    val done: Boolean,
    val overdue: Boolean,
    val itemId: String = id,
    /** The day of this occurrence of a repeating item; null for other items. */
    val day: LocalDate? = null,
    /** A background event instead of an item: a stripe in its colour, no tick. */
    val bg: BgEntry? = null,
)

data class Section(val key: SectionKey, val label: String, val rows: List<Row>)

/** Days after today that still get a section of their own; later ones go by month. */
const val DAY_SECTIONS = 7

/**
 * The day an item is listed under: its start day; today while it is under way;
 * its end day once a multi-day item is over.
 */
fun filingDay(m: Moments, now: LocalDateTime): LocalDate {
    val today = now.toLocalDate()
    val end = m.end
    if (end != null && m.start <= now) {
        val endDay = end.toLocalDate()
        return if (endDay >= today) today else endDay
    }
    return m.start.toLocalDate()
}

fun sectionKey(m: Moments?, now: LocalDateTime): SectionKey {
    if (m == null) return SectionKey.NoDate
    val day = filingDay(m, now)
    val diff = ChronoUnit.DAYS.between(now.toLocalDate(), day)
    return when {
        diff < 0 -> SectionKey.Overdue
        diff <= DAY_SECTIONS -> SectionKey.Day(day)
        else -> SectionKey.Month(YearMonth.from(day))
    }
}

fun sectionLabel(key: SectionKey, today: LocalDate): String = when (key) {
    SectionKey.Overdue -> T.overdue
    SectionKey.NoDate -> T.noDate
    is SectionKey.Day -> when (ChronoUnit.DAYS.between(today, key.day)) {
        0L -> T.today
        1L -> "${T.tomorrow} · ${T.shortDate(key.day)}"
        else -> "${T.weekdays[key.day.dayOfWeek.value - 1].capitalized()} ${T.date(key.day)}"
    }
    is SectionKey.Month -> {
        val name = T.months[key.month.monthValue - 1].capitalized()
        if (key.month > YearMonth.from(today).plusMonths(11)) "$name ${key.month.year}" else name
    }
}

/** The text on the right of a row: '13:30', 'celý den', '8:00 → ne 16:00', '27.–31. 12.', '4. 1. · 11:30'. */
fun timeLabel(m: Moments?, key: SectionKey, now: LocalDateTime): String {
    if (m == null) return ""
    val today = now.toLocalDate()
    val startDay = m.start.toLocalDate()
    val end = m.end
    val endDay = end?.toLocalDate()
    val multiDay = endDay != null && endDay != startDay
    val startClock = T.clock(m.start.toLocalTime())

    fun near(day: LocalDate, from: LocalDate) =
        if (ChronoUnit.DAYS.between(from, day) in 0..6) T.short(day) else T.date(day)
    fun dayAndClock(day: LocalDate, clock: String?) = when (ChronoUnit.DAYS.between(today, day)) {
        -1L -> T.yesterday + (clock?.let { " · $it" } ?: "")
        else -> T.date(day) + (clock?.let { " · $it" } ?: "")
    }

    return when (key) {
        SectionKey.Overdue -> {
            val day = filingDay(m, now)
            val clock = if (m.allDay) null else T.clock((end ?: m.start).toLocalTime())
            dayAndClock(day, clock)
        }
        is SectionKey.Day -> {
            val underWay = startDay < key.day
            when {
                underWay && m.allDay -> T.until(T.shortDate(endDay!!))
                underWay -> T.until((if (endDay == key.day) "" else near(endDay!!, key.day) + " ") + T.clock(end!!.toLocalTime()))
                m.allDay && multiDay -> T.until(T.shortDate(endDay!!))
                m.allDay -> T.allDay
                multiDay -> "$startClock → ${near(endDay!!, startDay)} ${T.clock(end!!.toLocalTime())}"
                end != null && end != m.start -> "$startClock–${T.clock(end.toLocalTime())}"
                else -> startClock
            }
        }
        is SectionKey.Month -> when {
            m.allDay && multiDay && endDay!!.month == startDay.month && endDay.year == startDay.year ->
                T.dayRange(startDay, endDay)
            m.allDay && multiDay -> "${T.date(startDay)} – ${T.date(endDay!!)}"
            m.allDay -> T.date(startDay)
            multiDay -> "${T.date(startDay)} · $startClock → ${T.date(endDay!!)}"
            else -> "${T.date(startDay)} · $startClock"
        }
        SectionKey.NoDate -> ""
    }
}

/**
 * What the agenda lists of an item: the item itself, and for a repeating one also its
 * later occurrences from today up to [DAY_SECTIONS] days ahead (or [lastDay]).
 * Occurrences between a missed one and today are left out: the missed one shows as overdue.
 */
fun agendaOccurrences(item: Item, zone: ZoneId, now: LocalDateTime, lastDay: LocalDate? = null): List<Item> {
    if (item.doneAt != null || !isRepeating(item, zone)) return listOf(item)
    val today = now.toLocalDate()
    val until = today.plusDays(DAY_SECTIONS.toLong()).let { if (lastDay != null && lastDay < it) lastDay else it }
    val all = occurrences(item, zone).iterator()
    val list = mutableListOf(all.next())
    while (all.hasNext()) {
        val next = all.next()
        val day = startDay(next, zone) ?: break
        if (day > until) break
        val m = moments(next, zone) ?: break
        if (filingDay(m, now) >= today) list += next
    }
    return list
}

/** The occurrences of [items] that start (or run) on days from [from] to [to], for the calendar. */
fun occurrencesBetween(items: List<Item>, zone: ZoneId, from: LocalDate, to: LocalDate): List<Item> =
    items.filter { it.deletedAt == null }.flatMap { item ->
        if (item.doneAt != null) return@flatMap listOf(item)
        occurrences(item, zone).takeWhile { (startDay(it, zone) ?: LocalDate.MAX) <= to }.filter { occ ->
            val m = moments(occ, zone) ?: return@filter false
            (m.end ?: m.start).toLocalDate() >= from
        }.take(400).toList()
    }

private fun sectionOrder(key: SectionKey): Pair<Int, Long> = when (key) {
    SectionKey.Overdue -> 0 to 0L
    is SectionKey.Day -> 1 to key.day.toEpochDay()
    is SectionKey.Month -> 2 to key.month.atDay(1).toEpochDay()
    SectionKey.NoDate -> 3 to 0L
}

/**
 * The agenda: sections in order, rows sorted with all-day items first, then by time.
 * [lastDay] keeps only own items listed on or before that day (the widget's range); items without a date then drop out.
 * Events of [background] calendars join while they are not over, up to [backgroundLastDay] (null: all of them,
 * later ones by month like own items); never among the overdue ones.
 */
fun agenda(
    items: List<Item>,
    now: LocalDateTime,
    zone: ZoneId,
    lastDay: LocalDate? = null,
    background: List<BgEntry> = emptyList(),
    backgroundLastDay: LocalDate? = now.toLocalDate().plusDays(DAY_SECTIONS.toLong()),
): List<Section> {
    val today = now.toLocalDate()
    data class Entry(val item: Item, val m: Moments?, val key: SectionKey, val day: LocalDate?, val bg: BgEntry? = null)
    val own = items.filter { it.deletedAt == null }.flatMap { item ->
        val repeating = item.doneAt == null && isRepeating(item, zone)
        agendaOccurrences(item, zone, now, lastDay).map { occ ->
            val m = moments(occ, zone)
            Entry(occ, m, sectionKey(m, now), if (repeating) startDay(occ, zone) else null)
        }
    }.filter { e -> lastDay == null || (e.m != null && filingDay(e.m, now) <= lastDay) }
    // Own range and background range are set apart: a timetable can stay short while tasks show all
    val events = background.mapNotNull { bg ->
        val item = bg.asItem()
        val m = moments(item, zone) ?: return@mapNotNull null
        if (endsAt(m) <= now) return@mapNotNull null
        if (backgroundLastDay != null && filingDay(m, now) > backgroundLastDay) return@mapNotNull null
        val key = sectionKey(m, now)
        if (key == SectionKey.Overdue) return@mapNotNull null
        Entry(item, m, key, null, bg)
    }
    val entries = own + events
    return entries.groupBy { it.key }
        .toList()
        .sortedWith(compareBy({ sectionOrder(it.first).first }, { sectionOrder(it.first).second }))
        .map { (key, group) ->
            val rows = group.sortedWith(
                compareBy<Entry>(
                    { if (key == SectionKey.Overdue) it.m?.let { m -> filingDay(m, now) } else null },
                    { if (it.m?.allDay == true && key !is SectionKey.Month) 0 else 1 },
                    { it.m?.start },
                    // At the same time own items, then the calendars in the user's order
                    { it.bg?.position ?: 0 },
                    { it.item.title.lowercase() },
                )
            ).map { e ->
                Row(
                    id = if (e.day != null) "${e.item.id}@${e.day}" else e.item.id,
                    itemId = e.item.id,
                    day = e.day,
                    title = e.item.title,
                    note = if (e.bg != null) "" else e.item.notes.lineSequence().firstOrNull()?.trim().orEmpty(),
                    time = timeLabel(e.m, key, now),
                    done = e.item.doneAt != null,
                    overdue = key == SectionKey.Overdue,
                    bg = e.bg,
                )
            }
            Section(key, sectionLabel(key, today), rows)
        }
}

/** The same for an occurrence of a repeating item before and after it is ticked off, though its id changes. */
val Row.key: String get() = id.removeSuffix(TICKED)
private const val TICKED = "✓"

/** A ticked occurrence hides the open one it was made from, should both be there (taken back on another device). */
fun withoutTwins(sections: List<Section>): List<Section> {
    val ticked = sections.flatMap { s -> s.rows.filter { it.id.endsWith(TICKED) }.map { it.key } }.toSet()
    if (ticked.isEmpty()) return sections
    return sections.map { s -> s.copy(rows = s.rows.filter { it.id !in ticked }) }.filter { it.rows.isNotEmpty() }
}

/** The key of a row of the calendar's day, as [Row.key]. */
val DayEntry.key: String get() = if (occurrence != null) "$itemId@$occurrence" else itemId.removeSuffix(TICKED)

/** The same as [withoutTwins] for a day of the calendar. */
fun withoutTwinsOfDay(entries: List<DayEntry>): List<DayEntry> {
    val ticked = entries.filter { it.itemId.endsWith(TICKED) }.map { it.key }.toSet()
    return if (ticked.isEmpty()) entries else entries.filter { it.itemId.endsWith(TICKED) || it.key !in ticked }
}

/** A tick that can still be taken back: [shown] struck through in the list, [previous] the item before it. */
data class Tick(val shown: Item, val previous: Item, val order: Long)

/**
 * The tick of [row] ([previous] is the item before it was ticked). A ticked occurrence of a
 * repeating item gets an id of its own, so it shows beside the item's next occurrence.
 */
fun tickOf(row: Row, previous: Item, zone: ZoneId, now: java.time.Instant, order: Long): Tick {
    val occurrence = if (row.day != null) previous.shiftedTo(row.day, zone) else previous
    val id = if (row.day != null) "${row.itemId}@${row.day}$TICKED" else row.itemId
    return Tick(doneVersion(occurrence, true, now).copy(id = id, rrule = null), previous, order)
}

/** The open items with the ticked ones in place of the real ones. */
fun withTicks(items: List<Item>, ticks: Collection<Tick>): List<Item> {
    val hidden = ticks.filter { it.shown.id == it.previous.id }.map { it.shown.id }.toSet()
    return items.filter { it.id !in hidden } + ticks.map { it.shown }
}
