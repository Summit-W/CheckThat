package cz.checkthat.logic

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

class RecognizeTest {
    // Tuesday 24 November 2026, 10:00
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0)
    private fun day(m: Int, d: Int, y: Int = 2026) = LocalDate.of(y, m, d)
    private fun at(h: Int, m: Int = 0) = LocalTime.of(h, m)

    @Test fun weekendEvent() {
        val r = recognize("Víkendová akce so 8:00 – ne 16:00", now)
        assertEquals(Recognized("Víkendová akce", day(11, 28), at(8), day(11, 29), at(16)), r)
    }

    @Test fun tomorrowWithTime() =
        assertEquals(Recognized("Konzultace – projekt", day(11, 25), at(13, 30)), recognize("Konzultace – projekt zítra v 13:30", now))

    @Test fun dateAndTimeNextYear() =
        assertEquals(Recognized("Zkouška – matematika", day(1, 8, 2027), at(9)), recognize("Zkouška – matematika 8. 1. 9:00", now))

    @Test fun dateRangeInOneMonth() =
        assertEquals(Recognized("Prázdniny", day(12, 27), null, day(12, 31), null), recognize("Prázdniny 27.–31. 12.", now))

    @Test fun dateRangeAcrossMonths() =
        assertEquals(Recognized("Hory", day(12, 30), null, day(1, 2, 2027), null), recognize("Hory 30. 12. - 2. 1.", now))

    @Test fun timeRange() =
        assertEquals(Recognized("Schůzka", day(11, 24), at(14), day(11, 24), at(15, 30)), recognize("Schůzka 14:00–15:30", now))

    @Test fun overnight() =
        assertEquals(Recognized("Směna", day(11, 27), at(22), day(11, 28), at(6)), recognize("Směna pá 22:00 - 6:00", now))

    @Test fun deadlineWeekday() =
        assertEquals(Recognized("Odevzdat úkol", day(11, 27)), recognize("Odevzdat úkol do pátku", now))

    @Test fun weekdayWithHours() =
        assertEquals(Recognized("Porada", day(11, 25), at(14)), recognize("Porada ve středu 14h", now))

    @Test fun timeAlonePassedMeansTomorrow() {
        assertEquals(Recognized("Vstát", day(11, 25), at(7)), recognize("Vstát 7:00", now))
        assertEquals(Recognized("Oběd", day(11, 24), at(12)), recognize("Oběd 12:00", now))
    }

    @Test fun shortWeekdaysAreWordsWithoutATime() {
        assertFalse(recognize("Zavolat po obědě", now).found)
        assertFalse(recognize("ne, to ne", now).found)
        assertEquals(Recognized("Koupit 3 rohlíky", null), recognize("Koupit 3 rohlíky", now))
    }

    @Test fun sameWeekdayIsToday() = assertEquals(day(11, 24), recognize("Trénink út 18:00", now).startDay)

    @Test fun dashInTitleStays() =
        assertEquals("Konzultace – projekt", recognize("Konzultace – projekt", now).title)

    /**
     * Android's regex engine is ICU, not the JVM's: it reads "[:" at the start of a character class as a
     * POSIX class like "[:alpha:]", so a pattern with "[:." fails there (and every typed letter crashed the
     * app) while it works in these tests. Keep ':' away from the start of a character class.
     */
    @Test fun patternsAvoidIcuPosixClassSyntax() {
        val file = Class.forName("cz.checkthat.logic.RecognizeKt")
        recognize("x", now)
        val patterns = file.declaredFields.mapNotNull { f -> f.isAccessible = true; (f.get(null) as? Regex)?.let { f.name to it.pattern } }
        assert(patterns.size > 5)
        for ((name, pattern) in patterns) assertFalse("$name: $pattern", pattern.contains("[:"))
    }
}
