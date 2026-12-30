package cz.checkthat.logic

import java.time.LocalDate
import java.time.ZoneId

/** How far ahead tasks or background calendars show, the same choices everywhere (the names are stored). */
enum class ShowRange(private val days: Long?) {
    Short(1),
    Week(7),
    Month(30),
    All(null);

    val label: String get() = when (this) {
        Short -> T.rangeShort
        Week -> T.rangeWeek
        Month -> T.rangeMonth
        All -> T.rangeAll
    }

    /** The last day shown; null: no limit */
    fun lastDay(today: LocalDate): LocalDate? = days?.let { today.plusDays(it) }

    companion object {
        private const val OFF = "Off"

        /** Null, background calendars not shown, has a name of its own */
        fun nameOf(range: ShowRange?) = range?.name ?: OFF

        /** What is stored; [otherwise] when nothing is or it isn't known. */
        fun of(name: String?, otherwise: ShowRange?) = if (name == OFF) null else entries.firstOrNull { it.name == name } ?: otherwise
    }
}

/** The name of a choice for background calendars; null: not shown. */
val ShowRange?.text: String get() = this?.label ?: T.rangeOff

/** What one list shows; a null [background] hides the background calendars there. */
data class Visibility(val tasks: ShowRange, val background: ShowRange?) {
    val summary: String get() = "${T.tasks}: ${tasks.label} · ${backgroundSummary(background)}"
}

fun backgroundSummary(range: ShowRange?) = "${T.backgroundCalendars}: ${range.text}"

/** The events a calendar shows: those that start up to the end of the [range]; what is over stays as history. */
fun List<BgEntry>.within(range: ShowRange?, today: LocalDate, zone: ZoneId): List<BgEntry> {
    if (range == null) return emptyList()
    val last = range.lastDay(today) ?: return this
    return filter { entry -> moments(entry.asItem(), zone)?.let { it.start.toLocalDate() <= last } ?: false }
}
