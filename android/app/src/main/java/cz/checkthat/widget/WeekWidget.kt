package cz.checkthat.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxHeight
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
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import cz.checkthat.R
import cz.checkthat.logic.T
import cz.checkthat.logic.DayEntry
import cz.checkthat.logic.daysWith
import cz.checkthat.logic.fitDay
import cz.checkthat.logic.notOver
import cz.checkthat.ui.OnBgColor
import androidx.compose.ui.graphics.Color
import java.time.LocalDateTime
import cz.checkthat.repo
import cz.checkthat.ui.MainActivity
import cz.checkthat.ui.systemColors
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.TemporalAdjusters
import java.time.temporal.WeekFields

/** The week (docs/design/android/widgety.html): seven days side by side, longer items across days. */
class WeekWidget : CheckThatWidget(WidgetKind.Week) {
    companion object {
        val WEEK_OFFSET = intPreferencesKey("week_offset")
    }
}

internal suspend fun GlanceAppWidget.provideWeek(context: Context) {
        val repo = context.repo
        val first = repo.openItems()
        val firstBackground = repo.backgroundEntries()
        provideContent {
            val version by repo.version.collectAsState()
            var items by remember { mutableStateOf(first) }
            var background by remember { mutableStateOf(firstBackground) }
            LaunchedEffect(version) {
                items = repo.openItems()
                background = repo.backgroundEntries()
            }
            val prefs = currentState<androidx.datastore.preferences.core.Preferences>()
            val today = LocalDate.now()
            val monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).plusWeeks((prefs[WeekWidget.WEEK_OFFSET] ?: 0).toLong())
            val week = (0L until 7L).map { monday.plusDays(it) }
            val zone = ZoneId.systemDefault()
            // Only what is still to come: past events and ticked items are left out
            val days = daysWith(items, zone, week.first(), week.last(), notOver(background, LocalDateTime.now(), zone))
            GlanceTheme { WeekContent(week, days, today, WidgetLook.from(prefs).colors(systemColors(context))) }
        }
}

class WeekWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = WeekWidget()
}

private val stepKey = ActionParameters.Key<Int>("step")

/** The previous or next week; 0 goes back to this one. */
class ShiftWeek : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val step = parameters[stepKey] ?: 0
        updateAppWidgetState(context, glanceId) { prefs ->
            prefs[WeekWidget.WEEK_OFFSET] = if (step == 0) 0 else ((prefs[WeekWidget.WEEK_OFFSET] ?: 0) + step).coerceIn(-520, 520)
        }
        WeekWidget().update(context, glanceId)
    }
}

/** A background calendar's colour in the Week widget: a little darker when the widget has dark text (light wallpaper). */
fun chipColor(argb: Long, darkText: Boolean): Color {
    val c = Color(argb)
    return if (!darkText) c else Color(c.red * 0.82f, c.green * 0.82f, c.blue * 0.82f)
}

/** The text in a day's column: the title, or 'do 16:00' on the last day of a longer timed item. */
fun chipText(entry: DayEntry): String =
    if (entry.part == DayEntry.Part.Last && !entry.allDay) T.until(entry.time.removePrefix("→ ")) else entry.title

@Composable
private fun WeekContent(week: List<LocalDate>, days: Map<LocalDate, List<DayEntry>>, today: LocalDate, look: WidgetColors) {
    val context = LocalContext.current
    val text = ColorProvider(look.text)
    val muted = ColorProvider(look.muted)
    val height = LocalSize.current.height.value
    // Room for the chips under the header (44), the weekday (16) and the day's number (28)
    // At most 7, as a Glance column shows at most ten children
    val chips = ((height - 16 - 44 - 16 - 28) / 21).toInt().coerceIn(1, 7)
    val month = week[3].month.value
    Column(
        GlanceModifier.fillMaxSize().cornerRadius(24.dp).background(look.background).padding(start = 8.dp, end = 8.dp, top = 4.dp, bottom = 12.dp)
    ) {
        Row(GlanceModifier.fillMaxWidth().height(44.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                // Back to this week (the days themselves open the app's calendar)
                GlanceModifier.size(44.dp).cornerRadius(22.dp).clickable(actionRunCallback<ShiftWeek>(actionParametersOf(stepKey to 0))),
                contentAlignment = Alignment.Center,
            ) {
                Image(ImageProvider(R.drawable.ic_calendar), contentDescription = T.thisWeek, GlanceModifier.size(24.dp),
                    colorFilter = ColorFilter.tint(text))
                Text(today.dayOfMonth.toString(), GlanceModifier.padding(top = 5.dp),
                    style = TextStyle(color = text, fontSize = 9.sp, fontWeight = FontWeight.Bold))
            }
            Spacer(GlanceModifier.defaultWeight())
            Arrow(R.drawable.ic_chevron_left, T.previousWeek, -1, muted)
            Text(T.months[month - 1], GlanceModifier.cornerRadius(12.dp).clickable(actionRunCallback<ShiftWeek>(actionParametersOf(stepKey to 0))),
                style = TextStyle(color = text, fontSize = 19.sp, fontWeight = FontWeight.Bold))
            Arrow(R.drawable.ic_chevron, T.nextWeek, 1, muted)
            Spacer(GlanceModifier.defaultWeight())
            Box(
                GlanceModifier.size(44.dp).cornerRadius(22.dp).clickable(actionStartActivity(Widgets.openApp(context) { putExtra(MainActivity.EXTRA_NEW, true) })),
                contentAlignment = Alignment.Center,
            ) {
                Image(ImageProvider(R.drawable.ic_add), contentDescription = T.addItem, GlanceModifier.size(23.dp), colorFilter = ColorFilter.tint(text))
            }
            Box(GlanceModifier.size(44.dp).cornerRadius(22.dp).clickable(actionRunCallback<SyncNow>()), contentAlignment = Alignment.Center) {
                Image(ImageProvider(R.drawable.ic_sync), contentDescription = T.sync, GlanceModifier.size(23.dp), colorFilter = ColorFilter.tint(text))
            }
        }
        // Seven children only: a Glance row shows at most ten, so each day carries its own dividing line
        Row(GlanceModifier.fillMaxSize()) {
            week.forEachIndexed { i, day ->
                DayColumn(day, days[day].orEmpty(), day == today, if (i == 0) T.weekNumber(day.get(WeekFields.ISO.weekOfWeekBasedYear())) else "",
                    chips, look, context, GlanceModifier.defaultWeight())
            }
        }
    }
}

@Composable
private fun Arrow(icon: Int, label: String, step: Int, color: ColorProvider) {
    Box(GlanceModifier.width(40.dp).height(44.dp).cornerRadius(20.dp).clickable(actionRunCallback<ShiftWeek>(actionParametersOf(stepKey to step))),
        contentAlignment = Alignment.Center) {
        Image(ImageProvider(icon), contentDescription = label, GlanceModifier.size(20.dp), colorFilter = ColorFilter.tint(color))
    }
}

@Composable
private fun DayColumn(day: LocalDate, entries: List<DayEntry>, isToday: Boolean, weekLabel: String, chips: Int, look: WidgetColors, context: Context, modifier: GlanceModifier) {
    val open = Widgets.openApp(context) {
        setData(android.net.Uri.parse("checkthat://calendar/$day"))
            .putExtra(MainActivity.EXTRA_TAB, "calendar").putExtra(MainActivity.EXTRA_DAY, day.toString())
    }
    Row(modifier.fillMaxHeight()) {
    if (weekLabel.isEmpty()) Box(GlanceModifier.width(1.dp).fillMaxHeight().background(look.lines)) {}
    Column(GlanceModifier.defaultWeight().fillMaxHeight().padding(horizontal = 2.dp).clickable(actionStartActivity(open))) {
        Text(T.short(day), GlanceModifier.fillMaxWidth(),
            style = TextStyle(color = ColorProvider(look.muted), fontSize = 12.sp, textAlign = TextAlign.Center))
        Row(GlanceModifier.fillMaxWidth().height(28.dp), verticalAlignment = Alignment.CenterVertically) {
            if (isToday) Box(GlanceModifier.size(24.dp).cornerRadius(12.dp).background(GlanceTheme.colors.primary), contentAlignment = Alignment.Center) {
                Text(day.dayOfMonth.toString(), style = TextStyle(color = GlanceTheme.colors.onPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium))
            } else Text(day.dayOfMonth.toString(), GlanceModifier.padding(start = 4.dp), style = TextStyle(color = ColorProvider(look.text), fontSize = 14.sp))
            Spacer(GlanceModifier.defaultWeight())
            if (weekLabel.isNotEmpty()) Text(weekLabel, style = TextStyle(color = ColorProvider(look.muted), fontSize = 10.sp))
        }
        val (shown, hidden) = fitDay(entries, chips)
        shown.forEach { entry ->
            Box(GlanceModifier.fillMaxWidth().padding(bottom = 3.dp)) {
                val bg = entry.bg
                // Own items in the app's colour, events filled with their calendar's (darker against dark text)
                val fill = if (bg != null) GlanceModifier.background(ColorProvider(chipColor(bg.color, look.darkText)))
                    else GlanceModifier.background(GlanceTheme.colors.primary)
                Text(chipText(entry),
                    GlanceModifier.fillMaxWidth().height(18.dp).cornerRadius(4.dp).then(fill).padding(horizontal = 4.dp),
                    maxLines = 1, style = TextStyle(color = if (bg != null) ColorProvider(OnBgColor) else GlanceTheme.colors.onPrimary, fontSize = 11.sp))
            }
        }
        if (hidden > 0) Text("+$hidden", style = TextStyle(color = ColorProvider(look.muted), fontSize = 11.sp))
    }
    }
}
