package cz.checkthat.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.data.Countdown
import cz.checkthat.data.Repo
import cz.checkthat.logic.CountdownRow
import cz.checkthat.logic.T
import cz.checkthat.logic.DEFAULT_COUNTDOWN_REMINDERS
import cz.checkthat.logic.UNKNOWN_YEAR
import cz.checkthat.logic.countdownDate
import cz.checkthat.logic.countdownRows
import cz.checkthat.logic.daysWord
import cz.checkthat.logic.newId
import cz.checkthat.logic.stamp
import cz.checkthat.logic.stampAfter
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

@Composable
fun CountdownsScreen(repo: Repo, onOpen: (String) -> Unit, modifier: Modifier = Modifier) {
    val version by repo.version.collectAsState()
    var countdowns by remember { mutableStateOf(emptyList<Countdown>()) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(version) { countdowns = repo.countdowns() }
    val missing = countdowns.count { it.reminders.isEmpty() }
    CountdownsContent(
        rows = countdownRows(countdowns, LocalDate.now()),
        missingReminders = missing,
        onOpen = onOpen,
        onDefaults = {
            scope.launch {
                val now = Instant.now()
                countdowns.filter { it.reminders.isEmpty() }.forEach {
                    repo.saveCountdown(it.copy(reminders = DEFAULT_COUNTDOWN_REMINDERS, updatedAt = stampAfter(it.updatedAt, now)))
                }
                repo.sync()
            }
        },
        modifier = modifier,
    )
}

@Composable
fun CountdownsContent(
    rows: List<CountdownRow>,
    missingReminders: Int,
    onOpen: (String) -> Unit,
    onDefaults: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    var askDefaults by remember { mutableStateOf(false) }
    Column(modifier.fillMaxSize()) {
        Text(T.countdowns, Modifier.padding(start = 20.dp, top = 28.dp, bottom = 8.dp), fontSize = 30.sp, fontWeight = FontWeight.Bold)
        Row(
            Modifier.padding(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 8.dp).fillMaxWidth()
                .clip(RoundedCornerShape(14.dp)).background(colors.surfaceContainerHigh)
                .clickable { askDefaults = true }.padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Icon(painterResource(R.drawable.ic_bell), null, Modifier.size(20.dp), tint = colors.primary)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(T.defaultReminders, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                Text(T.defaultRemindersLong, fontSize = 13.sp, color = colors.onSurfaceVariant)
            }
            Icon(painterResource(R.drawable.ic_chevron), null, Modifier.size(18.dp), tint = colors.onSurfaceVariant)
        }
        if (rows.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(T.noCountdowns, color = colors.onSurfaceVariant, fontSize = 16.sp)
            }
        } else LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 96.dp)) {
            items(rows, key = { it.id }) { row ->
                Column {
                    Row(Modifier.fillMaxWidth().height(68.dp).clip(ROW_SHAPE).clickable { onOpen(row.id) }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        CountdownIcon(row.birthday, 42)
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(row.name, fontSize = 17.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(row.sub, fontSize = 13.sp, color = colors.onSurfaceVariant)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(row.days.toString(), fontSize = 28.sp, fontWeight = FontWeight.Bold, color = colors.primary, lineHeight = 28.sp)
                            Text(daysWord(row.days), fontSize = 12.sp, color = colors.onSurfaceVariant)
                        }
                    }
                    HorizontalDivider(color = colors.outlineVariant)
                }
            }
        }
    }
    if (askDefaults) AlertDialog(
        onDismissRequest = { askDefaults = false },
        title = { Text(T.defaultReminders) },
        text = {
            Text(T.defaultRemindersExplained(missingReminders))
        },
        confirmButton = {
            if (missingReminders > 0) TextButton({ askDefaults = false; onDefaults() }) { Text(T.setUp) }
            else TextButton({ askDefaults = false }) { Text(T.ok) }
        },
        dismissButton = { if (missingReminders > 0) TextButton({ askDefaults = false }) { Text(T.cancel) } },
    )
}

/** The round icon of a countdown: a cake for birthdays, a burst for the rest. */
@Composable
fun CountdownIcon(birthday: Boolean, size: Int) {
    val colors = MaterialTheme.colorScheme
    Box(Modifier.size(size.dp).background(if (birthday) colors.primaryContainer else colors.tertiaryContainer, CircleShape), contentAlignment = Alignment.Center) {
        Icon(painterResource(if (birthday) R.drawable.ic_countdown else R.drawable.ic_party), null,
            Modifier.size((size * 0.52f).dp), tint = if (birthday) colors.onPrimaryContainer else colors.onTertiaryContainer)
    }
}

/** A new countdown ([id] null) or a change of one. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CountdownSheet(repo: Repo, id: String?, onClose: () -> Unit) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    var editing by remember { mutableStateOf<Countdown?>(null) }
    var loaded by remember { mutableStateOf(id == null) }
    LaunchedEffect(id) {
        if (id != null) {
            editing = repo.countdown(id)
            if (editing == null) onClose()
            loaded = true
        }
    }
    if (!loaded) return
    fun close() = scope.launch { sheet.hide() }.invokeOnCompletion { onClose() }
    ModalBottomSheet(onDismissRequest = onClose, sheetState = sheet, containerColor = MaterialTheme.colorScheme.surfaceContainerHigh) {
        CountdownForm(
            editing = editing,
            onSave = { cd ->
                repo.scope.launch { repo.saveCountdown(cd); repo.sync() }
                close()
            },
            onDelete = editing?.let { cd -> { repo.scope.launch { repo.deleteCountdown(cd.id); repo.sync() }; close() } },
            onCancel = { close() },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CountdownForm(editing: Countdown?, onSave: (Countdown) -> Unit, onDelete: (() -> Unit)?, onCancel: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    var name by remember { mutableStateOf(editing?.name.orEmpty()) }
    var date by remember { mutableStateOf(editing?.let(::countdownDate)) }
    var yearKnown by remember { mutableStateOf(editing?.yearKnown ?: true) }
    var birthday by remember { mutableStateOf(editing?.isBirthday ?: true) }
    var reminders by remember { mutableStateOf(editing?.reminders?.isNotEmpty() ?: true) }
    var picking by remember { mutableStateOf(false) }
    var confirm by remember { mutableStateOf(false) }

    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).imePadding().padding(start = 20.dp, end = 20.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (editing != null) T.editCountdown else T.newCountdown, Modifier.weight(1f), fontSize = 20.sp, fontWeight = FontWeight.Bold)
            TextButton(onCancel) { Text(T.cancel, fontSize = 15.sp) }
        }
        OutlinedTextField(
            name, { name = it }, Modifier.fillMaxWidth(), label = { Text(T.name) }, singleLine = true,
            shape = RoundedCornerShape(14.dp),
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            colors = OutlinedTextFieldDefaults.colors(unfocusedContainerColor = colors.surface, focusedContainerColor = colors.surface),
        )
        Column {
            HorizontalDivider(color = colors.outlineVariant)
            SwitchRow(T.birthday, birthday) { birthday = it }
            Row(Modifier.fillMaxWidth().height(60.dp).clip(ROW_SHAPE).clickable { picking = true }, verticalAlignment = Alignment.CenterVertically) {
                Text(T.dateLabel, Modifier.weight(1f), fontSize = 16.sp)
                Text(date?.let { if (yearKnown) T.dateWithYear(it) else T.date(it) } ?: T.pick,
                    color = if (date == null) colors.primary else colors.onSurfaceVariant, fontSize = 15.sp)
            }
            HorizontalDivider(color = colors.outlineVariant)
            SwitchRow(if (birthday) T.yearOfBirthKnown else T.withYear, yearKnown) { yearKnown = it }
            SwitchRow(T.reminders, reminders, T.defaultRemindersShort) { reminders = it }
        }
        Button(
            onClick = {
                val now = Instant.now()
                val day = date!!
                val stored = if (yearKnown) day else day.withYear(UNKNOWN_YEAR)
                val list = if (reminders) editing?.reminders?.ifEmpty { null } ?: DEFAULT_COUNTDOWN_REMINDERS else emptyList()
                val base = editing ?: Countdown(id = newId(), name = "", date = "", createdAt = stamp(now), updatedAt = stamp(now))
                onSave(base.copy(
                    name = name.trim(), date = stored.toString(), yearKnown = yearKnown,
                    kind = if (birthday) "birthday" else "other", reminders = list,
                    updatedAt = if (editing != null) stampAfter(editing.updatedAt, now) else stamp(now), rev = null,
                ))
            },
            enabled = name.isNotBlank() && date != null,
            modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp),
        ) { Text(T.save, fontSize = 16.sp, fontWeight = FontWeight.SemiBold) }
        if (onDelete != null) TextButton({ confirm = true }, Modifier.fillMaxWidth()) { Text(T.delete, color = colors.error, fontSize = 15.sp) }
    }
    if (picking) {
        val initial = date ?: LocalDate.now()
        val state = rememberDatePickerState(initialSelectedDateMillis = initial.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli())
        DatePickerDialog(
            onDismissRequest = { picking = false },
            confirmButton = {
                TextButton({
                    state.selectedDateMillis?.let { date = Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate() }
                    picking = false
                }) { Text(T.ok) }
            },
            dismissButton = { TextButton({ picking = false }) { Text(T.cancel) } },
        ) { DatePicker(state, showModeToggle = true) }
    }
    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        title = { Text(T.deleteCountdown) },
        text = { Text(name) },
        confirmButton = { TextButton({ confirm = false; onDelete?.invoke() }) { Text(T.delete, color = colors.error) } },
        dismissButton = { TextButton({ confirm = false }) { Text(T.cancel) } },
    )
}

@Composable
private fun SwitchRow(label: String, value: Boolean, sub: String? = null, onChange: (Boolean) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Column {
        Row(Modifier.fillMaxWidth().height(if (sub != null) 64.dp else 52.dp).clip(ROW_SHAPE).clickable { onChange(!value) }, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(label, fontSize = 16.sp)
                if (sub != null) Text(sub, fontSize = 13.sp, color = colors.onSurfaceVariant)
            }
            Switch(value, onCheckedChange = onChange)
        }
        HorizontalDivider(color = colors.outlineVariant)
    }
}
