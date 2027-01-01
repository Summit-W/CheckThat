package cz.checkthat.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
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
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.Item
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.Draft
import cz.checkthat.logic.T
import cz.checkthat.logic.Touch
import cz.checkthat.logic.Tx
import cz.checkthat.logic.agenda
import cz.checkthat.logic.dayTitle
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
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

    /** Remembers what the phone would have felt like. */
    private class Felt : Vibrations {
        val all = mutableListOf<String>()
        override fun windUp() { all += "windUp" }
        override fun bang() { all += "bang" }
        override fun tick(still: Boolean) { all += if (still) "hit" else "tick" }
        override fun second() { all += "second" }
        override fun leave() { all += "leave" }
        override fun feel(touch: Touch) { all += touch.name }
        override fun stop() { all += "stop" }
    }

    private val felt = Felt()
    private var open by mutableStateOf(items)
    private var done by mutableStateOf(emptySet<String>())
    private var gone by mutableStateOf(emptySet<String>())

    /** The agenda as the app has it, without the database. */
    private fun showAgenda() = show {
        CompositionLocalProvider(LocalVibrations provides felt) {
            val waiting = remember { WaitingRows(felt) }
            AgendaContent(now.toLocalDate(), agenda(open.filter { it.id !in gone }.map { if (it.id in done) it.copy(doneAt = "2026-11-24T09:00:00Z") else it }, now, zone),
                SyncStatus(SyncStatus.State.Ok), onToggle = { done = if (it.id in done) done - it.id else done + it.id }, onOpen = {}, onSync = {},
                waiting = waiting, onGone = { gone = gone + it })
        }
    }

    private fun boxes() = compose.onAllNodes(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Checkbox))
    private fun there(title: String) = compose.onAllNodesWithText(title).fetchSemanticsNodes().isNotEmpty()

    @Test fun tickedRowsLeaveTogether() {
        showAgenda()
        boxes()[0].performClick()
        for ((at, step) in listOf(0 to 16L, 200 to 184L, 340 to 140L, 800 to 460L)) { go(step); shot("odskrtnuti-$at") }
        assertEquals(listOf("tick"), felt.all)
        go(3000)
        shot("cekani")
        val third = compose.onNodeWithText("Schůzka").top()
        // Another one gives both the whole time again
        boxes()[1].performClick()
        go(4000)
        assertTrue(there("Zubař") && there("Nákup"))
        assertEquals("nothing moves while they wait", third, compose.onNodeWithText("Schůzka").top(), 0f)
        val places = follow(2200) { compose.onNodeWithText("Schůzka").top() }
        assertSmooth("the row below", places, 30f)
        assertTrue(places.zipWithNext().all { (a, b) -> b <= a })
        assertEquals(setOf("Zubař", "Nákup"), gone)
        assertTrue(!there("Zubař") && !there("Nákup"))
        assertEquals(1, felt.all.count { it == "leave" })
        assertEquals("three seconds of the first one, four of both", 7, felt.all.count { it == "second" })
    }

    @Test fun tickTakenBack() {
        showAgenda()
        boxes()[0].performClick()
        go(2000)
        boxes()[0].performClick()
        go(90)
        shot("vraceni")
        go(8000)
        assertEquals(emptySet<String>(), done + gone)
        assertTrue(there("Zubař") && "leave" !in felt.all)
        assertEquals("stop", felt.all.last())
        // In the middle of the pen
        boxes()[0].performClick()
        go(150)
        boxes()[0].performClick()
        go(8000)
        assertEquals(emptySet<String>(), done + gone)
    }

    @Test fun lastOneTakesItsDayAlong() {
        open = items.filter { it.id == "Zubař" || it.id == "Knihovna" }
        showAgenda()
        boxes()[1].performClick()
        go(7000)
        assertTrue(!compose.onAllNodesWithText(T.tomorrow, substring = true).fetchSemanticsNodes().isNotEmpty())
        boxes()[0].performClick()
        go(7000)
        compose.onNodeWithText(T.nothingPlanned).assertIsDisplayed()
    }

    @Test fun nothingLeavesUnderTheFinger() {
        showAgenda()
        boxes()[0].performClick()
        go(3000)
        compose.onNodeWithText("Knihovna").performTouchInput { down(center) }
        go(6000)
        assertTrue(there("Zubař"))
        compose.onNodeWithText("Knihovna").performTouchInput { cancel() }
        go(1000)
        assertTrue(!there("Zubař"))
    }

    @Test fun changeFromElsewhereIsQuiet() {
        showAgenda()
        done = setOf("Zubař")
        go(90)
        shot("zmena-odjinud")
        go(8000)
        assertTrue(there("Zubař"))
        assertEquals(emptyList<String>(), felt.all)
        // One deleted: the rest slides up
        val before = compose.onNodeWithText("Schůzka").top()
        open = items.filter { it.id != "Nákup" }
        val places = follow(500) { compose.onNodeWithText("Schůzka").top() }
        assertSmooth("the row below", places, 30f)
        assertEquals(before - 104, places.last(), 2f)
        open = emptyList()
        go(500)
        compose.onNodeWithText(T.nothingPlanned).assertIsDisplayed()
    }

    /** The calendar keeps what was done: the same tick, but nothing runs out and nothing leaves. */
    @Test fun calendarKeepsTicked() {
        var ticked by mutableStateOf(false)
        show { CompositionLocalProvider(LocalVibrations provides felt) {
            CalendarContent(items.map { if (ticked && it.id == "Zubař") it.copy(doneAt = "2026-11-24T09:00:00Z") else it }, emptyList(), zone, now,
                LocalDate.of(2026, 11, 24), onDay = {}, onOpen = {}, onToggle = { ticked = !ticked })
        } }
        boxes()[0].performClick()
        go(340)
        shot("kalendar-340")
        go(8000)
        shot("kalendar-hotovo")
        assertTrue(there("Zubař"))
        assertEquals(listOf("tick"), felt.all)
        boxes()[0].performClick()
        go(500)
        assertEquals(false, ticked)
    }

    @Test fun saveAndMistake() {
        var saves = 0
        var draft by mutableStateOf(Draft(day = now.toLocalDate(), defaultDay = now.toLocalDate()).withText("Zubař", now))
        show { CompositionLocalProvider(LocalVibrations provides felt) {
            NewItemContent(draft, onDraft = { draft = it }, onCancel = {}, onSave = { saves++ }, now = { now })
        } }
        draft = draft.withEnd(true)
        go(500)
        draft = draft.edit { copy(endDay = LocalDate.of(2026, 11, 23)) }
        go(60)
        shot("chyba")
        go(500)
        assertEquals(listOf("Problem"), felt.all)
        draft = draft.withEnd(false)
        go(500)
        compose.onNodeWithText(T.save).performScrollTo().performClick()
        go(340)
        shot("ulozeno")
        assertEquals(1, saves)
        assertEquals("Saved", felt.all.last())
    }

    @Test fun firstLoadIsNotAnimated() {
        var rows by mutableStateOf<List<Item>?>(null)
        show {
            AgendaContent(now.toLocalDate(), rows?.let { agenda(it, now, zone) }, SyncStatus(SyncStatus.State.Ok),
                onToggle = {}, onOpen = {}, onSync = {})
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
