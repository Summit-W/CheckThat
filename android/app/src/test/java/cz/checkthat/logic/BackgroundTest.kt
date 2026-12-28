package cz.checkthat.logic

import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.Item
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

class BackgroundTest {
    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 30, 12, 0) // Monday noon

    private fun item(title: String, start: String?, end: String? = null, allDay: Boolean = false, done: String? = null) =
        Item(id = title, title = title, start = start, end = end, allDay = allDay, doneAt = done,
            createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    private val timetable = BgCalendar(id = "t", name = "Rozvrh", color = "#2FA39A")
    private val holidays = BgCalendar(id = "h", name = "Svátky", color = "#C26ACF")

    private fun event(title: String, start: String, end: String? = null, allDay: Boolean = false, rrule: String? = null) =
        BgEvent(uid = title, occurrence = start, title = title, start = start, end = end, allDay = allDay, rrule = rrule)

    private val events = mapOf(
        "t" to listOf(
            event("Matematika – přednáška", "2026-11-30T09:15:00+01:00", "2026-11-30T10:45:00+01:00", rrule = "FREQ=WEEKLY;BYDAY=MO"),
            event("Fyzika – cvičení", "2026-11-30T14:30:00+01:00", "2026-11-30T16:00:00+01:00"),
            event("Starší", "2026-11-23T09:15:00+01:00", "2026-11-23T10:45:00+01:00"),
            event("", "2026-12-01T07:00:00+01:00", "2026-12-01T15:30:00+01:00"),
            event("Za měsíc", "2027-01-11T09:15:00+01:00"),
        ),
        "h" to listOf(
            event("Vánoce", "2026-12-24", "2026-12-26", allDay = true),
            event("Den otevřených dveří", "2026-12-04", allDay = true),
            event("Dnešní svátek", "2026-11-30", allDay = true),
        ),
    )
    private val all = bgEntries(listOf(timetable, holidays), events)

    @Test fun onlyShownCalendars() {
        assertEquals(8, all.size)
        assertEquals(5, bgEntries(listOf(timetable, holidays.copy(hidden = true)), events).size)
        assertEquals(3, bgEntries(listOf(timetable.copy(deletedAt = "2026-11-30T00:00:00Z"), holidays), events).size)
        assertEquals("bez názvu", all.single { it.event.uid == "" }.title)
    }

    @Test fun overAtTheEnd() {
        fun over(title: String, at: LocalDateTime = now) = isOver(all.single { it.event.uid == title }, at, zone)
        assertTrue(over("Matematika – přednáška")) // this morning
        assertFalse(over("Fyzika – cvičení"))
        assertFalse(over("Dnešní svátek")) // all day: until midnight
        assertTrue(over("Dnešní svátek", LocalDateTime.of(2026, 12, 1, 0, 0)))
        assertFalse(over("Vánoce", LocalDateTime.of(2026, 12, 26, 23, 0)))
        assertTrue(over("Za měsíc", LocalDateTime.of(2027, 1, 11, 9, 15))) // no end: over when it starts
        assertEquals(LocalDateTime.of(2026, 11, 30, 16, 0), nextEnd(all, now, zone))
    }

    @Test fun agendaWithEvents() {
        val items = listOf(
            item("Konzultace – projekt", "2026-11-30T13:30:00+01:00"),
            item("Zaplatit nájem", "2026-11-27T18:00:00+01:00"),
            item("Napsat Petrovi", "2026-12-01T19:00:00+01:00"),
        )
        val got = agenda(items, now, zone, background = all).map { s ->
            s.label to s.rows.map { "${if (it.bg != null) "|" else "□"} ${it.title} ${it.time}" }
        }
        // Past events and those beyond a week are left out; never among the overdue
        assertEquals(
            listOf(
                "Prošlé" to listOf("□ Zaplatit nájem 27. 11. · 18:00"),
                "Dnes" to listOf("| Dnešní svátek celý den", "□ Konzultace – projekt 13:30", "| Fyzika – cvičení 14:30–16:00"),
                "Zítra · út 1. 12." to listOf("| bez názvu 7:00–15:30", "□ Napsat Petrovi 19:00"),
                "Pátek 4. 12." to listOf("| Den otevřených dveří celý den"),
            ),
            got,
        )
        // The range of own items leaves events alone
        assertEquals(listOf("Prošlé", "Dnes", "Zítra · út 1. 12.", "Pátek 4. 12."),
            agenda(items, now, zone, LocalDate.of(2026, 12, 1), all).map { it.label })
    }

    @Test fun backgroundRange() {
        fun shown(bgLastDay: LocalDate?) = agenda(emptyList(), now, zone, background = all, backgroundLastDay = bgLastDay)
            .flatMap { s -> s.rows.map { "${s.label}: ${it.title}" } }
        // Today and tomorrow
        assertEquals(listOf("Dnes: Dnešní svátek", "Dnes: Fyzika – cvičení", "Zítra · út 1. 12.: bez názvu"),
            shown(LocalDate.of(2026, 12, 1)))
        // All of them: later ones by month, like own items; past ones still out
        assertEquals(
            listOf(
                "Dnes: Dnešní svátek", "Dnes: Fyzika – cvičení", "Zítra · út 1. 12.: bez názvu",
                "Pátek 4. 12.: Den otevřených dveří", "Prosinec: Vánoce", "Leden: Za měsíc",
            ),
            shown(null),
        )
        // Without a range the default is a week, as in the app
        assertEquals(shown(LocalDate.of(2026, 12, 7)), agenda(emptyList(), now, zone, background = all)
            .flatMap { s -> s.rows.map { "${s.label}: ${it.title}" } })
    }

    @Test fun calendarDimsHistory() {
        val items = listOf(
            item("Odevzdat projekt", "2026-11-30T10:00:00+01:00", done = "2026-11-30T09:00:00Z"),
            item("Zaplatit nájem", "2026-11-30T08:00:00+01:00"),
        )
        val day = daysWith(items, zone, now.toLocalDate(), now.toLocalDate(), all, now)[now.toLocalDate()]!!
        assertEquals(
            listOf(
                "Dnešní svátek celý den dim=false bg=true",
                "Zaplatit nájem 8:00 dim=false bg=false", // not ticked: stays bright (and red), it is overdue
                "Matematika – přednáška 9:15–10:45 dim=true bg=true",
                "Odevzdat projekt 10:00 dim=true bg=false",
                "Fyzika – cvičení 14:30–16:00 dim=false bg=true",
            ),
            day.map { "${it.title} ${it.time}${if (it.until.isEmpty()) "" else "–" + it.until} dim=${it.dim} bg=${it.bg != null}" },
        )
        val bars = weekBars(items, zone, LocalDate.of(2026, 11, 30), all, now)
        assertEquals(7, bars.size)
        val math = bars.single { it.title == "Matematika – přednáška" }
        assertTrue(math.dim)
        assertEquals("Rozvrh", math.bg!!.calendarName)
        assertFalse(bars.single { it.title == "Zaplatit nájem" }.dim)
        val christmas = weekBars(emptyList(), zone, LocalDate.of(2026, 12, 21), all, now).single()
        assertEquals(Triple(3, 5, false), Triple(christmas.from, christmas.to, christmas.dim))
    }

    @Test fun detailTexts() {
        fun whenOf(title: String) = eventWhen(moments(all.single { it.event.uid == title }.asItem(), zone)!!)
        assertEquals("pondělí 30. listopadu · 9:15–10:45", whenOf("Matematika – přednáška"))
        assertEquals("čtvrtek 24. prosince – sobota 26. prosince", whenOf("Vánoce"))
        assertEquals("pátek 4. prosince · celý den", whenOf("Den otevřených dveří"))
        assertEquals("pondělí 11. ledna · 9:15", whenOf("Za měsíc"))
    }

    @Test fun taskFromAnEvent() {
        val draft = draftForEvent(all.single { it.event.uid == "Fyzika – cvičení" }, zone)
        assertNull(draft.editing)
        assertEquals("Fyzika – cvičení", draft.title)
        assertEquals(LocalDate.of(2026, 11, 30), draft.day)
        assertEquals(LocalTime.of(14, 30), draft.time)
        assertEquals(LocalTime.of(16, 0), draft.endTime)
        val item = draft.toItem(zone, Instant.parse("2026-11-30T11:00:00Z"), id = "new")
        assertEquals("2026-11-30T14:30:00+01:00" to "2026-11-30T16:00:00+01:00", item.start to item.end)
        assertNull(item.rrule)
        val allDay = draftForEvent(all.single { it.event.uid == "Vánoce" }, zone).toItem(zone, Instant.EPOCH)
        assertEquals(Triple("2026-12-24", "2026-12-26", true), Triple(allDay.start, allDay.end, allDay.allDay))
    }

    @Test fun settingsTexts() {
        val at = Instant.parse("2026-11-30T11:00:00Z")
        val url = timetable.copy(source = "url", lastFetchAt = "2026-11-30T09:00:00Z", eventCount = 124)
        assertEquals("Odběr z adresy · aktualizováno před 2 h", calendarState(url, at, zone))
        assertEquals("Odběr z adresy · aktualizováno před 5 min", calendarState(url, Instant.parse("2026-11-30T09:05:00Z"), zone))
        assertEquals("Odběr z adresy · aktualizováno dnes 7:00",
            calendarState(url.copy(lastFetchAt = "2026-11-30T06:00:00Z"), Instant.parse("2026-11-30T21:00:00Z"), zone))
        assertEquals("Nahraný soubor · 28. 11.", calendarState(url.copy(source = "file", lastFetchAt = "2026-11-28T10:00:00Z"), at, zone))
        val broken = url.copy(errorCode = "unreachable", hidden = true, eventCount = 40, lastFetchAt = "2026-11-26T10:00:00Z")
        assertEquals("Adresa neodpovídá · zkusí se znovu za hodinu", calendarState(broken, at, zone))
        assertEquals("skryto · 40 událostí z 26. 11.", calendarCount(broken, zone))
        assertEquals("124 událostí", calendarCount(url, zone))
        assertEquals(listOf("1 událost", "3 události", "5 událostí"), listOf(1, 3, 5).map { T.events(it) })
    }

    @Test fun namesAndColours() {
        val ics = "BEGIN:VCALENDAR\r\nX-WR-CALNAME:Rozvrh\\, zima\r\n 2026\r\nEND:VCALENDAR\r\n"
        assertEquals("Rozvrh, zima2026", calendarNameOf(ics, "x.ics"))
        assertEquals("smeny", calendarNameOf("BEGIN:VCALENDAR\nEND:VCALENDAR", "smeny.ics"))
    }

    @Test fun ownItemsAlwaysShow() {
        // A busy day of events and one item of the user's own, added last in the day
        val busy = bgEntries(listOf(timetable), mapOf("t" to (8..12).map { h ->
            event("Hodina $h", "2026-12-02T%02d:00:00+01:00".format(h), "2026-12-02T%02d:45:00+01:00".format(h))
        }))
        val own = listOf(item("Vyzvednout balík", "2026-12-02T18:00:00+01:00"))
        val bars = weekBars(own, zone, LocalDate.of(2026, 11, 30), busy, now)
        assertEquals(0, bars.single { it.bg == null }.lane)
        // Three rows: the own item, one event and '+4' in Wednesday
        val fit = fitWeek(bars, 3)
        assertEquals(listOf("Vyzvednout balík", "Hodina 8"), fit.shown.map { it.title })
        assertEquals(More(4, false), fit.more[2])
        assertEquals(More(0, false), fit.more[3])
        assertEquals(bars, fitWeek(bars, 6).shown)
    }

    private fun bar(from: Int, to: Int, lane: Int, own: Boolean = true, left: Boolean = false, right: Boolean = false) =
        Bar("$from-$to-$lane", "", from, to, lane, left, right, false, if (own) null else all.first())

    @Test fun whatFitsInAWeek() {
        // Bars from the last week and into the next one, two rows, the third doesn't fit
        val bars = listOf(bar(0, 2, 0, left = true), bar(5, 6, 0, right = true), bar(1, 3, 1), bar(6, 6, 1, own = false), bar(3, 3, 0), bar(2, 2, 2, own = false))
        val fit = fitWeek(bars, 2)
        // The long bar in the last row meets the '+2' on Wednesday: hidden, and counted on each of its days
        assertEquals(listOf("0-2-0", "5-6-0", "6-6-1", "3-3-0"), fit.shown.map { it.itemId })
        assertEquals(listOf(0, 1, 2, 1, 0, 0, 0), fit.more.map { it.count })
        assertEquals(listOf(false, true, true, true, false, false, false), fit.more.map { it.own })
        // Only events hidden: nothing of the user's own is behind the '+N'
        assertEquals(More(2, false), fitWeek(listOf(bar(4, 4, 0), bar(4, 4, 1, own = false), bar(4, 4, 2, own = false)), 2).more[4])
    }

    @Test fun higherCalendarGoesFirst() {
        // At the same time; by the title alone it would be the other way round
        val at = "2026-12-02T09:00:00+01:00"
        fun entries(first: Int, second: Int) = bgEntries(
            listOf(timetable.copy(id = "a", position = first), timetable.copy(id = "b", position = second)),
            mapOf("a" to listOf(event("A", at)), "b" to listOf(event("B", at, "2026-12-03T10:00:00+01:00"))),
        )
        val own = listOf(item("Vlastní", at))
        val monday = LocalDate.of(2026, 11, 30)
        val day = LocalDate.of(2026, 12, 2)
        for ((background, order) in listOf(entries(1, 2) to listOf("Vlastní", "A", "B"), entries(2, 1) to listOf("Vlastní", "B", "A"))) {
            // Also before the longer one, so the lower calendar is the first to fall into '+N'
            val bars = weekBars(own, zone, monday, background, now)
            assertEquals(order, bars.sortedBy { it.lane }.map { it.title })
            assertEquals(order.take(1), fitWeek(bars, 2).shown.map { it.title })
            assertEquals(order, daysWith(own, zone, day, day, background, now)[day]!!.map { it.title })
        }
        fun agendaOf(background: List<BgEntry>) = agenda(own, now, zone, background = background).flatMap { it.rows }.map { it.title }
        assertEquals(listOf("Vlastní", "A", "B"), agendaOf(entries(1, 2)))
        assertEquals(listOf("Vlastní", "B", "A"), agendaOf(entries(2, 1)))
    }

    @Test fun movingInAList() {
        val list = listOf("a", "b", "c", "d")
        assertEquals(listOf("b", "c", "a", "d"), list.moved(0, 2))
        assertEquals(listOf("d", "a", "b", "c"), list.moved(3, 0))
        assertEquals(list, list.moved(1, 1))
    }
}
