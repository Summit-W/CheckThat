package cz.checkthat.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.Item
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.Draft
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import cz.checkthat.logic.agenda
import cz.checkthat.logic.dayTitle
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/** The transitions inside the screens, with the clock moved by hand: nothing jumps, and a tap in the middle turns them round. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class MotionTest {
    @get:Rule val compose = createComposeRule()

    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0)
    private fun item(title: String, start: String, done: Boolean = false) = Item(id = title, title = title, start = start,
        doneAt = if (done) "2026-11-24T09:00:00Z" else null, createdAt = "", updatedAt = "")

    @Before fun language() { Tx.forced = Tx.of("cs") }
    @After fun reset() { Tx.forced = null }

    private fun show(content: @Composable () -> Unit) {
        compose.setContent { CheckThatTheme(SampleColors) { Box(Modifier.background(MaterialTheme.colorScheme.surface)) { content() } } }
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
    }

    private fun settle() {
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
    }

    private fun go(ms: Long) {
        settle()
        compose.mainClock.advanceTimeBy(ms)
    }

    private fun shot(name: String) = compose.onRoot().captureRoboImage("build/outputs/roborazzi/prechod-$name.png")
    private fun SemanticsNodeInteraction.top() = fetchSemanticsNode().positionInRoot.y

    /** Where [top] is on each frame of the next [ms]. */
    private fun follow(ms: Long, top: () -> Float?): List<Float> {
        settle()
        return (0 until ms / 16).mapNotNull { compose.mainClock.advanceTimeByFrame(); top() }
    }

    private fun assertSmooth(what: String, places: List<Float>, step: Float = 260f) {
        assertTrue("$what: $places", places.zipWithNext().all { (a, b) -> kotlin.math.abs(a - b) < step })
        assertTrue("$what moved", places.toSet().size > 3)
    }

    private var day by mutableStateOf<LocalDate?>(null)
    private val items = listOf(item("Zubař", "2026-11-24T13:30:00+01:00"), item("Nákup", "2026-11-24T17:00:00+01:00"),
        item("Schůzka", "2026-11-24T18:00:00+01:00"), item("Knihovna", "2026-11-25T15:00:00+01:00"))

    private fun showCalendar() = show {
        CalendarContent(items, emptyList(), zone, now, day, onDay = { day = it }, onOpen = {}, onToggle = {})
    }

    /** The panel's cross; gone with the panel */
    private fun panelTop() = compose.onAllNodesWithContentDescription(T.close).fetchSemanticsNodes().firstOrNull()?.positionInRoot?.y

    @Test fun dayPanelComesAndGoes() {
        showCalendar()
        day = LocalDate.of(2026, 11, 24)
        val up = follow(500, ::panelTop)
        assertSmooth("opening", up)
        assertTrue(up.zipWithNext().all { (a, b) -> b <= a + 1 })
        // Another day: the panel gets lower smoothly, and quick changes end with the last one
        day = LocalDate.of(2026, 11, 25)
        go(80)
        shot("dny")
        day = LocalDate.of(2026, 11, 26)
        go(40)
        day = LocalDate.of(2026, 11, 25)
        val other = follow(700, ::panelTop)
        assertTrue("$other", other.zipWithNext().all { (a, b) -> kotlin.math.abs(a - b) < 80 })
        assertTrue(other.last() > up.last() + 40)
        assertEquals(2, compose.onAllNodesWithText("Knihovna").fetchSemanticsNodes().size)
        day = null
        go(600)
        assertEquals(null, panelTop())
    }

    @Test fun dayPanelDraggedDown() {
        showCalendar()
        day = LocalDate.of(2026, 11, 24)
        go(600)
        val title = compose.onNodeWithText(dayTitle(LocalDate.of(2026, 11, 24), now.toLocalDate()))
        val open = panelTop()!!
        // Let go too early: back up, not at once
        title.performTouchInput { down(center); repeat(10) { moveBy(Offset(0f, 14f)) }; up() }
        assertSmooth("back", follow(300, ::panelTop))
        assertEquals(open, panelTop()!!, 1f)
        // Far enough: goes on down from the finger
        title.performTouchInput { down(center); repeat(10) { moveBy(Offset(0f, 30f)) }; up() }
        val down = follow(500, ::panelTop)
        assertTrue("$down", down.first() > open + 200 && down.zipWithNext().all { (a, b) -> b >= a - 1 })
        assertEquals(null, day)
        assertEquals(null, panelTop())
        // Opened again on its way down
        day = LocalDate.of(2026, 11, 24)
        go(600)
        title.performTouchInput { down(center); repeat(10) { moveBy(Offset(0f, 30f)) }; up() }
        go(60)
        day = LocalDate.of(2026, 11, 24)
        go(600)
        assertEquals(open, panelTop()!!, 1f)
    }

    @Test fun tickingOffAndBack() {
        var done by mutableStateOf(false)
        var rows by mutableStateOf(items)
        show {
            AgendaContent(now.toLocalDate(), agenda(rows.map { if (it.id == "Zubař" && done) it.copy(doneAt = "2026-11-24T09:00:00Z") else it }, now, zone),
                SyncStatus(SyncStatus.State.Ok), onToggle = {}, onOpen = {}, onSync = {}, onServerSettings = {})
        }
        done = true
        go(90)
        shot("odskrtnuti")
        done = false
        go(400)
        shot("vraceno")
        compose.onNodeWithText("Zubař").assertIsDisplayed()
        // One deleted: the rest slides up
        val before = compose.onNodeWithText("Schůzka").top()
        rows = items.filter { it.id != "Nákup" }
        val places = follow(500) { compose.onNodeWithText("Schůzka").top() }
        assertSmooth("the row below", places, 30f)
        assertEquals(before - 104, places.last(), 2f)
        // The last ones: words instead of the list
        rows = emptyList()
        go(500)
        compose.onNodeWithText(T.nothingPlanned).assertIsDisplayed()
    }

    @Test fun firstLoadIsNotAnimated() {
        var rows by mutableStateOf<List<Item>?>(null)
        show {
            AgendaContent(now.toLocalDate(), rows?.let { agenda(it, now, zone) }, SyncStatus(SyncStatus.State.Ok),
                onToggle = {}, onOpen = {}, onSync = {}, onServerSettings = {})
        }
        compose.onAllNodesWithText(T.nothingPlanned).fetchSemanticsNodes().let { assertTrue(it.isEmpty()) }
        rows = items
        go(20)
        val top = compose.onNodeWithText("Schůzka").top()
        go(500)
        assertEquals(top, compose.onNodeWithText("Schůzka").top(), 0f)
    }

    @Test fun formOpensSmoothly() {
        var draft by mutableStateOf(Draft(day = now.toLocalDate()))
        show { NewItemContent(draft, onDraft = { draft = it }, onCancel = {}, onSave = {}, now = { now }) }
        val note = { compose.onNodeWithText(T.note).top() }
        draft = draft.withEnd(true)
        go(90)
        shot("konec")
        val places = follow(500, note)
        assertTrue("$places", places.zipWithNext().all { (a, b) -> kotlin.math.abs(a - b) < 20 })
        draft = draft.withAllDay(true, now)
        go(500)
        assertTrue(compose.onAllNodesWithText(T.time).fetchSemanticsNodes().isEmpty())
        draft = draft.withEnd(false)
        go(500)
        compose.onNodeWithText(T.add).assertIsDisplayed()
    }

    @Test fun selectingCalendarsAndBack() {
        var selected by mutableStateOf<Set<String>?>(null)
        val calendars = listOf("a", "b").map { BgCalendar(id = it, name = "Kalendář $it", color = "#2FA39A") }
        show {
            BackgroundCalendarsContent(calendars, Instant.EPOCH, "", onBack = {}, onOpen = {}, onAdd = {}, onShow = { _, _ -> },
                selected = selected, onSelect = { selected = it })
        }
        val first = compose.onNodeWithText("Kalendář a")
        val top = first.top()
        selected = setOf("a")
        go(80)
        shot("vyber")
        assertEquals("the cards stay in their place", top, first.top(), 24f)
        // Back in the middle
        selected = null
        go(600)
        assertTrue(compose.onAllNodesWithTag("handle", useUnmergedTree = true).fetchSemanticsNodes().isEmpty())
        assertEquals(top, first.top(), 0f)
        compose.onNodeWithText(T.addCalendar).assertIsDisplayed()
        selected = setOf("a")
        go(600)
        compose.onNodeWithContentDescription(T.selectAll).performClick()
        go(100)
        assertEquals(setOf("a", "b"), selected)
    }
}
