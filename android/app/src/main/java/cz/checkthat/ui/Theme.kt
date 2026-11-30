package cz.checkthat.ui

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode

/** Close to the canvas design, for tests and previews; on the phone the colours come from the wallpaper. */
val SampleColors: ColorScheme = darkColorScheme(
    primary = Color(0xFF4A5FD0), onPrimary = Color.White,
    secondaryContainer = Color(0xFF343A66), onSecondaryContainer = Color(0xFFDCE2FF),
    surface = Color(0xFF17151B), onSurface = Color(0xFFF4F2F7), onSurfaceVariant = Color(0xFFADA7B8),
    surfaceContainer = Color(0xFF1F1C24), surfaceContainerHigh = Color(0xFF221F28),
    surfaceContainerHighest = Color(0xFF2E2A35), outline = Color(0xFF8F889B), outlineVariant = Color(0xFF2E2A35),
    background = Color(0xFF17151B), error = Color(0xFFFFB4AB),
)

/** Always dark, colours from the wallpaper (Material You). */
@Composable
fun CheckThatTheme(colors: ColorScheme? = null, content: @Composable () -> Unit) {
    val scheme = colors ?: if (LocalInspectionMode.current) SampleColors else dynamicDarkColorScheme(LocalContext.current)
    MaterialTheme(colorScheme = scheme) {
        CompositionLocalProvider(LocalContentColor provides scheme.onSurface, content = content)
    }
}
