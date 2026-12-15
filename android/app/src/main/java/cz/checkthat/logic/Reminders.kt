package cz.checkthat.logic

import cz.checkthat.data.Countdown
import java.time.Duration
import cz.checkthat.data.Item
import cz.checkthat.data.Reminder
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId

/** One reminder to ring: the item, which of its reminders, when, and for which occurrence ([day]). */
data class Alarm(val itemId: String, val index: Int, val at: Instant, val day: LocalDate? = null) {
    val key: String get() = "$itemId/$index" + (day?.let { "/$it" } ?: "")
}

/** How far ahead the occurrences of a repeating item are looked at for reminders, and how many of them. */
const val ALARM_DAYS_AHEAD = 400L
const val ALARMS_PER_ITEM = 20

/** The most alarms kept scheduled at once (the nearest ones); more get scheduled as these ring. */
const val MAX_ALARMS = 200

fun reminderTime(item: Item, reminder: Reminder, zone: ZoneId): Instant? {
    val start = item.start ?: return null
    return runCatching {
        val startDay: LocalDate
        val startInstant: Instant
        if (item.allDay) {
            startDay = LocalDate.parse(start.take(10))
            startInstant = startDay.atStartOfDay(zone).toInstant()
        } else {
            val at = OffsetDateTime.parse(start)
            startInstant = at.toInstant()
            startDay = at.atZoneSameInstant(zone).toLocalDate()
        }
        when (reminder.kind) {
            "before" -> startInstant.minusSeconds(60L * (reminder.minutes ?: return null))
            "day" -> startDay.minusDays((reminder.daysBefore ?: return null).toLong())
                .atTime(LocalTime.parse(reminder.at ?: "09:00")).atZone(zone).toInstant()
            else -> null
        }
    }.getOrNull()
}

/** The reminders still to ring for open items, nearest first. */
fun upcomingAlarms(items: List<Item>, zone: ZoneId, now: Instant): List<Alarm> =
    items.asSequence()
        .filter { it.isOpen }
        .flatMap { item ->
            val repeating = isRepeating(item, zone)
            val lastDay = now.atZone(zone).toLocalDate().plusDays(ALARM_DAYS_AHEAD)
            occurrences(item, zone)
                .takeWhile { (startDay(it, zone) ?: LocalDate.MAX) <= lastDay }
                .flatMap { occ ->
                    val day = if (repeating) startDay(occ, zone) else null
                    occ.reminders.asSequence().mapIndexedNotNull { index, reminder ->
                        reminderTime(occ, reminder, zone)?.takeIf { it > now }?.let { Alarm(item.id, index, it, day) }
                    }
                }
                .take(ALARMS_PER_ITEM)
        }
        .sortedBy { it.at }
        .take(MAX_ALARMS)
        .toList()

/** How far back reminders missed while the phone was off are still shown after it starts. */
val MISSED_FOR: Duration = Duration.ofHours(6)

/** The reminders that should have rung after [plannedAt] (the last planning) up to [now], at most
 *  [MISSED_FOR] back: the phone was off, or its clock jumped. None without a last planning. */
fun missedAlarms(items: List<Item>, zone: ZoneId, plannedAt: Instant?, now: Instant): List<Alarm> {
    if (plannedAt == null || !plannedAt.isBefore(now)) return emptyList()
    return upcomingAlarms(items, zone, maxOf(plannedAt, now.minus(MISSED_FOR))).filter { !it.at.isAfter(now) }
}

fun missedCountdownAlarms(countdowns: List<Countdown>, zone: ZoneId, plannedAt: Instant?, now: Instant): List<CountdownAlarm> {
    if (plannedAt == null || !plannedAt.isBefore(now)) return emptyList()
    return countdownAlarms(countdowns, zone, maxOf(plannedAt, now.minus(MISSED_FOR))).filter { !it.at.isAfter(now) }
}

// The choices in the new item form, as in the desktop widget.

data class ReminderChoice(val label: String, val reminder: Reminder?)

val TIMED_REMINDERS get() = listOf(
    ReminderChoice(T.noReminder, null),
    ReminderChoice(T.atStart, Reminder.before(0)),
    ReminderChoice(T.minutesBefore(5), Reminder.before(5)),
    ReminderChoice(T.minutesBefore(15), Reminder.before(15)),
    ReminderChoice(T.minutesBefore(30), Reminder.before(30)),
    ReminderChoice(T.hourBefore, Reminder.before(60)),
    ReminderChoice(T.dayBefore, Reminder.before(1440)),
)

val DAY_REMINDERS get() = listOf(
    ReminderChoice(T.noReminder, null),
    ReminderChoice(T.onTheDayAt9, Reminder.day(0)),
    ReminderChoice(T.dayBeforeAt9, Reminder.day(1)),
    ReminderChoice(T.twoDaysBeforeAt9, Reminder.day(2)),
)

fun reminderLabel(reminder: Reminder?): String =
    (TIMED_REMINDERS + DAY_REMINDERS).firstOrNull { it.reminder == reminder }?.label
        ?: when (reminder?.kind) {
            "before" -> T.minutesBefore(reminder.minutes ?: 0)
            "day" -> T.daysBeforeAt(reminder.daysBefore ?: 0, reminder.at ?: "09:00")
            else -> T.noReminder
        }
