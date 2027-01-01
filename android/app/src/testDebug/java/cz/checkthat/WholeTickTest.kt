package cz.checkthat

import android.app.Application
import android.content.Context
import android.os.VibrationEffect
import android.os.VibrationEffect.Composition
import android.os.VibratorManager
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.performClick
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import cz.checkthat.data.Item
import cz.checkthat.data.Repo
import cz.checkthat.ui.AppRoot
import cz.checkthat.ui.CheckThatTheme
import cz.checkthat.ui.SampleColors
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowSystemClock
import java.time.Duration
import java.time.LocalDate

/** The whole five seconds after a tick, as the phone shows and plays them: in the app with its database, and in the vibration screen. */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class WholeTickTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val app = ApplicationProvider.getApplicationContext<Application>()
    private val real = app.getSystemService(VibratorManager::class.java).defaultVibrator
    private val vibrator = shadowOf(real)
    private val boxes = SemanticsMatcher.keyIsDefined(SemanticsProperties.ToggleableState)

    @Before fun motor() {
        vibrator.setHasVibrator(true)
        vibrator.setSupportedPrimitives(listOf(Composition.PRIMITIVE_LOW_TICK, Composition.PRIMITIVE_TICK, Composition.PRIMITIVE_CLICK, Composition.PRIMITIVE_THUD))
    }

    /** Ticks the box number [i] off: it has to stay ticked and the phone to tick four times. */
    private fun ticksFor5s(i: Int) {
        compose.mainClock.autoAdvance = false
        compose.onAllNodes(boxes)[i].performClick()
        var seconds = 0
        for (at in 96..5184 step 96) {  // (whole frames)
            compose.mainClock.advanceTimeBy(96)
            ShadowSystemClock.advanceBy(Duration.ofMillis(96))
            Thread.sleep(10)  // (the database has its own threads)
            compose.waitForIdle()
            assertEquals("after $at ms", ToggleableState.On, compose.onAllNodes(boxes)[i].fetchSemanticsNode().config[SemanticsProperties.ToggleableState])
            // (the tick itself has two taps: the pen and the bang)
            if (vibrator.primitiveSegmentsInPrimitiveEffects?.size == 1) {
                seconds++
                // (only the last one is known, so another one takes its place until the next second)
                real.vibrate(VibrationEffect.startComposition().addPrimitive(Composition.PRIMITIVE_TICK).addPrimitive(Composition.PRIMITIVE_TICK).compose())
            }
        }
        assertEquals("seconds felt", 4, seconds)
    }

    @Test fun agenda() {
        app.getSharedPreferences("checkthat", Context.MODE_PRIVATE).edit().putString("server", "http://127.0.0.1:1").putString("token", "x").commit()
        val repo = Repo(app)
        runBlocking {
            for (title in listOf("Nákup", "Zubař")) repo.save(Item(id = title, title = title, start = LocalDate.now().toString(), allDay = true,
                createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-01T00:00:00Z"))
        }
        ActivityScenario.launch(ComponentActivity::class.java).onActivity { it.setContent { CheckThatTheme(SampleColors) { AppRoot(repo, MutableStateFlow(null)) } } }
        compose.waitUntil(5000) { compose.onAllNodesWithText("Zubař").fetchSemanticsNodes().isNotEmpty() }
        ticksFor5s(0)
    }

    @Test fun vibrationScreen() {
        ActivityScenario.launch(VibrationLab::class.java)
        ticksFor5s(0)
    }
}
