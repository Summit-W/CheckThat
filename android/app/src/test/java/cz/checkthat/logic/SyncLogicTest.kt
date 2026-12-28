package cz.checkthat.logic

import cz.checkthat.data.CheckThatJson
import cz.checkthat.data.Item
import cz.checkthat.data.Reminder
import cz.checkthat.data.SyncPull
import cz.checkthat.data.normalizeServer
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class SyncLogicTest {
    private fun item(id: String, updated: String, rev: Long? = null) =
        Item(id = id, title = id, createdAt = "2026-11-01T00:00:00Z", updatedAt = updated, rev = rev)

    @Test fun outboxKeepsTheNewestVersion() {
        var outbox = addToOutbox(emptyList(), item("a", "2026-11-24T10:00:00Z", rev = 5))
        outbox = addToOutbox(outbox, item("a", "2026-11-24T10:01:00Z"))
        assertEquals(listOf(item("a", "2026-11-24T10:01:00Z")), outbox)
        assertNull(outbox[0].rev)
    }

    @Test fun afterSentKeepsWhatChangedMeanwhile() {
        val sent = listOf(item("a", "1"), item("b", "1"))
        val outbox = listOf(item("a", "1"), item("b", "2"), item("c", "1"))
        assertEquals(listOf("b", "c"), afterSent(outbox, sent).map { it.id })
    }

    @Test fun waitingChangesWinOverIncoming() {
        val changes = listOf(item("a", "9", 10), item("b", "9", 11))
        assertEquals(listOf("b"), incoming(changes, listOf(item("a", "5"))).map { it.id })
        // A restored server (new data_id) or an older database (rev back): everything again
        assertFalse(mustRestart("aaaa", 40, 41, "aaaa"))
        assertTrue(mustRestart("aaaa", 40, 52, "bbbb"))
        assertFalse(mustRestart(null, 40, 41, "bbbb"))
        assertFalse(mustRestart("", 40, 41, "bbbb"))
        assertTrue(mustRestart("aaaa", 40, 12, "aaaa"))
        assertTrue(mustRestart("aaaa", 40, 12, null))
        assertFalse(mustRestart("aaaa", 0, 52, "bbbb"))
    }

    @Test fun doneAndUndone() {
        val now = Instant.parse("2026-11-24T10:00:00.123Z")
        val done = doneVersion(item("a", "1", 4), true, now)
        assertEquals("2026-11-24T10:00:00Z", done.doneAt)
        assertEquals(done.doneAt, done.updatedAt)
        assertNull(done.rev)
        assertNull(doneVersion(done, false, now).doneAt)
    }

    @Test fun twoChangesWithinOneSecondStayApart() {
        val now = Instant.parse("2026-11-24T10:00:00.100Z")
        val ticked = doneVersion(item("a", "2026-11-24T09:00:00Z", 4), true, now)
        val unticked = doneVersion(ticked, false, now.plusMillis(300))
        assertEquals("2026-11-24T10:00:00Z", ticked.updatedAt)
        assertEquals("2026-11-24T10:00:01Z", unticked.updatedAt)
        // The tick went up; taking it back meanwhile must still wait to be sent
        assertEquals(listOf(unticked), afterSent(listOf(unticked), listOf(ticked)))
        val next = completedVersion(unticked, null, now.plusMillis(600), ZoneId.of("UTC"))
        assertEquals("2026-11-24T10:00:02Z", next.updatedAt)
    }

    @Test fun serverJson() {
        val text = """{"rev":7,"items":[{"id":"x","title":"Víkend","notes":"","start":"2026-11-28T08:00:00+01:00",
            "end":null,"all_day":false,"tz":"Europe/Prague","rrule":null,"reminders":[{"kind":"before","minutes":15}],
            "done_at":null,"created_at":"2026-11-24T13:00:00Z","updated_at":"2026-11-24T13:00:00.5Z","deleted_at":null,"rev":7,
            "future_field":1}],"countdowns":[{"id":"c","name":"Jana","date":"2000-01-06","year_known":false,"kind":"birthday",
            "reminders":[{"kind":"day","days_before":3,"at":"09:00"}],"created_at":"2026-01-01T00:00:00Z",
            "updated_at":"2026-01-01T00:00:00Z","deleted_at":null,"rev":5}]}"""
        val pull = CheckThatJson.decodeFromString(SyncPull.serializer(), text)
        assertEquals(7L, pull.rev)
        assertEquals(listOf(Reminder.before(15)), pull.items[0].reminders)
        assertEquals(listOf(Reminder.day(3)), pull.countdowns[0].reminders)
        assertEquals(5L, pull.countdowns[0].rev)
        val out = Json.parseToJsonElement(CheckThatJson.encodeToString(Item.serializer(), forServer(pull.items[0]))).jsonObject
        assertFalse("rev" in out)
        assertTrue("all_day" in out && "reminders" in out && "created_at" in out)
        assertFalse((out["reminders"]!! as kotlinx.serialization.json.JsonArray)[0].let { it as JsonObject }.containsKey("days_before"))
    }

    @Test fun serverAddress() {
        assertEquals("http://server:16384", normalizeServer(" server "))
        assertEquals("http://192.168.1.5:8080", normalizeServer("192.168.1.5:8080/"))
        assertEquals("http://nas.local", normalizeServer("http://nas.local"))
        assertEquals("https://tasks.example.com/checkthat", normalizeServer("https://tasks.example.com/checkthat/"))
        assertNull(normalizeServer(""))
        assertNull(normalizeServer("ftp://x"))
    }

    @Test fun reminders() {
        val zone = ZoneId.of("Europe/Prague")
        val timed = item("a", "1").copy(start = "2026-11-28T08:00:00+01:00", reminders = listOf(Reminder.before(15), Reminder.before(0)))
        val allDay = item("b", "1").copy(start = "2026-11-28", allDay = true, reminders = listOf(Reminder.day(1)))
        val done = timed.copy(id = "c", doneAt = "2026-11-24T00:00:00Z")
        val now = Instant.parse("2026-11-27T07:59:00Z") // 8:59 in Prague
        val alarms = upcomingAlarms(listOf(timed, allDay, done), zone, now)
        assertEquals(
            listOf(
                Alarm("b", 0, Instant.parse("2026-11-27T08:00:00Z")),
                Alarm("a", 0, Instant.parse("2026-11-28T06:45:00Z")),
                Alarm("a", 1, Instant.parse("2026-11-28T07:00:00Z")),
            ),
            alarms,
        )
    }

    @Test fun missedWhileThePhoneWasOff() {
        val zone = ZoneId.of("Europe/Prague")
        val timed = item("a", "1").copy(start = "2026-11-28T08:00:00+01:00", reminders = listOf(Reminder.before(15), Reminder.before(0)))
        val early = item("e", "1").copy(start = "2026-11-28T01:00:00+01:00", reminders = listOf(Reminder.before(0)))
        val plannedAt = Instant.parse("2026-11-27T20:00:00Z")  // the evening before; off overnight
        val now = Instant.parse("2026-11-28T06:50:00Z")         // 7:50 in Prague
        // 7:45 rang while off; 8:00 is still to come; 1:00 is more than 6 hours back
        assertEquals(listOf(Alarm("a", 0, Instant.parse("2026-11-28T06:45:00Z"))),
            missedAlarms(listOf(timed, early), zone, plannedAt, now))
        assertEquals(emptyList<Alarm>(), missedAlarms(listOf(timed), zone, null, now))  // never planned
        assertEquals(emptyList<Alarm>(), missedAlarms(listOf(timed), zone, now, plannedAt))  // clock set back
    }

    @Test fun draftToItem() {
        val zone = ZoneId.of("Europe/Prague")
        val now = LocalDateTime.of(2026, 11, 24, 10, 0)
        val draft = Draft().withText("Víkendová akce zítra 8:00 – 16:00", now).copy(reminder = Reminder.before(15), notes = " chata ")
            .edit { copy(endDay = LocalDate.of(2026, 11, 26)) }
        val item = draft.toItem(zone, Instant.parse("2026-11-24T09:00:00Z"), id = "id1")
        assertEquals("Víkendová akce", item.title)
        assertEquals("2026-11-25T08:00:00+01:00", item.start)
        assertEquals("2026-11-26T16:00:00+01:00", item.end)
        assertEquals(false, item.allDay)
        assertEquals("chata", item.notes)
        assertEquals(listOf(Reminder.before(15)), item.reminders)

        val allDay = Draft().withText("Prázdniny", now)
            .edit { copy(day = LocalDate.of(2026, 12, 27), hasEnd = true, endDay = LocalDate.of(2026, 12, 31)) }
            .copy(reminder = Reminder.day(1)).toItem(zone, Instant.EPOCH, "id2")
        assertEquals(Triple("2026-12-27", "2026-12-31", true), Triple(allDay.start, allDay.end, allDay.allDay))
        assertEquals(listOf(Reminder.day(1)), allDay.reminders)

        // A timed reminder doesn't survive switching to all day
        val switched = draft.withAllDay(true, now)
        assertNull(switched.reminder)
        assertEquals("Konec je před začátkem", draft.edit { copy(endDay = day!!.minusDays(1)) }.problem(zone))
        assertEquals("Zadejte název a termín", Draft().problem(zone))
        // Without a date
        val plain = Draft().withText("Nákup", now).toItem(zone, Instant.EPOCH, "id3")
        assertEquals(Triple(null, null, false), Triple(plain.start, plain.end, plain.allDay))
    }
}
