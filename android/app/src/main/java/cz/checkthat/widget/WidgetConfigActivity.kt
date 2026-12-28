package cz.checkthat.widget

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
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
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.state.getAppWidgetState
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition
import cz.checkthat.R
import cz.checkthat.logic.Row
import cz.checkthat.logic.T
import java.time.LocalTime
import cz.checkthat.repo
import cz.checkthat.ui.CheckThatTheme
import cz.checkthat.ui.CountdownIcon
import cz.checkthat.ui.FIELD_MARGIN
import cz.checkthat.ui.ROW_MARGIN
import cz.checkthat.ui.ROW_PADDING
import cz.checkthat.ui.RowLine
import cz.checkthat.ui.SystemColors
import cz.checkthat.ui.TEXT_MARGIN
import cz.checkthat.ui.systemColors
import kotlinx.coroutines.launch
import cz.checkthat.ui.tile

/** Opens when the widget is put on the home screen, and again from its settings. */
class WidgetConfigActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) return finish()
        val done = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
        // The defaults are fine, so leaving with Back still adds the widget
        setResult(RESULT_OK, done)
        val glanceId = GlanceAppWidgetManager(this).getGlanceIdBy(widgetId)
        val kind = WidgetKind.find(AppWidgetManager.getInstance(this).getAppWidgetInfo(widgetId)?.provider?.className) ?: WidgetKind.Agenda
        enableEdgeToEdge()
        setContent {
            CheckThatTheme {
                var look by remember { mutableStateOf<WidgetLook?>(null) }
                var sample by remember { mutableStateOf(emptyList<Row>()) }
                val scope = rememberCoroutineScope()
                LaunchedEffect(Unit) {
                    look = WidgetLook.from(getAppWidgetState(this@WidgetConfigActivity, PreferencesGlanceStateDefinition, glanceId))
                    sample = widgetSections(repo.openItems(), WidgetLook()).flatMap { it.rows }.take(2)
                }
                look?.let { current ->
                    WidgetSettings(kind, current, sample, onChange = { look = it }, onDone = {
                        scope.launch {
                            updateAppWidgetState(this@WidgetConfigActivity, glanceId) { prefs ->
                                prefs[WidgetLook.OPACITY] = current.opacity
                                prefs[WidgetLook.DARK_TEXT] = current.darkText
                                prefs[WidgetLook.RANGE] = current.range.name
                                prefs[WidgetLook.BACKGROUND_RANGE] = WidgetLook.rangeName(current.backgroundRange)
                            }
                            // Each class redraws only its own widgets
                            Widgets.updateAll(this@WidgetConfigActivity)
                            finish()
                        }
                    })
                }
            }
        }
    }
}

/** The three widgets share one settings screen; only Agenda has the ranges. */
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

@Composable
fun WidgetSettings(
    kind: WidgetKind, look: WidgetLook, sample: List<Row>, onChange: (WidgetLook) -> Unit, onDone: () -> Unit,
    system: SystemColors = systemColors(LocalContext.current),
) {
    val colors = MaterialTheme.colorScheme
    val widget = look.colors(system)
    Column(Modifier.fillMaxSize().background(colors.surface).safeDrawingPadding()) {
        Text(T.widgetTitle(kind.title), Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 24.dp, bottom = 8.dp), fontSize = 22.sp, fontWeight = FontWeight.Bold)
        // Preview on a wallpaper-like backdrop
        Box(
            Modifier.padding(horizontal = 16.dp, vertical = 8.dp).fillMaxWidth().height(236.dp)
                .background(system(if (look.darkText) android.R.color.system_neutral1_200 else android.R.color.system_neutral1_800), RoundedCornerShape(24.dp))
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
        Column(Modifier.padding(vertical = 12.dp)) {
            Row(Modifier.padding(horizontal = TEXT_MARGIN), verticalAlignment = Alignment.CenterVertically) {
                Text(T.widgetBackground, Modifier.weight(1f), fontSize = 16.sp)
                Text(if (look.opacity == 0) T.transparent else "${look.opacity} %", color = colors.onSurfaceVariant, fontSize = 15.sp)
            }
            Slider(
                value = look.opacity.toFloat(), onValueChange = { onChange(look.copy(opacity = (it / 5).toInt() * 5)) },
                valueRange = 0f..80f, modifier = Modifier.padding(horizontal = ROW_MARGIN + ROW_PADDING),
            )
            RowLine()
            Row(Modifier.tile(Modifier.clickable { onChange(look.copy(darkText = !look.darkText)) }, endGap = 0.dp).heightIn(min = 64.dp).padding(vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f).padding(end = 8.dp)) {
                    Text(T.darkText, fontSize = 16.sp)
                    Text(T.darkTextHint, color = colors.onSurfaceVariant, fontSize = 13.sp)
                }
                Switch(look.darkText, onCheckedChange = { onChange(look.copy(darkText = it)) })
            }
            RowLine()
            if (kind == WidgetKind.Agenda) {
                RangeRow(T.showTasks, look.range, WidgetRange.entries) { onChange(look.copy(range = it!!)) }
                RowLine()
                RangeRow(T.showBackground, look.backgroundRange, listOf(null) + WidgetRange.entries) { onChange(look.copy(backgroundRange = it)) }
                RowLine()
            }
        }
        Spacer(Modifier.weight(1f))
        Button(onDone, Modifier.padding(start = FIELD_MARGIN, end = FIELD_MARGIN, bottom = 28.dp).fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(16.dp)) {
            Text(T.done, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

/** A setting picked from a menu: its name, and the choice below it (null: hidden). */
@Composable
private fun RangeRow(label: String, value: WidgetRange?, choices: List<WidgetRange?>, onPick: (WidgetRange?) -> Unit) {
    var menu by remember { mutableStateOf(false) }
    Box {
        Column(Modifier.tile(Modifier.clickable { menu = true }).heightIn(min = 64.dp).padding(vertical = 6.dp), verticalArrangement = Arrangement.Center) {
            Text(label, fontSize = 16.sp)
            Text(value?.label ?: T.rangeOff, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
        }
        DropdownMenu(menu, onDismissRequest = { menu = false }, offset = DpOffset(FIELD_MARGIN, 0.dp)) {
            choices.forEach { choice ->
                DropdownMenuItem(text = { Text(choice?.label ?: T.rangeOff) }, onClick = { menu = false; onPick(choice) })
            }
        }
    }
}
