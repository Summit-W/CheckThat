package cz.checkthat.ui

import android.app.Application
import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.test.core.app.ApplicationProvider
import com.sun.net.httpserver.HttpServer
import cz.checkthat.data.Repo
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import kotlinx.coroutines.flow.MutableStateFlow
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.net.InetSocketAddress
import java.util.concurrent.CopyOnWriteArrayList

/** The first run from the introduction to the agenda, against a stand-in for the server. */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class SetupTest {
    @get:Rule val compose = createComposeRule()

    private lateinit var back: OnBackPressedDispatcher
    private lateinit var repo: Repo
    private lateinit var server: HttpServer
    /** path + authorization of every request */
    private val asked = CopyOnWriteArrayList<String>()
    private var health = """{"status":"ok","version":"1.2.3","mirrors":[]}"""

    @Before fun start() {
        Tx.forced = Tx.of("cs")
        server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/") { call ->
            val token = call.requestHeaders.getFirst("Authorization")
            asked += "${call.requestURI.path} $token"
            val (status, body) = when {
                call.requestURI.path.endsWith("/health") -> (if (health.isEmpty()) 502 else 200) to health
                token == "Bearer good" -> 200 to """{"rev":0,"items":[],"countdowns":[],"calendars":[]}"""
                else -> 401 to """{"error":"unauthorized"}"""
            }
            call.sendResponseHeaders(status, body.length.toLong())
            call.responseBody.use { it.write(body.toByteArray()) }
        }
        server.start()
        repo = Repo(ApplicationProvider.getApplicationContext())
        compose.setContent {
            CheckThatTheme(SampleColors) {
                back = LocalOnBackPressedDispatcherOwner.current!!.onBackPressedDispatcher
                AppRoot(repo, MutableStateFlow(null))
            }
        }
    }

    @After fun stop() {
        Tx.forced = null
        server.stop(0)
    }

    private fun waitFor(text: String) = compose.waitUntil(5000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().size == 1 }
    private fun tap(text: String) = compose.onNodeWithText(text).performClick()
    private fun type(text: String) = compose.onNode(hasSetTextAction()).run { performTextClearance(); performTextInput(text) }

    @Test fun fromTheIntroductionToTheAgenda() {
        tap(T.startSetup)
        waitFor(T.runText)
        tap(T.serverRunning)
        waitFor(T.addressText)
        type("127.0.0.1:${server.address.port}")
        // Only with the notice about security read
        compose.onNodeWithText(T.verifyConnection).assertIsNotEnabled()
        compose.onNodeWithText(T.acknowledge).performScrollTo().performClick()
        compose.onNodeWithText(T.verifyConnection).assertIsEnabled()
        // Something else runs there
        val right = health
        health = "<html>Router</html>"
        tap(T.verifyConnection)
        waitFor(T.notCheckThat)
        // A proxy whose server is down
        health = ""
        tap(T.verifyConnection)
        waitFor(T.serverAnswered(502))
        health = right
        tap(T.verifyConnection)
        waitFor(T.tokenText)
        // Back and forth without losing the address
        compose.runOnUiThread { back.onBackPressed() }
        waitFor(T.addressText)
        tap(T.verifyConnection)
        waitFor(T.tokenText)
        type("bad")
        tap(T.connect)
        waitFor(T.tokenRejected)
        assertFalse("nothing is kept until the token is right", repo.isConfigured)
        type("good")
        tap(T.connect)
        waitFor(T.phoneConnected)
        assertTrue(repo.isConfigured)
        tap(T.openAgenda)
        waitFor(T.countdowns)
        assertTrue("the address is checked without a token: $asked", asked.filter { it.startsWith("/api/v1/health") }.take(3).all { it.endsWith(" null") })
    }

    @Test fun serverAlreadyRunning() {
        tap(T.alreadyRunning)
        waitFor(T.addressText)
        compose.runOnUiThread { back.onBackPressed() }
        waitFor(T.runText)
        compose.runOnUiThread { back.onBackPressed() }
        waitFor(T.introText)
        assertEquals(emptyList<String>(), asked.toList())
    }
}
