package cz.checkthat.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.RadioButton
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.data.Repo
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.T
import cz.checkthat.logic.Visibility
import cz.checkthat.logic.backgroundSummary
import cz.checkthat.logic.text
import cz.checkthat.widget.BACKGROUND_RANGES
import cz.checkthat.widget.WidgetKind
import cz.checkthat.widget.Widgets
import cz.checkthat.widget.changeWidgets

/** The lists that can each show a different time ahead; [widget]: the ones on the home screen. */
enum class ShownIn(val widget: WidgetKind? = null) {
    AppAgenda, AppCalendar, AgendaWidget(WidgetKind.Agenda), WeekWidget(WidgetKind.Week);

    val label: String get() = when (this) {
        AppAgenda, AgendaWidget -> T.agenda
        AppCalendar -> T.calendar
        WeekWidget -> T.week
    }
    val icon: Int get() = if (this == AppAgenda || this == AgendaWidget) R.drawable.ic_agenda else R.drawable.ic_calendar
}

/** What each list shows; the widgets are one entry for each on the home screen. */
data class VisibilityState(val agenda: Visibility, val calendar: ShowRange?, val agendaWidgets: List<Visibility>, val weekWidgets: List<Visibility>)

/** Null until the widgets are read; [change] is called with each new state. */
@Composable
private fun rememberVisibility(repo: Repo): Pair<VisibilityState?, (VisibilityState) -> Unit> {
    val context = LocalContext.current
    var state by remember { mutableStateOf<VisibilityState?>(null) }
    LaunchedEffect(Unit) {
        state = VisibilityState(repo.agendaVisibility, repo.calendarBackground,
            Widgets.visibilities(context, WidgetKind.Agenda), Widgets.visibilities(context, WidgetKind.Week))
    }
    return state to { state = it }
}

@Composable
fun VisibilityScreen(repo: Repo, onBack: () -> Unit, onOpen: (ShownIn) -> Unit) {
    BackHandler(onBack = onBack)
    val (state) = rememberVisibility(repo)
    VisibilityContent(state, onBack, onOpen)
}

@Composable
fun VisibilityContent(state: VisibilityState?, onBack: () -> Unit, onOpen: (ShownIn) -> Unit) = Subpage(T.showTasks, T.appAndWidgets, onBack) {
    if (state == null) return@Subpage
    @Composable fun row(place: ShownIn, detail: String) = SettingRow(place.icon, place.label, detail, onClick = { onOpen(place) })
    GroupTitle(T.inApp)
    Group {
        row(ShownIn.AppAgenda, state.agenda.summary)
        GroupLine()
        row(ShownIn.AppCalendar, backgroundSummary(state.calendar))
    }
    val widgets = listOf(ShownIn.AgendaWidget to state.agendaWidgets, ShownIn.WeekWidget to state.weekWidgets).filter { it.second.isNotEmpty() }
    if (widgets.isNotEmpty()) {
        GroupTitle(T.homeWidgets)
        Group {
            widgets.forEachIndexed { i, (place, shown) ->
                if (i > 0) GroupLine()
                row(place, shown.distinct().singleOrNull()?.summary ?: T.perWidget)
            }
        }
    }
    PageHint(T.visibilityHint)
}

/** The choices of one list; for widgets that differ none is marked, and a choice is given to all of them. */
@Composable
fun VisibilityOfScreen(repo: Repo, place: ShownIn, onBack: () -> Unit) {
    val context = LocalContext.current
    BackHandler(onBack = onBack)
    val (state, change) = rememberVisibility(repo)
    if (state == null) return
    fun widgets(shown: List<Visibility>) = if (place == ShownIn.AgendaWidget) state.copy(agendaWidgets = shown) else state.copy(weekWidgets = shown)
    val shown = when (place) {
        ShownIn.AppAgenda -> listOf(state.agenda)
        ShownIn.AppCalendar -> listOf(Visibility(ShowRange.All, state.calendar))
        ShownIn.AgendaWidget -> state.agendaWidgets
        ShownIn.WeekWidget -> state.weekWidgets
    }
    VisibilityOfContent(
        place, shown, onBack,
        onTasks = { range ->
            val new = shown.map { it.copy(tasks = range) }
            if (place.widget == null) {
                repo.agendaVisibility = new.single()
                change(state.copy(agenda = new.single()))
            } else {
                context.changeWidgets { Widgets.setTasks(it, place.widget, range) }
                change(widgets(new))
            }
        },
        onBackground = { range ->
            val new = shown.map { it.copy(background = range) }
            if (place.widget != null) {
                context.changeWidgets { Widgets.setBackground(it, place.widget, range) }
                change(widgets(new))
            } else if (place == ShownIn.AppAgenda) {
                repo.agendaVisibility = new.single()
                change(state.copy(agenda = new.single()))
            } else {
                repo.calendarBackground = range
                change(state.copy(calendar = range))
            }
        },
    )
}

@Composable
fun VisibilityOfContent(place: ShownIn, shown: List<Visibility>, onBack: () -> Unit, onTasks: (ShowRange) -> Unit, onBackground: (ShowRange?) -> Unit) =
    Subpage(place.label, if (place.widget == null) T.inApp else T.homeWidgets, onBack) {
        if (place != ShownIn.AppCalendar) {
            GroupTitle(T.tasks)
            Choices(ShowRange.entries, shown.map { it.tasks }) { onTasks(it!!) }
        }
        GroupTitle(T.backgroundCalendars)
        Choices(BACKGROUND_RANGES, shown.map { it.background }, onBackground)
    }

@Composable
private fun Choices(ranges: List<ShowRange?>, current: List<ShowRange?>, onPick: (ShowRange?) -> Unit) = Group {
    ranges.forEachIndexed { i, range ->
        val on = current.isNotEmpty() && current.all { it == range }
        if (i > 0) GroupLine()
        Row(
            Modifier.fillMaxWidth().selectable(on, role = Role.RadioButton, onClick = { onPick(range) })
                .heightIn(min = 52.dp).padding(horizontal = ROW_PADDING, vertical = 6.dp),
            Arrangement.spacedBy(16.dp), Alignment.CenterVertically,
        ) {
            RadioButton(on, onClick = null)
            Text(range.text, Modifier.weight(1f), fontSize = 16.sp, lineHeight = 21.sp)
        }
    }
}
