package cz.checkthat.widget

import androidx.datastore.preferences.core.mutablePreferencesOf
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class WidgetLookTest {
    @Test fun ranges() {
        // A widget set up before 0.15.2 has no background range: it keeps the week it showed
        assertEquals(WidgetLook(range = WidgetRange.All), WidgetLook.from(mutablePreferencesOf(WidgetLook.RANGE to "All")))
        val hidden = WidgetLook.from(mutablePreferencesOf(WidgetLook.BACKGROUND_RANGE to WidgetLook.rangeName(null)))
        assertNull(hidden.backgroundRange)
        assertEquals(WidgetRange.All,
            WidgetLook.from(mutablePreferencesOf(WidgetLook.BACKGROUND_RANGE to WidgetLook.rangeName(WidgetRange.All))).backgroundRange)
        // An unknown value falls back to the default
        assertEquals(WidgetRange.Week, WidgetLook.from(mutablePreferencesOf(WidgetLook.BACKGROUND_RANGE to "Year")).backgroundRange)
    }
}
