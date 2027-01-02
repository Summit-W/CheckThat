package cz.checkthat.widget

import cz.checkthat.data.Item
import cz.checkthat.logic.TICK_LENGTH
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

/** Ticked rows of the Agenda widget: when the launcher is to draw them in another way. */
class StoredTickTest {
    private val item = Item(id = "a", title = "a", createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")
    private val start = 1_000_000L
    private val written = start + TICK_LENGTH.toLong()
    private val tick = StoredTick(item, item, start + WidgetTicks.WAIT, start)

    @Test fun `the bang is there only once`() {
        assertEquals(TickLook.Writing, tick.look(start))
        assertEquals(written, tick.next(start))
        assertEquals(TickLook.Ring, tick.look(written))
        assertEquals(tick.until, tick.next(written))
    }

    @Test fun `another tick fills the ring up from what is left`() {
        val now = start + 3000
        val again = tick.waits(now)
        assertEquals(now + WidgetTicks.WAIT, again.until)
        assertEquals(TickLook.Half, again.look(now))
        // Once more: another layout each time, or the launcher wouldn't start the ring anew
        var last = again
        for (later in listOf(now + 500, now + 1000, now + 4000, now + 4100)) {
            val next = last.waits(later)
            assertNotEquals(last.look(later), next.look(later))
            assertEquals(later + WidgetTicks.WAIT, next.until)
            last = next
        }
    }

    @Test fun `a row still being written is not disturbed`() {
        val again = tick.waits(start + 300)
        assertEquals(TickLook.Writing, again.look(start + 300))
        assertEquals(start + 300 + WidgetTicks.WAIT, again.until)
    }
}
