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
}
