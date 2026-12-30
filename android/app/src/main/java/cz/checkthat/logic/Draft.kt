package cz.checkthat.logic

import cz.checkthat.data.Item
import cz.checkthat.data.Reminder
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

/**
 * The new item form (docs/design/android/nova-polozka.html). Until the user sets the
 * date by hand ([manual]), the date fields follow what is recognised in the text.
 */
data class Draft(
    val text: String = "",
    val allDay: Boolean = true,
    val day: LocalDate? = null,
    val time: LocalTime? = null,
    val hasEnd: Boolean = false,
    val endDay: LocalDate? = null,
    val endTime: LocalTime? = null,
    val reminder: Reminder? = null,
    /** Further reminders of an item being edited (from TickTick); kept until the reminder is changed. */
    val moreReminders: List<Reminder> = emptyList(),
    /** iCalendar RRULE, or null for no repeat. */
    val rrule: String? = null,
    val notes: String = "",
    val manual: Boolean = false,
    val recognized: Recognized? = null,
    /** The item being edited; its text is taken as it is, without looking for dates in it. */
    val editing: Item? = null,
    /** The day when the text names none (a new item from a day in the calendar). */
    val defaultDay: LocalDate? = null,
) {
    val title: String get() = recognized?.takeIf { it.found && it.title.isNotEmpty() }?.title ?: text.trim()

    fun withText(value: String, now: LocalDateTime): Draft {
        if (editing != null) return copy(text = value)
        val found = recognize(value, now, onDay = defaultDay).takeIf { it.found }
        val next = copy(text = value, recognized = found)
        if (manual) return next
        if (found == null) return next.copy(day = defaultDay, time = null, allDay = true, hasEnd = false, endDay = null, endTime = null)
            .fitReminder()
        val allDay = found.startTime == null
        return next.copy(
            day = found.startDay,
            time = found.startTime,
            allDay = allDay,
            hasEnd = found.hasEnd,
            endDay = found.endDay,
            endTime = found.endTime ?: if (found.hasEnd) found.startTime else null,
        ).fitReminder()
    }

    /** A change of the date fields by hand; from then on the text no longer moves them. */
    fun edit(change: Draft.() -> Draft): Draft = change(this).copy(manual = true).fitReminder()

    fun withAllDay(value: Boolean, now: LocalDateTime) = if (value == allDay) this else edit {
        val start = day
        if (value) copy(allDay = true, endDay = if (start != null) endDay?.coerceAtLeast(start) else endDay, rrule = start?.let { ruleFrom(rrule, it) })
        else {
            val at = time ?: nextHour(now)
            val from = day ?: now.toLocalDate().plusDays(if (at > now.toLocalTime()) 0 else 1)
            val timed = copy(allDay = false, day = from, time = at)
            // The end the form had, or an hour later on its day when it had no time or was before the start
            val last = endDay
            if (!hasEnd || last == null || (endTime != null && last.atTime(endTime) >= from.atTime(at))) timed
            else maxOf(last, from).atTime(at).plusHours(1).let { timed.copy(endDay = it.toLocalDate(), endTime = it.toLocalTime()) }
        }
    }

    /** The end added (an hour after the start, or the same day) or taken away. */
    fun withEnd(value: Boolean) = edit {
        val from = day
        if (!value || from == null) copy(hasEnd = false, endDay = null, endTime = null)
        else if (allDay) copy(hasEnd = true, endDay = from, endTime = null)
        else from.atTime(time ?: LocalTime.MIDNIGHT).plusHours(1).let { copy(hasEnd = true, endDay = it.toLocalDate(), endTime = it.toLocalTime()) }
    }

    /** Another start: the end moves along, as long after it as before, and the repeat doesn't end before it. */
    fun withStart(newDay: LocalDate, newTime: LocalTime? = time) = edit {
        val moved = if (hasEnd) movedEnd(day, time.takeIf { !allDay }, endDay, endTime.takeIf { !allDay }, newDay, newTime.takeIf { !allDay }) else null
        copy(day = newDay, time = newTime, endDay = moved?.toLocalDate() ?: endDay, endTime = if (allDay || moved == null) endTime else moved.toLocalTime(),
            rrule = ruleFrom(rrule, newDay))
    }

    fun withReminder(value: Reminder?) = copy(reminder = value, moreReminders = emptyList())

    /** A reminder of the wrong kind for all-day / timed is dropped. */
    private fun fitReminder(): Draft {
        val kind = if (allDay || day == null) "day" else "before"
        return if (reminder == null || (reminder.kind == kind && moreReminders.all { it.kind == kind })) this
            else copy(reminder = null, moreReminders = emptyList())
    }

    /** Why it can't be saved yet, or null. */
    fun problem(zone: ZoneId): String? {
        if (title.isEmpty()) return if (editing != null) T.writeTitle else T.writeWhatAndWhen
        if (hasEnd && day != null) {
            val start = startAt(zone) ?: return null
            val end = endAt(zone) ?: return null
            if (end < start) return T.endBeforeStart
        }
        return null
    }

    private fun startAt(zone: ZoneId): ZonedDateTime? =
        day?.let { ZonedDateTime.of(it, if (allDay) LocalTime.MIDNIGHT else time ?: LocalTime.MIDNIGHT, zone) }

    private fun endAt(zone: ZoneId): ZonedDateTime? =
        endDay?.let { ZonedDateTime.of(it, if (allDay) LocalTime.MIDNIGHT else endTime ?: time ?: LocalTime.MIDNIGHT, zone) }

    fun toItem(zone: ZoneId, now: Instant, id: String = newId()): Item {
        val at = stamp(now)
        val start = startAt(zone)
        val end = if (hasEnd) endAt(zone) else null
        fun text(t: ZonedDateTime) = if (allDay) t.toLocalDate().toString() else t.format(OFFSET_FORMAT)
        val fields = Item(
            id = editing?.id ?: id,
            title = title,
            notes = notes.trim(),
            start = start?.let(::text),
            end = if (start != null) end?.let(::text) else null,
            allDay = start != null && allDay,
            tz = zone.id,
            rrule = day?.let { ruleFrom(rrule, it, zone) },
            reminders = if (start != null) listOfNotNull(reminder) + moreReminders else emptyList(),
            createdAt = at,
            updatedAt = at,
        )
        val base = editing ?: return fields
        return base.copy(
            title = fields.title, notes = fields.notes, start = fields.start, end = fields.end, allDay = fields.allDay,
            tz = fields.tz, rrule = fields.rrule, reminders = fields.reminders,
            updatedAt = stampAfter(base.updatedAt, now), rev = null,
        )
    }

    companion object {
        /** The form for changing [item]. */
        fun of(item: Item, zone: ZoneId): Draft {
            val m = moments(item, zone)
            val endDay = m?.end?.toLocalDate()?.takeIf { m.end != m.start || item.allDay }
            return Draft(
                text = item.title,
                allDay = m?.allDay ?: true,
                day = m?.start?.toLocalDate(),
                time = m?.takeIf { !it.allDay }?.start?.toLocalTime(),
                hasEnd = endDay != null,
                endDay = endDay,
                endTime = if (endDay != null && m?.allDay == false) m.end?.toLocalTime() else null,
                reminder = item.reminders.firstOrNull(),
                moreReminders = item.reminders.drop(1),
                rrule = item.rrule,
                notes = item.notes,
                manual = true,
                editing = item,
            )
        }

        /**
         * The end when the start moves to another day and time (null: all day): as long after it as before. Between
         * all day and a time only the days are kept, and the end is an hour later. Same rule as movedEnd in logic.js.
         */
        fun movedEnd(day: LocalDate?, time: LocalTime?, endDay: LocalDate?, endTime: LocalTime?, newDay: LocalDate, newTime: LocalTime?): LocalDateTime? {
            if (day == null || endDay == null) return null
            val days = ChronoUnit.DAYS.between(day, endDay).coerceAtLeast(0)
            if (newTime == null) return newDay.plusDays(days).atStartOfDay()
            if (time == null) return newDay.plusDays(days).atTime(newTime).plusHours(1)
            val length = ChronoUnit.MINUTES.between(day.atTime(time), endDay.atTime(endTime ?: time)).coerceAtLeast(0)
            return newDay.atTime(newTime).plusMinutes(length)
        }

        val OFFSET_FORMAT: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX")
        fun nextHour(now: LocalDateTime): LocalTime = now.toLocalTime().withMinute(0).withSecond(0).withNano(0).plusHours(1)
    }
}
