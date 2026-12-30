package cz.checkthat.ui

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.performTextInput
import cz.checkthat.logic.Draft
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextReplacement
import cz.checkthat.logic.Tx
import java.time.LocalDate
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35])
class NewItemTypingTest {
    @get:Rule val compose = createComposeRule()

    @Test fun typingIntoANewItem() {
        compose.setContent {
            var draft by remember { mutableStateOf(Draft()) }
            CheckThatTheme(SampleColors) {
                NewItemContent(draft, onDraft = { draft = it }, onCancel = {}, onSave = {}, autoFocus = true)
            }
        }
        compose.onAllNodes(hasSetTextAction())[0].performTextInput("g")
        compose.waitForIdle()
        compose.onAllNodes(hasSetTextAction())[0].performTextInput("ym zítra 9:00")
        compose.waitForIdle()
    }

    @Test fun theEndOfTheRepeat() {
        Tx.forced = Tx.of("cs")
        var draft by mutableStateOf(Draft(text = "Gym", day = LocalDate.of(2026, 11, 24)))
        compose.setContent {
            CheckThatTheme(SampleColors) { NewItemContent(draft, onDraft = { draft = it }, onCancel = {}, onSave = {}) }
        }
        compose.onAllNodesWithText("Konec opakování").assertCountEquals(0)
        compose.onNodeWithText("Opakování").performScrollTo().performClick()
        compose.onNodeWithText("Týdně").performClick()
        compose.onNodeWithText("Konec opakování").performScrollTo().performClick()
        compose.onNodeWithText("Počet opakování").performClick()
        compose.onNodeWithText("10").performTextReplacement("4")
        compose.onNodeWithText("OK").performClick()
        compose.waitForIdle()
        assertEquals("FREQ=WEEKLY;COUNT=4", draft.rrule)
        compose.onNodeWithText("ještě 4×").assertExists()
        // Another repeat keeps the end; 'never' takes it away
        compose.onNodeWithText("Opakování").performScrollTo().performClick()
        compose.onNodeWithText("Měsíčně").performClick()
        assertEquals("FREQ=MONTHLY;COUNT=4", draft.rrule)
        compose.onNodeWithText("Konec opakování").performScrollTo().performClick()
        compose.onNodeWithText("Nikdy").performClick()
        compose.waitForIdle()
        assertEquals("FREQ=MONTHLY", draft.rrule)
    }

    @After fun systemLanguage() { Tx.forced = null }
}
