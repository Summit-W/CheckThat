package cz.checkthat.logic

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class TickingTest {
    private val times = (0..900).map { it.toDouble() }

    @Test fun penWritesThenTheBoxFills() {
        assertEquals(TickFrame(), tickFrame(0.0))
        assertEquals(emptyList<Double>(), tickFrame(TICK_DOWN).pen)
        // Down to the corner, then up
        assertEquals(4, tickFrame(150.0).pen.size)
        assertEquals(6, tickFrame(250.0).pen.size)
        assertEquals(0.0, tickFrame(TICK_HIT).fill, 0.0)
        assertEquals(1.0, tickFrame(TICK_HIT + 1).fill, 0.0)
        assertEquals(0.0, tickFrame(TICK_HIT).strike, 0.0)
        // A little past its end at the bang, in its place at rest
        assertEquals(21.6, tickFrame(TICK_HIT).pen[4], 0.01)
        val rest = tickFrame(TICK_LENGTH)
        assertEquals(listOf(5.0, 12.0, 10.0, 17.0, 19.0, 7.0), rest.pen)
        assertEquals(listOf(1.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0), listOf(rest.scale, rest.edge, rest.fill, rest.size, rest.rays, rest.strike, rest.grey))
    }

    @Test fun nothingJumps() {
        fun smooth(name: String, step: Double, value: (TickFrame) -> Double) = times.drop(1).map { value(tickFrame(it)) }.zipWithNext().forEachIndexed { t, (a, b) ->
            assertTrue("$name at $t: $a $b", abs(a - b) < step)
        }
        smooth("scale", 0.03) { it.scale }
        smooth("strike", 0.03) { it.strike }
        smooth("grey", 0.03) { it.grey }
        smooth("ring", 0.2) { it.ringRadius }
        // Inside what the finger has around the box (44 dp for one of 20 dp)
        assertTrue(times.all { tickFrame(it).let { f -> f.rayFrom + f.rayLength + 0.8 < 22 * 21.7 / 20 && f.ringRadius + f.ringWidth < 22 * 21.7 / 20 } })
    }

    @Test fun backFromAnywhere() {
        for (from in listOf(100.0, 250.0, TICK_HIT, 400.0, TICK_LENGTH)) {
            val before = tickFrame(from)
            val first = untickFrame(0.0, from)
            assertEquals("$from", before.scale, first.scale, 0.001)
            assertEquals("$from", before.strike, first.strike, 0.001)
            assertEquals("$from", before.fill, first.fill, 0.001)
            assertEquals(TickFrame(), untickFrame(UNTICK_LENGTH, from))
        }
    }

    @Test fun waitingRowsShareOneEnd() {
        val one = Waiting().ticked("a", 1000)
        assertEquals(1000 + 330 + TICK_WAIT, one.due)
        assertEquals(1.0, one.left("a", 1700), 0.001)
        assertEquals(0.5, one.left("a", one.due - 2270), 0.001)
        val two = one.ticked("b", 4000)
        assertEquals(4000 + 330 + TICK_WAIT, two.due)
        // The older one fills up again smoothly
        assertEquals(one.left("a", 4000), two.left("a", 4000), 0.001)
        assertEquals(1.0, two.left("a", 4230), 0.001)
        assertEquals(two.left("a", 7000), two.left("b", 7000), 0.001)
        assertEquals(setOf("b"), two.back(listOf("a")).rows.keys)
        assertEquals(two.due, two.back(listOf("a")).due)
        assertEquals(0.0, two.left("a", two.due), 0.0)
    }

    @Test fun ticksOncePerSecond() {
        fun count(w: Waiting) = (0..w.due + 100).zipWithNext().count { (a, b) -> w.secondPassed(a, b) }
        assertEquals(4, count(Waiting().ticked("a", 0)))
        // With more time asked for only the last five seconds tick
        assertEquals(5, count(Waiting().ticked("a", 0, wait = 20_000)))
        assertFalse(Waiting().secondPassed(0, 100_000))
        val w = Waiting().ticked("a", 0)
        assertEquals(1.0, w.beat(w.due - 4000 + 1), 0.02)
        assertTrue(w.beat(w.due - 3500) < 0.02)
        assertEquals(0.0, w.beat(w.due), 0.0)
        assertEquals(listOf(1.0, 0.8, 0.2, 0.0), listOf(4900L, 3900L, 100L, 0L).map { w.leftBySeconds("a", w.due - it) })
    }

    @Test fun rowsLeaveOneAfterAnother() {
        assertEquals(0.0, rowAway(0.0, 0), 0.0)
        assertTrue(rowAway(150.0, 0) > rowAway(150.0, 1))
        assertEquals(1.0, gapShut(leavingLength(3), 2), 0.0)
        assertEquals(0.0, shaken(SHAKE_LENGTH), 0.0)
        assertTrue((0..320).any { shaken(it.toDouble()) > 0.5 } && (0..320).any { shaken(it.toDouble()) < -0.5 })
    }

    @Test fun tickedOccurrenceHidesItsTwin() {
        fun entry(id: String, day: java.time.LocalDate?) = DayEntry(id, "", "", "", true, DayEntry.Part.Whole, day)
        val day = java.time.LocalDate.of(2026, 11, 24)
        val open = entry("a", day)
        val ticked = entry("a@$day✓", null)
        assertEquals(open.key, ticked.key)
        assertEquals(listOf(ticked), withoutTwinsOfDay(listOf(open, ticked)))
        assertEquals(listOf(open), withoutTwinsOfDay(listOf(open)))
    }

    @Test fun whatThePhoneCanDo() {
        assertEquals(Motor.None, Motor.of(vibrates = false, primitives = true, click = true))
        assertEquals(Motor.Rich, Motor.of(vibrates = true, primitives = true, click = true))
        assertEquals(Motor.Crisp, Motor.of(vibrates = true, primitives = false, click = true))
        assertEquals(Motor.Simple, Motor.of(vibrates = true, primitives = false, click = false))
        assertEquals(Touch.entries, Touch.entries.filter { it.feltWith(Motor.Rich) })
        assertEquals(listOf(Touch.Grab, Touch.Drop), Touch.entries.filter { it.feltWith(Motor.Crisp) })
        assertTrue(Touch.entries.none { it.feltWith(Motor.Simple) || it.feltWith(Motor.None) })
    }
}
