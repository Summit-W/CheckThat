package cz.checkthat.logic

import cz.checkthat.data.Countdown
import cz.checkthat.data.Reminder
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit

// Countdowns (docs/design/android/odpocty.html): yearly dates, mostly birthdays,
// listed by the days left. Pure, so it runs in JVM tests.

/** Set on new countdowns (docs/architektura.md): 3 days before and on the day, at 9:00. */
val DEFAULT_COUNTDOWN_REMINDERS = listOf(Reminder.day(3), Reminder.day(0))

/** The year kept in [Countdown.date] when the year isn't known (a leap year, so 29 February fits). */
const val UNKNOWN_YEAR = 2000

fun countdownDate(cd: Countdown): LocalDate? = runCatching { LocalDate.parse(cd.date.take(10)) }.getOrNull()

/** The date in [year]; 29 February falls on the 28th in other years. */
private fun inYear(date: LocalDate, year: Int): LocalDate =
    date.withYear(year) // java.time moves 29 February to the 28th by itself

/** The next time the date comes, today included. A date later than today with a known year is that date. */
fun nextOccurrence(cd: Countdown, today: LocalDate): LocalDate? {
    val date = countdownDate(cd) ?: return null
    if (cd.yearKnown && date >= today) return date
    val thisYear = inYear(date, today.year)
    return if (thisYear >= today) thisYear else inYear(date, today.year + 1)
}

/** The age on the next birthday (or the years of another date), when the year is known. */
fun ageAt(cd: Countdown, on: LocalDate): Int? {
    if (!cd.yearKnown) return null
    val date = countdownDate(cd) ?: return null
    return (on.year - date.year).takeIf { it > 0 }
}

/** '21. narozeniny' or, for other countdowns, '5. výročí' */
private fun ageText(cd: Countdown, age: Int) = if (cd.isBirthday) T.turns(age) else T.anniversary(age)

fun years(n: Int) = T.years(n)

fun daysWord(n: Long) = T.daysWord(n)

data class CountdownRow(
    val id: String,
    val name: String,
    /** '28. 12. · 21. narozeniny', '12. 6. · 5. výročí', '1. 1. · každý rok' */
    val sub: String,
    val days: Long,
    val birthday: Boolean,
    /** The name in the widget: 'Petr (21 let)' */
    val widgetName: String,
)

fun countdownRows(countdowns: List<Countdown>, today: LocalDate): List<CountdownRow> =
    countdowns.filter { it.deletedAt == null }.mapNotNull { cd ->
        val next = nextOccurrence(cd, today) ?: return@mapNotNull null
        val age = ageAt(cd, next)
        val sub = listOfNotNull(
            T.date(next),
            age?.let { ageText(cd, it) },
            T.everyYear.takeIf { !cd.isBirthday && age == null },
        ).joinToString(" · ")
        CountdownRow(
            id = cd.id,
            name = cd.name,
            sub = sub,
            days = ChronoUnit.DAYS.between(today, next),
            birthday = cd.isBirthday,
            widgetName = cd.name + (age?.takeIf { cd.isBirthday }?.let { " (${years(it)})" } ?: ""),
        )
    }.sortedWith(compareBy({ it.days }, { it.name.lowercase() }))

/** One reminder of a countdown to ring, for its date [day]. */
data class CountdownAlarm(val countdownId: String, val index: Int, val at: Instant, val day: LocalDate)

/** The reminders of countdowns still to ring, for this and the next year's date. */
fun countdownAlarms(countdowns: List<Countdown>, zone: ZoneId, now: Instant): List<CountdownAlarm> {
    val today = now.atZone(zone).toLocalDate()
    return countdowns.filter { it.deletedAt == null }.flatMap { cd ->
        val first = nextOccurrence(cd, today) ?: return@flatMap emptyList()
        val days = if (cd.yearKnown && countdownDate(cd)!!.year > today.year) listOf(first)
            else listOf(first, nextOccurrence(cd, first.plusDays(1))!!)
        days.flatMap { day ->
            cd.reminders.mapIndexedNotNull { index, r ->
                if (r.kind != "day") return@mapIndexedNotNull null
                val at = runCatching {
                    day.minusDays((r.daysBefore ?: 0).toLong()).atTime(LocalTime.parse(r.at ?: "09:00")).atZone(zone).toInstant()
                }.getOrNull() ?: return@mapIndexedNotNull null
                if (at > now) CountdownAlarm(cd.id, index, at, day) else null
            }
        }
    }.sortedBy { it.at }
}

/** What a countdown's reminder says: 'za 3 dny · 21. narozeniny', 'dnes · 5. výročí'. */
fun countdownReminderText(cd: Countdown, day: LocalDate, today: LocalDate): String {
    val left = ChronoUnit.DAYS.between(today, day)
    val whenText = when (left) {
        0L -> T.todayLower
        1L -> T.tomorrowLower
        else -> "${T.inDays(left)} · ${T.shortDate(day)}"
    }
    return listOfNotNull(whenText, ageAt(cd, day)?.let { ageText(cd, it) }).joinToString(" · ")
}

