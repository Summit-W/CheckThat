package cz.checkthat.ui

import android.Manifest
import android.app.Application
import android.content.Context
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.activity.OnBackPressedDispatcher
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.test.core.app.ApplicationProvider
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.logic.T
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.Tx
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeLeft
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth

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
    private fun waitForPage() = compose.waitUntil(5000) { compose.onAllNodesWithContentDescription(T.settings).fetchSemanticsNodes().isNotEmpty() }
    private fun tab(name: String) = compose.onNode(hasText(name).and(hasClickAction())).performClick()
    /** The list of the page (the pages themselves scroll sideways) */
    private fun list() = compose.onNode(hasScrollToIndexAction() and SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange))
    private fun openCalendars() = compose.onNodeWithContentDescription(T.backgroundCalendars).performClick()

    @Test fun tabsKeepTheirPlace() {
        list().performScrollToIndex(35)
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

    /** The page follows the finger and one header stands over both; past the middle it is the other page's. */
    @Test fun swipingBetweenThePages() {
        compose.mainClock.advanceTimeBy(1000)  // (the pages beside are ready)
        compose.waitForIdle()
        val settings = compose.onNodeWithContentDescription(T.settings).getUnclippedBoundsInRoot()
        waitFor(T.offlineLong)
        val root = compose.onRoot()
        root.performTouchInput { down(Offset(width * .9f, height * .5f)) }
        fun to(x: Float, name: String) {
            root.performTouchInput { moveTo(Offset(width * x, height * .5f)); advanceEventTime(200) }
            compose.waitForIdle()
            root.captureRoboImage("build/outputs/roborazzi/prejeti-$name.png")
        }
        to(.8f, "0")
        to(.6f, "1-odjezd")
        compose.onNodeWithText(T.offlineLong).assertExists()
        compose.onNodeWithContentDescription(T.backgroundCalendars).assertDoesNotExist()
        to(.2f, "2-prijezd")
        compose.onNodeWithText(T.offlineLong).assertDoesNotExist()
        compose.onAllNodesWithText(T.allDay.lowercase()).assertCountEquals(0)
        compose.onNodeWithContentDescription(T.backgroundCalendars).assertExists()
        assertEquals(settings, compose.onNodeWithContentDescription(T.settings).getUnclippedBoundsInRoot())
        root.performTouchInput { up() }
        compose.waitForIdle()
        root.captureRoboImage("build/outputs/roborazzi/prejeti-3-kalendar.png")
        // On to Countdowns, where the tile goes away
        root.performTouchInput { down(Offset(width * .9f, height * .5f)); moveTo(Offset(width * .8f, height * .5f)) }
        to(.55f, "4-bez-dlazdice")
        to(.1f, "5-odpocty")
        root.performTouchInput { up() }
        waitFor(T.noCountdowns)
        compose.onNodeWithContentDescription(T.backgroundCalendars).assertDoesNotExist()
        compose.onNodeWithContentDescription(T.newCountdown).assertExists()
    }

    /** Over an open day the finger does not leave the calendar; Back closes only what is on the screen. */
    @Test fun openDayStaysPut() {
        tab(T.calendar)
        compose.waitForIdle()
        compose.onAllNodesWithText("15").onFirst().performClick()
        compose.waitForIdle()
        compose.onRoot().performTouchInput { swipeLeft() }
        compose.waitForIdle()
        compose.onNodeWithContentDescription(T.close).assertExists()
        compose.onNodeWithContentDescription(T.backgroundCalendars).assertExists()
        tab(T.agenda)
        waitFor("Úkol 0")
        assertFalse(back.hasEnabledCallbacks())
        tab(T.calendar)
        compose.waitForIdle()
        compose.onNodeWithContentDescription(T.close).assertExists()
        compose.runOnUiThread { back.onBackPressed() }
        compose.waitForIdle()
        compose.onNodeWithContentDescription(T.close).assertDoesNotExist()
    }

    @Test fun openTabGoesBackToTheStart() {
        list().performScrollToIndex(35)
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        tab(T.agenda)
        waitFor("Úkol 0")
        compose.onNodeWithText("Úkol 0").assertIsDisplayed()
        // The calendar: from far away back to this week, and the day's panel closes
        val today = LocalDate.now()
        val month = T.months[YearMonth.from(today.with(DayOfWeek.MONDAY).plusDays(3)).monthValue - 1].capitalized()
        tab(T.calendar)
        waitFor(month)
        val days = list()
        days.performScrollToIndex(5)
        compose.onAllNodesWithText("15").onFirst().performClick()
        compose.waitForIdle()
        compose.onNodeWithText(T.backgroundCalendars).assertDoesNotExist()
        compose.onNodeWithContentDescription(T.close).assertExists()
        tab(T.calendar)
        waitFor(month)
        compose.waitForIdle()
        compose.onNodeWithContentDescription(T.close).assertDoesNotExist()
        compose.onNode(hasText(T.calendar).and(hasClickAction())).assert(SemanticsMatcher("says what the tap does") {
            it.config[SemanticsActions.OnClick].label == T.goToThisWeek
        })
    }

    @Test fun backInTheMiddle() {
        tab(T.calendar)
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        openCalendars()
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(100)
        // Both screens are there: the transition is on its way
        compose.onNodeWithText(T.addCalendar).assertExists()
        compose.onNodeWithContentDescription(T.settings).assertExists()
        compose.runOnUiThread { back.onBackPressed() }
        Snapshot.sendApplyNotifications()
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(1000)
        compose.mainClock.autoAdvance = true
        waitForPage()
        compose.onNodeWithText(T.addCalendar).assertDoesNotExist()
        // And once more all the way
        openCalendars()
        waitFor(T.addCalendar)
        compose.onNodeWithContentDescription(T.settings).assertDoesNotExist()
        compose.runOnUiThread { back.onBackPressed() }
        waitForPage()
        compose.onNodeWithContentDescription(T.settings).assertIsDisplayed()
    }

    @Test fun settingsServerAndBack() {
        compose.onNodeWithContentDescription(T.settings).performClick()
        waitFor(T.sourceCode)
        compose.onNodeWithText("Úkol 0").assertDoesNotExist()
        // Nobody answers at the address
        waitFor(T.offlineLong)
        compose.onNodeWithText(T.offlineLong).performClick()
        waitFor(T.saveAndVerify)
        // The token isn't shown, only replaced
        compose.onNodeWithText(T.tokenSaved).assertExists()
        compose.onNodeWithText(T.saveAndVerify).performScrollTo().performClick()
        waitFor("${T.offlineLong}. ${T.serverHint}")
        compose.onNodeWithText(T.change).performScrollTo().performClick()
        waitFor(T.tokenPlaceholder)
        compose.onNodeWithText(T.saveAndVerify).assertIsNotEnabled()
        compose.runOnUiThread { back.onBackPressed() }
        waitFor(T.sourceCode)
        compose.runOnUiThread { back.onBackPressed() }
        waitFor("Úkol 0")
        compose.onNodeWithText(T.sourceCode).assertDoesNotExist()
    }
}
