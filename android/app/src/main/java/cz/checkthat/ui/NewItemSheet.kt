package cz.checkthat.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.material3.rememberTimePickerState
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
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.data.Repo
import cz.checkthat.logic.T
import cz.checkthat.logic.Tx
import cz.checkthat.logic.capitalized
import cz.checkthat.logic.DAY_REMINDERS
import cz.checkthat.logic.Draft
import cz.checkthat.logic.TIMED_REMINDERS
import cz.checkthat.logic.reminderLabel
import cz.checkthat.logic.RepeatChoice
import cz.checkthat.logic.Rule
import cz.checkthat.logic.customRule
import cz.checkthat.logic.parseRule
import cz.checkthat.logic.repeatEndLabel
import cz.checkthat.logic.repeatLabel
import cz.checkthat.logic.ruleFrom
import cz.checkthat.logic.withEndOf
import cz.checkthat.logic.withRuleEnd
import cz.checkthat.logic.simpleRule
import cz.checkthat.data.Item
import androidx.compose.ui.text.input.KeyboardType
import java.time.DayOfWeek
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NewItemSheet(repo: Repo, onClose: () -> Unit, editing: Item? = null, day: LocalDate? = null, start: Draft? = null) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    var draft by remember(editing, start) {
        mutableStateOf(editing?.let { Draft.of(it, ZoneId.systemDefault()) } ?: start ?: Draft(day = day, defaultDay = day))
    }
    fun close() = scope.launch { sheet.hide() }.invokeOnCompletion { onClose() }
    ModalBottomSheet(onDismissRequest = onClose, sheetState = sheet, containerColor = MaterialTheme.colorScheme.surfaceContainerHigh) {
        NewItemContent(
            draft = draft,
            onDraft = { draft = it },
            onCancel = { close() },
            onSave = {
                val item = draft.toItem(ZoneId.systemDefault(), Instant.now())
                repo.scope.launch {
                    repo.save(item)
                    repo.sync()
                }
                close()
            },
            onDelete = editing?.let { item ->
                {
                    repo.scope.launch {
                        repo.delete(item.id)
                        repo.sync()
                    }
                    close()
                }
            },
            autoFocus = editing == null,
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NewItemContent(
    draft: Draft,
    onDraft: (Draft) -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit,
    onDelete: (() -> Unit)? = null,
    autoFocus: Boolean = false,
    now: () -> LocalDateTime = { LocalDateTime.now() },
) {
    val colors = MaterialTheme.colorScheme
    val zone = ZoneId.systemDefault()
    val focus = remember { FocusRequester() }
    var picking by remember { mutableStateOf<Pick?>(null) }
    if (autoFocus) LaunchedEffect(Unit) { focus.requestFocus() }

    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).imePadding().padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(Modifier.padding(start = TEXT_MARGIN, end = FIELD_MARGIN), verticalAlignment = Alignment.CenterVertically) {
            Text(if (draft.editing != null) T.editItem else T.newItem, Modifier.weight(1f), fontSize = 20.sp, fontWeight = FontWeight.Bold)
            TextButton(onCancel) { Text(T.cancel, fontSize = 15.sp) }
        }
        Column {
            Text(if (draft.editing != null) T.title else T.whatAndWhen, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 6.dp), fontSize = 13.sp, color = colors.onSurfaceVariant)
            OutlinedTextField(
                value = draft.text,
                onValueChange = { onDraft(draft.withText(it, now())) },
                modifier = Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).focusRequester(focus),
                placeholder = { Text(T.whatAndWhenExample) },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                textStyle = MaterialTheme.typography.bodyLarge.copy(fontSize = 17.sp),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                colors = OutlinedTextFieldDefaults.colors(unfocusedContainerColor = colors.surface, focusedContainerColor = colors.surface),
            )
            val found = draft.recognized?.takeIf { it.found }
            // (what was there stays while it goes away)
            var recognized by remember { mutableStateOf(found) }
            if (found != null && recognized != found) recognized = found
            AnimatedVisibility(found != null, enter = opening, exit = closing) {
                val r = recognized ?: return@AnimatedVisibility
                FlowRow(Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp),
                    itemVerticalAlignment = Alignment.CenterVertically) {
                    Text(T.recognized, fontSize = 13.sp, color = colors.onSurfaceVariant)
                    Chip(pointLabel(r.startDay!!, r.startTime))
                    if (r.endDay != null) {
                        Text("→", fontSize = 13.sp, color = colors.onSurfaceVariant)
                        Chip(pointLabel(r.endDay, r.endTime))
                    }
                }
            }
        }

        Column {
            RowLine()
            FormRow(T.allDay.capitalized(), Modifier.clickable { onDraft(draft.withAllDay(!draft.allDay, now())) }, endGap = 0.dp) {
                Switch(draft.allDay, onCheckedChange = { onDraft(draft.withAllDay(it, now())) })
            }
            FormRow(T.start, endGap = 0.dp, height = 60) {
                Field(draft.day?.let(T::shortDate) ?: T.noDate) { picking = Pick.StartDay }
                TimeField(!draft.allDay && draft.day != null, draft.time) { picking = Pick.StartTime }
            }
            var dated by remember { mutableStateOf(draft) }
            if (draft.day != null && dated != draft) dated = draft
            AnimatedVisibility(draft.day != null, enter = opening, exit = closing) {
                // (the row going away keeps the end it had)
                AnimatedContent(dated, contentKey = { it.hasEnd }, label = "end", transitionSpec = { fadeThrough() }) { shown ->
                if (shown.hasEnd) {
                    FormRow(T.end, endGap = 12.75.dp, height = 60) {
                        Field(shown.endDay?.let(T::shortDate) ?: T.dateLabel) { picking = Pick.EndDay }
                        TimeField(!shown.allDay, shown.endTime) { picking = Pick.EndTime }
                        IconButton(onClick = { onDraft(draft.withEnd(false)) }, Modifier.padding(start = 8.dp).size(width = 36.dp, height = 44.dp)) {
                            Icon(painterResource(R.drawable.ic_close), T.removeEnd, Modifier.size(18.dp), tint = colors.onSurfaceVariant)
                        }
                    }
                } else {
                    FormRow(T.end, Modifier.clickable { onDraft(draft.withEnd(true)) }) {
                        Text(T.add, color = colors.primary, fontSize = 15.sp)
                    }
                }
                }
            }
            var repeatMenu by remember { mutableStateOf(false) }
            Column {
                FormRow(T.repeat, Modifier.clickable(enabled = draft.day != null) { repeatMenu = true }, value = if (draft.day == null) T.dateFirst else repeatLabel(withRuleEnd(draft.rrule)))
                DropdownMenu(repeatMenu, onDismissRequest = { repeatMenu = false }, offset = DpOffset(FIELD_MARGIN, 0.dp)) {
                    RepeatChoice.entries.forEach { choice ->
                        DropdownMenuItem(text = { Text(choice.label) }, onClick = {
                            repeatMenu = false
                            if (choice == RepeatChoice.Custom) picking = Pick.Repeat
                            else onDraft(draft.copy(rrule = withEndOf(simpleRule(choice), draft.rrule)))
                        })
                    }
                }
            }
            var repeating by remember { mutableStateOf(draft) }
            val repeats = draft.day != null && parseRule(draft.rrule) != null
            if (repeats && repeating != draft) repeating = draft
            AnimatedVisibility(repeats, enter = opening, exit = closing) {
                var endMenu by remember { mutableStateOf(false) }
                Column {
                    FormRow(T.repeatEnd, Modifier.clickable { endMenu = true }, value = repeatEndLabel(repeating.rrule))
                    DropdownMenu(endMenu, onDismissRequest = { endMenu = false }, offset = DpOffset(FIELD_MARGIN, 0.dp)) {
                        DropdownMenuItem(text = { Text(T.never) }, onClick = { endMenu = false; onDraft(draft.copy(rrule = withRuleEnd(draft.rrule))) })
                        DropdownMenuItem(text = { Text(T.repeatUntil) }, onClick = { endMenu = false; picking = Pick.RepeatUntil })
                        DropdownMenuItem(text = { Text(T.repeatCount) }, onClick = { endMenu = false; picking = Pick.RepeatCount })
                    }
                }
            }
            var reminderMenu by remember { mutableStateOf(false) }
            Column {
                FormRow(T.reminder, Modifier.clickable(enabled = draft.day != null) { reminderMenu = true }, value = if (draft.day == null) T.dateFirst else reminderLabel(draft.reminder))
                DropdownMenu(reminderMenu, onDismissRequest = { reminderMenu = false }, offset = DpOffset(FIELD_MARGIN, 0.dp)) {
                    (if (draft.allDay) DAY_REMINDERS else TIMED_REMINDERS).forEach { choice ->
                        DropdownMenuItem(text = { Text(choice.label) }, onClick = {
                            reminderMenu = false
                            onDraft(draft.withReminder(choice.reminder))
                        })
                    }
                }
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(T.note, Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 13.sp, color = colors.onSurfaceVariant)
            OutlinedTextField(
                value = draft.notes, onValueChange = { onDraft(draft.copy(notes = it)) },
                modifier = Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN), minLines = 2, placeholder = { Text(T.noteHint) },
                shape = RoundedCornerShape(14.dp),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                colors = OutlinedTextFieldDefaults.colors(unfocusedContainerColor = colors.surface, focusedContainerColor = colors.surface),
            )
        }

        val problem = draft.problem(zone)
        Column {
            Problem(problem?.takeIf { draft.text.isNotBlank() }.orEmpty(), Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 14.dp))
            Button(onSave, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).height(52.dp), enabled = problem == null, shape = RoundedCornerShape(16.dp)) {
                Text(T.save, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            }
        }
        if (onDelete != null) {
            var confirm by remember { mutableStateOf(false) }
            TextButton({ confirm = true }, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN)) {
                Text(T.delete, color = colors.error, fontSize = 15.sp)
            }
            if (confirm) AlertDialog(
                onDismissRequest = { confirm = false },
                title = { Text(T.deleteItem) },
                text = { Text(if (draft.rrule != null) T.deleteSeries else draft.title) },
                confirmButton = { TextButton({ confirm = false; onDelete() }) { Text(T.delete, color = colors.error) } },
                dismissButton = { TextButton({ confirm = false }) { Text(T.cancel) } },
            )
        }
    }

    when (val pick = picking) {
        Pick.StartDay, Pick.EndDay -> DayDialog(
            initial = (if (pick == Pick.StartDay) draft.day else draft.endDay ?: draft.day) ?: now().toLocalDate(),
            onDismiss = { picking = null },
            onPick = { day ->
                picking = null
                onDraft(
                    if (pick == Pick.StartDay) draft.withStart(day) else draft.edit { copy(endDay = day) }
                )
            },
        )
        Pick.StartTime, Pick.EndTime -> TimeDialog(
            initial = (if (pick == Pick.StartTime) draft.time else draft.endTime) ?: Draft.nextHour(now()),
            onDismiss = { picking = null },
            onPick = { time ->
                picking = null
                onDraft(if (pick == Pick.StartTime) draft.withStart(draft.day ?: now().toLocalDate(), time) else draft.edit { copy(endTime = time) })
            },
        )
        Pick.Repeat -> RepeatDialog(
            initial = draft.rrule,
            startDay = draft.day ?: now().toLocalDate(),
            onDismiss = { picking = null },
            onPick = { rule -> picking = null; onDraft(draft.copy(rrule = withEndOf(rule, draft.rrule))) },
        )
        Pick.RepeatUntil -> DayDialog(
            initial = parseRule(draft.rrule)?.until ?: draft.day ?: now().toLocalDate(),
            onDismiss = { picking = null },
            onPick = { day -> picking = null; onDraft(draft.copy(rrule = draft.day?.let { ruleFrom(withRuleEnd(draft.rrule, until = day), it) })) },
        )
        Pick.RepeatCount -> CountDialog(
            initial = parseRule(draft.rrule)?.count ?: 10,
            onDismiss = { picking = null },
            onPick = { count -> picking = null; onDraft(draft.copy(rrule = withRuleEnd(draft.rrule, count = count))) },
        )
        null -> {}
    }
}

private enum class Pick { StartDay, StartTime, EndDay, EndTime, Repeat, RepeatUntil, RepeatCount }

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun RepeatDialog(initial: String?, startDay: LocalDate, onDismiss: () -> Unit, onPick: (String) -> Unit) {
    val rule = parseRule(initial)
    var freq by remember { mutableStateOf(rule?.freq ?: Rule.Freq.WEEKLY) }
    var interval by remember { mutableStateOf((rule?.interval ?: 1).toString()) }
    var weekdays by remember { mutableStateOf(rule?.byDay?.filter { it.nth == 0 }?.map { it.day }?.toSet()?.ifEmpty { null } ?: setOf(startDay.dayOfWeek)) }
    var freqMenu by remember { mutableStateOf(false) }
    val n = interval.toIntOrNull()?.coerceIn(1, 999)
    val units = Rule.Freq.entries.associateWith { T.unitWord(n ?: 5, it.ordinal) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(T.repeat) },
        text = {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(T.everyWord(n ?: 5, freq.ordinal), fontSize = 16.sp)
                    OutlinedTextField(
                        interval, { interval = it.filter(Char::isDigit).take(3) }, Modifier.size(width = 72.dp, height = 56.dp),
                        singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    )
                    if (T.afterInterval.isNotEmpty()) Text(T.afterInterval, fontSize = 16.sp)
                    Box {
                        Field(units.getValue(freq)) { freqMenu = true }
                        DropdownMenu(freqMenu, onDismissRequest = { freqMenu = false }) {
                            units.forEach { (f, label) ->
                                DropdownMenuItem(text = { Text(label) }, onClick = { freq = f; freqMenu = false })
                            }
                        }
                    }
                }
                AnimatedVisibility(freq == Rule.Freq.WEEKLY, enter = opening, exit = closing) { FlowRow(Modifier.padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    DayOfWeek.entries.forEach { day ->
                        val on = day in weekdays
                        val fill by animateColorAsState(MaterialTheme.colorScheme.run { if (on) primary else surfaceContainerHighest }, small(), label = "day")
                        val text by animateColorAsState(MaterialTheme.colorScheme.run { if (on) onPrimary else onSurface }, small(), label = "day text")
                        Box(
                            Modifier.size(38.dp).clip(RoundedCornerShape(19.dp))
                                .background(fill)
                                .clickable { weekdays = if (on) (weekdays - day).ifEmpty { weekdays } else weekdays + day },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(T.weekdaysShort[day.value - 1], fontSize = 14.sp, color = text)
                        }
                    }
                } }
            }
        },
        confirmButton = { TextButton({ onPick(customRule(freq, n ?: 1, weekdays)) }, enabled = n != null) { Text(T.ok) } },
        dismissButton = { TextButton(onDismiss) { Text(T.cancel) } },
    )
}

/** How many times the item still repeats, itself included. */
@Composable
private fun CountDialog(initial: Int, onDismiss: () -> Unit, onPick: (Int) -> Unit) {
    var text by remember { mutableStateOf(initial.toString()) }
    val n = text.toIntOrNull()?.takeIf { it in 1..999 }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(T.repeatCount) },
        text = {
            OutlinedTextField(
                text, { text = it.filter(Char::isDigit).take(3) }, Modifier.size(width = 96.dp, height = 56.dp),
                singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            )
        },
        confirmButton = { TextButton({ n?.let(onPick) }, enabled = n != null) { Text(T.ok) } },
        dismissButton = { TextButton(onDismiss) { Text(T.cancel) } },
    )
}

private fun pointLabel(day: LocalDate, time: LocalTime?) = T.shortDate(day) + (time?.let { " " + T.clock(it) } ?: "")

@Composable
private fun Chip(text: String) {
    Text(text, Modifier.background(MaterialTheme.colorScheme.secondaryContainer, RoundedCornerShape(10.dp)).padding(horizontal = 10.dp, vertical = 4.dp),
        fontSize = 13.sp, color = MaterialTheme.colorScheme.onSecondaryContainer)
}

/** A row with its [value] as text: a long one wraps, the label stays whole. */
@Composable
private fun FormRow(label: String, click: Modifier, value: String) {
    // (aligned to the end, a text keeps no gap after its last letter)
    Row(Modifier.tile(click, endGap = 0.dp).heightIn(min = 52.dp).padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontSize = 16.sp)
        Text(value, Modifier.weight(1f).padding(start = 16.dp), color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.End)
    }
    RowLine()
}

@Composable
private fun FormRow(label: String, click: Modifier = Modifier, endGap: Dp = TEXT_GAP, height: Int = 52, content: @Composable () -> Unit) {
    Column {
        Row(Modifier.tile(click, endGap = endGap).heightIn(min = height.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(label, Modifier.weight(1f).padding(end = 8.dp), fontSize = 16.sp)
            Row(verticalAlignment = Alignment.CenterVertically) { content() }
        }
        RowLine()
    }
}

/** The time beside the date; it comes and goes with 'all day'. */
@Composable
private fun TimeField(visible: Boolean, time: LocalTime?, onClick: () -> Unit) {
    var shown by remember { mutableStateOf(time) }
    if (visible && shown != time) shown = time
    AnimatedVisibility(visible, enter = fadeIn(appearing()) + expandHorizontally(appearing()), exit = fadeOut(leaving()) + shrinkHorizontally(leaving())) {
        Box(Modifier.padding(start = 8.dp)) { Field(shown?.let(T::clock) ?: T.time, onClick) }
    }
}

@Composable
private fun Field(text: String, onClick: () -> Unit) {
    Box(
        Modifier.height(44.dp).clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceContainerHighest)
            .clickable(onClick = onClick).padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) { Text(text, fontSize = 15.sp) }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DayDialog(initial: LocalDate, onDismiss: () -> Unit, onPick: (LocalDate) -> Unit) {
    val state = rememberDatePickerState(initialSelectedDateMillis = initial.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton({
                state.selectedDateMillis?.let { onPick(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate()) } ?: onDismiss()
            }) { Text(T.ok) }
        },
        dismissButton = { TextButton(onDismiss) { Text(T.cancel) } },
    ) { DatePicker(state, showModeToggle = false) }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TimeDialog(initial: LocalTime, onDismiss: () -> Unit, onPick: (LocalTime) -> Unit) {
    val state = rememberTimePickerState(initial.hour, initial.minute, is24Hour = T.clock24)
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton({ onPick(LocalTime.of(state.hour, state.minute)) }) { Text(T.ok) } },
        dismissButton = { TextButton(onDismiss) { Text(T.cancel) } },
        text = { TimePicker(state) },
    )
}
