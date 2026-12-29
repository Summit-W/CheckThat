package cz.checkthat.ui

import android.app.Application
import android.graphics.Bitmap
import androidx.compose.foundation.IndicationNodeFactory
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.node.DelegatableNode
import androidx.compose.ui.node.DrawModifierNode
import androidx.compose.ui.node.invalidateDraw
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.Item
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.CountdownRow
import cz.checkthat.logic.Draft
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import cz.checkthat.logic.agenda
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.bgEntries
import kotlinx.coroutines.launch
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
import java.time.LocalTime
import java.time.ZoneId

/**
 * The spacing of a pressed row as it is painted (docs/design/android/odsazeni.html): the highlight is 8 dp from the
 * edge and what is seen in it starts and ends 23.5 dp from its sides. The images stay in build/outputs/roborazzi.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class SpacingTest {
    @get:Rule val compose = createComposeRule()

    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0)
    private val calendar = BgCalendar(id = "c", name = "Rozvrh", color = "#2FA39A", source = "url", lastFetchAt = "2026-11-24T07:00:00Z")
    private val background = bgEntries(listOf(calendar), mapOf("c" to listOf(
        BgEvent(uid = "e", occurrence = "e", title = "Matematika", start = "2026-11-24T16:45:00+01:00", end = "2026-11-24T18:15:00+01:00"))))
    private val items = listOf(
        Item(id = "z", title = "Zubař", start = "2026-11-24T13:30:00+01:00", createdAt = "", updatedAt = ""),
        Item(id = "u", title = "Angličtina", start = "2026-11-24T11:30:00+01:00", end = "2026-11-24T13:00:00+01:00", createdAt = "", updatedAt = ""),
    )

    @Before fun language() { Tx.forced = Tx.of("cs") }

    @After fun reset() {
        Tx.forced = null
        Tx.clock24 = true
    }

    private var fontScale by mutableStateOf(1f)

    private fun show(content: @Composable () -> Unit) = compose.setContent {
        CheckThatTheme(SampleColors) {
            CompositionLocalProvider(LocalIndication provides Mark, LocalDensity provides Density(LocalDensity.current.density, fontScale)) {
                Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)) { content() }
            }
        }
    }

    private fun row(text: String) = compose.onNode(hasText(text, substring = true).and(hasClickAction()))

    /** Presses the row and measures the painted highlight. */
    private fun press(name: String, row: SemanticsNodeInteraction): Painted {
        row.performTouchInput { down(center) }
        compose.mainClock.advanceTimeBy(300)
        compose.onRoot().captureRoboImage("build/outputs/roborazzi/stisk-$name.png")
        val image = compose.onRoot().captureToImage().asAndroidBitmap()
        val bounds = row.getUnclippedBoundsInRoot()
        row.performTouchInput { cancel() }
        return Painted(image, (bounds.top.value * 2).toInt(), (bounds.bottom.value * 2).toInt())
    }

    /** Distances in dp (2 pixels each). */
    private class Painted(image: Bitmap, top: Int, bottom: Int) {
        private val mark = Mark.color.toArgb()
        // Without the rounded corners
        private val rows = top + 26 until bottom - 26
        private val marked = (0 until image.width).filter { x -> rows.any { image.getPixel(x, it) == mark } }
        private val drawn = (marked.first()..marked.last()).filter { x -> rows.any { image.getPixel(x, it) != mark } }
        val outerLeft = marked.first() / 2f
        val outerRight = (image.width - 1 - marked.last()) / 2f
        val left = (drawn.first() - marked.first()) / 2f
        val right = (marked.last() - drawn.last()) / 2f
    }

    private fun check(name: String, painted: Painted, left: Float = 23.5f) {
        assertEquals("$name: margin left", 8f, painted.outerLeft, 0.5f)
        assertEquals("$name: margin right", 8f, painted.outerRight, 0.5f)
        assertEquals("$name: left", left, painted.left, 1f)
        assertEquals("$name: right", 23.5f, painted.right, 1f)
    }

    @Test fun agendaRows() {
        show {
            AgendaContent(now.toLocalDate(), agenda(items, now, zone, background = background),
                SyncStatus(SyncStatus.State.Ok), onToggle = {}, onOpen = {}, onSync = {}, onSettings = {})
        }
        check("task", press("agenda", row("Zubař")))
        // (its stripe is in the middle of where the 20 dp box would be)
        check("event", press("agenda-podklad", row("Matematika")), left = 31f)
        stripeUnderTheBox()
    }

    /** The stripe of a background event has the same middle as the boxes above and below it. */
    private fun stripeUnderTheBox() {
        compose.waitForIdle()
        val image = compose.onRoot().captureToImage().asAndroidBitmap()
        fun middle(title: String, color: Int): Float {
            val bounds = bounds(title)
            // (the whole height of the title and a little of the line below it, where the middle of the row is)
            val rows = (bounds.top.value * 2).toInt()..(bounds.bottom.value * 2).toInt() + 20
            val columns = ((bounds.left.value * 2).toInt() - 88 until (bounds.left.value * 2).toInt()).filter { x -> rows.any { image.getPixel(x, it) == color } }
            assertTrue("$title: nothing drawn", columns.isNotEmpty())
            return (columns.first() + columns.last()) / 4f
        }
        assertEquals(middle("Zubař", SampleColors.outline.toArgb()), middle("Matematika", android.graphics.Color.parseColor(calendar.color)), 0.5f)
        assertEquals(bounds("Zubař").left.value, bounds("Matematika").left.value, 0.5f)
    }

    @Test fun countdowns() {
        show { CountdownsContent(listOf(CountdownRow(id = "p", name = "Pavel", sub = "28. 2.", widgetName = "Pavel", days = 62, birthday = true)), onOpen = {}) }
        check("countdown", press("odpocty", row("Pavel")))
    }

    /** Title, line under it and the Settings tile stay where they are when the page changes. */
    @Test fun headersOfThePages() {
        var page by mutableStateOf(0)
        val names = listOf(T.agenda, "Listopad", T.countdowns)
        val lines = listOf(T.longDate(now.toLocalDate()).capitalized(), "2026", T.nextCountdown("Pavel", 62))
        show { when (page) {
            0 -> AgendaContent(now.toLocalDate(), emptyList(), SyncStatus(SyncStatus.State.Ok), onToggle = {}, onOpen = {}, onSync = {}, onSettings = {})
            1 -> CalendarContent(items, background, zone, now, null, onDay = {}, onOpen = {}, onToggle = {})
            else -> CountdownsContent(listOf(CountdownRow(id = "p", name = "Pavel", sub = "28. 2.", widgetName = "Pavel", days = 62, birthday = true)), onOpen = {})
        } }
        for (scale in listOf(1f, 1.3f)) {
            fontScale = scale
            val places = names.indices.map { i ->
                page = i
                compose.waitForIdle()
                val title = compose.onAllNodesWithText(names[i], useUnmergedTree = true).onFirst().getUnclippedBoundsInRoot()
                val line = compose.onNodeWithText(lines[i], useUnmergedTree = true).getUnclippedBoundsInRoot()
                val tile = compose.onNodeWithContentDescription(T.settings).getUnclippedBoundsInRoot()
                assertEquals(31.5f, 412 - tile.right.value, 0.5f)
                listOf(title.left, title.top, title.bottom, line.left, line.top, line.bottom, tile.left, tile.top, tile.bottom).map { it.value }
            }
            assertEquals(places[0], places[1])
            assertEquals(places[0], places[2])
        }
    }

    private fun showDay() = show {
        CalendarContent(items, background, zone, now, now.toLocalDate(), onDay = {}, onOpen = {}, onToggle = {})
    }

    @Test fun dayPanel() {
        showDay()
        // (nothing but its title ends the row, so only the left side)
        for (title in listOf("Matematika", "Zubař")) {
            val painted = press("panel-$title", row(title))
            assertEquals(8f, painted.outerLeft, 0.5f)
            assertEquals(8f, painted.outerRight, 0.5f)
            assertEquals(23.5f, painted.left, 1f)
        }
        stripeUnderTheBox()
    }

    /** Of the text in the panel, which is below the same one in the calendar. */
    private fun bounds(text: String) = compose.onAllNodesWithText(text, useUnmergedTree = true).let { nodes ->
        nodes[nodes.fetchSemanticsNodes().lastIndex].getUnclippedBoundsInRoot()
    }

    /** From when is above on the left, until when below on the right, on one line each and the titles below each other. */
    @Test fun timesInTheDayPanel() {
        showDay()
        fun check(from: String, until: String, single: String) {
            compose.waitForIdle()
            val a = bounds(from)
            val b = bounds(until)
            assertTrue("$from above $until", a.bottom <= b.top + 1.dp)
            assertTrue("$until to the right of $from", b.left >= a.left + 20.dp)
            assertTrue("one line", (a.bottom - a.top) < 25.dp && (b.bottom - b.top) < 25.dp)
            val alone = bounds(single)
            val title = bounds("Zubař")
            assertEquals("in the middle", ((title.top + title.bottom) / 2).value, ((alone.top + alone.bottom) / 2).value, 1f)
            assertEquals(title.left.value, bounds("Angličtina").left.value, 0.5f)
            assertTrue("clear of the box", b.right <= title.left - 38.dp)
        }
        check("16:45", "18:15", "13:30")
        fontScale = 1.3f
        check("16:45", "18:15", "13:30")
        compose.onRoot().captureRoboImage("build/outputs/roborazzi/panel-velke-pismo.png")
    }

    @Test fun timesWith12Hours() {
        Tx.forced = Tx.of("en")
        Tx.clock24 = false
        fontScale = 1.3f
        showDay()
        val from = bounds(T.clock(LocalTime.of(11, 30)))
        val until = bounds(T.clock(LocalTime.of(13, 0)))
        assertTrue(from.bottom <= until.top + 1.dp && until.right > from.right)
        assertTrue(from.bottom - from.top < 25.dp)
        compose.onRoot().captureRoboImage("build/outputs/roborazzi/panel-velke-pismo-12h.png")
    }

    @Test fun dayInTheCalendar() {
        var picked: LocalDate? = null
        show { CalendarContent(items, background, zone, now, null, onDay = { picked = it }, onOpen = {}, onToggle = {}) }
        val day = compose.onAllNodesWithText("25")[0]
        val painted = press("den", day)
        val bounds = day.getUnclippedBoundsInRoot()
        assertEquals(2f, painted.outerLeft - bounds.left.value, 0.6f)
        assertEquals(2f, painted.outerRight - (412 - bounds.right.value), 0.6f)
        // The edge of the field is outside the highlight, but still takes the tap
        day.performTouchInput { down(Offset(1f, 1f)); up() }
        assertEquals(LocalDate.of(2026, 11, 25), picked)
    }

    @Test fun calendars() {
        var selected by mutableStateOf<Set<String>?>(null)
        show {
            BackgroundCalendarsContent(listOf(calendar), Instant.parse("2026-11-24T09:00:00Z"), "", onBack = {}, onOpen = {}, onAdd = {},
                onShow = { _, _ -> }, selected = selected)
        }
        // The card has a colour of its own under the highlight, which covers it
        check("card", press("podklad", row("Rozvrh")))
        selected = emptySet()
        compose.waitForIdle()
        check("selectable", press("podklad-vyber", row("Rozvrh")))
    }

    @Test fun forms() {
        show { NewItemContent(Draft(day = now.toLocalDate()), onDraft = {}, onCancel = {}, onSave = {}, now = { now }) }
        check("all day", press("cely-den", row("Celý den")))
        check("end", press("konec", row(T.end)))
        check("repeat", press("opakovani", row(T.repeat)))
    }
}

/** A highlight in one flat colour under the content, so it can be measured. */
private object Mark : IndicationNodeFactory {
    val color = Color(0xFFFF00FF)
    override fun create(interactionSource: InteractionSource): DelegatableNode = Node(interactionSource)
    override fun hashCode() = 1
    override fun equals(other: Any?) = other === this

    private class Node(private val source: InteractionSource) : Modifier.Node(), DrawModifierNode {
        private var pressed = false
        override fun onAttach() {
            coroutineScope.launch {
                source.interactions.collect {
                    pressed = it is PressInteraction.Press
                    invalidateDraw()
                }
            }
        }

        override fun ContentDrawScope.draw() {
            if (pressed) drawRect(color)
            drawContent()
        }
    }
}
