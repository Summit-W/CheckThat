package cz.checkthat.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.Dp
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
import cz.checkthat.logic.Bar
import cz.checkthat.logic.More
import cz.checkthat.logic.fitWeek
import cz.checkthat.logic.notOver
import cz.checkthat.logic.weekBars
import cz.checkthat.logic.within
import cz.checkthat.ui.textOn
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
            val logo by WidgetLogo.shown(context).collectAsState()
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
            val visibility = visibilityFrom(prefs, WidgetKind.Week)
            val bars = weekBars(items, zone, monday, notOver(background, LocalDateTime.now(), zone).within(visibility.background, today, zone),
                lastDay = visibility.tasks.lastDay(today))
            GlanceTheme { WeekContent(week, bars, today, WidgetLook.from(prefs, Widgets.sharedLook(context)).colors(systemColors(context)), logo) }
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

private val WEEKDAY_HEIGHT = 16.dp
private val NUMBER_HEIGHT = 28.dp
private val SIDE = 8.dp

@Composable
internal fun WeekContent(week: List<LocalDate>, bars: List<Bar>, today: LocalDate, look: WidgetColors, logo: WidgetLogo = WidgetLogo.Rest) {
    val context = LocalContext.current
    val text = ColorProvider(look.text)
    val muted = ColorProvider(look.muted)
    val size = LocalSize.current
    val height = size.height.value
    // Room for the bars under the header (44), the weekday (16) and the day's number (28)
    // At most 7, as a Glance column shows at most ten children
    val rows = ((height - 16 - 44 - 16 - 28) / 21).toInt().coerceIn(1, 7)
    val month = week[3].month.value
    Column(
        GlanceModifier.fillMaxSize().cornerRadius(24.dp).background(look.background).padding(start = SIDE, end = SIDE, top = 4.dp, bottom = 12.dp)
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
                Image(ImageProvider(logo.icon), contentDescription = T.sync, GlanceModifier.size(24.dp), colorFilter = ColorFilter.tint(text))
            }
        }
        // Seven children only: a Glance row shows at most ten, so each day carries its own dividing line
        Box(GlanceModifier.fillMaxSize()) {
            Row(GlanceModifier.fillMaxSize()) {
                week.forEachIndexed { i, day ->
                    DayColumn(day, day == today, if (i == 0) T.weekNumber(day.get(WeekFields.ISO.weekOfWeekBasedYear())) else "",
                        look, context, GlanceModifier.defaultWeight())
                }
            }
            // The bars lie over the days and take no taps: those fall through to the day below
            val fit = fitWeek(bars, rows)
            val cell = (size.width - SIDE * 2) / 7
            Column(GlanceModifier.fillMaxWidth().padding(top = WEEKDAY_HEIGHT + NUMBER_HEIGHT)) {
                for (lane in 0 until rows) BarRow(fit.shown.filter { it.lane == lane }, if (lane == rows - 1) fit.more else emptyList(), cell, look)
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
private fun DayColumn(day: LocalDate, isToday: Boolean, weekLabel: String, look: WidgetColors, context: Context, modifier: GlanceModifier) {
    val open = Widgets.openApp(context) {
        setData(android.net.Uri.parse("checkthat://calendar/$day"))
            .putExtra(MainActivity.EXTRA_TAB, "calendar").putExtra(MainActivity.EXTRA_DAY, day.toString())
    }
    Row(modifier.fillMaxHeight()) {
    if (weekLabel.isEmpty()) Box(GlanceModifier.width(1.dp).fillMaxHeight().background(look.lines)) {}
    Column(GlanceModifier.defaultWeight().fillMaxHeight().padding(horizontal = 2.dp).clickable(actionStartActivity(open))) {
        Text(T.short(day), GlanceModifier.fillMaxWidth().height(WEEKDAY_HEIGHT),
            style = TextStyle(color = ColorProvider(look.muted), fontSize = 12.sp, textAlign = TextAlign.Center))
        Row(GlanceModifier.fillMaxWidth().height(NUMBER_HEIGHT), verticalAlignment = Alignment.CenterVertically) {
            if (isToday) Box(GlanceModifier.size(24.dp).cornerRadius(12.dp).background(GlanceTheme.colors.primary), contentAlignment = Alignment.Center) {
                Text(day.dayOfMonth.toString(), style = TextStyle(color = GlanceTheme.colors.onPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium))
            } else Text(day.dayOfMonth.toString(), GlanceModifier.padding(start = 4.dp), style = TextStyle(color = ColorProvider(look.text), fontSize = 14.sp))
            Spacer(GlanceModifier.defaultWeight())
            if (weekLabel.isNotEmpty()) Text(weekLabel, style = TextStyle(color = ColorProvider(look.muted), fontSize = 10.sp))
        }
    }
    }
}

/** One row of bars. Glance has no weights of different sizes, so the widths are counted; at most seven pieces. */
@Composable
private fun BarRow(bars: List<Bar>, more: List<More>, cell: Dp, look: WidgetColors) {
    Row(GlanceModifier.fillMaxWidth().height(21.dp)) {
        var day = 0
        while (day < 7) {
            val bar = bars.firstOrNull { it.from == day }
            val hidden = more.getOrNull(day)
            when {
                bar != null -> BarChip(bar, cell, look)
                hidden != null && hidden.count > 0 -> MoreChip(hidden, cell, look)
                else -> {
                    var next = day + 1
                    while (next < 7 && bars.none { it.from == next } && (more.getOrNull(next)?.count ?: 0) == 0) next++
                    Spacer(GlanceModifier.width(cell * (next - day)))
                    day = next
                    continue
                }
            }
            day = (bar?.to ?: day) + 1
        }
    }
}

/** An item or an event over its days, the title once at its start. */
@Composable
private fun BarChip(bar: Bar, cell: Dp, look: WidgetColors) {
    // Own items in the app's colour, events in their calendar's (darker against dark text)
    val event = bar.bg?.let { chipColor(it.color, look.darkText) }
    val fill = event?.let { ColorProvider(it) } ?: GlanceTheme.colors.primary
    val text = event?.let { ColorProvider(textOn(it)) } ?: GlanceTheme.colors.onPrimary
    // Straight to the edge where it goes on in the next week or came from the last one; cornerRadius rounds only all the corners
    val shape = when {
        bar.openLeft && bar.openRight -> GlanceModifier.background(fill)
        bar.openLeft -> GlanceModifier.background(ImageProvider(R.drawable.bar_end), colorFilter = ColorFilter.tint(fill))
        bar.openRight -> GlanceModifier.background(ImageProvider(R.drawable.bar_start), colorFilter = ColorFilter.tint(fill))
        else -> GlanceModifier.cornerRadius(4.dp).background(fill)
    }
    Box(GlanceModifier.width(cell * (bar.to - bar.from + 1)).padding(start = if (bar.openLeft) 0.dp else 2.dp, end = if (bar.openRight) 0.dp else 2.dp)) {
        Text(bar.title, GlanceModifier.fillMaxWidth().height(18.dp).then(shape).padding(horizontal = 4.dp),
            maxLines = 1, style = TextStyle(color = text, fontSize = 11.sp))
    }
}

/** '+3'; in the colour of the user's own items when some of them are hidden. */
@Composable
private fun MoreChip(more: More, cell: Dp, look: WidgetColors) {
    val own = if (more.own) GlanceModifier.cornerRadius(4.dp).background(GlanceTheme.colors.primary) else GlanceModifier
    Box(GlanceModifier.width(cell).padding(horizontal = 2.dp)) {
        Text("+${more.count}", GlanceModifier.fillMaxWidth().height(18.dp).then(own), maxLines = 1,
            style = TextStyle(color = if (more.own) GlanceTheme.colors.onPrimary else ColorProvider(look.muted), fontSize = 11.sp, textAlign = TextAlign.Center))
    }
}
