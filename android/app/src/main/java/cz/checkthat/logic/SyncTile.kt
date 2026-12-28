package cz.checkthat.logic

import cz.checkthat.data.SyncStatus
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.pow

// The round tile of the sync (docs/design/android/synchronizace.html, E): what it shows at which time. Pure:
// times in ms come from outside and every step returns a new tile, so it runs in JVM tests.

/** How the two arrows, the tick and the crossing line are drawn. */
data class SyncPose(
    /** Turn of the arrows, in degrees */
    val turn: Float = 0f,
    /** Length of each arrow in degrees; 180 closes them into a circle */
    val span: Float = ARROW,
    /** Size of the arrowheads, 0–1 */
    val head: Float = 1f,
    /** How much of the tick is drawn, 0–1 */
    val check: Float = 0f,
    /** How much of the line crossing the arrows out is drawn, 0–1 */
    val slash: Float = 0f,
) {
    companion object { const val ARROW = 125f }
}

/**
 * A tap turns the arrows for at least a second and until the server answers. Then they slow down to their place and
 * close around a tick, or get crossed out. A sync nobody asked for moves the tile only when it takes over a second.
 */
data class SyncTile(
    /** The newest status from the sync */
    private val status: SyncStatus,
    /** The status told by the tile and by the words beside it; it waits for the movement */
    val shown: SyncStatus = if (status.state == SyncStatus.State.Syncing) status.copy(state = SyncStatus.State.Idle) else status,
    val phase: Phase = Phase.Rest,
    private val since: Long = 0,
    private val now: Long = 0,
    /** Syncs that had ended when the turning began: one more is the answer */
    private val before: Int = 0,
    private val result: SyncStatus = status,
    private val turnFrom: Float = 0f,
    private val turnTo: Float = 0f,
    /** Since when something is going on that may be over before it's worth showing */
    private val unsettledSince: Long? = null,
    private val slashFrom: Float = if (shown.offline) 1f else 0f,
    private val slashSince: Long = -SLASH,
) {
    enum class Phase { Rest, Turn, Close, Hold, Open }

    /** Someone asked for a sync; ignored (the same tile returned) while the tile is moving. */
    fun tap(at: Long): SyncTile {
        if (phase != Phase.Rest) return this
        return tell(shown.copy(state = SyncStatus.State.Idle, message = ""), at).turning(at)
    }

    /** The sync has a new status. */
    fun on(status: SyncStatus, at: Long): SyncTile {
        val tile = at(at).copy(status = status)
        return if (tile.phase == Phase.Rest) tile.settle(at) else tile.copy(shown = tile.shown.copy(pending = status.pending)).at(at)
    }

    /** Without animations: only what is going on now. */
    fun still(status: SyncStatus) = SyncTile(status, shown = if (status.state == SyncStatus.State.Syncing) shown else status)

    /** Moves on to the time [at]. */
    fun at(at: Long): SyncTile {
        val time = max(at, now)
        val tile = copy(now = time)
        val elapsed = time - since
        return when (phase) {
            Phase.Rest ->
                if (unsettledSince == null || time - unsettledSince < PATIENCE) tile
                else if (status.state == SyncStatus.State.Syncing) tile.copy(shown = shown.copy(pending = status.pending)).turning(time)
                else tile.tell(status, time).copy(unsettledSince = null)
            Phase.Turn ->
                if (elapsed < TURN || status.finished <= before || status.state == SyncStatus.State.Syncing) tile
                else {
                    val turn = turned(elapsed)
                    tile.copy(phase = Phase.Close, since = time, result = status, turnFrom = turn, turnTo = ceil((turn + 110) / 180) * 180)
                }
            Phase.Close -> when {
                result.good -> if (elapsed < CLOSE) tile else tile.copy(phase = Phase.Hold, since = since + CLOSE, shown = result).at(time)
                // Said halfway, as the arrows arrive
                elapsed >= CLOSE / 2 && shown != result.copy(pending = shown.pending) ->
                    tile.tell(result.copy(pending = shown.pending), since + CLOSE / 2).at(time)
                elapsed < CLOSE -> tile
                else -> tile.copy(phase = Phase.Rest).settle(time)
            }
            Phase.Hold -> if (elapsed < HOLD) tile else tile.copy(phase = Phase.Open, since = since + HOLD).at(time)
            Phase.Open -> if (elapsed < OPEN) tile else tile.copy(phase = Phase.Rest).settle(time)
        }
    }

    /** Whether the next frame looks different. */
    val moving: Boolean get() = phase != Phase.Rest || now - slashSince < SLASH
    /** At rest: when to look again even if nothing comes. */
    val wakeAt: Long? get() = if (phase == Phase.Rest) unsettledSince?.plus(PATIENCE) else null

    val pose: SyncPose get() {
        val e = now - since
        val slash = slash()
        return when (phase) {
            Phase.Rest -> SyncPose(slash = slash)
            Phase.Turn -> SyncPose(turned(e), slash = slash)
            Phase.Close -> {
                val p = part(e / CLOSE.toFloat())
                // Goes on at the speed it has and stops in its place
                val turn = (2 * p.pow(3) - 3 * p * p + 1) * turnFrom + (p.pow(3) - 2 * p * p + p) * SPEED * CLOSE +
                    (-2 * p.pow(3) + 3 * p * p) * turnTo
                if (!result.good) SyncPose(turn, slash = slash)
                else SyncPose(turn, mix(SyncPose.ARROW, 180f, ease(part(p, .05f, .6f))), 1 - ease(part(p, 0f, .45f)), easeOut(part(p, .5f, 1f)), slash)
            }
            Phase.Hold -> SyncPose(0f, 180f, 0f, 1f, slash)
            Phase.Open -> {
                val p = part(e / OPEN.toFloat())
                SyncPose(180 * ease(p), mix(180f, SyncPose.ARROW, ease(part(p, .35f, .9f))), ease(part(p, .5f, 1f)), 1 - ease(part(p, 0f, .45f)), slash)
            }
        }
    }

    private fun turning(at: Long) = copy(phase = Phase.Turn, since = at, now = at, before = status.finished, unsettledSince = null)

    /** At rest: tells the status, unless it may be gone in a moment (a sync going on, a change just about to be sent). */
    private fun settle(at: Long): SyncTile =
        if (status.state == SyncStatus.State.Syncing || status.pending > shown.pending && status.finished == shown.finished)
            copy(unsettledSince = unsettledSince ?: at)
        else tell(status, at).copy(unsettledSince = null)

    private fun tell(status: SyncStatus, at: Long): SyncTile =
        if (status.offline == shown.offline) copy(shown = status)
        else copy(slashFrom = slash(), shown = status, slashSince = at)

    private fun slash(): Float {
        val e = (now - slashSince).toFloat()
        return if (shown.offline) mix(slashFrom, 1f, ease(e / SLASH)) else slashFrom * (1 - part(e / 260))
    }

    private companion object {
        const val PATIENCE = 1000L
        const val TURN = 1000L
        const val CLOSE = 560L
        const val HOLD = 560L
        const val OPEN = 520L
        const val SLASH = 280L
        /** Degrees per ms, after a short start */
        const val SPEED = .4f

        fun turned(e: Long) = SPEED * (e - 160 * (1 - exp(-e / 160f)))
        fun part(x: Float) = x.coerceIn(0f, 1f)
        fun part(p: Float, from: Float, to: Float) = part((p - from) / (to - from))
        fun mix(a: Float, b: Float, t: Float) = a + (b - a) * t
        fun ease(x: Float) = part(x).let { if (it < .5f) 4 * it * it * it else 1 - (-2 * it + 2).pow(3) / 2 }
        fun easeOut(x: Float) = 1 - (1 - part(x)).pow(3)
    }
}

private val SyncStatus.offline get() = state == SyncStatus.State.Offline
/** Everything went through; a sync that left refused changes behind isn't good. */
private val SyncStatus.good get() = state == SyncStatus.State.Ok && message.isEmpty()

/** Something the user should know: an error of the server, or changes it refused. */
val SyncStatus.failed: Boolean get() = state == SyncStatus.State.Error || message.isNotEmpty()
