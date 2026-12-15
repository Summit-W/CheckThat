package cz.checkthat.logic

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

class ShareTest {
    @Test fun firstLineIsTheTitleTheRestTheNotes() {
        assertEquals(Shared("Koupit dárek", "pro Janu\nvelikost M"), splitShared(null, "\n  Koupit dárek  \r\npro Janu\r\nvelikost M\n"))
    }

    @Test fun oneLineHasNoNotes() {
        assertEquals(Shared("https://example.com/clanek", ""), splitShared(null, "https://example.com/clanek"))
    }

    @Test fun aSubjectIsTheTitleAndTheWholeTextTheNotes() {
        assertEquals(Shared("Porada ve čtvrtek", "Ahoj,\nposílám program."), splitShared(" Porada\nve  čtvrtek ", "Ahoj,\nposílám program."))
        assertEquals(Shared("Jen předmět", ""), splitShared("Jen předmět", null))
    }

    @Test fun nothingSharedOpensNothing() {
        assertNull(splitShared(null, null))
        assertNull(splitShared("  ", " \n "))
    }

    @Test fun aLongTitleIsCutAtAWordAndKeptWholeInTheNotes() {
        val line = "Slovo ".repeat(30).trim()
        val shared = splitShared(null, "$line\ndalší řádek")!!
        assertTrue(shared.title.length <= SHARED_TITLE_MAX)
        assertTrue(shared.title.endsWith("Slovo…"))
        assertEquals("$line\n\ndalší řádek", shared.notes)
        val url = "https://example.com/" + "a".repeat(200)
        val link = splitShared(null, url)!!
        assertEquals(SHARED_TITLE_MAX, link.title.length)
        assertEquals(url, link.notes)
    }

    @Test fun veryLongNotesAreCut() {
        val notes = splitShared("Článek", "x".repeat(SHARED_NOTES_MAX * 2))!!.notes
        assertEquals(SHARED_NOTES_MAX, notes.length)
        assertTrue(notes.endsWith("…"))
    }

    @Test fun theDateIsRecognizedInTheTitle() {
        val now = LocalDateTime.of(2026, 12, 15, 10, 0)
        val draft = draftForShared(splitShared(null, "Zubař zítra 9:00\nobjednáno telefonem")!!, now)
        assertEquals(LocalDate.of(2026, 12, 16), draft.day)
        assertEquals(LocalTime.of(9, 0), draft.time)
        assertEquals("objednáno telefonem", draft.notes)
        assertEquals("Zubař", draft.title)
    }
}
