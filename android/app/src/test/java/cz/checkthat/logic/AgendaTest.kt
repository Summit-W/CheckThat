package cz.checkthat.logic

import cz.checkthat.data.Item
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class AgendaTest {
    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0) // Tuesday

    private fun item(title: String, start: String?, end: String? = null, allDay: Boolean = false, notes: String = "", done: String? = null) =
        Item(id = title, title = title, notes = notes, start = start, end = end, allDay = allDay, doneAt = done,
            createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    private val items = listOf(
        item("Konzultace – projekt", "2026-11-24T13:30:00+01:00"),
        item("Vyzvednout balík", "2026-11-24T17:00:00Z"), // 18:00 in Prague
        item("Příprava var. A", "2026-11-25T09:00:00+01:00"),
        item("Odevzdat projekt", "2026-11-25", allDay = true),
        item("Zubař", "2026-11-27T10:00:00+01:00"),
        item("Víkendová akce", "2026-11-28T08:00:00+01:00", "2026-11-29T16:00:00+01:00"),
        item("Prázdniny", "2026-12-27", "2026-12-31", allDay = true, notes = "chata\nšatna"),
        item("Prezentace", "2027-01-04T11:30:00+01:00"),
        item("Zaplatit", "2026-11-23T09:00:00+01:00"),
        item("Nákup", null),
        item("Dávno", "2026-11-10", allDay = true),
    )

    @Test fun sectionsAndLabels() {
        val got = agenda(items, now, zone).map { s -> s.label to s.rows.map { "${it.title} | ${it.time}" } }
        assertEquals(
            listOf(
                "Prošlé" to listOf("Dávno | 10. 11.", "Zaplatit | Včera · 9:00"),
                "Dnes" to listOf("Konzultace – projekt | 13:30", "Vyzvednout balík | 18:00"),
                "Zítra · st 25. 11." to listOf("Odevzdat projekt | celý den", "Příprava var. A | 9:00"),
                "Pátek 27. 11." to listOf("Zubař | 10:00"),
                "Sobota 28. 11." to listOf("Víkendová akce | 8:00 → ne 16:00"),
                "Prosinec" to listOf("Prázdniny | 27.–31. 12."),
                "Leden" to listOf("Prezentace | 4. 1. · 11:30"),
                "Bez data" to listOf("Nákup | "),
            ),
            got,
        )
        assertEquals("chata", agenda(items, now, zone).first { it.label == "Prosinec" }.rows[0].note)
    }

    @Test fun underWayIsToday() {
        val saturday = LocalDateTime.of(2026, 11, 28, 12, 0)
        val rows = agenda(items.filter { it.title == "Víkendová akce" }, saturday, zone)
        assertEquals("Dnes", rows[0].label)
        assertEquals("8:00 → ne 16:00", rows[0].rows[0].time) // on its first day, from when to when
        val sunday = LocalDateTime.of(2026, 11, 29, 12, 0)
        assertEquals("do 16:00", agenda(items.filter { it.title == "Víkendová akce" }, sunday, zone)[0].rows[0].time)
        val monday = LocalDateTime.of(2026, 11, 30, 12, 0)
        val over = agenda(items.filter { it.title == "Víkendová akce" }, monday, zone)[0]
        assertEquals("Prošlé" to "Včera · 16:00", over.label to over.rows[0].time)
    }

    @Test fun widgetRange() {
        val labels = agenda(items, now, zone, lastDay = LocalDate.of(2026, 11, 25)).map { it.label }
        assertEquals(listOf("Prošlé", "Dnes", "Zítra · st 25. 11."), labels)
    }

    @Test fun doneStaysVisibleAsDone() {
        val rows = agenda(listOf(item("Hotové", "2026-11-24T08:00:00+01:00", done = "2026-11-24T09:00:00Z")), now, zone)
        assertEquals(true, rows[0].rows[0].done)
    }

    @Test fun headerDate() = assertEquals("úterý 24. listopadu", T.longDate(now.toLocalDate()))

    @Test fun farMonthsGetTheYear() =
        assertEquals("Prosinec 2027", sectionLabel(SectionKey.Month(java.time.YearMonth.of(2027, 12)), now.toLocalDate()))
}
