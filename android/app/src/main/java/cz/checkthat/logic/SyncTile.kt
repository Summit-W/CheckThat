package cz.checkthat.logic

import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.LogoRun.Kind
import kotlin.math.max

// The logo in the round tile, the button of the sync: what it shows at which time (how it is drawn is in Logo.kt).
// Pure: times in ms come from outside and every step returns a new tile, so it runs in JVM tests.

/**
 * A tap winds the logo up for at least two seconds and until the server answers. Then a bang and a tick, or the hands
 * brake and the logo gets crossed out. A sync nobody asked for only turns the hands, and only when it takes over a second.
 */
data class SyncTile(
    /** The newest status from the sync */
    private val status: SyncStatus,
    /** The status told by the tile and by the words beside it; it waits for the movement */
    val shown: SyncStatus = if (status.state == SyncStatus.State.Syncing) status.copy(state = SyncStatus.State.Idle) else status,
    /** What goes on; null at rest */
    val run: LogoRun? = null,
    private val since: Long = 0,
    private val now: Long = 0,
    /** Syncs that had ended when the turning began: one more is the answer */
    private val before: Int = 0,
    private val result: SyncStatus = status,
    /** Since when something is going on that may be over before it's worth showing */
    private val unsettledSince: Long? = null,
    /** Animations are switched off in the system: the logo, the tick and the logo take turns */
    private val still: Boolean = false,
) {
    /** Someone asked for a sync; ignored (the same tile returned) while the tile is moving. */
    fun tap(at: Long, still: Boolean = false): SyncTile {
        if (run != null) return this
        return copy(still = still).starting(if (still) Kind.Still else Kind.Tap, at)
            .copy(shown = shown.copy(state = SyncStatus.State.Idle, message = ""))
    }

    /** The sync has a new status. */
    fun on(status: SyncStatus, at: Long, still: Boolean = false): SyncTile {
        val tile = at(at).copy(status = status, still = still)
        return if (tile.run == null) tile.settle(at) else tile.copy(shown = tile.shown.copy(pending = status.pending)).at(at)
    }

    /** Moves on to the time [at]. */
    fun at(at: Long): SyncTile {
        val time = max(at, now)
        val tile = copy(now = time)
        val elapsed = (time - since).toDouble()
        return when {
            run == null ->
                if (unsettledSince == null || time - unsettledSince < LOGO_PATIENCE) tile
                else if (status.state == SyncStatus.State.Syncing) {
                    val waiting = tile.copy(shown = shown.copy(pending = status.pending))
                    if (still) waiting else waiting.starting(Kind.Quiet, time)
                } else tile.tell(status, time).copy(unsettledSince = null)
            !run.answered -> {
                val least = when (run.kind) { Kind.Tap -> LOGO_CHARGE; Kind.Quiet -> LOGO_PATIENCE; else -> 0.0 }
                if (elapsed < least || status.finished <= before || status.state == SyncStatus.State.Syncing) tile
                else tile.copy(run = run.copy(answer = elapsed, problem = !status.good), result = status,
                    // (the words come with the bang)
                    shown = if (status.good && run.kind != Kind.Quiet) status else shown).at(time)
            }
            elapsed < run.length && !(run.problem && !result.crossed && elapsed >= run.answer + LOGO_BRAKE) -> tile
            run.kind == Kind.Cross -> tile.copy(run = null).settle(time)
            // What is wrong is said once the logo stands crossed out
            else -> tile.copy(run = null, shown = result.copy(pending = shown.pending)).settle(time)
        }
    }

    /** Whether the next frame looks different. */
    val moving: Boolean get() = run != null && run.kind != Kind.Still
    /** While it stands: when to look again even if nothing comes. */
    val wakeAt: Long? get() = when {
        run == null -> if (still && status.state == SyncStatus.State.Syncing && unsettledSince?.let { now - it >= LOGO_PATIENCE } == true) null
            else unsettledSince?.plus(LOGO_PATIENCE.toLong())
        run.kind == Kind.Still && run.answered -> since + run.length.toLong() + 1
        else -> null
    }

    /** What to draw now. */
    val frame: LogoFrame get() = logoFrame(run ?: LogoRun(Kind.Rest, problem = shown.crossed), (now - since).toDouble())

    private fun starting(kind: Kind, at: Long) =
        copy(run = LogoRun(kind, was = shown.crossed), since = at, now = at, before = status.finished, unsettledSince = null)

    /** At rest: tells the status, unless it may be gone in a moment (a sync going on, a change just about to be sent). */
    private fun settle(at: Long): SyncTile =
        if (status.state == SyncStatus.State.Syncing || status.pending > shown.pending && status.finished == shown.finished)
            copy(unsettledSince = unsettledSince ?: at)
        else tell(status, at).copy(unsettledSince = null)

    private fun tell(status: SyncStatus, at: Long): SyncTile =
        if (still || status.crossed == shown.crossed) copy(shown = status)
        else copy(shown = status, run = LogoRun(Kind.Cross, was = shown.crossed, answer = 0.0, problem = status.crossed), since = at)
}

/** Everything went through; a sync that left refused changes behind isn't good. */
private val SyncStatus.good get() = state == SyncStatus.State.Ok && message.isEmpty()

/** Something the user should know: an error of the server, or changes it refused. */
val SyncStatus.failed: Boolean get() = state == SyncStatus.State.Error || message.isNotEmpty()

/** The logo is crossed out: the last sync didn't go well. */
private val SyncStatus.crossed: Boolean get() = failed || state == SyncStatus.State.Offline
