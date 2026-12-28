package cz.checkthat.ui

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.semantics.SemanticsActions
import cz.checkthat.data.BgCalendar
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.time.Instant

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-xhdpi")
class CalendarSelectionTest {
    @get:Rule val compose = createComposeRule()

    private var calendars by mutableStateOf(listOf("A", "B", "C", "D").map { BgCalendar(id = it, name = "Calendar $it", color = "#2FA39A") })
    private var selected by mutableStateOf<Set<String>?>(null)
    private var opened: String? = null
    private val orders = mutableListOf<String>()

    @Before fun show() {
        Tx.forced = Tx.of("en")
        compose.setContent {
            CheckThatTheme(SampleColors) {
                BackgroundCalendarsContent(calendars, Instant.EPOCH, "", onBack = {}, onOpen = { opened = it.id }, onAdd = {}, onShow = { _, _ -> },
                    selected = selected, onSelect = { selected = it },
                    onOrder = { ids -> orders += ids.joinToString(""); calendars = calendars.sortedBy { ids.indexOf(it.id) } })
            }
        }
    }

    @After fun reset() { Tx.forced = null }

    @Test fun holdingSelects() {
        compose.onNodeWithText("Calendar B").performClick()
        assertEquals("B", opened)
        compose.onNodeWithText("Calendar B").performTouchInput { longClick() }
        assertEquals(setOf("B"), selected)
        opened = null
        compose.onNodeWithText("Calendar D").performClick()
        compose.onNodeWithText("Calendar B").performClick()
        assertEquals(setOf("D"), selected)
        assertNull(opened)
        compose.onNodeWithText(T.delete).assertIsEnabled()
        compose.onNodeWithContentDescription(T.selectAll).performClick()
        assertEquals(4, selected!!.size)
        compose.onNodeWithContentDescription(T.selectAll).performClick()
        assertEquals(emptySet<String>(), selected)
        compose.onNodeWithText(T.delete).assertIsNotEnabled()
        compose.onNodeWithText(T.cancel).performClick()
        assertNull(selected)
    }

    private fun rowHeight() = compose.onAllNodesWithTag("handle", useUnmergedTree = true).let {
        it[1].fetchSemanticsNode().boundsInRoot.top - it[0].fetchSemanticsNode().boundsInRoot.top
    }

    private fun drag(index: Int, rows: Float) {
        val by = rowHeight() * rows
        compose.onAllNodesWithTag("handle", useUnmergedTree = true)[index].performTouchInput {
            down(center)
            repeat(20) { moveBy(Offset(0f, by / 20)) }
            up()
        }
        compose.waitForIdle()
    }

    @Test fun draggingReorders() {
        selected = emptySet()
        compose.waitForIdle()
        drag(0, 2.2f)
        assertEquals(listOf("BCAD"), orders)
        drag(3, -4f)
        assertEquals("DBCA", orders.last())
        // Let go near its place: no change to send
        drag(1, 0.2f)
        assertEquals(2, orders.size)
        assertEquals(emptySet<String>(), selected)
    }

    @Test fun listChangesUnderTheFinger() {
        selected = emptySet()
        compose.waitForIdle()
        val by = rowHeight() * 1.2f
        fun handle() = compose.onAllNodesWithTag("handle", useUnmergedTree = true)[0]
        // (while a row is held, the edge scrolling asks for frames for ever, so the clock is moved by hand)
        fun frames() = compose.mainClock.advanceTimeBy(500)
        fun dragFirst() {
            compose.mainClock.autoAdvance = false
            handle().performTouchInput { down(center); repeat(20) { moveBy(Offset(0f, by / 20)) } }
            frames()
        }
        // One was added on another device: it goes last
        dragFirst()
        calendars = calendars + BgCalendar(id = "E", name = "Calendar E", color = "#2FA39A")
        frames()
        compose.onAllNodesWithTag("handle", useUnmergedTree = true)[1].performTouchInput { up() }
        frames()
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        assertEquals(listOf("BACDE"), orders)
        // The selection ended: the dragging too, and nothing is sent
        dragFirst()
        selected = null
        frames()
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        fun top(name: String) = compose.onNodeWithText("Calendar $name").fetchSemanticsNode().boundsInRoot.top
        assertEquals(listOf("B", "A", "C", "D", "E"), listOf("A", "B", "C", "D", "E").sortedBy(::top))
        assertEquals(1, orders.size)
    }

    @Test fun screenReaderMovesToo() {
        selected = emptySet()
        val actions = compose.onNode(SemanticsMatcher("B") { node ->
            node.config.getOrElse(androidx.compose.ui.semantics.SemanticsProperties.Text) { emptyList() }.any { it.text == "Calendar B" }
        }).fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf(T.moveUp, T.moveDown), actions.map { it.label })
        compose.runOnIdle { actions[1].action() }
        assertEquals(listOf("ACBD"), orders)
    }
}
