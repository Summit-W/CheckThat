package cz.checkthat.logic

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.util.Locale

/** Every language's texts (shared/i18n) are complete and fill in every placeholder. */
class LanguagesTest {
    private val day = LocalDate.of(2026, 11, 25)

    private fun everyText(t: Texts): List<String> = buildList {
        add(t.date(day)); add(t.dateWithYear(day)); add(t.longDate(day)); add(t.shortDate(day))
        add(t.dayRange(day, day.plusDays(4))); add(t.calendarsShown(3, 4)); add(t.nextCountdown("A", 4)); add(t.weekNumber(48))
        add(t.clock(LocalTime.of(13, 30))); add(t.until("x")); add(t.pending(3))
        add(t.onTheDayAt9); add(t.dayBeforeAt9); add(t.twoDaysBeforeAt9); add(t.daysBeforeAt(3, "9:00"))
        add(t.defaultRemindersShort); add(t.defaultRemindersLong); add(t.defaultRemindersExplained(2))
        for (n in listOf(0, 1, 2, 3, 4, 5, 7, 11, 12, 14, 21, 22, 25, 101, 111)) {
            add(t.minutesBefore(n)); add(t.timesMore(n)); add(t.turns(n)); add(t.anniversary(n)); add(t.years(n))
            add(t.daysWord(n.toLong())); add(t.inDays(n.toLong())); add(t.events(n))
            add(t.minutesAgo(n)); add(t.hoursAgo(n)); add(t.monthDay(n))
            for (unit in 0..3) { add(t.every(n.coerceAtLeast(1), unit)); add(t.everyWord(n, unit)); add(t.unitWord(n, unit)) }
        }
        for (weekday in 0..6) for (nth in listOf(-1, 1, 2, 3, 4, 5)) add(t.nthWeekday(nth, weekday))
        add(t.monthDay(-1))
        for (code in listOf(null, "invalid_url", "unreachable", "http_status", "not_ical", "too_large", "too_many_events",
            "invalid_name", "invalid_color", "name_taken", "something_new")) add(t.calendarError(code))
        add(t.showCalendar("x")); add(t.updated("x")); add(t.eventsFrom("x", "y")); add(t.readOnly("x"))
        add(t.hideCalendar("x")); add(t.widgetTitle("x")); add(t.serverError("x")); add(t.failed("x"))
        add(t.serverAnswered(500)); add(t.serverRejected("x"))
    }

    @Test fun everyLanguageFillsEveryPlaceholder() {
        assertEquals(34, TextTables.codes.size)
        for (code in TextTables.codes) {
            val t = Tx.of(code)
            assertEquals(code, t.code)
            for (text in everyText(t)) {
                assertFalse("$code: $text", text.contains('{') || text.contains('}'))
                assertTrue("$code: empty text", text.isNotBlank())
            }
            assertEquals(7, t.weekdays.size)
            assertEquals(12, t.monthsShort.size)
            assertEquals(8, t.colorNames.size)
        }
    }

    @Test fun systemLanguages() {
        assertEquals("de", Tx.forLocale(Locale.GERMANY).code)
        assertEquals("nb", Tx.forLocale(Locale("nn", "NO")).code)
        assertEquals("nb", Tx.forLocale(Locale("no")).code)
        assertEquals("sr", Tx.forLocale(Locale.forLanguageTag("sr-Latn-RS")).code)
        assertEquals("pt", Tx.forLocale(Locale.forLanguageTag("pt-BR")).code)
        assertEquals("en", Tx.forLocale(Locale.JAPAN).code)
    }

    @Test fun pluralsAndOrdinals() {
        val pl = Tx.of("pl")
        assertEquals(listOf("1 rok", "2 lata", "5 lat", "22 lata", "25 lat"), listOf(1, 2, 5, 22, 25).map { pl.years(it) })
        val ru = Tx.of("ru")
        assertEquals("через 21 день", ru.inDays(21))
        assertEquals("2-я ср", ru.nthWeekday(2, 2))
        assertEquals("2-й пн", ru.nthWeekday(2, 0))
        assertEquals("последнее вс", ru.nthWeekday(-1, 6))
        val sv = Tx.of("sv")
        assertEquals("var 2:a vecka", sv.every(2, 1))
        assertEquals("var 3:e vecka", sv.every(3, 1))
        assertEquals("1er lun.", Tx.of("fr").nthWeekday(1, 0))
        assertEquals("le 1er", Tx.of("fr").monthDay(1))
        assertEquals("le 15", Tx.of("fr").monthDay(15))
        assertEquals("15-о число", Tx.of("bg").monthDay(15))
        assertEquals("2-ра ср", Tx.of("bg").nthWeekday(2, 2))
        assertEquals("2nd Mon", Tx.of("en").nthWeekday(2, 0))
        assertEquals(listOf("diena", "dienos", "dienų"), listOf(21L, 22L, 15L).map { Tx.of("lt").daysWord(it) })
    }
}
