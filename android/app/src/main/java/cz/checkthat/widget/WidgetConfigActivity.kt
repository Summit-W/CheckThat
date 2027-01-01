package cz.checkthat.widget

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import cz.checkthat.R
import cz.checkthat.logic.Row
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.T
import cz.checkthat.logic.Visibility
import cz.checkthat.logic.text
import cz.checkthat.repo
import cz.checkthat.ui.CheckThatTheme
import cz.checkthat.ui.CountdownIcon
import cz.checkthat.ui.Group
import cz.checkthat.ui.GroupLine
import cz.checkthat.ui.GroupTitle
import cz.checkthat.ui.PageHint
import cz.checkthat.ui.ROW_MARGIN
import cz.checkthat.ui.ROW_PADDING
import cz.checkthat.ui.ROW_SHAPE
import cz.checkthat.ui.SettingRow
import cz.checkthat.ui.Subpage
import cz.checkthat.ui.SystemColors
import cz.checkthat.ui.WideButton
import cz.checkthat.ui.closing
import cz.checkthat.ui.felt
import cz.checkthat.ui.opening
import cz.checkthat.ui.systemColors
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.launch
import java.time.LocalTime
import kotlin.math.roundToInt

/** Opens when the widget is put on the home screen, and again from its settings. */
class WidgetConfigActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) return finish()
        val done = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
        // The defaults are fine, so leaving with Back still adds the widget
        setResult(RESULT_OK, done)
        val kind = WidgetKind.find(AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId)?.provider?.className) ?: WidgetKind.Agenda
        enableEdgeToEdge()
        setContent {
            CheckThatTheme {
                var look by remember { mutableStateOf<WidgetLook?>(null) }
                var visibility by remember { mutableStateOf<Visibility?>(null) }
                var shared by remember { mutableStateOf(true) }
                val sample = rememberSample()
                LaunchedEffect(Unit) {
                    shared = Widgets.looks(applicationContext, placing = widgetId).shared
                    visibility = Widgets.visibility(applicationContext, widgetId, kind)
                    look = Widgets.look(applicationContext, widgetId)
                }
                look?.let { current ->
                    WidgetSettings(
                        kind, current, visibility, shared, sample, onLook = { look = it },
                        onSaveLook = {
                            // (the state, not `current`: this comes right after the change, before it is drawn)
                            val new = look ?: current
                            val all = shared
                            changeWidgets { if (all) Widgets.setLooks(it, WidgetLooks(true, new)) else Widgets.setLook(it, widgetId, new) }
                        },
                        onShared = { on ->
                            shared = on
                            changeWidgets { Widgets.setLooks(it, WidgetLooks(on, current)) }
                        },
                        onTasks = { range ->
                            visibility = visibility?.copy(tasks = range)
                            changeWidgets { Widgets.setTasks(it, kind, range, widgetId) }
                        },
                        onBackground = { range ->
                            visibility = visibility?.copy(background = range)
                            changeWidgets { Widgets.setBackground(it, kind, range, widgetId) }
                        }, onDone = ::finish,
                    )
                }
            }
        }
    }
}

/** Saves a change and redraws the widgets, also when the screen closes meanwhile. */
internal fun Context.changeWidgets(change: suspend (Context) -> Unit) {
    val app = applicationContext
    app.repo.scope.launch(start = CoroutineStart.UNDISPATCHED) { change(app) }
}

/** Two of the coming tasks for the preview */
@Composable
internal fun rememberSample(): List<Row> {
    val repo = LocalContext.current.repo
    var sample by remember { mutableStateOf(emptyList<Row>()) }
    LaunchedEffect(Unit) { sample = widgetSections(repo.openItems(), ShowRange.Week).flatMap { it.rows }.take(2) }
    return sample
}

/** The three widgets share one settings screen; Agenda and Week have the ranges. */
enum class WidgetKind(val receiver: Class<out GlanceAppWidgetReceiver>) {
    Agenda(AgendaWidgetReceiver::class.java),
    Countdowns(CountdownsWidgetReceiver::class.java),
    Week(WeekWidgetReceiver::class.java);

    val title: String get() = when (this) {
        Agenda -> T.agenda
        Countdowns -> T.countdowns
        Week -> T.week
    }

    companion object {
        /** The widget of a receiver class name; null for an unknown one. */
        fun find(receiver: String?) = entries.firstOrNull { it.receiver.name == receiver }
    }
}

/** The settings of one widget; [shared]: its background and text are those of all widgets. */
@Composable
fun WidgetSettings(
    kind: WidgetKind, look: WidgetLook, visibility: Visibility?, shared: Boolean, sample: List<Row>, onLook: (WidgetLook) -> Unit, onSaveLook: () -> Unit,
    onShared: (Boolean) -> Unit, onTasks: (ShowRange) -> Unit, onBackground: (ShowRange?) -> Unit, onDone: () -> Unit, system: SystemColors = systemColors(LocalContext.current),
) = Subpage(T.widgetTitle(kind.title), if (shared) T.widgetLookSubtitle else look.summary, onDone, { WideButton(T.done, onClick = onDone) }) {
    WidgetPreview(kind, look, sample, system)
    LookGroup(look, onLook, onSaveLook)
    SharedLookGroup(shared, onShared)
    if (kind != WidgetKind.Countdowns && visibility != null) {
        GroupTitle(T.visibility)
        RangeGroup(visibility, onTasks, onBackground)
    }
}

/** The shared look, opened from Settings. When every widget has its own, the preview shows what the switch would give them. */
@Composable
fun WidgetLookContent(
    looks: WidgetLooks, sample: List<Row>, onLook: (WidgetLook) -> Unit, onSaveLook: () -> Unit, onShared: (Boolean) -> Unit, onBack: () -> Unit,
    system: SystemColors = systemColors(LocalContext.current),
) = Subpage(T.widgetLook, if (looks.shared) T.widgetLookSubtitle else T.perWidget, onBack) {
    WidgetPreview(WidgetKind.Agenda, looks.look, sample, system)
    AnimatedVisibility(looks.shared, enter = opening, exit = closing) { LookGroup(looks.look, onLook, onSaveLook) }
    SharedLookGroup(looks.shared, onShared)
}

/** "Background 20 %, light text" */
val WidgetLook.summary: String get() = if (darkText) T.lookDark(opacity) else T.lookLight(opacity)

@Composable
private fun LookGroup(look: WidgetLook, onLook: (WidgetLook) -> Unit, onSave: () -> Unit) = Group {
    Column(Modifier.padding(start = ROW_PADDING, end = 16.dp, top = 12.dp, bottom = 4.dp)) {
        Row {
            Text(T.widgetBackground, Modifier.weight(1f), fontSize = 16.sp)
            Text(if (look.opacity == 0) T.transparent else "${look.opacity} %", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 15.sp)
        }
        // (the widgets are redrawn once the slider is let go)
        Slider(
            look.opacity.toFloat(), { onLook(look.copy(opacity = (it / 5).roundToInt() * 5)) }, Modifier.semantics { contentDescription = T.widgetBackground },
            valueRange = 0f..80f, onValueChangeFinished = onSave,
        )
    }
    GroupLine()
    SwitchSetting(R.drawable.ic_text, T.darkText, T.darkTextHint, look.darkText) {
        onLook(look.copy(darkText = it))
        onSave()
    }
}

@Composable
private fun SharedLookGroup(shared: Boolean, onShared: (Boolean) -> Unit) {
    Group { SwitchSetting(R.drawable.ic_widgets, T.sharedLook, "", shared, onShared) }
    PageHint(T.sharedLookHint)
}

/** A row that turns something on; the whole row is the switch. */
@Composable
private fun SwitchSetting(icon: Int, title: String, detail: String, on: Boolean, onChange: (Boolean) -> Unit) =
    SettingRow(icon, title, detail, Modifier.toggleable(on, role = Role.Switch, onValueChange = felt(onChange))) { Switch(on, onCheckedChange = null) }

/** How far ahead a widget shows tasks and background calendars */
@Composable
private fun RangeGroup(visibility: Visibility, onTasks: (ShowRange) -> Unit, onBackground: (ShowRange?) -> Unit) = Group {
    RangeRow(R.drawable.ic_agenda, T.tasks, visibility.tasks, ShowRange.entries) { onTasks(it!!) }
    GroupLine()
    RangeRow(R.drawable.ic_calendar_link, T.backgroundCalendars, visibility.background, BACKGROUND_RANGES, onBackground)
}

/** What background calendars can be set to; null: not shown */
internal val BACKGROUND_RANGES: List<ShowRange?> = listOf(null) + ShowRange.entries

/** A setting picked from a menu: its name, and the choice below it. */
@Composable
private fun RangeRow(icon: Int, label: String, value: ShowRange?, choices: List<ShowRange?>, onPick: (ShowRange?) -> Unit) {
    var menu by remember { mutableStateOf(false) }
    Box {
        SettingRow(icon, label, value.text, onClick = { menu = true })
        DropdownMenu(menu, onDismissRequest = { menu = false }, offset = DpOffset(ROW_PADDING, 0.dp)) {
            choices.forEach { choice -> DropdownMenuItem(text = { Text(choice.text) }, onClick = { menu = false; onPick(choice) }) }
        }
    }
}

/** The widget on a wallpaper-like backdrop */
@Composable
private fun WidgetPreview(kind: WidgetKind, look: WidgetLook, sample: List<Row>, system: SystemColors) {
    val colors = MaterialTheme.colorScheme
    val widget = look.colors(system)
    Box(
        Modifier.padding(start = ROW_MARGIN, end = ROW_MARGIN, bottom = 16.dp).fillMaxWidth().height(236.dp)
            .background(system(if (look.darkText) android.R.color.system_neutral1_200 else android.R.color.system_neutral1_800), ROW_SHAPE)
            .padding(horizontal = 18.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.fillMaxWidth().background(widget.background, RoundedCornerShape(22.dp))
                .padding(start = 14.dp, end = 8.dp, top = 6.dp, bottom = 12.dp)
        ) {
            when (kind) {
                WidgetKind.Agenda -> {
                    Row(Modifier.fillMaxWidth().height(44.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(T.agenda, Modifier.weight(1f), color = widget.text, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        Icon(painterResource(R.drawable.ic_add), null, Modifier.padding(end = 10.dp).size(22.dp), tint = widget.text)
                    }
                    Text(T.today, color = widget.muted, fontSize = 13.sp)
                    val rows = sample.ifEmpty { listOf(Row("1", T.sampleItems[0], "", T.clock(LocalTime.of(13, 30)), false, false), Row("2", T.sampleItems[1], "", T.clock(LocalTime.of(18, 0)), false, false)) }
                    rows.forEach { row ->
                        Row(Modifier.height(40.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Box(Modifier.size(16.dp).border(1.6.dp, widget.text, RoundedCornerShape(5.dp)))
                            Text(row.title, Modifier.weight(1f), color = widget.text, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(row.time, Modifier.padding(end = 6.dp), color = widget.muted, fontSize = 14.sp)
                        }
                    }
                }
                WidgetKind.Countdowns -> T.sampleCountdowns.zip(listOf("34", "38", "43")).forEachIndexed { i, (name, days) ->
                    Row(Modifier.height(50.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        CountdownIcon(i != 1, 34)
                        Text(name, Modifier.weight(1f), color = widget.text, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
                        Text(days, Modifier.padding(end = 6.dp), color = widget.accent,
                            fontSize = 26.sp, fontWeight = FontWeight.Bold)
                    }
                }
                WidgetKind.Week -> {
                    Text(T.months[10], Modifier.fillMaxWidth().padding(vertical = 8.dp), color = widget.text, fontSize = 18.sp,
                        fontWeight = FontWeight.Bold, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                    Row(Modifier.fillMaxWidth()) {
                        T.weekdaysShort.zip((23..29).map(Int::toString)).forEach { (wd, n) ->
                            Column(Modifier.weight(1f).padding(horizontal = 2.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(wd, Modifier.fillMaxWidth(), color = widget.muted, fontSize = 12.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                                Text(n, color = widget.text, fontSize = 14.sp)
                            }
                        }
                    }
                    // One item in a day, one across three days
                    Row(Modifier.fillMaxWidth().height(62.dp).padding(top = 4.dp)) {
                        Spacer(Modifier.weight(1f))
                        listOf(T.sampleItems[0] to 1f, T.sampleItems[2] to 3f, T.sampleItems[3] to 1f).forEach { (title, days) ->
                            Text(title, Modifier.weight(days).padding(horizontal = 2.dp).background(colors.primary, RoundedCornerShape(4.dp)).padding(horizontal = 3.dp),
                                color = colors.onPrimary, fontSize = 10.sp, maxLines = 1, overflow = TextOverflow.Clip)
                        }
                        Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
    }
}
