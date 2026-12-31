package cz.checkthat.logic

import cz.checkthat.data.SyncStatus
import cz.checkthat.data.SyncStatus.State
import cz.checkthat.logic.LogoRun.Kind
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

/** When the logo moves; how it moves is checked against logic.js (SharedCasesTest) and in desktop/tests/logo.test.mjs. */
class SyncTileTest {
    private val ok = SyncStatus(State.Ok, finished = 1)
    private val syncing = ok.copy(state = State.Syncing)
    private fun SyncStatus.done(state: State, message: String = "") = copy(state = state, message = message, finished = finished + 1)

    /** Goes frame by frame (120 Hz) to [end]. */
    private fun SyncTile.play(start: Long, end: Long, seen: (Long, SyncTile) -> Unit = { _, _ -> }): SyncTile {
        var tile = this
        for (t in start..end step 8) tile = tile.at(t).also { seen(t, it) }
        return tile
    }
    private val SyncTile.crossed get() = frame.grey

    @Test fun quickAnswerWaitsForTheBang() {
        var tile = SyncTile(ok.copy(state = State.Idle)).tap(0).on(syncing, 1).on(ok.done(State.Ok), 20)
        tile = tile.play(24, 2096) { _, t ->
            assertFalse(t.run!!.answered)
            assertEquals(State.Idle, t.shown.state)
        }
        tile = tile.play(2104, 3800) { _, t -> assertTrue(t.run!!.answered) }
        assertEquals(LogoRun(Kind.Tap, answer = 2104.0), tile.run)
        assertEquals(State.Ok, tile.shown.state)  // (told with the bang)
        tile = tile.play(3808, 3900)
        assertNull(tile.run)
        assertFalse(tile.moving)
        assertNull(tile.wakeAt)
    }

    @Test fun slowAnswerIsWaitedFor() {
        var tile = SyncTile(ok).tap(0).on(syncing, 1).play(8, 9000) { _, t -> assertFalse(t.run!!.answered) }
        tile = tile.on(ok.done(State.Ok), 9004)
        assertEquals(9004.0, tile.run!!.answer, 0.0)
        assertNull(tile.play(9008, 10800).run)
    }

    @Test fun whatIsWrongIsSaidOnceTheLogoStandsCrossedOut() {
        for (failure in listOf(ok.done(State.Offline), ok.done(State.Error, "500"), ok.done(State.Ok, "Zubař"))) {
            var tile = SyncTile(ok).tap(0).on(syncing, 1).on(failure, 20)
            tile = tile.play(24, 2104 + 1600) { _, t ->
                assertEquals("said too early", "", t.shown.message)
                assertEquals(0.0, t.crossed, 0.0)
            }
            tile = tile.play(3712, 5000)
            assertEquals(failure, tile.shown)
            assertEquals(1.0, tile.crossed, 0.0)
            assertFalse(tile.moving)
        }
    }

    @Test fun aSyncThatWasLeftOnlyBrakes() {
        var tile = SyncTile(ok).tap(0).on(syncing, 1).on(ok.done(State.Idle), 20)
        tile = tile.play(24, 5000) { _, t -> assertEquals(0.0, t.crossed, 0.0) }
        assertNull(tile.run)
        assertEquals(State.Idle, tile.shown.state)
    }

    @Test fun lostConnectionAndBack() {
        // A quiet sync: the hands stay and the logo gets crossed out
        val offline = syncing.done(State.Offline)
        var tile = SyncTile(ok).on(syncing, 0).on(offline, 40)
        assertEquals(Kind.Cross, tile.run!!.kind)
        tile = tile.play(48, 400)
        assertEquals(1.0, tile.crossed, 0.0)
        assertFalse(tile.moving)
        // A tap takes the line away, the tick follows
        tile = tile.tap(1000)
        assertTrue(tile.run!!.was)
        assertEquals("", tile.shown.message)
        assertEquals(State.Idle, tile.shown.state)
        tile = tile.on(offline.done(State.Ok), 1100).play(1104, 3200)
        assertFalse(tile.run!!.problem)
        assertEquals(0.0, tile.crossed, 0.0)
        assertNull(tile.play(3208, 5000).run)
    }

    @Test fun tapWhileMovingDoesNothing() {
        val turning = SyncTile(ok).tap(0).at(500)
        assertSame(turning, turning.tap(500))
        val answered = turning.on(ok.done(State.Ok), 510).at(2500)
        assertSame(answered, answered.tap(2500))
    }

    @Test fun quietSyncMovesOnlyWhenSlow() {
        // Ticking off: a change waits, is sent and gone; the number doesn't flash
        val rest = SyncTile(ok)
        var tile = rest.on(ok.copy(pending = 1), 0).on(syncing.copy(pending = 1), 5)
        assertEquals(0, tile.shown.pending)
        tile = tile.play(8, 900) { _, t -> assertNull(t.run) }
        tile = tile.on(ok.copy(pending = 1), 900).on(ok.done(State.Ok), 901)
        assertEquals(ok.done(State.Ok), tile.shown)
        assertFalse(tile.moving)
        // Over a second: calm turning, for at least a second again
        tile = rest.on(syncing.copy(pending = 1), 0)
        assertEquals(1000L, tile.wakeAt)
        tile = tile.at(1000)
        assertEquals(Kind.Quiet, tile.run!!.kind)
        assertEquals(1, tile.shown.pending)
        tile = tile.on(ok.done(State.Ok), 1100)
        assertFalse(tile.at(1900).run!!.answered)
        assertTrue(tile.at(2000).run!!.answered)
        assertNull(tile.play(2000, 3608).run)
    }

    @Test fun waitingChangesAreShown() {
        // Without a connection right after the attempt
        val offline = ok.done(State.Offline).copy(pending = 2)
        assertEquals(2, SyncTile(ok).on(syncing.copy(pending = 2), 0).on(offline, 30).shown.pending)
        // Or when no sync comes
        val waiting = SyncTile(ok).on(ok.copy(pending = 1), 0)
        assertEquals(0, waiting.at(900).shown.pending)
        assertEquals(1, waiting.at(1000).shown.pending)
    }

    @Test fun backOnTheScreen() {
        // Left in the middle of the turning and opened again: at rest, with the state of now
        assertNull(SyncTile(ok).run)
        assertEquals(1.0, SyncTile(ok.copy(state = State.Offline)).crossed, 0.0)
        assertFalse(SyncTile(ok.copy(state = State.Offline)).moving)
        // During a sync, which then ends
        val tile = SyncTile(syncing)
        assertEquals(State.Idle, tile.shown.state)
        assertEquals(State.Ok, tile.on(syncing, 0).on(ok.done(State.Ok), 10).shown.state)
    }

    @Test fun anotherSyncDuringTheTick() {
        // One ends as an error while the tick is shown: said once the tile is at rest
        var tile = SyncTile(ok).tap(0).on(ok.done(State.Ok), 20).play(24, 2704)
        val error = ok.done(State.Ok).done(State.Error, "500")
        tile = tile.on(error, 2710)
        assertEquals("", tile.shown.message)
        tile = tile.play(2712, 4600)
        assertEquals(error, tile.shown)
        assertEquals(1.0, tile.crossed, 0.0)
    }

    @Test fun withoutAnimationsTheTickTakesItsTurn() {
        var tile = SyncTile(ok).tap(0, still = true).on(syncing, 1, still = true)
        assertFalse(tile.moving)
        assertNull(tile.wakeAt)
        tile = tile.on(ok.done(State.Ok), 300, still = true)
        assertEquals(LogoRun(Kind.Still, answer = 300.0), tile.run)
        assertFalse(tile.moving)
        tile = tile.at(tile.wakeAt!!)
        assertNull(tile.run)
        assertNull(tile.wakeAt)
        // Without a connection crossed out at once; a slow sync nobody asked for doesn't turn
        tile = tile.on(ok.done(State.Ok).done(State.Offline), 5000, still = true)
        assertNull(tile.run)
        assertEquals(1.0, tile.crossed, 0.0)
        tile = tile.on(syncing.copy(finished = 3), 6000, still = true).at(7100)
        assertNull(tile.run)
        assertNull(tile.wakeAt)
    }
}
