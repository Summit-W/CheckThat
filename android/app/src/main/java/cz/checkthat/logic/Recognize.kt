package cz.checkthat.logic

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

// Date and time in the text of a new item, in Czech and English (both, whatever the system language):
//   "Konzultace zítra 13:30", "Víkendová akce so 8:00 – ne 16:00", "Prázdniny 27.–31. 12.",
//   "Zápočet 8. 1. 9:00", "Odevzdat do pátku", "Porada ve středu 14h", "Schůzka 14:00–15:30",
//   "Dentist tomorrow 9am", "Trip Sat 8:00 – Sun 4pm", "Holidays 27–31 Dec", "Exam Jan 8 9:00",
//   "Submit by Friday", "Meeting on Wednesday 2:30 pm", "Call 14:00 to 15:30"
// What is recognised is taken out of the title.

data class Recognized(
    val title: String,
    val startDay: LocalDate? = null,
    val startTime: LocalTime? = null,
    val endDay: LocalDate? = null,
    val endTime: LocalTime? = null,
) {
    val found: Boolean get() = startDay != null
    val hasEnd: Boolean get() = endDay != null
}

private sealed interface DaySpec {
    data class Relative(val days: Long) : DaySpec
    data class Weekday(val index: Int) : DaySpec // 0 = Monday
    data class Date(val day: Int, val month: Int, val year: Int?) : DaySpec
}

private enum class Kind { DAY, TIME, RANGE, SEP }

private data class Token(
    val range: IntRange,
    val kind: Kind,
    val day: DaySpec? = null,
    val endDay: DaySpec? = null,
    val time: LocalTime? = null,
    val shortWeekday: Boolean = false,
)

private const val NOT_LETTER_BEFORE = "(?<![\\p{L}\\d])"
private const val NOT_LETTER_AFTER = "(?![\\p{L}\\d])"

private val dateRange = Regex("(?<![\\d.])(?<!\\d\\.\\s)(\\d{1,2})\\.\\s?[–—-]\\s?(\\d{1,2})\\.\\s?(\\d{1,2})\\.(?:\\s?(\\d{4})(?!\\d))?")
private val date = Regex("(?<![\\d.])(\\d{1,2})\\.\\s?(\\d{1,2})\\.(?:\\s?(\\d{4})(?!\\d))?")
private val clock = Regex("(?<![\\d.:])([01]?\\d|2[0-3])[.:]([0-5]\\d)(?![\\d.:])")
private val hours = Regex("(?<![\\d.:\\p{L}])([01]?\\d|2[0-3])\\s?h$NOT_LETTER_AFTER")
private val relative = Regex("$NOT_LETTER_BEFORE(dnes|dneska|zítra|zitra|pozítří|pozitri|day after tomorrow|today|tonight|tomorrow|tmrw)$NOT_LETTER_AFTER")

// English month names: "27 Dec", "Dec 27th", "27–31 December", "Dec 27–31, 2026"
private val monthForms = listOf(
    listOf("january", "jan"), listOf("february", "feb"), listOf("march", "mar"), listOf("april", "apr"),
    listOf("may"), listOf("june", "jun"), listOf("july", "jul"), listOf("august", "aug"),
    listOf("september", "sept", "sep"), listOf("october", "oct"), listOf("november", "nov"), listOf("december", "dec"),
)
private val MONTH = "(${monthForms.flatten().joinToString("|")})\\.?"
private const val NTH = "(?:st|nd|rd|th)?"
private const val YEAR = "(?:,?\\s+(\\d{4})(?!\\d))?"
private val enDayMonthRange = Regex("(?<![\\d.])(\\d{1,2})$NTH\\s?[–—-]\\s?(\\d{1,2})$NTH\\s+(?:of\\s+)?$MONTH$NOT_LETTER_AFTER$YEAR")
private val enMonthDayRange = Regex("$NOT_LETTER_BEFORE$MONTH\\s+(\\d{1,2})$NTH\\s?[–—-]\\s?(\\d{1,2})$NTH$NOT_LETTER_AFTER$YEAR")
private val enDayMonth = Regex("(?<![\\d.])(\\d{1,2})$NTH\\s+(?:of\\s+)?$MONTH$NOT_LETTER_AFTER$YEAR")
private val enMonthDay = Regex("$NOT_LETTER_BEFORE$MONTH\\s+(\\d{1,2})$NTH$NOT_LETTER_AFTER$YEAR")
private fun monthOf(name: String) = monthForms.indexOfFirst { name in it } + 1

// 12-hour clock: "9am", "9 am", "2:30pm", "2.30 p.m."
private val ampm = Regex("(?<![\\d.:])(1[0-2]|0?[1-9])(?:[.:]([0-5]\\d))?\\s?([ap])\\.?m\\.?$NOT_LETTER_AFTER")
private val weekdayForms = listOf(
    listOf("pondělí", "pondeli", "pondělka", "pondelka", "monday"),
    listOf("úterý", "utery", "úterka", "uterka", "tuesday"),
    listOf("středa", "středu", "středy", "streda", "stredu", "stredy", "wednesday"),
    listOf("čtvrtek", "čtvrtka", "ctvrtek", "ctvrtka", "thursday"),
    listOf("pátek", "pátku", "patek", "patku", "friday"),
    listOf("sobota", "sobotu", "soboty", "saturday"),
    listOf("neděle", "neděli", "nedele", "nedeli", "sunday"),
)
private val weekday = Regex("$NOT_LETTER_BEFORE(${weekdayForms.flatten().joinToString("|")})$NOT_LETTER_AFTER")
private val shortForms = listOf(
    listOf("po", "mon"), listOf("út", "ut", "tue", "tues"), listOf("st", "wed"), listOf("čt", "ct", "thu", "thur", "thurs"),
    listOf("pá", "pa", "fri"), listOf("so", "sat"), listOf("ne", "sun"),
)
private val shortWeekday = Regex("$NOT_LETTER_BEFORE(${shortForms.flatten().joinToString("|")})\\.?(?=\\s+\\d)")
private val separator = Regex("(?<=\\s|\\d|\\.)\\s*(–|—|-|→|až|do|to|until|till|through)\\s*(?=\\s|\\d|\\p{L})")
private val prefix = Regex("$NOT_LETTER_BEFORE(v|ve|od|do|o|on|at|from|until|till|by|next|this)\\s+$")

fun recognize(text: String, now: LocalDateTime): Recognized {
    val low = text.lowercase()
    val tokens = mutableListOf<Token>()
    fun free(range: IntRange) = tokens.none { it.range.first <= range.last && range.first <= it.range.last }
    fun add(token: Token) { if (free(token.range)) tokens += token }
    fun year(text: String?) = text?.toIntOrNull()

    dateRange.findAll(low).forEach { m ->
        val (d1, d2, month, y) = m.destructured
        add(Token(m.range, Kind.RANGE,
            day = DaySpec.Date(d1.toInt(), month.toInt(), year(y)),
            endDay = DaySpec.Date(d2.toInt(), month.toInt(), year(y))))
    }
    enDayMonthRange.findAll(low).forEach { m ->
        val (d1, d2, month, y) = m.destructured
        add(Token(m.range, Kind.RANGE,
            day = DaySpec.Date(d1.toInt(), monthOf(month), year(y)),
            endDay = DaySpec.Date(d2.toInt(), monthOf(month), year(y))))
    }
    enMonthDayRange.findAll(low).forEach { m ->
        val (month, d1, d2, y) = m.destructured
        add(Token(m.range, Kind.RANGE,
            day = DaySpec.Date(d1.toInt(), monthOf(month), year(y)),
            endDay = DaySpec.Date(d2.toInt(), monthOf(month), year(y))))
    }
    enDayMonth.findAll(low).forEach { m ->
        val (d, month, y) = m.destructured
        add(Token(m.range, Kind.DAY, day = DaySpec.Date(d.toInt(), monthOf(month), year(y))))
    }
    enMonthDay.findAll(low).forEach { m ->
        val (month, d, y) = m.destructured
        add(Token(m.range, Kind.DAY, day = DaySpec.Date(d.toInt(), monthOf(month), year(y))))
    }
    ampm.findAll(low).forEach { m ->
        val hour12 = m.groupValues[1].toInt() % 12
        val hour = if (m.groupValues[3] == "p") hour12 + 12 else hour12
        add(Token(m.range, Kind.TIME, time = LocalTime.of(hour, m.groupValues[2].toIntOrNull() ?: 0)))
    }
    date.findAll(low).forEach { m ->
        val (d, month, y) = m.destructured
        add(Token(m.range, Kind.DAY, day = DaySpec.Date(d.toInt(), month.toInt(), year(y))))
    }
    clock.findAll(low).forEach { m ->
        add(Token(m.range, Kind.TIME, time = LocalTime.of(m.groupValues[1].toInt(), m.groupValues[2].toInt())))
    }
    hours.findAll(low).forEach { m -> add(Token(m.range, Kind.TIME, time = LocalTime.of(m.groupValues[1].toInt(), 0))) }
    relative.findAll(low).forEach { m ->
        val days = when (m.value) {
            "dnes", "dneska", "today", "tonight" -> 0L
            "zítra", "zitra", "tomorrow", "tmrw" -> 1L
            else -> 2L
        }
        add(Token(m.range, Kind.DAY, day = DaySpec.Relative(days)))
    }
    weekday.findAll(low).forEach { m ->
        add(Token(m.range, Kind.DAY, day = DaySpec.Weekday(weekdayForms.indexOfFirst { m.value in it })))
    }
    shortWeekday.findAll(low).forEach { m ->
        add(Token(m.range, Kind.DAY, day = DaySpec.Weekday(shortForms.indexOfFirst { m.groupValues[1] in it }), shortWeekday = true))
    }
    tokens.sortBy { it.range.first }

    // "po", "ne", "so", "sun", "wed"… are also ordinary words: only right before a time or a date
    fun onlySpaceBetween(a: Int, b: Int) = a <= b && low.substring(a, b).isBlank()
    tokens.removeAll { t ->
        t.shortWeekday && tokens.none { o ->
            (o.kind == Kind.TIME || o.kind == Kind.DAY && !o.shortWeekday) && o.range.first > t.range.last &&
                onlySpaceBetween(t.range.last + 1, o.range.first)
        }
    }

    // A separator counts only between two recognised parts
    separator.findAll(low).forEach { m ->
        val core = m.groups[1]!!.range
        if (!free(core)) return@forEach
        val before = tokens.lastOrNull { it.range.last < core.first }
        val after = tokens.firstOrNull { it.range.first > core.last }
        if (before != null && after != null && onlySpaceBetween(before.range.last + 1, core.first) &&
            onlySpaceBetween(core.last + 1, after.range.first)
        ) tokens += Token(core, Kind.SEP)
    }
    tokens.sortBy { it.range.first }

    // Two groups: what comes before the separator is the start, after it the end
    class Group { var day: DaySpec? = null; var time: LocalTime? = null }
    val start = Group()
    val end = Group()
    var phase = start
    var sawSeparator = false
    val used = mutableListOf<IntRange>()
    for (t in tokens) {
        when (t.kind) {
            Kind.SEP -> if (!sawSeparator && (start.day != null || start.time != null)) {
                sawSeparator = true
                phase = end
                used += t.range
            }
            Kind.RANGE -> if (start.day == null && !sawSeparator) {
                start.day = t.day
                end.day = t.endDay
                sawSeparator = true
                phase = end
                used += t.range
            }
            Kind.DAY -> if (phase.day == null) { phase.day = t.day; used += t.range }
            Kind.TIME -> if (phase.time == null) { phase.time = t.time; used += t.range }
        }
    }

    val today = now.toLocalDate()
    var startDay = resolve(start.day, today, today)
    val startTime = start.time
    if (startDay == null && startTime != null)
        startDay = if (startTime > now.toLocalTime()) today else today.plusDays(1)
    var endDay: LocalDate? = null
    var endTime: LocalTime? = null
    if (sawSeparator && startDay != null && (end.day != null || end.time != null)) {
        endDay = resolve(end.day, startDay, today) ?: startDay
        endTime = end.time
        if (endDay == startDay && endTime != null && startTime != null && endTime < startTime) endDay = endDay.plusDays(1)
        if (endDay < startDay) endDay = startDay
    }

    return Recognized(cleanTitle(text, low, used), startDay, startTime, endDay, endTime)
}

/** The next such day on or after [from]; a date without a year that has passed means next year. */
private fun resolve(spec: DaySpec?, from: LocalDate, today: LocalDate): LocalDate? = when (spec) {
    null -> null
    is DaySpec.Relative -> today.plusDays(spec.days)
    is DaySpec.Weekday -> from.plusDays(((spec.index - (from.dayOfWeek.value - 1)) + 7L) % 7)
    is DaySpec.Date -> runCatching {
        if (spec.year != null) LocalDate.of(spec.year, spec.month, spec.day)
        else LocalDate.of(from.year, spec.month, spec.day).let { if (it < from) it.plusYears(1) else it }
    }.getOrNull()
}

private fun cleanTitle(text: String, low: String, used: List<IntRange>): String {
    val remove = BooleanArray(text.length)
    for (range in used) {
        for (i in range) remove[i] = true
        // 'v', 've', 'od', 'do', 'on', 'at', 'by'… right before what was recognised go with it
        prefix.find(low.substring(0, range.first))?.let { for (i in it.range) remove[i] = true }
    }
    val kept = buildString { text.forEachIndexed { i, c -> append(if (remove[i]) ' ' else c) } }
    return kept.replace(Regex("\\s+"), " ").trim().trim('-', '–', '—', '→', ',', '·', ':').trim()
}
