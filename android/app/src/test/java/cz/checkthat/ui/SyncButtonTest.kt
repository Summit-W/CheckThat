package cz.checkthat.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.SyncStatus
import cz.checkthat.data.SyncStatus.State
import cz.checkthat.logic.T
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.Tx
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.time.LocalDate

/** The tile and the words beside it, with the clock moved by hand; its moments stay as images in build/outputs/roborazzi. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h200dp-night-xxhdpi")
class SyncButtonTest {
    @get:Rule val compose = createComposeRule()

    private val ok = SyncStatus(State.Ok, finished = 1)
    private var status by mutableStateOf(ok)
    private var syncs = 0

    @Before fun language() { Tx.forced = Tx.of("cs") }
    @After fun reset() { Tx.forced = null }

    private fun showAgenda() {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CheckThatTheme(SampleColors) {
                Box(Modifier.background(MaterialTheme.colorScheme.surface)) {
                    AgendaContent(LocalDate.of(2026, 12, 28), emptyList(), status, {}, {}, onSync = { syncs++ }, onSettings = {})
                }
            }
        }
        go(100)
    }

    private fun answer(new: SyncStatus) {
        status = new
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
    }

    private fun go(ms: Long) = compose.mainClock.advanceTimeBy(ms)
    private fun shot(name: String) = compose.onRoot().captureRoboImage("build/outputs/roborazzi/sync-$name.png")
    private fun tap() = compose.onNode(hasClickAction().and(androidx.compose.ui.test.hasContentDescription(T.settings).not())).performClick()

    @Test fun tapWithAnswer() {
        showAgenda()
        tap()
        go(50)
        tap()  // (already turning)
        answer(ok.copy(state = State.Syncing))
        go(50)
        answer(ok.copy(finished = 2))
        go(500)
        shot("1-toceni")
        assertEquals(1, syncs)
        go(700)
        shot("2-uzavreni")
        go(450)
        shot("3-fajfka")
        go(700)
        shot("4-navrat")
        go(600)
        shot("5-klid")
        tap()
        go(50)
        assertEquals(2, syncs)
    }

    @Test fun lostConnection() {
        showAgenda()
        tap()
        go(50)
        answer(SyncStatus(State.Offline, pending = 3, finished = 2))
        go(800)
        compose.onNodeWithText(T.longDate(LocalDate.of(2026, 12, 28)).capitalized()).assertIsDisplayed()
        go(750)
        shot("6-preskrtnuti")
        go(1000)
        shot("7-bez-spojeni")
        compose.onNodeWithText(T.offlineLong).assertIsDisplayed()
        compose.onNodeWithText(T.longDate(LocalDate.of(2026, 12, 28)).capitalized()).assertDoesNotExist()
        compose.onNodeWithContentDescription(T.offline, substring = true).assertExists()
        // Back by itself: the tile stays, only the line and the words go
        answer(ok.copy(finished = 3))
        go(1000)
        compose.onNodeWithText(T.offlineLong).assertDoesNotExist()
        shot("8-zpet")
    }

    @Test fun longError() {
        showAgenda()
        answer(SyncStatus(State.Error, message = "502 the proxy in front of the server has no idea what to do with this", finished = 2))
        go(1000)
        shot("9-dlouha-chyba")
        compose.onNodeWithText(T.serverError(status.message)).assertIsDisplayed()
    }

    @Test fun states() {
        compose.setContent {
            CheckThatTheme(SampleColors) {
                Column(Modifier.background(MaterialTheme.colorScheme.surface)) {
                    Row {
                        for (s in listOf(ok, ok.copy(pending = 3), ok.copy(state = State.Offline, pending = 12), ok.copy(state = State.Error, message = "500")))
                            Box(Modifier.padding(16.dp)) { SyncButton(rememberSyncTile(s), s) {} }
                    }
                }
            }
        }
        compose.waitForIdle()
        shot("stavy")
    }
}
