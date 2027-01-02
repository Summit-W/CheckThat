package cz.checkthat.widget

import android.content.Context
import android.net.ConnectivityManager
import android.content.Intent
import android.content.res.ColorStateList
import android.widget.RemoteViews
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
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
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
import androidx.glance.text.TextDecoration
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import kotlinx.coroutines.delay
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.T
import cz.checkthat.logic.tickOf
import cz.checkthat.logic.withTicks
import java.time.Instant
import androidx.glance.unit.ColorProvider
import cz.checkthat.R
import cz.checkthat.data.Item
import cz.checkthat.logic.Row as AgendaRow
import cz.checkthat.logic.Section
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.agenda
import cz.checkthat.repo
import cz.checkthat.sync.SyncWorker
import cz.checkthat.ui.MainActivity
import cz.checkthat.ui.systemColors
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class AgendaWidget : CheckThatWidget(WidgetKind.Agenda)

/** The Agenda widget's content (docs/design/android/widgety.html). */
internal suspend fun GlanceAppWidget.provideAgenda(context: Context) {
        val repo = context.repo
        val first = repo.openItems()
        val firstBackground = repo.backgroundEntries()
        val configured = repo.isConfigured
        provideContent {
            val version by repo.version.collectAsState()
            val logo by WidgetLogo.shown(context).collectAsState()
            var items by remember { mutableStateOf(first) }
            var background by remember { mutableStateOf(firstBackground) }
            LaunchedEffect(version) {
                items = repo.openItems()
                background = repo.backgroundEntries()
            }
            val look = WidgetLook.from(currentState(), Widgets.sharedLook(context))
            val visibility = visibilityFrom(currentState(), WidgetKind.Agenda)
            val now = LocalDateTime.now()
            val shown = withTicks(items, WidgetTicks.current(context))
            // Past events are left out by agenda(); ticked items go once their tick can no longer be taken back
            val today = now.toLocalDate()
            val sections = agenda(shown, now, ZoneId.systemDefault(), visibility.tasks.lastDay(today),
                if (visibility.background == null) emptyList() else background, visibility.background?.lastDay(today))
            AgendaContent(sections, look.colors(systemColors(context)), configured, logo)
        }
}

class AgendaWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = AgendaWidget()
}

private val rowKey = ActionParameters.Key<String>("row")
private val itemKey = ActionParameters.Key<String>("item")
private val dayKey = ActionParameters.Key<String>("day")

/** Ticks a row off, or takes back a tick made a moment ago. */
class ToggleDone : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val rowId = parameters[rowKey] ?: return
        val repo = context.repo
        val undone = WidgetTicks.remove(context, rowId)
        if (undone != null) {
            repo.restore(undone.previous)
        } else {
            val itemId = parameters[itemKey] ?: return
            val day = parameters[dayKey]?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
            val previous = repo.item(itemId)?.takeIf { it.isOpen } ?: return
            val row = AgendaRow(rowId, previous.title, "", "", false, false, itemId, day)
            WidgetTicks.add(context, tickOf(row, previous, ZoneId.systemDefault(), Instant.now(), 0))
            repo.complete(itemId, day)
        }
        SyncWorker.now(context)
    }
}

/** The logo in a widget. Without a network the sync waits for one: the logo says so at once. */
class SyncNow : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val offline = context.getSystemService(ConnectivityManager::class.java).activeNetwork == null
        if (context.repo.isConfigured) {
            WidgetLogo.show(context, WidgetLogo.Turning)
            if (offline) {
                delay(2500)
                WidgetLogo.stop(context)
            }
        }
        SyncWorker.now(context, tapped = true)
    }
}

private fun openApp(context: Context, newItem: Boolean) =
    Widgets.openApp(context) { putExtra(MainActivity.EXTRA_NEW, newItem) }

private fun openEvent(context: Context, bg: BgEntry) =
    Widgets.openApp(context) {
        setData(android.net.Uri.parse("checkthat://open/e/${android.net.Uri.encode(bg.id)}"))
            .putExtra(MainActivity.EXTRA_EVENT_CALENDAR, bg.calendarId)
            .putExtra(MainActivity.EXTRA_EVENT_UID, bg.event.uid)
            .putExtra(MainActivity.EXTRA_EVENT_OCCURRENCE, bg.event.occurrence)
    }

private fun openItem(context: Context, id: String) =
    Widgets.openApp(context) { setData(android.net.Uri.parse("checkthat://open/i/$id")).putExtra(MainActivity.EXTRA_ITEM, id) }

@Composable
internal fun AgendaContent(sections: List<Section>, look: WidgetColors, configured: Boolean, logo: WidgetLogo) {
    val context = androidx.glance.LocalContext.current
    val text = ColorProvider(look.text)
    val muted = ColorProvider(look.muted)
    Column(
        GlanceModifier.fillMaxSize().cornerRadius(24.dp).background(look.background)
            .padding(start = 4.dp, end = 4.dp, top = 2.dp, bottom = 10.dp)
    ) {
        Row(GlanceModifier.fillMaxWidth().height(48.dp).padding(start = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(
                "Agenda",
                GlanceModifier.defaultWeight().clickable(actionStartActivity(openApp(context, false))),
                style = TextStyle(color = text, fontSize = 22.sp, fontWeight = FontWeight.Bold),
            )
            IconButton(R.drawable.ic_add, T.addItem, text, actionStartActivity(openApp(context, true)))
            val moving = logo.moving
            if (moving == null) IconButton(logo.icon, T.sync, text, actionRunCallback<SyncNow>())
            else Box(GlanceModifier.size(48.dp)) {
                AndroidRemoteViews(RemoteViews(context.packageName, moving).apply {
                    setColorStateList(R.id.widget_logo, "setIndeterminateTintList", ColorStateList.valueOf(look.text.toArgb()))
                    setContentDescription(R.id.widget_logo, T.sync)
                })
            }
        }
        when {
            !configured -> Hint(T.connectFirst, muted)
            sections.isEmpty() -> Hint(T.nothingPlanned, muted)
            else -> LazyColumn(GlanceModifier.defaultWeight()) {
                sections.forEach { section ->
                    item { Text(section.label, GlanceModifier.padding(start = 10.dp, top = 6.dp), style = TextStyle(color = muted, fontSize = 13.sp)) }
                    items(section.rows, itemId = { it.id.hashCode().toLong() }) { row -> ItemRow(row, look, context) }
                }
            }
        }
    }
}

@Composable
private fun IconButton(icon: Int, label: String, color: ColorProvider, action: androidx.glance.action.Action) {
    Box(GlanceModifier.size(48.dp).cornerRadius(24.dp).clickable(action), contentAlignment = Alignment.Center) {
        Image(ImageProvider(icon), contentDescription = label, GlanceModifier.size(24.dp), colorFilter = ColorFilter.tint(color))
    }
}

@Composable
private fun Hint(text: String, color: ColorProvider) {
    Box(GlanceModifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Text(text, style = TextStyle(color = color, fontSize = 15.sp))
    }
}

/** A background event: a stripe in its calendar's colour in place of the box, a tap opens its detail. */
@Composable
private fun EventRow(row: AgendaRow, bg: BgEntry, look: WidgetColors, context: Context) {
    Row(GlanceModifier.fillMaxWidth().height(44.dp).cornerRadius(12.dp).clickable(actionStartActivity(openEvent(context, bg))),
        verticalAlignment = Alignment.CenterVertically) {
        Box(GlanceModifier.width(40.dp).height(44.dp), contentAlignment = Alignment.Center) {
            Box(GlanceModifier.width(4.dp).height(20.dp).cornerRadius(2.dp).background(Color(bg.color))) {}
        }
        Text(row.title, GlanceModifier.defaultWeight(), maxLines = 1,
            style = TextStyle(color = ColorProvider(look.text.copy(alpha = 0.85f)), fontSize = 17.sp))
        Text(row.time, GlanceModifier.padding(start = 10.dp, end = 10.dp), maxLines = 1,
            style = TextStyle(color = ColorProvider(look.muted), fontSize = 15.sp))
    }
}

@Composable
private fun ItemRow(row: AgendaRow, look: WidgetColors, context: Context) {
    if (row.bg != null) return EventRow(row, row.bg, look, context)
    val color = ColorProvider(if (row.done) look.muted else look.text)
    val toggle = actionRunCallback<ToggleDone>(actionParametersOf(
        rowKey to row.id, itemKey to row.itemId, dayKey to (row.day?.toString() ?: ""),
    ))
    Row(GlanceModifier.fillMaxWidth().height(44.dp), verticalAlignment = Alignment.CenterVertically) {
        // The tap area is centred on the box, so the box sits where a finger lands
        Box(GlanceModifier.width(40.dp).height(44.dp).cornerRadius(20.dp).clickable(toggle), contentAlignment = Alignment.Center) {
            Image(ImageProvider(if (row.done) R.drawable.ic_box_checked else R.drawable.ic_box),
                contentDescription = if (row.done) T.undo else T.markDone,
                GlanceModifier.size(19.dp), colorFilter = ColorFilter.tint(color))
        }
        Row(GlanceModifier.defaultWeight().height(44.dp).cornerRadius(12.dp).clickable(actionStartActivity(openItem(context, row.itemId))),
            verticalAlignment = Alignment.CenterVertically) {
            Text(row.title, GlanceModifier.defaultWeight(), maxLines = 1,
                style = TextStyle(color = color, fontSize = 17.sp,
                    textDecoration = if (row.done) TextDecoration.LineThrough else TextDecoration.None))
            Text(row.time, GlanceModifier.padding(start = 10.dp, end = 10.dp), maxLines = 1,
                style = TextStyle(color = ColorProvider(if (row.overdue && !row.done) look.overdue else look.muted), fontSize = 15.sp))
        }
    }
}

/** Kept for previews and tests: the widget's rows for some items. */
fun widgetSections(items: List<Item>, range: ShowRange, now: LocalDateTime = LocalDateTime.now()) =
    agenda(items, now, ZoneId.systemDefault(), range.lastDay(now.toLocalDate()))
