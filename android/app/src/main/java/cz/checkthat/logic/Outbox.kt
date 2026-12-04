package cz.checkthat.logic

import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import java.time.Instant
import java.time.temporal.ChronoUnit
import java.util.UUID

// The local copy and its outbox, the same rules as the desktop widget
// (desktop/plasmoid/contents/code/logic.js): a change made here shows at once and
// waits in the outbox until the server has it; the newest write of an item wins.

/** The timestamps the server expects: 2026-11-24T13:00:00Z */
fun stamp(now: Instant): String = now.truncatedTo(ChronoUnit.SECONDS).toString()

fun newId(): String = UUID.randomUUID().toString()

fun doneVersion(item: Item, done: Boolean, now: Instant): Item {
    val at = stampAfter(item.updatedAt, now)
    return item.copy(doneAt = if (done) at else null, updatedAt = at, rev = null)
}

/** What travels to the server: the item without the server's own counter. */
fun forServer(item: Item): Item = item.copy(rev = null)

/** A change made here: replaces any older waiting version of the same item. */
fun addToOutbox(outbox: List<Item>, item: Item): List<Item> =
    outbox.filter { it.id != item.id } + forServer(item)

/** Drops what the server took, unless it changed here again meanwhile. */
fun afterSent(outbox: List<Item>, sent: List<Item>): List<Item> =
    outbox.filter { waiting -> sent.none { it.id == waiting.id && it.updatedAt == waiting.updatedAt } }

/**
 * Which of the server's changes replace the local copy: all of them except items
 * changed here and not sent yet, which stay as they are here.
 */
fun incoming(changes: List<Item>, outbox: List<Item>): List<Item> {
    val waiting = outbox.map { it.id }.toSet()
    return changes.filter { it.id !in waiting }
}

/**
 * The server holds other data than this copy came from: restored from a backup (a new
 * data_id) or started again from an older database (the rev went back). Then the copy is
 * dropped and everything comes down again from 0. Same rule as mustRestart in logic.js.
 */
fun mustRestart(localDataId: String?, since: Long, serverRev: Long, serverDataId: String?): Boolean {
    // Downloading everything already: nothing to drop
    if (since == 0L) return false
    if (!serverDataId.isNullOrEmpty() && !localDataId.isNullOrEmpty() && serverDataId != localDataId) return true
    return serverRev < since
}

// The same for countdowns.

fun forServer(countdown: Countdown): Countdown = countdown.copy(rev = null)

fun addToOutbox(outbox: List<Countdown>, countdown: Countdown): List<Countdown> =
    outbox.filter { it.id != countdown.id } + forServer(countdown)

@JvmName("afterSentCountdowns")
fun afterSent(outbox: List<Countdown>, sent: List<Countdown>): List<Countdown> =
    outbox.filter { waiting -> sent.none { it.id == waiting.id && it.updatedAt == waiting.updatedAt } }

@JvmName("incomingCountdowns")
fun incoming(changes: List<Countdown>, outbox: List<Countdown>): List<Countdown> {
    val waiting = outbox.map { it.id }.toSet()
    return changes.filter { it.id !in waiting }
}
