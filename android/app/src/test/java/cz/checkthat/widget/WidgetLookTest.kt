package cz.checkthat.widget

import androidx.datastore.preferences.core.mutablePreferencesOf
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.Visibility
import org.junit.Assert.assertEquals
import org.junit.Test

class WidgetLookTest {
    @Test fun ranges() {
        // A widget set up before 0.15.2 has no background range: it keeps the week it showed
        assertEquals(Visibility(ShowRange.All, ShowRange.Week), visibilityFrom(mutablePreferencesOf(WidgetLook.RANGE to "All"), WidgetKind.Agenda))
        assertEquals(Visibility(ShowRange.Week, null), visibilityFrom(mutablePreferencesOf(WidgetLook.BACKGROUND_RANGE to ShowRange.nameOf(null)), WidgetKind.Agenda))
        assertEquals(Visibility(ShowRange.All, ShowRange.Month), visibilityFrom(mutablePreferencesOf(WidgetLook.BACKGROUND_RANGE to "Month"), WidgetKind.Week))
        // An unknown value falls back to the default
        assertEquals(Visibility(ShowRange.Week, ShowRange.Week), visibilityFrom(mutablePreferencesOf(WidgetLook.RANGE to "Off", WidgetLook.BACKGROUND_RANGE to "Year"), WidgetKind.Agenda))
    }
}
