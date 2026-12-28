package cz.checkthat.logic

import cz.checkthat.data.SyncStatus
import cz.checkthat.data.SyncStatus.State
import cz.checkthat.logic.SyncTile.Phase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class SyncTileTest {
    private val ok = SyncStatus(State.Ok, finished = 1)
    private val syncing = ok.copy(state = State.Syncing)
    private fun SyncStatus.done(state: State, message: String = "") = copy(state = state, message = message, finished = finished + 1)

    /** Goes frame by frame (120 Hz) to [end]; every step has to be small, so nothing jumps. */
    private fun SyncTile.play(start: Long, end: Long, seen: (Long, SyncTile) -> Unit = { _, _ -> }): SyncTile {
        var tile = this
        var last = tile.pose
        for (t in start..end step 8) {
            tile = tile.at(t)
            val pose = tile.pose
            // (two arrows: half a turn looks the same)
            val turned = ((pose.turn - last.turn) % 180 + 180) % 180
            assertTrue("$t: turned by $turned", turned < 9 || turned > 179.9)
            assertTrue("$t: span", kotlin.math.abs(pose.span - last.span) < 6)
            assertTrue("$t: tick", kotlin.math.abs(pose.check - last.check) < 0.12)
            assertTrue("$t: slash", kotlin.math.abs(pose.slash - last.slash) < 0.12)
            last = pose
            seen(t, tile)
        }
        return tile
    }

    @Test fun quickAnswerTurnsForASecond() {
        var tile = SyncTile(ok).tap(0).on(syncing, 1).on(ok.done(State.Ok), 20)
        tile = tile.play(24, 992) { _, t -> assertEquals(Phase.Turn, t.phase) }
        assertTrue(tile.pose.turn > 300)
        tile = tile.play(1000, 1552) { _, t -> assertEquals(Phase.Close, t.phase) }
        tile = tile.play(1560, 2112)
        assertEquals(SyncPose(0f, 180f, 0f, 1f), tile.pose)
        tile = tile.play(2120, 2700)
        assertEquals(Phase.Rest, tile.phase)
        assertEquals(SyncPose(), tile.pose)
        assertFalse(tile.moving)
        assertNull(tile.wakeAt)
    }

    @Test fun slowAnswerTurnsUntilItComes() {
        var tile = SyncTile(ok).tap(0).on(syncing, 1).play(8, 3000) { _, t -> assertEquals(Phase.Turn, t.phase) }
        tile = tile.on(ok.done(State.Ok), 3004)
        assertEquals(Phase.Close, tile.phase)
        tile = tile.play(3008, 5000)
        assertEquals(SyncPose(), tile.pose)
    }

    @Test fun noTickWithoutASync() {
        for (failure in listOf(ok.done(State.Offline), ok.done(State.Error, "500"), ok.done(State.Ok, "Zubař"), ok.done(State.Idle))) {
            var tile = SyncTile(ok).tap(0).on(syncing, 1).on(failure, 20)
            tile = tile.play(24, 1272) { _, t -> assertEquals("said too early", "", t.shown.message) }
            tile = tile.play(1280, 4000) { _, t -> assertEquals(0f, t.pose.check) }
            assertEquals(failure, tile.shown)
            assertEquals(if (failure.state == State.Offline) 1f else 0f, tile.pose.slash)
            assertEquals(0f, tile.pose.turn)
            assertFalse(tile.moving)
        }
    }

    @Test fun lostConnectionAndBack() {
        // A quiet sync: the arrows stay and get crossed out
        val offline = syncing.done(State.Offline)
        var tile = SyncTile(ok).on(syncing, 0).on(offline, 40)
        assertTrue(tile.moving)
        tile = tile.play(48, 400) { _, t -> assertEquals(0f, t.pose.turn) }
        assertEquals(1f, tile.pose.slash)
        assertFalse(tile.moving)
        // A tap takes the line away at once, the tick follows
        tile = tile.tap(1000)
        assertEquals("", tile.shown.message)
        assertEquals(State.Idle, tile.shown.state)
        tile = tile.on(offline.done(State.Ok), 1100).play(1104, 2700)
        assertEquals(1f, tile.pose.check)
        assertEquals(0f, tile.pose.slash)
    }

    @Test fun tapWhileMovingDoesNothing() {
        val turning = SyncTile(ok).tap(0).at(500)
        assertSame(turning, turning.tap(500))
        val closing = turning.on(ok.done(State.Ok), 510).at(1200)
        assertSame(closing, closing.tap(1200))
    }

    @Test fun quietSyncMovesOnlyWhenSlow() {
        // Ticking off: a change waits, is sent and gone; the number doesn't flash
        val rest = SyncTile(ok)
        var tile = rest.on(ok.copy(pending = 1), 0).on(syncing.copy(pending = 1), 5)
        assertEquals(0, tile.shown.pending)
        tile = tile.play(8, 900) { _, t -> assertEquals(SyncPose(), t.pose) }
        tile = tile.on(ok.copy(pending = 1), 900).on(ok.done(State.Ok), 901)
        assertEquals(ok.done(State.Ok), tile.shown)
        assertFalse(tile.moving)
        // Over a second: the same turning as after a tap, for at least a second again
        tile = rest.on(syncing.copy(pending = 1), 0)
        assertEquals(1000L, tile.wakeAt)
        tile = tile.at(1000)
        assertEquals(Phase.Turn, tile.phase)
        assertEquals(1, tile.shown.pending)
        tile = tile.on(ok.done(State.Ok), 1100)
        assertEquals(Phase.Turn, tile.at(1900).phase)
        assertEquals(Phase.Close, tile.at(2000).phase)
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
        assertEquals(SyncPose(), SyncTile(ok).pose)
        assertEquals(1f, SyncTile(ok.copy(state = State.Offline)).pose.slash)
        assertFalse(SyncTile(ok.copy(state = State.Offline)).moving)
        // During a sync, which then ends
        val tile = SyncTile(syncing)
        assertEquals(State.Idle, tile.shown.state)
        assertEquals(State.Ok, tile.on(syncing, 0).on(ok.done(State.Ok), 10).shown.state)
    }

    @Test fun anotherSyncDuringTheTick() {
        // One ends as an error while the tick is shown: said once the tile is at rest
        var tile = SyncTile(ok).tap(0).on(ok.done(State.Ok), 20).at(1700)
        val error = ok.done(State.Ok).done(State.Error, "500")
        tile = tile.on(error, 1710)
        assertEquals("", tile.shown.message)
        tile = tile.play(1712, 3400)
        assertEquals(error, tile.shown)
    }
}
