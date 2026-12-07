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

    private val cs = Tx.of("cs")
    private val de = Tx.of("de")
    private fun r(text: String, texts: Texts = cs) = recognize(text, now, texts)

    @Test fun tomorrowWithTime() =
        assertEquals(Recognized("Konzultace – projekt", day(11, 25), at(13, 30)), r("Konzultace – projekt zítra v 13:30"))

    @Test fun todayAndTheDayAfterTomorrow() {
        assertEquals(Recognized("Úklid", day(11, 24)), r("Úklid dnes"))
        assertEquals(Recognized("Výlet", day(11, 26), at(8)), r("Výlet pozítří 8:00"))
        assertEquals(Recognized("Trip", day(11, 26)), r("Trip the day after tomorrow"))
    }

    @Test fun englishWorksInEveryLanguage() =
        assertEquals(Recognized("Dentist", day(11, 25), at(9)), r("Dentist tomorrow at 9am"))

    @Test fun theAppsLanguage() {
        if (TextTables.codes.contains("de"))
            assertEquals(Recognized("Treffen", day(11, 25), at(14)), r("Treffen morgen um 14h", de))
    }

    @Test fun timeRange() =
        assertEquals(Recognized("Schůzka", day(11, 24), at(14), day(11, 24), at(15, 30)), r("Schůzka 14:00–15:30"))

    @Test fun overnight() =
        assertEquals(Recognized("Směna", day(11, 25), at(22), day(11, 26), at(6)), r("Směna zítra 22:00 - 6:00"))

    @Test fun frenchHours() =
        assertEquals(Recognized("Réunion", day(11, 24), at(14, 30)), r("Réunion 14h30"))

    @Test fun weekdaysAndDatesAreNotRecognised() {
        assertEquals(Recognized("Porada ve středu", day(11, 24), at(14)), r("Porada ve středu 14h"))
        assertFalse(r("Odevzdat úkol do pátku").found)
        assertFalse(r("Prázdniny 27.–31. 12.").found)
        assertFalse(r("Exam Jan 8").found)
    }

    @Test fun timeAlonePassedMeansTomorrow() {
        assertEquals(Recognized("Vstát", day(11, 25), at(7)), r("Vstát 7:00"))
        assertEquals(Recognized("Oběd", day(11, 24), at(12)), r("Oběd 12:00"))
    }

    @Test fun ordinaryTextStays() {
        assertFalse(r("Zavolat po obědě").found)
        assertEquals(Recognized("Koupit 3 rohlíky", null), r("Koupit 3 rohlíky"))
    }

    @Test fun dashInTitleStays() =
        assertEquals("Konzultace – projekt", r("Konzultace – projekt").title)

    @Test fun everyLanguagesExampleIsRecognised() {
        for (code in TextTables.codes) {
            val texts = Tx.of(code)
            val found = recognize(texts.whatAndWhenExample, now, texts)
            assert(found.found && found.startTime != null) { "$code: ${texts.whatAndWhenExample}" }
        }
    }

    /**
     * Android's regex engine is ICU, not the JVM's: it reads "[:" at the start of a character class as a
     * POSIX class like "[:alpha:]", so a pattern with "[:." fails there (and every typed letter crashed the
     * app) while it works in these tests. Keep ':' away from the start of a character class.
     */
    @Test fun patternsAvoidIcuPosixClassSyntax() {
        val file = Class.forName("cz.checkthat.logic.RecognizeKt")
        recognize("x", now)
        val patterns = file.declaredFields.mapNotNull { f -> f.isAccessible = true; (f.get(null) as? Regex)?.let { f.name to it.pattern } }
        assert(patterns.size >= 4)
        for ((name, pattern) in patterns) assertFalse("$name: $pattern", pattern.contains("[:"))
    }
}
