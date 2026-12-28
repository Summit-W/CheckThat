package cz.checkthat.ui

import android.Manifest
import android.app.Application
import android.content.Context
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.activity.OnBackPressedDispatcher
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.test.core.app.ApplicationProvider
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import java.time.LocalDate

/** Moving between the tabs and the whole screens of the app, without a server. */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class AppRootTest {
    @get:Rule val compose = createComposeRule()

    private lateinit var back: OnBackPressedDispatcher

    @Before fun start() {
        Tx.forced = Tx.of("cs")
        val app = ApplicationProvider.getApplicationContext<Application>()
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        // Nobody listens there
        app.getSharedPreferences("checkthat", Context.MODE_PRIVATE).edit().putString("server", "http://127.0.0.1:1").putString("token", "x").commit()
        val repo = Repo(app)
        val today = LocalDate.now()
        runBlocking {
            for (i in 0 until 30) repo.save(Item(id = "i$i", title = "Úkol $i", start = today.plusDays(i.toLong()).toString(), allDay = true,
                createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-01T00:00:00Z"))
        }
        compose.setContent {
            CheckThatTheme(SampleColors) {
                back = LocalOnBackPressedDispatcherOwner.current!!.onBackPressedDispatcher
                AppRoot(repo, MutableStateFlow(null))
            }
        }
        waitFor("Úkol 0")
    }

    @After fun reset() { Tx.forced = null }

    private fun waitFor(text: String) = compose.waitUntil(5000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
    private fun tab(name: String) = compose.onNode(hasText(name).and(hasClickAction())).performClick()
    private fun openCalendars() {
        compose.onNodeWithContentDescription(T.moreOptions).performClick()
        compose.onNodeWithText(T.backgroundCalendars).performClick()
    }

    @Test fun tabsKeepTheirPlace() {
        compose.onNode(hasScrollToIndexAction()).performScrollToIndex(35)
        compose.waitForIdle()
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        tab(T.countdowns)
        waitFor(T.noCountdowns)
        tab(T.agenda)
        compose.waitForIdle()
        compose.waitUntil(5000) { compose.onAllNodesWithText("Úkol", substring = true).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        // Quickly there and back, in the middle of the transition
        compose.mainClock.autoAdvance = false
        for (name in listOf(T.calendar, T.countdowns, T.calendar, T.agenda, T.countdowns)) {
            tab(name)
            compose.mainClock.advanceTimeBy(50)
        }
        compose.mainClock.autoAdvance = true
        waitFor(T.noCountdowns)
        compose.onNodeWithText("Úkol", substring = true).assertDoesNotExist()
    }

    @Test fun backInTheMiddle() {
        compose.onNodeWithContentDescription(T.moreOptions).performClick()
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText(T.backgroundCalendars).performClick()
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(100)
        // Both screens are there: the transition is on its way
        compose.onNodeWithText(T.addCalendar).assertExists()
        compose.onNodeWithText("Úkol 0").assertExists()
        compose.runOnUiThread { back.onBackPressed() }
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(1000)
        compose.mainClock.autoAdvance = true
        waitFor("Úkol 0")
        compose.onNodeWithText(T.addCalendar).assertDoesNotExist()
        // And once more all the way
        openCalendars()
        waitFor(T.addCalendar)
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        compose.runOnUiThread { back.onBackPressed() }
        waitFor("Úkol 0")
        compose.onNodeWithText("Úkol 0").assertIsDisplayed()
    }

    @Test fun serverSettingsAndBack() {
        compose.onNodeWithContentDescription(T.moreOptions).performClick()
        compose.onNodeWithText(T.serverAndToken).performClick()
        waitFor(T.connect)
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        compose.runOnUiThread { back.onBackPressed() }
        waitFor("Úkol 0")
        compose.onNodeWithText(T.connect).assertDoesNotExist()
    }
}
