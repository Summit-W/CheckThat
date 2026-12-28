package cz.checkthat.logic

import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import cz.checkthat.data.Reminder
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class RepeatTest {
    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0) // Tuesday

    private fun item(start: String, rrule: String?, end: String? = null, allDay: Boolean = start.length == 10, reminders: List<Reminder> = emptyList()) =
        Item(id = "r", title = "R", start = start, end = end, allDay = allDay, rrule = rrule, reminders = reminders,
            createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    private fun days(rule: String, start: String, n: Int) =
        repeatDays(parseRule(rule, zone)!!, LocalDate.parse(start)).take(n).map { it.toString() }.toList()

    @Test fun simpleRules() {
        assertEquals(listOf("2026-11-24", "2026-11-25", "2026-11-26"), days("FREQ=DAILY", "2026-11-24", 3))
        assertEquals(listOf("2026-11-24", "2026-11-27", "2026-11-30"), days("FREQ=DAILY;INTERVAL=3", "2026-11-24", 3))
        assertEquals(listOf("2026-11-24", "2026-12-01", "2026-12-08"), days("RRULE:FREQ=WEEKLY;INTERVAL=1", "2026-11-24", 3))
        assertEquals(listOf("2026-01-31", "2026-03-31", "2026-05-31"), days("FREQ=MONTHLY", "2026-01-31", 3))
        assertEquals(listOf("2024-02-29", "2028-02-29"), days("FREQ=YEARLY", "2024-02-29", 2))
    }

    @Test fun byDayAndPositions() {
        // Monday and Wednesday every other week, from a Tuesday
        assertEquals(listOf("2026-11-24", "2026-11-25", "2026-12-07", "2026-12-09"), days("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE", "2026-11-24", 4))
        // Second Monday and last Friday of the month
        assertEquals(listOf("2026-11-09", "2026-12-14", "2027-01-11"), days("FREQ=MONTHLY;BYDAY=2MO", "2026-11-09", 3))
        assertEquals(listOf("2026-11-27", "2026-12-25", "2027-01-29"), days("FREQ=MONTHLY;BYDAY=-1FR", "2026-11-27", 3))
        assertEquals(listOf("2026-11-30", "2026-12-31", "2027-01-31"), days("FREQ=MONTHLY;BYMONTHDAY=-1", "2026-11-30", 3))
        assertEquals(listOf("2026-11-30", "2026-12-31", "2027-01-29"), days("FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", "2026-11-30", 3))
        assertEquals(listOf("2026-03-08", "2027-03-08"), days("FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8", "2026-03-08", 2))
        // Workdays
        assertEquals(listOf("2026-11-27", "2026-11-30"), days("FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR", "2026-11-27", 2))
    }

    @Test fun countAndUntil() {
        assertEquals(listOf("2026-11-24", "2026-11-25"), days("FREQ=DAILY;COUNT=2", "2026-11-24", 5))
        assertEquals(listOf("2026-11-24", "2026-12-01"), days("FREQ=WEEKLY;UNTIL=20261207T225959Z", "2026-11-24", 5))
        assertNull(parseRule("FREQ=HOURLY"))
        assertNull(parseRule("nonsense"))
    }

    @Test fun tickingMovesOn() {
        val weekly = item("2026-11-24T13:30:00+01:00", "FREQ=WEEKLY;COUNT=3", end = "2026-11-24T15:00:00+01:00")
        val next = completedVersion(weekly, null, Instant.parse("2026-11-24T14:00:00Z"), zone)
        assertEquals("2026-12-01T13:30:00+01:00", next.start)
        assertEquals("2026-12-01T15:00:00+01:00", next.end)
        assertEquals("FREQ=WEEKLY;COUNT=2", next.rrule)
        assertNull(next.doneAt)
        assertEquals("2026-11-24T14:00:00Z", next.updatedAt)
        // Ticking a later occurrence skips the ones before it
        val skipped = completedVersion(weekly, LocalDate.of(2026, 12, 1), Instant.parse("2026-11-24T14:00:00Z"), zone)
        assertEquals("2026-12-08T13:30:00+01:00", skipped.start)
        assertEquals("FREQ=WEEKLY;COUNT=1", skipped.rrule)
        // The last one closes the item (a second later: the change before was within the same second)
        val last = completedVersion(skipped, null, Instant.parse("2026-11-24T14:00:00Z"), zone)
        assertEquals("2026-12-08T13:30:00+01:00", last.start)
        assertEquals("2026-11-24T14:00:01Z", last.doneAt)
        // Summer time: the clock stays at 9:00 local
        val daily = completedVersion(item("2027-03-27T09:00:00+01:00", "FREQ=DAILY"), null, Instant.now(), zone)
        assertEquals("2027-03-28T09:00:00+02:00", daily.start)
        // Not repeating: done
        assertTrue(completedVersion(item("2026-11-24", null), null, Instant.now(), zone).doneAt != null)
    }

    @Test fun agendaShowsOccurrences() {
        val items = listOf(
            item("2026-11-23", "FREQ=DAILY"), // missed yesterday
            item("2026-11-24T18:00:00+01:00", "FREQ=WEEKLY").copy(id = "w", title = "W"),
        )
        val sections = agenda(items, now, zone)
        val r = sections.flatMap { s -> s.rows.filter { it.itemId == "r" }.map { s.label } }
        assertEquals(listOf("Prošlé", "Dnes", "Zítra · st 25. 11.", "Čtvrtek 26. 11.", "Pátek 27. 11.", "Sobota 28. 11.",
            "Neděle 29. 11.", "Pondělí 30. 11.", "Úterý 1. 12."), r)
        val w = sections.flatMap { s -> s.rows.filter { it.itemId == "w" }.map { it.id } }
        assertEquals(listOf("w@2026-11-24", "w@2026-12-01"), w)
        // The widget's range stops earlier
        assertEquals(3, agenda(items, now, zone, now.toLocalDate().plusDays(1)).flatMap { it.rows }.count { it.itemId == "r" })
    }

    @Test fun remindersForEachOccurrence() {
        val weekly = item("2026-11-24T13:30:00+01:00", "FREQ=WEEKLY;COUNT=3", reminders = listOf(Reminder.before(15)))
        val alarms = upcomingAlarms(listOf(weekly), zone, Instant.parse("2026-11-24T13:00:00Z"))
        assertEquals(listOf("2026-12-01T12:15:00Z", "2026-12-08T12:15:00Z"), alarms.map { it.at.toString() })
        assertEquals("r/0/2026-12-01", alarms.first().key)
    }

    @Test fun formLabels() {
        assertEquals(RepeatChoice.Weekly, repeatChoice("FREQ=WEEKLY;INTERVAL=1"))
        assertEquals(RepeatChoice.Custom, repeatChoice("FREQ=WEEKLY;BYDAY=MO,WE"))
        assertEquals("Týdně · po, st", repeatLabel("FREQ=WEEKLY;BYDAY=MO,WE"))
        assertEquals("Každý 2. týden", repeatLabel("FREQ=WEEKLY;INTERVAL=2"))
        assertEquals("Měsíčně · 2. po", repeatLabel("FREQ=MONTHLY;BYDAY=2MO"))
        assertEquals("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR",
            customRule(Rule.Freq.WEEKLY, 2, setOf(java.time.DayOfWeek.FRIDAY, java.time.DayOfWeek.MONDAY)))
    }

    @Test fun editingKeepsTheItem() {
        val original = item("2026-11-24T13:30:00+01:00", "FREQ=WEEKLY", end = "2026-11-24T15:00:00+01:00",
            reminders = listOf(Reminder.before(15), Reminder.before(60))).copy(notes = "B005", rev = 7, doneAt = null)
        val draft = Draft.of(original, zone)
        assertEquals(LocalDate.of(2026, 11, 24), draft.day)
        assertTrue(draft.hasEnd && !draft.allDay)
        val saved = draft.withText("R nově zítra", now).toItem(zone, Instant.parse("2026-11-24T09:00:00Z"))
        assertEquals("R nově zítra", saved.title) // no dates looked for in an edited title
        assertEquals(original.start, saved.start)
        assertEquals(original.end, saved.end)
        assertEquals(original.reminders, saved.reminders)
        assertEquals("FREQ=WEEKLY", saved.rrule)
        assertEquals(original.createdAt, saved.createdAt)
        assertEquals("2026-11-24T09:00:00Z", saved.updatedAt)
    }
}

class CountdownTest {
    private val today = LocalDate.of(2026, 11, 24)

    private fun cd(name: String, date: String, yearKnown: Boolean = true, kind: String = "birthday") =
        Countdown(id = name, name = name, date = date, yearKnown = yearKnown, kind = kind,
            reminders = DEFAULT_COUNTDOWN_REMINDERS, createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-01T00:00:00Z")

    @Test fun rows() {
        val rows = countdownRows(listOf(
            cd("Pavel", "2006-02-28"),
            cd("Petr", "2005-12-28"),
            cd("Nový rok", "2000-01-01", yearKnown = false, kind = "other"),
            cd("Jana", "2000-01-06", yearKnown = false),
            cd("Dnes", "2000-11-24", yearKnown = false),
        ), today)
        assertEquals(listOf("Dnes", "Petr", "Nový rok", "Jana", "Pavel"), rows.map { it.name })
        assertEquals(listOf(0L, 34L, 38L, 43L, 96L), rows.map { it.days })
        assertEquals("28. 12. · 21. narozeniny", rows[1].sub)
        assertEquals("1. 1. · každý rok", rows[2].sub)
        assertEquals("6. 1.", rows[3].sub)
        assertEquals("Petr (21 let)", rows[1].widgetName)
    }

    @Test fun anniversaries() {
        val wedding = cd("Svatba", "2021-12-01", kind = "other")
        val rows = countdownRows(listOf(wedding, cd("Konference", "2027-06-12", kind = "other")), today)
        assertEquals(listOf("1. 12. · 5. výročí", "12. 6. · každý rok"), rows.map { it.sub })
        assertEquals("Svatba", rows[0].widgetName)
        assertEquals("dnes · 5. výročí", countdownReminderText(wedding, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 1)))
    }

    @Test fun alarms() {
        val alarms = countdownAlarms(listOf(cd("Petr", "2005-12-28")), ZoneId.of("Europe/Prague"), Instant.parse("2026-11-24T09:00:00Z"))
        assertEquals(listOf("2026-12-25T08:00:00Z", "2026-12-28T08:00:00Z", "2027-12-25T08:00:00Z", "2027-12-28T08:00:00Z"),
            alarms.map { it.at.toString() })
        assertEquals("za 3 dny · po 28. 12. · 21. narozeniny", countdownReminderText(cd("Petr", "2005-12-28"), LocalDate.of(2026, 12, 28), LocalDate.of(2026, 12, 25)))
    }
}

class CalendarTest {
    private val zone = ZoneId.of("Europe/Prague")

    @Test fun days() {
        val items = listOf(
            Item(id = "a", title = "Víkendová akce", start = "2026-11-28T08:00:00+01:00", end = "2026-11-30T16:00:00+01:00",
                createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z"),
            Item(id = "b", title = "Úklid", start = "2026-11-02", allDay = true, rrule = "FREQ=WEEKLY",
                createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z"),
        )
        val days = daysWith(items, zone, LocalDate.of(2026, 10, 26), LocalDate.of(2026, 12, 6))
        assertEquals(listOf("8:00 →"), days[LocalDate.of(2026, 11, 28)]!!.map { it.time })
        assertEquals(listOf("→"), days[LocalDate.of(2026, 11, 29)]!!.map { it.time })
        assertEquals(listOf("celý den", "→ 16:00"), days[LocalDate.of(2026, 11, 30)]!!.map { it.time })
        assertEquals(listOf(2, 9, 16, 23, 30), days.filterValues { l -> l.any { it.itemId == "b" } }.keys.sorted().map { it.dayOfMonth })
        // The month view: bars across days, each in the lowest free row
        val bars = weekBars(items, zone, LocalDate.of(2026, 11, 23))
        assertEquals(listOf(Triple("a", 5, 6), Triple("b", 0, 0)), bars.map { Triple(it.itemId, it.from, it.to) })
        assertEquals(listOf(true, false), bars.map { it.openRight })
        val next = weekBars(items, zone, LocalDate.of(2026, 11, 30))
        assertEquals(setOf("b" to 0, "a" to 1), next.map { it.itemId to it.lane }.toSet()) // Monday: two rows
        assertTrue(next.single { it.itemId == "a" }.openLeft)
        assertEquals("Úterý 24. listopadu · dnes", dayTitle(LocalDate.of(2026, 11, 24), LocalDate.of(2026, 11, 24)))
    }
}
