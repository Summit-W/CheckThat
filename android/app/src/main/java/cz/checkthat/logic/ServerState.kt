package cz.checkthat.logic

import cz.checkthat.data.ApiException
import cz.checkthat.data.Health
import cz.checkthat.data.NOT_TRUSTED
import cz.checkthat.data.SyncStatus
import java.time.Instant
import java.time.ZoneId

// What Settings say about the server and the copies of its data, in words.

/** A line of Settings: what it is about and below it how it is; [bad] needs the user's attention. */
data class StateLine(val title: String, val detail: String, val bad: Boolean = false)

/** The server as the last finished sync left it. Null [health] while it isn't known. */
fun serverLine(status: SyncStatus, health: Health?, now: Instant, zone: ZoneId): StateLine {
    fun waiting(text: String) = if (status.pending > 0) "$text ${T.pending(status.pending)}." else text
    val synced = status.lastSync?.let { "${T.synced} · ${ago(it, now, zone)}" }
    val copies = health?.let { copiesLine(it, now, zone) }
    return when {
        status.state == SyncStatus.State.Offline -> StateLine(T.offlineLong, waiting(T.serverHint), bad = true)
        status.state == SyncStatus.State.Error && status.code == 401 -> StateLine(T.tokenRejected, waiting(T.tokenRejectedHint), bad = true)
        status.state == SyncStatus.State.Error -> StateLine(T.serverError(status.message), waiting(synced.orEmpty()).trim(), bad = true)
        status.message.isNotEmpty() -> StateLine(T.connected, T.serverRejected(status.message), bad = true)
        synced == null -> StateLine(T.server, T.syncing)
        copies?.bad == true -> StateLine(T.connected, copies.detail, bad = true)
        else -> StateLine(T.connected, synced)
    }
}

/** The live copies on other disks; the folders are never named. */
fun copiesLine(health: Health, now: Instant, zone: ZoneId): StateLine {
    val failed = health.mirrors.count { !it.ok }
    if (health.mirrors.isEmpty()) return StateLine(T.copies, T.copiesNone)
    if (failed == 0) return StateLine(T.copies, T.copiesOk(health.mirrors.size))
    val last = health.mirrors.mapNotNull { m -> m.lastCopy?.let { runCatching { Instant.parse(it) }.getOrNull() } }.maxOrNull()
    return StateLine(T.copies, T.copiesFailed(failed, health.mirrors.size) + last?.let { " ${T.lastCopy(ago(it, now, zone))}" }.orEmpty(), bad = true)
}

/** Why connecting failed and what to check. */
fun connectProblem(problem: Throwable): String = when (val status = (problem as? ApiException)?.status) {
    0 -> if (problem.code == NOT_TRUSTED) T.notTrusted else "${T.offlineLong}. ${T.serverHint}"
    401 -> T.tokenRejected
    null -> T.failed(problem.message)
    else -> T.serverAnswered(status)
}
