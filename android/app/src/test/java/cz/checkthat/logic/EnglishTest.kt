package cz.checkthat.logic

import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Before
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.YearMonth
import java.time.ZoneId

/** The English texts and English dates in typed text (the Czech ones are covered by the other tests). */
class EnglishTest {
    // Tuesday 24 November 2026, 10:00
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0)
    private val zone = ZoneId.of("Europe/Prague")
    private fun day(m: Int, d: Int, y: Int = 2026) = LocalDate.of(y, m, d)
    private fun at(h: Int, m: Int = 0) = LocalTime.of(h, m)

    @Before fun english() { Tx.forced = EnTexts }
    @After fun reset() { Tx.forced = null; Tx.clock24 = true }

    @Test fun languageFollowsTheSystem() {
        Tx.forced = null
        assertEquals("cs", Tx.forLocale(java.util.Locale("cs", "CZ")).code)
        assertEquals("en", Tx.forLocale(java.util.Locale.US).code)
        assertEquals("en", Tx.forLocale(java.util.Locale.GERMANY).code)
    }

    // ── recognising English ──

    @Test fun tomorrowAmPm() =
        assertEquals(Recognized("Dentist", day(11, 25), at(9)), recognize("Dentist tomorrow 9am", now))

    @Test fun weekdayWithPm() =
        assertEquals(Recognized("Meeting", day(11, 25), at(14, 30)), recognize("Meeting on Wednesday 2:30 pm", now))

    @Test fun weekendTripWithShortWeekdays() =
        assertEquals(Recognized("Weekend trip", day(11, 28), at(8), day(11, 29), at(16)),
            recognize("Weekend trip Sat 8:00 – Sun 4pm", now))

    @Test fun dayMonthRange() =
        assertEquals(Recognized("Holidays", day(12, 27), null, day(12, 31), null), recognize("Holidays 27–31 Dec", now))

    @Test fun monthDayRangeWithYear() =
        assertEquals(Recognized("Conference", day(3, 3, 2027), null, day(3, 5, 2027), null), recognize("Conference March 3-5, 2027", now))

    @Test fun monthDayAndTime() =
        assertEquals(Recognized("Exam", day(1, 8, 2027), at(9)), recognize("Exam Jan 8 9:00", now))

    @Test fun ordinalDayOfMonth() =
        assertEquals(Recognized("Party", day(12, 5), at(19)), recognize("Party on the 5th of December at 7pm".replace("the ", ""), now))

    @Test fun deadline() =
        assertEquals(Recognized("Submit the report", day(11, 27)), recognize("Submit the report by Friday", now))

    @Test fun timeRangeWithTo() =
        assertEquals(Recognized("Call", day(11, 24), at(14), day(11, 24), at(15, 30)), recognize("Call 14:00 to 15:30", now))

    @Test fun noonAndMidnight() {
        assertEquals(at(12), recognize("Lunch 12pm", now).startTime)
        assertEquals(at(0), recognize("Release 12am tomorrow", now).startTime)
    }

    @Test fun ordinaryWordsStayInTheTitle() {
        assertFalse(recognize("Go to the shop", now).found)
        assertFalse(recognize("Read about the sun", now).found)
        assertEquals("I may come", recognize("I may come", now).title)
        assertEquals("Buy wed cake", recognize("Buy wed cake", now).title)
    }

    // ── English texts ──

    private fun item(title: String, start: String?, end: String? = null, allDay: Boolean = false) =
        Item(id = title, title = title, start = start, end = end, allDay = allDay,
            createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    @Test fun agendaLabels() {
        val sections = agenda(listOf(
            item("Rent", "2026-11-23T09:00:00+01:00"),
            item("Call", "2026-11-24T13:30:00+01:00"),
            item("Slides", "2026-11-25", allDay = true),
            item("Trip", "2026-11-28T08:00:00+01:00", "2026-11-29T16:00:00+01:00"),
            item("Holidays", "2026-12-27", "2026-12-31", allDay = true),
        ), now, zone)
        assertEquals(listOf("Overdue", "Today", "Tomorrow · Wed 25 Nov", "Saturday 28 Nov", "December"), sections.map { it.label })
        assertEquals(listOf("Yesterday · 9:00", "13:30", "all day", "8:00 → Sun 16:00", "27–31 Dec"),
            sections.map { it.rows.single().time })
    }

    @Test fun twelveHourClock() {
        Tx.clock24 = false
        assertEquals("1:30 PM", T.clock(at(13, 30)))
        assertEquals("12:00 AM", T.clock(at(0)))
        assertEquals("12:15 PM", T.clock(at(12, 15)))
    }

    @Test fun repeatsAndReminders() {
        assertEquals("Weekly", repeatLabel("FREQ=WEEKLY"))
        assertEquals("Every 2 weeks · Mon, Wed", repeatLabel("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE"))
        assertEquals("Monthly · 2nd Mon", repeatLabel("FREQ=MONTHLY;BYDAY=2MO"))
        assertEquals("Monthly · last day", repeatLabel("FREQ=MONTHLY;BYMONTHDAY=-1"))
        assertEquals("Daily · 3× more", repeatLabel("FREQ=DAILY;COUNT=3"))
        assertEquals("15 min before", reminderLabel(cz.checkthat.data.Reminder.before(15)))
        assertEquals("Day before at 9:00", reminderLabel(cz.checkthat.data.Reminder.day(1)))
    }

    @Test fun countdowns() {
        val rows = countdownRows(listOf(
            Countdown(id = "p", name = "Peter", date = "2005-12-28", yearKnown = true, kind = "birthday", createdAt = "", updatedAt = ""),
            Countdown(id = "n", name = "New Year", date = "2000-01-01", yearKnown = false, kind = "other", createdAt = "", updatedAt = ""),
        ), now.toLocalDate())
        assertEquals(listOf("28 Dec · turns 21", "1 Jan · every year"), rows.map { it.sub })
        assertEquals("Peter (21 years)", rows[0].widgetName)
        assertEquals("in 3 days · Mon 28 Dec · turns 21",
            countdownReminderText(rows.let { Countdown(id = "p", name = "Peter", date = "2005-12-28", yearKnown = true, kind = "birthday", createdAt = "", updatedAt = "") },
                day(12, 28), day(12, 25)))
    }

    @Test fun calendarTitles() {
        assertEquals("November 2026", monthTitle(YearMonth.of(2026, 11)))
        assertEquals("Tuesday 24 November · today", dayTitle(day(11, 24), day(11, 24)))
    }
}
