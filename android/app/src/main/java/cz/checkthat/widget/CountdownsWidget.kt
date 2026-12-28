package cz.checkthat.widget

import android.content.Context
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.state.GlanceStateDefinition
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import cz.checkthat.logic.T
import cz.checkthat.R
import cz.checkthat.logic.CountdownRow
import cz.checkthat.logic.countdownRows
import cz.checkthat.repo
import cz.checkthat.ui.MainActivity
import cz.checkthat.ui.systemColors
import java.time.LocalDate

/** Countdowns (docs/design/android/widgety.html): the nearest dates, days left in large print. */
class CountdownsWidget : CheckThatWidget(WidgetKind.Countdowns)

internal suspend fun GlanceAppWidget.provideCountdowns(context: Context) {
    val repo = context.repo
    val first = repo.countdowns()
    provideContent {
        val version by repo.version.collectAsState()
        var countdowns by remember { mutableStateOf(first) }
        LaunchedEffect(version) { countdowns = repo.countdowns() }
        val look = WidgetLook.from(currentState(), Widgets.sharedLook(context)).colors(systemColors(context))
        GlanceTheme { CountdownsContent(countdownRows(countdowns, LocalDate.now()), look, repo.isConfigured) }
    }
}

class CountdownsWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = CountdownsWidget()
}

@Composable
private fun CountdownsContent(rows: List<CountdownRow>, look: WidgetColors, configured: Boolean) {
    val context = LocalContext.current
    val open = actionStartActivity(Widgets.openApp(context) { putExtra(MainActivity.EXTRA_TAB, "countdowns") })
    Column(
        GlanceModifier.fillMaxSize().cornerRadius(24.dp).background(look.background)
            .padding(start = 14.dp, end = 14.dp, top = 8.dp, bottom = 8.dp)
    ) {
        when {
            !configured -> Box(GlanceModifier.fillMaxSize().clickable(open), contentAlignment = Alignment.Center) {
                Text(T.connectFirst, style = TextStyle(color = ColorProvider(look.muted), fontSize = 15.sp))
            }
            rows.isEmpty() -> Box(GlanceModifier.fillMaxSize().clickable(open), contentAlignment = Alignment.Center) {
                Text(T.noCountdowns, style = TextStyle(color = ColorProvider(look.muted), fontSize = 15.sp))
            }
            else -> LazyColumn(GlanceModifier.fillMaxSize()) {
                items(rows, itemId = { it.id.hashCode().toLong() }) { row -> CountdownLine(row, look, context) }
            }
        }
    }
}

@Composable
private fun CountdownLine(row: CountdownRow, look: WidgetColors, context: Context) {
    val theme = GlanceTheme.colors
    val open = Widgets.openApp(context) {
        setData(Uri.parse("checkthat://open/c/${row.id}")).putExtra(MainActivity.EXTRA_COUNTDOWN, row.id)
    }
    Row(GlanceModifier.fillMaxWidth().height(54.dp).cornerRadius(12.dp).clickable(actionStartActivity(open)), verticalAlignment = Alignment.CenterVertically) {
        Box(
            GlanceModifier.size(38.dp).cornerRadius(19.dp).background(if (row.birthday) theme.primaryContainer else theme.tertiaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Image(ImageProvider(if (row.birthday) R.drawable.ic_countdown else R.drawable.ic_party), contentDescription = null,
                GlanceModifier.size(21.dp), colorFilter = ColorFilter.tint(if (row.birthday) theme.onPrimaryContainer else theme.onTertiaryContainer))
        }
        Text(row.widgetName, GlanceModifier.defaultWeight().padding(start = 14.dp), maxLines = 1,
            style = TextStyle(color = ColorProvider(look.text), fontSize = 18.sp, fontWeight = FontWeight.Medium))
        Box(GlanceModifier.width(8.dp)) {}
        Text(if (row.days == 0L) T.todayLower else row.days.toString(), maxLines = 1,
            style = TextStyle(color = ColorProvider(look.accent),
                fontSize = if (row.days == 0L) 22.sp else 30.sp, fontWeight = FontWeight.Bold))
    }
}
