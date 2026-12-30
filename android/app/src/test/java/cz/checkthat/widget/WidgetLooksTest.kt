package cz.checkthat.widget

import cz.checkthat.App
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.datastore.preferences.core.MutablePreferences
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.work.Configuration
import androidx.work.WorkManager
import cz.checkthat.logic.T
import kotlinx.coroutines.runBlocking
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.Visibility
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** The app with WorkManager, which nothing starts in the tests */
class WidgetApp : App() {
    override fun onCreate() {
        if (!WorkManager.isInitialized()) WorkManager.initialize(this, Configuration.Builder().build())
        super.onCreate()
    }
}

/** One look for all widgets, or each its own, with widgets on the home screen. */
@RunWith(RobolectricTestRunner::class)
@Config(application = WidgetApp::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class WidgetLooksTest {
    @get:Rule val compose = createEmptyComposeRule()

    private val context = ApplicationProvider.getApplicationContext<Context>()
    private val dark = WidgetLook(opacity = 40, darkText = true)

    // Glance keeps the states for the whole run, so every test has widgets of its own numbers
    private fun place(id: Int, kind: WidgetKind) {
        shadowOf(AppWidgetManager.getInstance(context)).addBoundWidget(id, AppWidgetProviderInfo().apply { provider = ComponentName(context, kind.receiver) })
    }

    /** What a version with only the widgets' own looks left behind */
    private suspend fun stored(id: Int, set: (MutablePreferences) -> Unit) =
        updateAppWidgetState(context, GlanceAppWidgetManager(context).getGlanceIdBy(id)) { set(it) }

    private suspend fun stored(id: Int, look: WidgetLook) = stored(id) {
        it[WidgetLook.OPACITY] = look.opacity
        it[WidgetLook.DARK_TEXT] = look.darkText
    }

    @Test fun agreeing() {
        assertEquals(WidgetLooks(true, WidgetLook()), looksFrom(emptyList()))
        // How far ahead Agenda shows is not a part of the look
        assertEquals(WidgetLooks(true, dark), looksFrom(listOf(dark, dark)))
        assertEquals(WidgetLooks(false, WidgetLook()), looksFrom(listOf(dark, WidgetLook())))
    }

    @Test fun olderWidgetsWithTheSameLook() = runBlocking {
        place(1, WidgetKind.Agenda)
        place(2, WidgetKind.Week)
        stored(1, dark)
        stored(2, dark)
        place(3, WidgetKind.Countdowns)
        // The one being added starts with the look of the others
        assertEquals(WidgetLooks(true, dark), Widgets.looks(context, placing = 3))
        assertEquals(dark, Widgets.look(context, 3))
    }

    @Test fun olderWidgetsThatDiffer() = runBlocking {
        place(11, WidgetKind.Agenda)
        place(12, WidgetKind.Week)
        stored(11, dark)
        assertEquals(WidgetLooks(false, WidgetLook()), Widgets.looks(context))
        assertEquals(dark, Widgets.look(context, 11))
        assertEquals(WidgetLook(), Widgets.look(context, 12))
    }

    @Test fun olderWidgetWhoseSettingsOpenFirst() = runBlocking {
        place(51, WidgetKind.Agenda)
        place(52, WidgetKind.Week)
        stored(51, dark)
        stored(52, WidgetLook())
        assertEquals(WidgetLooks(false, WidgetLook()), Widgets.looks(context, placing = 51))
    }

    @Test fun aWidgetRemovedMeanwhile() = runBlocking {
        place(62, WidgetKind.Week)
        Widgets.setLook(context, 61, dark)
        assertEquals(WidgetLook(), Widgets.look(context, 61))
        Widgets.setLooks(context, WidgetLooks(true, dark))
        assertEquals(dark, Widgets.look(context, 62))
    }

    @Test fun sharedAndThenEachItsOwn() = runBlocking {
        place(21, WidgetKind.Agenda)
        place(22, WidgetKind.Week)
        Widgets.setLooks(context, WidgetLooks(true, dark))
        assertEquals(dark, Widgets.look(context, 21))
        assertEquals(dark, Widgets.look(context, 22))
        // They keep it when sharing ends
        Widgets.setLooks(context, WidgetLooks(false, dark))
        Widgets.setLook(context, 22, WidgetLook(opacity = 10))
        assertEquals(WidgetLooks(false, dark), Widgets.looks(context))
        assertEquals(40, Widgets.look(context, 21).opacity)
        assertEquals(10, Widgets.look(context, 22).opacity)
    }

    @Test fun rangesOfAgendas() = runBlocking {
        place(31, WidgetKind.Agenda)
        place(32, WidgetKind.Agenda)
        place(33, WidgetKind.Week)
        Widgets.setTasks(context, WidgetKind.Agenda, ShowRange.Short)
        Widgets.setBackground(context, WidgetKind.Agenda, null)
        assertEquals(List(2) { Visibility(ShowRange.Short, null) }, Widgets.visibilities(context, WidgetKind.Agenda))
        Widgets.setTasks(context, WidgetKind.Agenda, ShowRange.All, widgetId = 32)
        assertEquals(setOf(Visibility(ShowRange.Short, null), Visibility(ShowRange.All, null)), Widgets.visibilities(context, WidgetKind.Agenda).toSet())
        // Week has its own, everything until set
        assertEquals(listOf(Visibility(ShowRange.All, ShowRange.All)), Widgets.visibilities(context, WidgetKind.Week))
    }

    @Test fun settingsOfAWidget() {
        place(41, WidgetKind.Countdowns)
        place(42, WidgetKind.Week)
        fun looks() = runBlocking { listOf(41, 42).map { Widgets.look(context, it) } }
        ActivityScenario.launch<WidgetConfigActivity>(Intent(context, WidgetConfigActivity::class.java)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 41)).use {
            fun tap(text: String) {
                compose.waitUntil(5000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
                compose.onNodeWithText(text).performScrollTo().performClick()
            }
            // Shared: the change is saved at once, into every widget
            tap(T.darkText)
            compose.waitUntil(5000) { looks().all { it.darkText } }
            tap(T.sharedLook)
            compose.waitUntil(5000) { !runBlocking { Widgets.looks(context) }.shared }
            tap(T.darkText)
            compose.waitUntil(5000) { looks().map { it.darkText } == listOf(false, true) }
        }
    }
}
