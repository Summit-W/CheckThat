package cz.checkthat.data

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import cz.checkthat.logic.Draft
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.net.ServerSocket
import java.net.URL
import java.nio.file.Files
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * The app's sync against the real server: CHECKTHAT_SERVER_BIN=<built server> ./gradlew testDebugUnitTest
 * (CI builds it from server/). Skipped without it.
 */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35])
class RepoServerTest {
    private val bin = System.getenv("CHECKTHAT_SERVER_BIN")
    private lateinit var dir: File
    private lateinit var env: Map<String, String>
    private var server: Process? = null
    private var port = 0
    private val url get() = "http://127.0.0.1:$port"
    private lateinit var token: String
    private lateinit var repo: Repo

    @Before fun setUp() {
        assumeTrue("needs CHECKTHAT_SERVER_BIN", !bin.isNullOrEmpty())
        dir = Files.createTempDirectory("checkthat").toFile()
        port = ServerSocket(0).use { it.localPort }
        env = mapOf(
            "CHECKTHAT_DB" to "$dir/checkthat.db",
            "CHECKTHAT_ADDR" to "127.0.0.1:$port",
            "CHECKTHAT_MIRRORS_DIR" to "$dir/mirrors",
        )
        startServer()
        token = run("token", "create", "test").trim().lines().last()
        repo = Repo(ApplicationProvider.getApplicationContext())
    }

    @After fun tearDown() {
        server?.destroy()
        if (::dir.isInitialized) dir.deleteRecursively()
    }

    private fun run(vararg args: String): String {
        val process = ProcessBuilder(bin, *args).apply { environment().putAll(env) }.redirectErrorStream(true).start()
        return process.inputStream.bufferedReader().readText().also { process.waitFor() }
    }

    private fun startServer() {
        server = ProcessBuilder(bin, "serve").apply { environment().putAll(env) }
            .redirectErrorStream(true).redirectOutput(File("/dev/null")).start()
        repeat(100) {
            if (runCatching { URL("$url/api/v1/health").readText() }.isSuccess) return
            Thread.sleep(50)
        }
    }

    private fun stopServer() {
        server?.destroy()
        server?.waitFor()
    }

    private fun other() = Api(url, token) // another device

    @Test fun syncsBothWays() = runBlocking {
        assertEquals(401, (repo.connect(url, "wrong").exceptionOrNull() as ApiException).status)
        assertTrue(repo.connect(url, token).isSuccess)

        // Made here, sent up
        val now = LocalDateTime.of(2026, 11, 24, 10, 0)
        val item = Draft().withText("Víkendová akce so 8:00 – ne 16:00", now).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(item)
        assertEquals(1, repo.status.value.pending)
        assertTrue(repo.sync())
        assertEquals(0, repo.status.value.pending)
        val onServer = other().pull(0).items.single()
        assertEquals("Víkendová akce", onServer.title)
        assertEquals("2026-11-28T08:00:00+01:00", onServer.start)
        assertNotNull(repo.item(item.id)!!.rev)

        // Changed elsewhere, comes down
        val changedAt = Instant.parse(onServer.updatedAt).plusSeconds(1)
        other().push(listOf(onServer.copy(title = "Chata", updatedAt = cz.checkthat.logic.stamp(changedAt))))
        assertTrue(repo.sync())
        assertEquals("Chata", repo.item(item.id)!!.title)

        // Ticked off without a connection, sent once the server is back
        stopServer()
        while (Instant.now() < changedAt.plusSeconds(1)) Thread.sleep(100) // the newest write wins
        repo.setDone(item.id, true)
        assertFalse(repo.sync())
        assertEquals(SyncStatus.State.Offline, repo.status.value.state)
        assertEquals(1, repo.status.value.pending)
        assertTrue(repo.openItems().isEmpty())
        startServer()
        assertTrue(repo.sync())
        assertNotNull(other().pull(0).items.single().doneAt)
    }

    @Test fun refusedItemIsDropped() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val good = Draft().withText("Nákup", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        val bad = good.copy(id = "bad", title = "Na Marsu", tz = "Mars/Base")
        repo.save(good)
        repo.save(bad)
        assertTrue(repo.sync())
        assertEquals("Na Marsu", repo.status.value.message)
        assertNull(repo.item("bad"))
        assertEquals(listOf("Nákup"), other().pull(0).items.map { it.title })
    }

    @Test fun serverRestoredFromAnOlderCopy() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val now = Instant.now()
        val a = Draft().withText("A", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), now)
        repo.save(a)
        assertTrue(repo.sync())
        run("backup", "$dir/old.db")
        val b = a.copy(id = "b", title = "B")
        repo.save(b)
        repo.save(b.copy(id = "c", title = "C"))
        assertTrue(repo.sync())
        // The server's database replaced by an old copy with only A (not `checkthat restore`,
        // which numbers everything anew): its rev goes down and the app starts over
        stopServer()
        File(dir, "old.db").copyTo(File(dir, "checkthat.db"), overwrite = true)
        File(dir, "checkthat.db-wal").delete()
        File(dir, "checkthat.db-shm").delete()
        startServer()
        repo.save(a.copy(id = "d", title = "D")) // waiting while it happens
        assertTrue(repo.sync())
        assertEquals(listOf("A", "D"), repo.openItems().map { it.title }.sorted())
    }

    @Test fun countdownsRepeatsAndDeletes() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val stamp = cz.checkthat.logic.stamp(Instant.now())
        // A countdown from another device comes down; one made here goes up
        other().push(emptyList(), listOf(Countdown(id = "jana", name = "Jana", date = "2000-01-06", createdAt = stamp, updatedAt = stamp)))
        assertTrue(repo.sync())
        assertEquals(listOf("Jana"), repo.countdowns().map { it.name })
        repo.saveCountdown(Countdown(id = "petr", name = "Petr", date = "2005-12-28", yearKnown = true,
            reminders = cz.checkthat.logic.DEFAULT_COUNTDOWN_REMINDERS, createdAt = stamp, updatedAt = stamp))
        assertEquals(1, repo.status.value.pending)
        assertTrue(repo.sync())
        assertEquals(setOf("Jana", "Petr"), other().pull(0).countdowns.map { it.name }.toSet())
        repo.deleteCountdown("jana")
        assertTrue(repo.sync())
        assertNotNull(other().pull(0).countdowns.single { it.id == "jana" }.deletedAt)
        assertEquals(listOf("Petr"), repo.countdowns().map { it.name })

        // Ticking a repeating item moves it on; deleting it reaches the server
        val weekly = Draft().withText("Úklid zítra", LocalDateTime.now()).copy(rrule = "FREQ=WEEKLY")
            .toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(weekly)
        assertTrue(repo.sync())
        val before = repo.complete(weekly.id)!!
        assertTrue(repo.sync())
        val moved = other().pull(0).items.single()
        assertNull(moved.doneAt)
        assertEquals(java.time.LocalDate.parse(before.start!!).plusWeeks(1).toString(), moved.start)
        repo.restore(before)
        assertTrue(repo.sync())
        assertEquals(before.start, other().pull(0).items.single().start)
        repo.delete(weekly.id)
        assertTrue(repo.sync())
        assertNotNull(other().pull(0).items.single().deletedAt)
        assertTrue(repo.openItems().isEmpty())
    }
}
