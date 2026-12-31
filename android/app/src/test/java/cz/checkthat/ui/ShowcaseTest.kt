package cz.checkthat.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.CheckThatJson
import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import cz.checkthat.data.Reminder
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.Draft
import cz.checkthat.logic.Tx
import cz.checkthat.logic.agenda
import cz.checkthat.logic.bgEntries
import cz.checkthat.logic.countdownRows
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId

/**
 * The pictures of the app for the README and F-Droid (build/outputs/roborazzi/showcase-*.png): the data are the
 * same as in the pictures of the desktop widgets (shared/showcase.json), the colours those of an orange wallpaper.
 */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class ShowcaseTest {
    private val data = CheckThatJson.parseToJsonElement(File(System.getProperty("checkthat.showcase")!!).readText()).jsonObject
    private val now = OffsetDateTime.parse(data.text("now")).toLocalDateTime()
    private val today: LocalDate = now.toLocalDate()
    private val zone = ZoneId.of(data.text("zone"))

    @Before fun english() { Tx.forced = Tx.of("en") }
    @After fun reset() { Tx.forced = null }

    private fun JsonObject.text(key: String) = this[key]?.jsonPrimitive?.contentOrNull.orEmpty()
    private fun JsonObject.number(key: String) = this[key]?.takeIf { it != JsonNull }?.jsonPrimitive?.int
    private fun JsonObject.yes(key: String) = text(key) == "true"

    /** A day from today, with a time when there is one */
    private fun moment(day: Int?, time: String): String? = when {
        day == null -> null
        time == "" -> today.plusDays(day.toLong()).toString()
        else -> today.plusDays(day.toLong()).atTime(LocalTime.parse(time.padStart(5, '0'))).atZone(zone).toOffsetDateTime().toString().let {
            if (it.count { c -> c == ':' } == 2) it.replaceFirst("+", ":00+") else it
        }
    }

    private val items = data["tasks"]!!.jsonArray.map { it.jsonObject }.map {
        Item(id = it.text("title"), title = it.text("title"), notes = it.text("notes"), start = moment(it.number("day"), it.text("time")),
            end = moment(it.number("end_day"), it.text("end_time")), allDay = it.number("day") != null && it.text("time") == "",
            doneAt = if (it.yes("done")) moment(it.number("day"), "20:00") else null,
            createdAt = "2026-10-01T00:00:00Z", updatedAt = "2026-10-01T00:00:00Z")
    }

    private val background = data["calendars"]!!.jsonArray.map { it.jsonObject }.let { calendars ->
        bgEntries(calendars.map { BgCalendar(id = it.text("name"), name = it.text("name"), color = it.text("color"), source = "file") },
            calendars.associate { calendar ->
                calendar.text("name") to calendar["events"]!!.jsonArray.map { it.jsonObject }.flatMap { event ->
                    ((event.number("weekly_from") ?: event.number("day")!!)..60 step 7).map { day ->
                        val start = moment(day, event.text("time"))!!
                        BgEvent(uid = event.text("title"), occurrence = start, title = event.text("title"), start = start,
                            end = moment(day, event.text("end_time")), location = event.text("location"))
                    }
                }
            })
    }

    private val countdowns = data["countdowns"]!!.jsonArray.map { it.jsonObject }.map {
        val next = today.plusDays(it.number("in")!!.toLong())
        val turns = it.number("turns")
        Countdown(id = it.text("name"), name = it.text("name"), date = next.minusYears((turns ?: 0).toLong()).toString(), yearKnown = turns != null,
            kind = if (it.text("birthday") == "false") "other" else "birthday", createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-01T00:00:00Z")
    }

    private fun shot(tab: Tab, content: @Composable () -> Unit) =
        captureRoboImage("build/outputs/roborazzi/showcase-${tab.name.lowercase()}.png") {
            CheckThatTheme(wallpaperScheme(paletteOf(ORANGE))) {
                Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)) {
                    Box(Modifier.weight(1f)) { content() }
                    TabBar(rememberPagerState(tab.ordinal) { Tab.entries.size }) {}
                }
            }
        }

    @Test fun agenda() = shot(Tab.Agenda) {
        AgendaContent(today, agenda(items.filter { it.doneAt == null }, now, zone, background = background), SyncStatus(SyncStatus.State.Ok, lastSync = now.atZone(zone).toInstant()),
            onToggle = {}, onOpen = {}, onSync = {})
    }

    @Test fun calendar() = shot(Tab.Calendar) {
        CalendarContent(items, background, zone, now, null, onDay = {}, onOpen = {}, onToggle = {}, state = rememberLazyListState(53 - 3))
    }

    @Test fun newItem() = captureRoboImage("build/outputs/roborazzi/showcase-new.png") {
        val draft = Draft().withText("Trip the day after tomorrow 8:00 – 4pm", now).copy(reminder = Reminder.before(15))
        CheckThatTheme(wallpaperScheme(paletteOf(ORANGE))) {
            Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
                NewItemContent(draft, onDraft = {}, onCancel = {}, onSave = {}, now = { now })
            }
        }
    }

    @Test fun countdowns() = shot(Tab.Countdowns) { CountdownsContent(countdownRows(countdowns, today), onOpen = {}) }
}

/** The hue of the project's #ff8250 */
private const val ORANGE = 38f
