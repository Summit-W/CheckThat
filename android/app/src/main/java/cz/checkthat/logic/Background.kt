package cz.checkthat.logic

import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.Item
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

// Background calendars (docs/archiv/podklady.md): events of someone else's .ics calendars, shown beside
// the user's own items in the colour of their calendar, read-only. Pure, so it runs in JVM tests.

/** One occurrence of a background event, with its calendar. */
data class BgEntry(
    val calendarId: String,
    val calendarName: String,
    /** The calendar's colour as ARGB */
    val color: Long,
    val event: BgEvent,
) {
    /** Unique among the items and the other events (never sent anywhere) */
    val id: String get() = "bg\u0000$calendarId\u0000${event.uid}\u0000${event.occurrence}"

    val title: String get() = event.title.trim().ifEmpty { T.untitled }

    /** The event as an item, for the date logic shared with the user's own items. Never stored or sent. */
    fun asItem(): Item = Item(
        id = id, title = title, notes = event.notes, start = event.start, end = event.end, allDay = event.allDay,
        tz = event.tz.ifEmpty { ZoneId.systemDefault().id }, createdAt = "", updatedAt = "",
    )
}

/** The events of the calendars that are shown (not hidden, not deleted). */
fun bgEntries(calendars: List<BgCalendar>, events: Map<String, List<BgEvent>>): List<BgEntry> =
    calendars.filter { it.deletedAt == null && !it.hidden }
        .flatMap { c -> events[c.id].orEmpty().map { BgEntry(c.id, c.name, c.argb, it) } }

/** When something is over: its end; the end of its last day when all-day; its start when it has no end. */
fun endsAt(m: Moments): LocalDateTime =
    if (m.allDay) (m.end ?: m.start).toLocalDate().plusDays(1).atStartOfDay()
    else m.end?.takeIf { it > m.start } ?: m.start

/** A past event: dimmed in the calendar, gone from the agenda and the widgets. */
fun isOver(entry: BgEntry, now: LocalDateTime, zone: ZoneId): Boolean {
    val m = moments(entry.asItem(), zone) ?: return true
    return endsAt(m) <= now
}

/** The events still to come or under way. */
fun notOver(entries: List<BgEntry>, now: LocalDateTime, zone: ZoneId): List<BgEntry> =
    entries.filter { !isOver(it, now, zone) }

/** The next moment one of [entries] ends after [now] (so the widgets can drop it then). */
fun nextEnd(entries: List<BgEntry>, now: LocalDateTime, zone: ZoneId): LocalDateTime? =
    entries.mapNotNull { e -> moments(e.asItem(), zone)?.let(::endsAt)?.takeIf { it > now } }.minOrNull()

/** 'pondělí 30. listopadu · 9:15–10:45', 'čtvrtek 24. prosince – sobota 26. prosince', … for the detail. */
fun eventWhen(m: Moments): String {
    val startDay = m.start.toLocalDate()
    val end = m.end
    val endDay = end?.toLocalDate()
    return when {
        m.allDay && endDay != null && endDay != startDay -> "${T.longDate(startDay)} – ${T.longDate(endDay)}"
        m.allDay -> "${T.longDate(startDay)} · ${T.allDay}"
        end == null || end == m.start -> "${T.longDate(startDay)} · ${T.clock(m.start.toLocalTime())}"
        endDay == startDay -> "${T.longDate(startDay)} · ${T.clock(m.start.toLocalTime())}–${T.clock(end.toLocalTime())}"
        else -> "${T.longDate(startDay)} ${T.clock(m.start.toLocalTime())} → ${T.longDate(endDay!!)} ${T.clock(end.toLocalTime())}"
    }
}

/** The new item form filled in from an event: the same title and time, nothing else. */
fun draftForEvent(entry: BgEntry, zone: ZoneId): Draft =
    Draft.of(entry.asItem(), zone).copy(editing = null, notes = "", reminder = null, moreReminders = emptyList(), rrule = null)

/** The colour after [BG_COLORS] already used: the first one not taken, or the first again. */
fun firstFreeColor(calendars: List<BgCalendar>): String {
    val used = calendars.filter { it.deletedAt == null }.map { it.color.uppercase() }.toSet()
    return cz.checkthat.data.BG_COLORS.firstOrNull { it.uppercase() !in used } ?: cz.checkthat.data.BG_COLORS.first()
}

/** 'Odběr z adresy · aktualizováno před 2 h', 'Nahraný soubor · 28. 11.', 'Adresa neodpovídá · zkusí se znovu za hodinu' */
fun calendarState(calendar: BgCalendar, now: Instant, zone: ZoneId): String {
    val code = calendar.errorCode
    if (code != null) return T.calendarError(code) + if (calendar.isUrl) " · ${T.retryInAnHour}" else ""
    val fetched = calendar.lastFetchAt?.let { runCatching { Instant.parse(it) }.getOrNull() }
    if (!calendar.isUrl) return T.uploadedFile + (fetched?.let { " · " + T.date(it.atZone(zone).toLocalDate()) } ?: "")
    return T.subscription + (fetched?.let { " · " + T.updated(ago(it, now, zone)) } ?: "")
}

/** 'právě teď', 'před 5 min', 'před 2 h', 'dnes 6:00', '28. 11.' */
fun ago(at: Instant, now: Instant, zone: ZoneId): String {
    val minutes = Duration.between(at, now).toMinutes()
    val local = at.atZone(zone)
    val today = now.atZone(zone).toLocalDate()
    return when {
        minutes < 1 -> T.justNow
        minutes < 60 -> T.minutesAgo(minutes.toInt())
        minutes < 6 * 60 -> T.hoursAgo((minutes / 60).toInt())
        local.toLocalDate() == today -> "${T.todayLower} ${T.clock(local.toLocalTime())}"
        local.toLocalDate() == today.minusDays(1) -> "${T.yesterday.lowercase()} ${T.clock(local.toLocalTime())}"
        else -> T.date(local.toLocalDate())
    }
}

/** '124 událostí', 'skryto · 40 událostí z 26. 11.' */
fun calendarCount(calendar: BgCalendar, zone: ZoneId): String {
    var text = T.events(calendar.eventCount)
    if (calendar.errorCode != null) calendar.lastFetchAt?.let { runCatching { Instant.parse(it) }.getOrNull() }?.let {
        text = T.eventsFrom(text, T.date(it.atZone(zone).toLocalDate()))
    }
    return if (calendar.hidden) "${T.hiddenLower} · $text" else text
}

/** The name a calendar gets from a file: its X-WR-CALNAME, else the file's name without .ics. */
fun calendarNameOf(ics: String, filename: String): String {
    val unfolded = ics.replace("\r\n ", "").replace("\n ", "").replace("\r\n\t", "").replace("\n\t", "")
    val name = unfolded.lineSequence().firstOrNull { it.uppercase().startsWith("X-WR-CALNAME") }
        ?.substringAfter(':')?.trim()
        ?.replace("\\,", ",")?.replace("\\;", ";")?.replace("\\n", " ")?.replace("\\\\", "\\")
    return name?.takeIf { it.isNotEmpty() } ?: filename.substringAfterLast('/').removeSuffix(".ics").removeSuffix(".ICS").trim()
}

