package cz.checkthat.data

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import com.sun.net.httpserver.HttpsConfigurator
import com.sun.net.httpserver.HttpsServer
import cz.checkthat.logic.Draft
import cz.checkthat.logic.colorAt
import cz.checkthat.logic.stampAfter
import cz.checkthat.ui.BLUE
import cz.checkthat.ui.PINK
import cz.checkthat.ui.wallpaperOf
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
import java.net.HttpURLConnection
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.URL
import java.nio.file.Files
import java.security.KeyStore
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import javax.net.ssl.HttpsURLConnection
import javax.net.ssl.KeyManagerFactory
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManagerFactory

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
        // In CI a missing server fails the run: green there means the sync was tested
        if (System.getenv("CI") == "true") assertTrue("CI must set CHECKTHAT_SERVER_BIN", !bin.isNullOrEmpty())
        assumeTrue("needs CHECKTHAT_SERVER_BIN", !bin.isNullOrEmpty())
        // The items are typed in Czech ("zítra", "pozítří"), whatever language Robolectric runs in
        cz.checkthat.logic.Tx.forced = cz.checkthat.logic.Tx.of("cs")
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
        cz.checkthat.logic.Tx.forced = null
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
        val item = Draft().withText("Víkendová akce pozítří 8:00 – 16:00", now).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(item)
        assertEquals(1, repo.status.value.pending)
        assertTrue(repo.sync())
        assertEquals(0, repo.status.value.pending)
        val onServer = other().pull(0).items.single()
        assertEquals("Víkendová akce", onServer.title)
        assertEquals("2026-11-26T08:00:00+01:00", onServer.start)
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

    @Test fun quietSyncLeavesAlarmsAndWidgetsAlone() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        var outside = 0
        repo.onChange = { outside++ }
        val item = Draft().withText("Smazat", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(item)
        assertTrue(repo.sync())
        val afterSave = outside
        // Nothing new on the server: no new alarms, no widgets drawn again
        assertTrue(repo.sync())
        assertEquals(afterSave, outside)
        // Something new: they follow
        other().push(listOf(other().pull(0).items.single().copy(title = "Jinak",
            updatedAt = cz.checkthat.logic.stamp(Instant.now().plusSeconds(2)))))
        assertTrue(repo.sync())
        assertEquals(afterSave + 1, outside)
        // A deleted item leaves the local database once the server has it
        repo.delete(item.id)
        assertTrue(repo.sync())
        assertEquals(null, repo.item(item.id))
        assertTrue(repo.doneItems().isEmpty())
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

    @Test fun refusedEditOfAnItemTheServerHasBringsItsVersionBack() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val good = Draft().withText("Nákup", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(good)
        assertTrue(repo.sync())
        repo.save(good.copy(title = "Na Marsu", tz = "Mars/Base", updatedAt = stampAfter(good.updatedAt, Instant.now())))
        assertTrue(repo.sync())
        assertEquals("Na Marsu", repo.status.value.message)
        assertEquals("Nákup", repo.item(good.id)?.title)  // as the server has it, not the refused edit
    }

    @Test fun unsentChangesSurviveAChangeOfServer() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val waiting = Draft().withText("Neodesláno", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), Instant.now())
        repo.save(waiting)  // not synced yet
        // Another address (the same server here, reached another way)
        assertTrue(repo.connect("$url/", token).isSuccess)
        assertEquals("Neodesláno", repo.item(waiting.id)?.title)
        assertTrue(repo.sync())
        assertEquals(listOf("Neodesláno"), other().pull(0).items.map { it.title })
    }

    /** A reverse proxy with HTTPS in front of the server, under a path. */
    @Test fun overHttps() = runBlocking {
        val password = "changeit".toCharArray()
        val file = File(dir, "proxy.p12")
        val made = ProcessBuilder("${System.getProperty("java.home")}/bin/keytool", "-genkeypair", "-keyalg", "RSA", "-dname", "CN=localhost",
            "-ext", "san=dns:localhost,ip:127.0.0.1", "-validity", "2", "-storetype", "PKCS12", "-keystore", file.path, "-storepass", String(password))
            .redirectErrorStream(true).start()
        assertEquals(made.inputStream.bufferedReader().readText(), 0, made.waitFor())
        val store = KeyStore.getInstance("PKCS12").apply { file.inputStream().use { load(it, password) } }
        val keys = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm()).apply { init(store, password) }
        val trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm()).apply { init(store) }
        val tls = SSLContext.getInstance("TLS").apply { init(keys.keyManagers, trust.trustManagers, null) }
        val proxy = HttpsServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        proxy.httpsConfigurator = HttpsConfigurator(tls)
        proxy.createContext("/checkthat/") { call ->
            val there = URL(url + call.requestURI.toString().removePrefix("/checkthat")).openConnection() as HttpURLConnection
            there.requestMethod = call.requestMethod
            for (name in listOf("Authorization", "Content-Type")) call.requestHeaders.getFirst(name)?.let { there.setRequestProperty(name, it) }
            val body = call.requestBody.readBytes()
            if (body.isNotEmpty()) { there.doOutput = true; there.outputStream.use { it.write(body) } }
            val answer = (if (there.responseCode < 400) there.inputStream else there.errorStream)?.readBytes() ?: ByteArray(0)
            call.sendResponseHeaders(there.responseCode, answer.size.toLong())
            call.responseBody.use { it.write(answer) }
        }
        proxy.start()
        val before = HttpsURLConnection.getDefaultSSLSocketFactory()
        try {
            val address = "https://localhost:${proxy.address.port}/checkthat"
            // A certificate nobody vouches for
            assertEquals(NOT_TRUSTED, (repo.checkServer(address).exceptionOrNull() as ApiException).code)
            HttpsURLConnection.setDefaultSSLSocketFactory(tls.socketFactory)
            assertTrue(repo.checkServer(address).isSuccess)
            assertEquals(401, (repo.connect(address, "wrong").exceptionOrNull() as ApiException).status)
            repo.connect(address, token).getOrThrow()
            repo.save(Item(id = "https", title = "Přes HTTPS", createdAt = Instant.now().toString(), updatedAt = Instant.now().toString()))
            repo.sync()
            assertEquals("Přes HTTPS", other().pull(0).items.single { it.id == "https" }.title)
        } finally {
            HttpsURLConnection.setDefaultSSLSocketFactory(before)
            proxy.stop(0)
        }
    }

    @Test fun aNewAddressWithTheTokenKeptHere() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        assertTrue(repo.connect("http://localhost:$port", null).isSuccess)
        assertEquals("http://localhost:$port", repo.serverUrl)
        // Another address: what the last sync said no longer holds
        assertNull(repo.status.value.lastSync)
        // A wrong token changes nothing
        assertTrue(repo.connect(url, "wrong").isFailure)
        assertEquals("http://localhost:$port", repo.serverUrl)
        assertTrue(repo.health().getOrThrow().version.isNotEmpty())
        assertTrue(repo.checkServer(url).isSuccess)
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

    @Test fun serverRestoredFromABackup() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val now = Instant.now()
        val a = Draft().withText("A", LocalDateTime.now()).toItem(ZoneId.of("Europe/Prague"), now)
        repo.save(a)
        assertTrue(repo.sync())
        run("backup", "$dir/old.db")
        val b = a.copy(id = "b", title = "B")
        repo.save(b)
        assertTrue(repo.sync())
        // `checkthat restore` numbers the restored data above everything (the rev grows),
        // but gives it a new data_id: the app drops its copy, so B goes away here too
        run("restore", "$dir/old.db")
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

    private fun ics(name: String, title: String, day: java.time.LocalDate, rrule: String = "FREQ=WEEKLY;COUNT=3") = """
        BEGIN:VCALENDAR
        VERSION:2.0
        X-WR-CALNAME:$name
        BEGIN:VEVENT
        UID:$title@example.com
        DTSTART;TZID=Europe/Prague:${day.toString().replace("-", "")}T091500
        DTEND;TZID=Europe/Prague:${day.toString().replace("-", "")}T104500
        RRULE:$rrule
        SUMMARY:$title
        LOCATION:B005
        END:VEVENT
        END:VCALENDAR
    """.trimIndent().replace("\n", "\r\n")

    @Test fun backgroundCalendars() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        val day = java.time.LocalDate.now(ZoneId.of("Europe/Prague")).plusDays(1)
        // One added on the server (CLI) comes down with the sync, events and all
        File(dir, "rozvrh.ics").writeText(ics("Rozvrh", "Matematika", day))
        run("calendar", "add", "Rozvrh", "$dir/rozvrh.ics")
        assertTrue(repo.sync())
        assertEquals(listOf("Rozvrh"), repo.calendars().map { it.name })
        val math = repo.backgroundEntries()
        assertEquals(3, math.size)
        assertEquals(setOf("Matematika"), math.map { it.title }.toSet())
        assertEquals("B005", math.first().event.location)
        assertEquals("#2FA39A", math.first().let { e -> repo.calendars().single { it.id == e.calendarId }.color })

        // One uploaded from here: the server names it from the file and gives it the next colour
        val shifts = repo.addCalendarFile(null, null, "smeny.ics", ics("Směny", "Směna", day.plusDays(1), "FREQ=DAILY;COUNT=2").toByteArray())
            .getOrThrow()
        assertEquals("Směny" to "#E08A3C", shifts.name to shifts.color)
        assertEquals(5, repo.backgroundEntries().size)
        val one = repo.backgroundEntries().first { it.calendarId == shifts.id }
        assertEquals(one, repo.backgroundEntry(shifts.id, one.event.uid, one.event.occurrence))

        // Refused: not a calendar; a name already taken
        val bad = repo.addCalendarFile("Nic", null, "nic.ics", "hello".toByteArray()).exceptionOrNull() as ApiException
        assertEquals("not_ical", bad.code)
        val taken = repo.addCalendarFile("Rozvrh", null, "x.ics", ics("X", "X", day).toByteArray()).exceptionOrNull() as ApiException
        assertEquals("name_taken", taken.code)

        // A newer file replaces the events (and they come down once more)
        val newer = repo.uploadCalendarFile(shifts.id, ics("Směny", "Noční", day, "FREQ=DAILY;COUNT=4").toByteArray()).getOrThrow()
        assertTrue(newer.eventsRev > shifts.eventsRev)
        assertEquals(4, repo.backgroundEntries().count { it.title == "Noční" })

        // Hidden: kept, but its events are not shown; the server keeps the setting for the other devices
        repo.updateCalendar(shifts.id, CalendarFields(hidden = true)).getOrThrow()
        assertEquals(3, repo.backgroundEntries().size)
        assertTrue(other().pull(0).calendars.single { it.id == shifts.id }.hidden)

        // Deleted elsewhere: gone here after a sync
        run("calendar", "remove", "Rozvrh")
        assertTrue(repo.sync())
        assertEquals(listOf("Směny"), repo.calendars().map { it.name })
        assertTrue(repo.backgroundEntries().isEmpty())
        assertTrue(repo.deleteCalendars(listOf(shifts.id)).isEmpty())
        assertTrue(repo.calendars().isEmpty())
    }

    @Test fun coloursFollowTheWallpaperOnce() = runBlocking {
        var wallpaper = wallpaperOf(PINK)
        repo.wallpaper = { wallpaper }
        assertTrue(repo.connect(url, token).isSuccess)
        assertTrue(repo.sync())
        val day = java.time.LocalDate.now(ZoneId.of("Europe/Prague")).plusDays(1)
        val file = ics("X", "X", day).toByteArray()
        val auto = repo.addCalendarFile("Auto", ColorPick(wallpaper.colorAt(3), 3), "x.ics", file).getOrThrow()
        val fixed = repo.addCalendarFile("Fixed", ColorPick("#2FA39A"), "y.ics", file).getOrThrow()
        assertEquals(3 to null, auto.palette to fixed.palette)
        fun onServer(id: String) = other().pull(0).calendars.single { it.id == id }

        // Offline the new colour shows at once and waits; back online it goes up
        wallpaper = wallpaperOf(BLUE)
        stopServer()
        assertFalse(repo.sync())
        assertEquals(wallpaper.colorAt(3), repo.calendars().single { it.id == auto.id }.color)
        startServer()
        assertTrue(repo.sync())
        assertEquals(wallpaper.colorAt(3) to 3, onServer(auto.id).let { it.color to it.palette })
        assertEquals("#2FA39A", onServer(fixed.id).color)

        // Another phone paints it by its own wallpaper: this one takes it over and doesn't send its own again
        val theirs = wallpaperOf(120f).colorAt(3)
        other().updateCalendar(auto.id, CalendarFields(color = theirs, palette = 3))
        assertTrue(repo.sync())
        assertTrue(repo.sync())
        assertEquals(theirs, repo.calendars().single { it.id == auto.id }.color)
        assertEquals(theirs, onServer(auto.id).color)
        // Sent changes leave nothing to do for the next sync
        val rev = other().pull(0).rev
        repo.sync()
        assertEquals(rev, other().pull(0).rev)
    }

    @Test fun orderAndDeletingOfCalendars() = runBlocking {
        assertTrue(repo.connect(url, token).isSuccess)
        assertTrue(repo.sync())
        val file = ics("X", "X", java.time.LocalDate.now(ZoneId.of("Europe/Prague")).plusDays(1)).toByteArray()
        val (a, b, c) = listOf("A", "B", "C").map { repo.addCalendarFile(it, null, "x.ics", file).getOrThrow().id }
        suspend fun names() = repo.calendars().joinToString("") { it.name }
        assertEquals("ABC", names())
        repo.orderCalendars(listOf(c, a, b)).getOrThrow()
        assertEquals("CAB", names())
        assertEquals(listOf(1, 2, 3), other().pull(0).calendars.associate { it.name to it.position }.let { m -> listOf("C", "A", "B").map(m::get) })
        assertEquals(1, repo.backgroundEntries().first { it.calendarId == c }.position)

        // One is gone on the server already: not a failure
        other().deleteCalendar(a)
        assertEquals(emptyMap<String, Throwable>(), repo.deleteCalendars(listOf(a, b)))
        assertEquals("C", names())
        // Without the server they stay, each with its reason
        stopServer()
        assertEquals(setOf(c), repo.deleteCalendars(listOf(c)).keys)
        assertTrue(repo.orderCalendars(listOf(c)).isFailure)
        assertEquals("C", names())
    }
}
