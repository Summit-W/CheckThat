package cz.checkthat.logic

import cz.checkthat.data.Item
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters

// Repeating items (iCalendar RRULE), as TickTick keeps them: the item's start is its
// next occurrence still to do; ticking it off moves the start on to the one after,
// and only the last occurrence closes the item. The same rules as in the desktop
// widget (desktop/plasmoid/contents/code/logic.js).

/** One BYDAY entry: MO, 2MO (second Monday), -1FR (last Friday). [nth] 0 = every. */
data class WeekdayNum(val nth: Int, val day: DayOfWeek)

data class Rule(
    val freq: Freq,
    val interval: Int = 1,
    val count: Int? = null,
    val until: LocalDate? = null,
    val byDay: List<WeekdayNum> = emptyList(),
    val byMonthDay: List<Int> = emptyList(),
    val byMonth: List<Int> = emptyList(),
    val bySetPos: List<Int> = emptyList(),
) {
    enum class Freq { DAILY, WEEKLY, MONTHLY, YEARLY }
}

private val DAY_CODES = mapOf(
    "MO" to DayOfWeek.MONDAY, "TU" to DayOfWeek.TUESDAY, "WE" to DayOfWeek.WEDNESDAY, "TH" to DayOfWeek.THURSDAY,
    "FR" to DayOfWeek.FRIDAY, "SA" to DayOfWeek.SATURDAY, "SU" to DayOfWeek.SUNDAY,
)

fun dayCode(day: DayOfWeek): String = DAY_CODES.entries.first { it.value == day }.key

private fun parts(text: String): List<Pair<String, String>> =
    text.removePrefix("RRULE:").split(';').mapNotNull { part ->
        val eq = part.indexOf('=')
        if (eq <= 0) null else part.substring(0, eq).uppercase() to part.substring(eq + 1)
    }

/** Null for rules this app doesn't know how to repeat (then the item shows once, at its start). */
fun parseRule(text: String?, zone: ZoneId = ZoneId.systemDefault()): Rule? {
    if (text.isNullOrBlank()) return null
    val values = parts(text).toMap()
    val freq = runCatching { Rule.Freq.valueOf(values["FREQ"] ?: return null) }.getOrNull() ?: return null
    fun ints(key: String) = values[key]?.split(',')?.mapNotNull { it.trim().toIntOrNull() }.orEmpty()
    val byDay = values["BYDAY"]?.split(',')?.mapNotNull { code ->
        val c = code.trim().uppercase()
        val day = DAY_CODES[c.takeLast(2)] ?: return@mapNotNull null
        val nth = c.dropLast(2).ifEmpty { "0" }.toIntOrNull() ?: return@mapNotNull null
        WeekdayNum(nth, day)
    }.orEmpty()
    val until = values["UNTIL"]?.let { u ->
        runCatching {
            val day = LocalDate.of(u.substring(0, 4).toInt(), u.substring(4, 6).toInt(), u.substring(6, 8).toInt())
            if (u.length >= 15 && u.endsWith("Z")) {
                val at = day.atTime(u.substring(9, 11).toInt(), u.substring(11, 13).toInt())
                at.atZone(ZoneId.of("UTC")).withZoneSameInstant(zone).toLocalDate()
            } else day
        }.getOrNull()
    }
    return Rule(
        freq = freq,
        interval = (values["INTERVAL"]?.toIntOrNull() ?: 1).coerceAtLeast(1),
        count = values["COUNT"]?.toIntOrNull(),
        until = until,
        byDay = byDay,
        byMonthDay = ints("BYMONTHDAY").filter { it != 0 && it in -31..31 },
        byMonth = ints("BYMONTH").filter { it in 1..12 },
        bySetPos = ints("BYSETPOS").filter { it != 0 },
    )
}

/** The rule with COUNT lowered by [used] occurrences (the ones ticked off); other parts stay as they were. */
fun withCountLowered(text: String, used: Int): String {
    if (used == 0) return text
    return parts(text).joinToString(";") { (key, value) ->
        if (key == "COUNT") "COUNT=${((value.toIntOrNull() ?: 1) - used).coerceAtLeast(1)}" else "$key=$value"
    }
}

private fun daysOfMonth(month: YearMonth, rule: Rule, start: LocalDate, defaultDay: Boolean = true): List<LocalDate> {
    val length = month.lengthOfMonth()
    val byMonthDay = rule.byMonthDay.map { if (it < 0) length + 1 + it else it }.filter { it in 1..length }
    val days = when {
        rule.byDay.isNotEmpty() -> {
            val weekdays = rule.byDay.flatMap { (nth, weekday) ->
                val all = generateSequence(month.atDay(1).with(TemporalAdjusters.nextOrSame(weekday))) { it.plusWeeks(1) }
                    .takeWhile { YearMonth.from(it) == month }.toList()
                when {
                    nth == 0 -> all
                    nth > 0 -> listOfNotNull(all.getOrNull(nth - 1))
                    else -> listOfNotNull(all.getOrNull(all.size + nth))
                }
            }
            if (byMonthDay.isEmpty()) weekdays else weekdays.filter { it.dayOfMonth in byMonthDay }
        }
        byMonthDay.isNotEmpty() -> byMonthDay.map { month.atDay(it) }
        defaultDay && start.dayOfMonth <= length -> listOf(month.atDay(start.dayOfMonth))
        else -> emptyList()
    }
    return days.distinct().sorted()
}

private fun setPos(days: List<LocalDate>, rule: Rule): List<LocalDate> {
    if (rule.bySetPos.isEmpty()) return days
    return rule.bySetPos.mapNotNull { pos -> if (pos > 0) days.getOrNull(pos - 1) else days.getOrNull(days.size + pos) }
        .distinct().sorted()
}

/** The candidate days of the [k]-th period (day, week, month, year) after the start's. */
private fun period(rule: Rule, start: LocalDate, k: Long): List<LocalDate> {
    val step = k * rule.interval
    val days = when (rule.freq) {
        Rule.Freq.DAILY -> listOf(start.plusDays(step)).filter { day ->
            (rule.byDay.isEmpty() || rule.byDay.any { it.day == day.dayOfWeek }) &&
                (rule.byMonthDay.isEmpty() || daysOfMonth(YearMonth.from(day), rule.copy(byDay = emptyList()), start).contains(day))
        }
        Rule.Freq.WEEKLY -> {
            val monday = start.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).plusWeeks(step)
            val weekdays = rule.byDay.map { it.day }.ifEmpty { listOf(start.dayOfWeek) }
            setPos(weekdays.distinct().map { monday.plusDays(it.value - 1L) }.sorted(), rule)
        }
        Rule.Freq.MONTHLY -> setPos(daysOfMonth(YearMonth.from(start).plusMonths(step), rule, start), rule)
        Rule.Freq.YEARLY -> {
            val year = start.year + step
            val months = rule.byMonth.ifEmpty { listOf(start.monthValue) }
            setPos(months.sorted().flatMap { daysOfMonth(YearMonth.of(year.toInt(), it), rule, start) }, rule)
        }
    }
    return if (rule.byMonth.isEmpty() || rule.freq == Rule.Freq.YEARLY) days else days.filter { it.monthValue in rule.byMonth }
}

/** Periods looked at before giving up on a rule that never hits (such as 30 February). */
private const val MAX_PERIODS = 5000L

/** The days a rule repeats on: [start] first (always, as in iCalendar), then the later ones. */
fun repeatDays(rule: Rule, start: LocalDate): Sequence<LocalDate> = sequence {
    yield(start)
    var emitted = 1
    fun allowed(day: LocalDate) = (rule.until == null || day <= rule.until) && (rule.count == null || emitted < rule.count)
    var k = 0L
    var misses = 0L
    while (k < MAX_PERIODS * 10 && misses < MAX_PERIODS) {
        val days = period(rule, start, k++).filter { it > start }
        if (days.isEmpty()) misses++ else misses = 0
        for (day in days) {
            if (!allowed(day)) return@sequence
            yield(day)
            emitted++
        }
    }
}

// Repeats follow this device's time zone, not the item's own (tz), as on every desktop and on
// Windows: Plasma's JavaScript knows no time zone but its own, and all of them must agree
// (shared/logic-cases.json has an item made in New York)
@Suppress("UNUSED_PARAMETER")
private fun itemZone(item: Item, zone: ZoneId): ZoneId = zone

/** The day an item starts on, in [zone]. */
fun startDay(item: Item, zone: ZoneId): LocalDate? {
    val start = item.start ?: return null
    return runCatching {
        if (item.allDay) LocalDate.parse(start.take(10))
        else OffsetDateTime.parse(start).atZoneSameInstant(itemZone(item, zone)).toLocalDate()
    }.getOrNull()
}

/** The item moved to start on [day], at the same time of day and with the same length. */
fun Item.shiftedTo(day: LocalDate, zone: ZoneId): Item {
    val start = start ?: return this
    return runCatching {
        if (allDay) {
            val from = LocalDate.parse(start.take(10))
            val days = ChronoUnit.DAYS.between(from, day)
            copy(start = day.toString(), end = end?.let { LocalDate.parse(it.take(10)).plusDays(days).toString() })
        } else {
            val z = itemZone(this, zone)
            val from = OffsetDateTime.parse(start).atZoneSameInstant(z).toLocalDateTime()
            val to = LocalDateTime.of(day, from.toLocalTime())
            val endAt = end?.let { OffsetDateTime.parse(it).atZoneSameInstant(z).toLocalDateTime() }
            fun text(t: LocalDateTime) = ZonedDateTime.of(t, z).format(Draft.OFFSET_FORMAT)
            copy(start = text(to), end = endAt?.let { text(to.plus(java.time.Duration.between(from, it))) })
        }
    }.getOrDefault(this)
}

fun isRepeating(item: Item, zone: ZoneId = ZoneId.systemDefault()): Boolean =
    item.start != null && parseRule(item.rrule, zone) != null

/** The item's occurrences, from its start on (each a copy of the item moved to that day). */
fun occurrences(item: Item, zone: ZoneId): Sequence<Item> {
    val rule = parseRule(item.rrule, zone)
    val day = startDay(item, zone)
    if (rule == null || day == null) return sequenceOf(item)
    return repeatDays(rule, day).map { if (it == day) item else item.shiftedTo(it, zone) }
}

/**
 * The item after the occurrence on [day] is done: moved to the next occurrence after
 * that day, or null when there is none (the series is over).
 */
fun nextAfter(item: Item, day: LocalDate, zone: ZoneId): Item? {
    val rule = parseRule(item.rrule, zone) ?: return null
    val start = startDay(item, zone) ?: return null
    var used = 0
    for (next in repeatDays(rule, start)) {
        if (next > day && next > start) {
            return item.shiftedTo(next, zone).copy(rrule = item.rrule?.let { withCountLowered(it, used) })
        }
        used++
    }
    return null
}

/**
 * Ticking off an item, or one occurrence of a repeating one ([day], null = the one at
 * its start): a repeating item moves on to its next occurrence, anything else is done.
 */
fun completedVersion(item: Item, day: LocalDate?, now: Instant, zone: ZoneId): Item {
    val at = stampAfter(item.updatedAt, now)
    val from = day ?: startDay(item, zone)
    val next = if (from != null && isRepeating(item, zone)) nextAfter(item, from, zone) else null
    return next?.copy(doneAt = null, updatedAt = at, rev = null) ?: doneVersion(item, true, now)
}

/**
 * The stamp of a record's next version: always later than its last change [after], a second
 * later when that was within this second. Stamps have whole seconds, and two versions with the
 * same updated_at would be taken for one (afterSent, the server). Same rule as stampAfter in logic.js.
 */
fun stampAfter(after: String?, now: Instant): String {
    val previous = after?.let { runCatching { Instant.parse(it) }.getOrNull() }
    return stamp(if (previous != null && previous >= now.truncatedTo(ChronoUnit.SECONDS)) previous.plusSeconds(1) else now)
}

// ── the choices in the form ─────────────────────────────────────

enum class RepeatChoice {
    Never, Daily, Weekly, Monthly, Yearly, Custom;

    val label: String get() = when (this) {
        Never -> T.never
        Daily -> T.daily
        Weekly -> T.weekly
        Monthly -> T.monthly
        Yearly -> T.yearly
        Custom -> T.customChoice
    }
}

fun simpleRule(choice: RepeatChoice): String? = when (choice) {
    RepeatChoice.Daily -> "FREQ=DAILY"
    RepeatChoice.Weekly -> "FREQ=WEEKLY"
    RepeatChoice.Monthly -> "FREQ=MONTHLY"
    RepeatChoice.Yearly -> "FREQ=YEARLY"
    else -> null
}

fun repeatChoice(rrule: String?): RepeatChoice {
    if (rrule.isNullOrBlank()) return RepeatChoice.Never
    val p = parts(rrule).filterNot { (it.first == "INTERVAL" && it.second == "1") || it.first in setOf("WKST", "UNTIL", "COUNT") }
    val freq = p.singleOrNull()?.takeIf { it.first == "FREQ" }?.second
    return when (freq) {
        "DAILY" -> RepeatChoice.Daily
        "WEEKLY" -> RepeatChoice.Weekly
        "MONTHLY" -> RepeatChoice.Monthly
        "YEARLY" -> RepeatChoice.Yearly
        else -> RepeatChoice.Custom
    }
}

/** A custom rule from the form: every [interval] days/weeks/months/years, on [weekdays] for weeks. */
fun customRule(freq: Rule.Freq, interval: Int, weekdays: Set<DayOfWeek>): String = buildString {
    append("FREQ=").append(freq.name)
    if (interval > 1) append(";INTERVAL=").append(interval)
    if (freq == Rule.Freq.WEEKLY && weekdays.isNotEmpty())
        append(";BYDAY=").append(weekdays.sorted().joinToString(",") { dayCode(it) })
}

/**
 * The rule ending on the day [until], after [count] occurrences, or never (both null); the rest of it stays,
 * also what the form doesn't know. Same rule as withRuleEnd in logic.js.
 */
fun withRuleEnd(rrule: String?, until: LocalDate? = null, count: Int? = null): String? {
    if (rrule.isNullOrBlank()) return null
    val end = when {
        until != null -> listOf("UNTIL" to until.toString().replace("-", ""))
        count != null -> listOf("COUNT" to count.toString())
        else -> emptyList()
    }
    return (parts(rrule).filterNot { it.first == "UNTIL" || it.first == "COUNT" } + end).joinToString(";") { (key, value) -> "$key=$value" }
}

/** [rrule] with the end that [other] has. */
fun withEndOf(rrule: String?, other: String?): String? =
    parseRule(other).let { withRuleEnd(rrule, it?.until, it?.count) }

/** The rule for an item that starts on [day]: it doesn't end before that. */
fun ruleFrom(rrule: String?, day: LocalDate, zone: ZoneId = ZoneId.systemDefault()): String? {
    val until = parseRule(rrule, zone)?.until
    return if (until != null && until < day) withRuleEnd(rrule, until = day) else rrule
}

/** 'Never', 'Wed 30 Dec', '5× more': the end of the repeat in the form. */
fun repeatEndLabel(rrule: String?): String {
    val rule = parseRule(rrule)
    return rule?.count?.let { T.timesMore(it) } ?: rule?.until?.let { T.shortDate(it) } ?: T.never
}

/** 'Weekly', 'Every 2 weeks · Mon, Wed', 'Monthly · 2nd Mon', 'Custom' (in the system language). */
fun repeatLabel(rrule: String?): String {
    val choice = repeatChoice(rrule)
    val rule = parseRule(rrule) ?: return if (choice == RepeatChoice.Never) choice.label else T.custom
    val end = listOfNotNull(rule.count?.let { T.timesMore(it) }, rule.until?.let { T.until(T.date(it)) })
    if (choice != RepeatChoice.Custom) return (listOf(choice.label) + end).joinToString(" · ")
    val n = rule.interval
    val base = T.every(n, rule.freq.ordinal)
    val days = rule.byDay.joinToString(", ") { (nth, day) -> T.nthWeekday(nth, day.value - 1) }
    val monthDays = rule.byMonthDay.joinToString(", ") { T.monthDay(it) }
    val extra = listOf(days, monthDays).filter { it.isNotEmpty() } + end
    return (listOf(base) + extra).joinToString(" · ").capitalized()
}
