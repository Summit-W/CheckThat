package cz.checkthat.logic

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

// The day and time in the text of a new item: today, tomorrow and the day after tomorrow in the
// app's language and in English (the words are in shared/i18n/*.json → recognize), and a time
// or a time range in any language:
//   "Konzultace zítra 13:30", "Treffen morgen 14h", "Dentist tomorrow 9am", "Call 14:00–15:30",
//   "Réunion après-demain 14h30"
// Weekdays and dates are not recognised; they are picked in the form. What is recognised is
// taken out of the title.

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

private enum class Kind { DAY, TIME, SEP }

private data class Token(val range: IntRange, val kind: Kind, val days: Long = 0, val time: LocalTime? = null)

private const val NOT_LETTER_BEFORE = "(?<![\\p{L}\\d])"
private const val NOT_LETTER_AFTER = "(?![\\p{L}\\d])"

// 13:30, 13.30
private val clock = Regex("(?<![\\d.:])([01]?\\d|2[0-3])[.:]([0-5]\\d)(?![\\d.:])")
// 14h, 14 h, 14h30 (French and others)
private val hours = Regex("(?<![\\d.:\\p{L}])([01]?\\d|2[0-3])\\s?h(?:([0-5]\\d)(?!\\d))?$NOT_LETTER_AFTER")
// 12-hour clock: "9am", "9 am", "2:30pm", "2.30 p.m."
private val ampm = Regex("(?<![\\d.:])(1[0-2]|0?[1-9])(?:[.:]([0-5]\\d))?\\s?([ap])\\.?m\\.?$NOT_LETTER_AFTER")
// Between two times: 14:00–15:30, 22:00 - 6:00, 9 → 11
private val separator = Regex("(?<=\\s|\\d)\\s*([–—→-])\\s*(?=\\s|\\d)")

/** The day words of a language and English: (regex, the words → days from today) */
private class Words(texts: Texts) {
    val days: Map<String, Long>
    val pattern: Regex
    val before: Regex?

    init {
        val english = Tx.of("en")
        val all = linkedMapOf<String, Long>()
        for (t in listOf(texts, english)) {
            t.recognizeToday.forEach { all.putIfAbsent(it.lowercase(), 0) }
            t.recognizeTomorrow.forEach { all.putIfAbsent(it.lowercase(), 1) }
            t.recognizeAfterTomorrow.forEach { all.putIfAbsent(it.lowercase(), 2) }
        }
        days = all
        // Longest first: "day after tomorrow" before "tomorrow"
        val alternatives = all.keys.sortedByDescending { it.length }.joinToString("|") { Regex.escape(it) }
        pattern = Regex("$NOT_LETTER_BEFORE($alternatives)$NOT_LETTER_AFTER")
        val prepositions = (texts.recognizeBefore + english.recognizeBefore).map { it.lowercase() }.distinct()
            .sortedByDescending { it.length }
        before = if (prepositions.isEmpty()) null
        else Regex("$NOT_LETTER_BEFORE(${prepositions.joinToString("|") { Regex.escape(it) }})\\s+$")
    }
}

private val wordsCache = java.util.concurrent.ConcurrentHashMap<String, Words>()

fun recognize(text: String, now: LocalDateTime, texts: Texts = T): Recognized {
    val words = wordsCache.getOrPut(texts.code) { Words(texts) }
    val low = text.lowercase()
    val tokens = mutableListOf<Token>()
    fun free(range: IntRange) = tokens.none { it.range.first <= range.last && range.first <= it.range.last }
    fun add(token: Token) { if (free(token.range)) tokens += token }

    words.pattern.findAll(low).forEach { m -> add(Token(m.range, Kind.DAY, days = words.days.getValue(m.groupValues[1]))) }
    ampm.findAll(low).forEach { m ->
        val hour12 = m.groupValues[1].toInt() % 12
        val hour = if (m.groupValues[3] == "p") hour12 + 12 else hour12
        add(Token(m.range, Kind.TIME, time = LocalTime.of(hour, m.groupValues[2].toIntOrNull() ?: 0)))
    }
    clock.findAll(low).forEach { m ->
        add(Token(m.range, Kind.TIME, time = LocalTime.of(m.groupValues[1].toInt(), m.groupValues[2].toInt())))
    }
    hours.findAll(low).forEach { m ->
        add(Token(m.range, Kind.TIME, time = LocalTime.of(m.groupValues[1].toInt(), m.groupValues[2].toIntOrNull() ?: 0)))
    }
    tokens.sortBy { it.range.first }

    // A separator counts only between two times
    fun onlySpaceBetween(a: Int, b: Int) = a <= b && low.substring(a, b).isBlank()
    separator.findAll(low).forEach { m ->
        val core = m.groups[1]!!.range
        if (!free(core)) return@forEach
        val before = tokens.lastOrNull { it.range.last < core.first }
        val after = tokens.firstOrNull { it.range.first > core.last }
        if (before?.kind == Kind.TIME && after?.kind == Kind.TIME && onlySpaceBetween(before.range.last + 1, core.first) &&
            onlySpaceBetween(core.last + 1, after.range.first)
        ) tokens += Token(core, Kind.SEP)
    }
    tokens.sortBy { it.range.first }

    // The first day word; the first time, and after a separator the end time
    var days: Long? = null
    var startTime: LocalTime? = null
    var endTime: LocalTime? = null
    var sawSeparator = false
    val used = mutableListOf<IntRange>()
    for (t in tokens) {
        when (t.kind) {
            Kind.DAY -> if (days == null) { days = t.days; used += t.range }
            Kind.SEP -> if (!sawSeparator && startTime != null && endTime == null) { sawSeparator = true; used += t.range }
            Kind.TIME -> when {
                startTime == null -> { startTime = t.time; used += t.range }
                sawSeparator && endTime == null -> { endTime = t.time; used += t.range }
            }
        }
    }

    val today = now.toLocalDate()
    var startDay = days?.let { today.plusDays(it) }
    if (startDay == null && startTime != null)
        startDay = if (startTime > now.toLocalTime()) today else today.plusDays(1)
    // An end before the start is the next morning (a night shift)
    val endDay = if (startDay != null && endTime != null)
        if (startTime != null && endTime < startTime) startDay.plusDays(1) else startDay
    else null

    return Recognized(cleanTitle(text, low, used, words.before), startDay, startTime, endDay, if (endDay != null) endTime else null)
}

private fun cleanTitle(text: String, low: String, used: List<IntRange>, before: Regex?): String {
    val remove = BooleanArray(text.length)
    for (range in used) {
        for (i in range) remove[i] = true
        // 'v', 've', 'at', 'um', 'à'… right before what was recognised go with it
        before?.find(low.substring(0, range.first))?.let { for (i in it.range) remove[i] = true }
    }
    val kept = buildString { text.forEachIndexed { i, c -> append(if (remove[i]) ' ' else c) } }
    return kept.replace(Regex("\\s+"), " ").trim().trim('-', '–', '—', '→', ',', '·', ':').trim()
}
