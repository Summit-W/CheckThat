package cz.checkthat.logic

import cz.checkthat.data.ApiException
import cz.checkthat.data.Health
import cz.checkthat.data.NOT_TRUSTED
import cz.checkthat.data.SyncStatus
import cz.checkthat.data.SyncStatus.State
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

class ServerStateTest {
    private val now = Instant.parse("2026-11-24T10:00:00Z")
    private val zone = ZoneId.of("Europe/Prague")
    private val synced = SyncStatus(State.Ok, lastSync = now.minusSeconds(120))
    private val good = Health.Mirror(ok = true, lastCopy = "2026-11-24T09:59:00Z")
    private val broken = Health.Mirror(ok = false, lastCopy = "2026-11-24T05:00:00Z")

    @Before fun language() { Tx.forced = Tx.of("en") }
    @After fun reset() { Tx.forced = null }

    private fun line(status: SyncStatus, vararg mirrors: Health.Mirror) = serverLine(status, Health("ok", "1", mirrors.toList()), now, zone)

    @Test fun server() {
        assertEquals(StateLine(T.connected, "${T.synced} · ${T.minutesAgo(2)}"), line(synced, good))
        // A copy that fails is worth knowing about on the first page
        assertEquals(copiesLine(Health("ok", "1", listOf(good, broken)), now, zone).copy(title = T.connected), line(synced, good, broken))
        assertEquals(StateLine(T.offlineLong, "${T.serverHint} ${T.pending(3)}.", bad = true), line(synced.copy(state = State.Offline, pending = 3)))
        assertEquals(StateLine(T.tokenRejected, T.tokenRejectedHint, bad = true), line(synced.copy(state = State.Error, code = 401, message = "401 unauthorized")))
        assertEquals(T.serverError("500 broken"), line(synced.copy(state = State.Error, code = 500, message = "500 broken")).title)
        assertEquals(StateLine(T.connected, T.serverRejected("title too long"), bad = true), line(synced.copy(message = "title too long")))
        assertEquals(StateLine(T.server, T.syncing), line(SyncStatus()))
    }

    @Test fun copies() {
        fun copies(vararg mirrors: Health.Mirror) = copiesLine(Health("ok", "1", mirrors.toList()), now, zone)
        assertEquals(StateLine(T.copies, T.copiesNone), copies())
        assertEquals(StateLine(T.copies, T.copiesOk(2)), copies(good, good))
        assertEquals(StateLine(T.copies, "${T.copiesFailed(1, 2)} ${T.lastCopy(ago(Instant.parse("2026-11-24T09:59:00Z"), now, zone))}", bad = true), copies(good, broken))
        // Never copied yet
        assertEquals(StateLine(T.copies, T.copiesFailed(1, 1), bad = true), copies(Health.Mirror(ok = false)))
    }

    @Test fun whyConnectingFailed() {
        assertEquals("${T.offlineLong}. ${T.serverHint}", connectProblem(ApiException(0, "refused")))
        assertEquals(T.notTrusted, connectProblem(ApiException(0, "handshake", NOT_TRUSTED)))
        assertEquals(T.tokenRejected, connectProblem(ApiException(401, "unauthorized")))
        assertEquals(T.serverAnswered(502), connectProblem(ApiException(502, "bad gateway")))
    }
}
