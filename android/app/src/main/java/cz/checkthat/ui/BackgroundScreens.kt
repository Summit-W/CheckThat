package cz.checkthat.ui

import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.R
import cz.checkthat.data.ApiException
import cz.checkthat.data.BG_COLORS
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.CalendarFields
import cz.checkthat.data.ColorPick
import cz.checkthat.data.Repo
import cz.checkthat.data.bgArgb
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.T
import cz.checkthat.logic.calendarCount
import cz.checkthat.logic.calendarNameOf
import cz.checkthat.logic.calendarState
import cz.checkthat.logic.eventWhen
import cz.checkthat.logic.DARK_TEXT
import cz.checkthat.logic.PALETTE_SIZE
import cz.checkthat.logic.Wallpaper
import cz.checkthat.logic.colorAt
import cz.checkthat.logic.darkTextOn
import cz.checkthat.logic.freePlace
import cz.checkthat.logic.isOver
import cz.checkthat.logic.moments
import cz.checkthat.logic.repeatLabel
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId

// Background calendars (docs/design/podklady/): their list in the settings, adding and changing one,
// and the read-only detail of an event.

/** The text on a calendar's colour: dark or white, whichever reads better. */
fun textOn(fill: Color): Color = if (darkTextOn(fill.toArgb())) Color(DARK_TEXT) else Color.White

/** The stripe a background event has in place of the check box. */
@Composable
fun BgStripe(color: Long, width: Dp = 5.dp, height: Dp = 26.dp, modifier: Modifier = Modifier) {
    Box(modifier.width(width).height(height).background(Color(color), RoundedCornerShape(width / 2)))
}

// ── the list (nastaveni-podkladu.html) ───────────────────────

@Composable
fun BackgroundCalendarsScreen(repo: Repo, onBack: () -> Unit) {
    val version by repo.version.collectAsState()
    var calendars by remember { mutableStateOf(emptyList<BgCalendar>()) }
    var sheet by remember { mutableStateOf<BgCalendar?>(null) }
    var adding by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    LaunchedEffect(version) { calendars = repo.calendars() }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { scope.launch { repo.sync() } }
    BackHandler(onBack = onBack)
    BackgroundCalendarsContent(
        calendars = calendars,
        now = Instant.now(),
        error = error,
        onBack = onBack,
        onOpen = { sheet = it },
        onAdd = { adding = true },
        onShow = { calendar, show ->
            scope.launch {
                error = repo.updateCalendar(calendar.id, CalendarFields(hidden = !show)).exceptionOrNull()?.let(::problemText).orEmpty()
            }
        },
    )
    if (adding) CalendarSheet(repo, null, calendars, onClose = { adding = false })
    sheet?.let { calendar -> CalendarSheet(repo, calendar, calendars, onClose = { sheet = null }) }
}

@Composable
fun BackgroundCalendarsContent(
    calendars: List<BgCalendar>,
    now: Instant,
    error: String,
    onBack: () -> Unit,
    onOpen: (BgCalendar) -> Unit,
    onAdd: () -> Unit,
    onShow: (BgCalendar, Boolean) -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val zone = ZoneId.systemDefault()
    LazyColumn(
        modifier.fillMaxSize().background(colors.surface).safeDrawingPadding(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 24.dp, bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) {
                    Icon(painterResource(R.drawable.ic_chevron_left), T.back, tint = colors.onSurface)
                }
                Text(T.backgroundCalendars, fontSize = 24.sp, fontWeight = FontWeight.Bold, maxLines = 2)
            }
        }
        item {
            Text(T.backgroundIntro, Modifier.padding(horizontal = 4.dp, vertical = 4.dp), fontSize = 14.sp,
                lineHeight = 20.sp, color = colors.onSurfaceVariant)
        }
        if (error.isNotEmpty()) item { Text(error, Modifier.padding(horizontal = 4.dp), fontSize = 13.sp, color = colors.error) }
        if (calendars.isEmpty()) item {
            Text(T.noCalendars, Modifier.fillMaxWidth().padding(vertical = 20.dp), fontSize = 15.sp, color = colors.onSurfaceVariant)
        }
        items(calendars, key = { it.id }) { calendar -> CalendarCard(calendar, now, zone, onOpen, onShow) }
        item {
            FilledTonalButton(onAdd, Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(16.dp)) {
                Icon(painterResource(R.drawable.ic_add), null, Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text(T.addCalendar, fontSize = 15.sp)
            }
        }
        item {
            Text(T.backgroundHint, Modifier.padding(horizontal = 4.dp), fontSize = 13.sp, lineHeight = 18.sp, color = colors.onSurfaceVariant)
        }
    }
}

@Composable
private fun CalendarCard(calendar: BgCalendar, now: Instant, zone: ZoneId, onOpen: (BgCalendar) -> Unit, onShow: (BgCalendar, Boolean) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(colors.surfaceContainer).clickable { onOpen(calendar) }
            .padding(start = 16.dp, end = 12.dp, top = 12.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(14.dp).alpha(if (calendar.hidden) 0.45f else 1f).background(Color(calendar.argb), CircleShape))
        Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
            Text(calendar.name, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis,
                color = if (calendar.hidden) colors.onSurfaceVariant else colors.onSurface)
            Text(calendarState(calendar, now, zone), fontSize = 13.sp, lineHeight = 17.sp,
                color = if (calendar.errorCode != null) colors.error else colors.onSurfaceVariant)
            Text(calendarCount(calendar, zone), fontSize = 13.sp, color = colors.onSurfaceVariant)
        }
        Switch(!calendar.hidden, { onShow(calendar, it) }, Modifier.semantics { contentDescription = T.showCalendar(calendar.name) })
    }
}

// ── adding and changing one (pridat-podklad.html) ────────────

/** What the form holds. [file] is the chosen file's name and content. */
data class CalendarForm(
    val fromFile: Boolean = false,
    val url: String = "",
    val name: String = "",
    val color: String = BG_COLORS.first(),
    /** The place of a colour from the wallpaper; null for a fixed one */
    val palette: Int? = null,
    val fileName: String? = null,
    val file: ByteArray? = null,
    /** The problem with the address or the file, shown under it */
    val sourceError: String = "",
    val nameError: String = "",
    val error: String = "",
    val busy: Boolean = false,
)

/** A failure in words: the server's reason, or that it can't be reached. */
fun problemText(problem: Throwable): String {
    val api = problem as? ApiException ?: return T.calendarError(null)
    return when {
        api.status == 0 -> T.needsServer
        api.code != null -> T.calendarError(api.code)
        else -> T.serverAnswered(api.status)
    }
}

/** The form after a failure: the reason goes under the field it is about. */
private fun CalendarForm.failed(problem: Throwable): CalendarForm {
    val text = problemText(problem)
    return when ((problem as? ApiException)?.code) {
        "invalid_url", "unreachable", "http_status", "not_ical", "too_large", "too_many_events" ->
            copy(busy = false, sourceError = text, nameError = "", error = "")
        "invalid_name", "name_taken" -> copy(busy = false, nameError = text, sourceError = "", error = "")
        else -> copy(busy = false, error = text, sourceError = "", nameError = "")
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalendarSheet(repo: Repo, editing: BgCalendar?, calendars: List<BgCalendar>, onClose: () -> Unit) {
    val context = LocalContext.current
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    val wallpaper = remember { repo.wallpaper() }
    var form by remember(editing) {
        mutableStateOf(
            if (editing == null) wallpaper.freePlace(calendars).let { CalendarForm(color = wallpaper.colorAt(it), palette = it) }
            else CalendarForm(fromFile = !editing.isUrl, url = editing.url.orEmpty(), name = editing.name,
                color = editing.color, palette = editing.palette)
        )
    }
    var confirmDelete by remember { mutableStateOf(false) }
    fun close() = scope.launch { sheet.hide() }.invokeOnCompletion { onClose() }
    fun run(call: suspend () -> Result<*>, closeAfter: Boolean = true) {
        form = form.copy(busy = true, error = "", sourceError = "", nameError = "")
        scope.launch {
            val problem = call().exceptionOrNull()
            if (problem == null) {
                if (closeAfter) close() else form = form.copy(busy = false)
            } else form = form.failed(problem)
        }
    }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        val name = context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst()) c.getString(0) else null
        } ?: "calendar.ics"
        val bytes = runCatching { context.contentResolver.openInputStream(uri)?.use { it.readBytes() } }.getOrNull()
        if (bytes == null) {
            form = form.copy(sourceError = T.calendarError(null))
            return@rememberLauncherForActivityResult
        }
        if (editing != null) {
            // A newer file goes up at once
            run({ repo.uploadCalendarFile(editing.id, bytes) }, closeAfter = false)
            form = form.copy(fileName = name)
        } else {
            val suggested = calendarNameOf(bytes.decodeToString(), name)
            form = form.copy(fileName = name, file = bytes, sourceError = "",
                name = form.name.ifBlank { suggested })
        }
    }
    ModalBottomSheet(onDismissRequest = onClose, sheetState = sheet, containerColor = MaterialTheme.colorScheme.surfaceContainerHigh) {
        CalendarFormContent(
            form = form,
            editing = editing,
            wallpaper = wallpaper,
            onForm = { form = it },
            onPickFile = { picker.launch(arrayOf("text/calendar", "text/x-vcalendar", "application/ics", "application/octet-stream", "text/plain")) },
            onCancel = { close() },
            onSave = {
                val name = form.name.trim().ifEmpty { null }
                val color = ColorPick(form.color, form.palette)
                if (editing == null) {
                    val file = form.file
                    if (form.fromFile && file != null) run({ repo.addCalendarFile(name, color, form.fileName ?: "calendar.ics", file) })
                    else run({ repo.addCalendar(name, color, form.url.trim()) })
                } else {
                    val recolored = form.palette != editing.palette || form.color != editing.color
                    val fields = CalendarFields(
                        name = name?.takeIf { it != editing.name },
                        color = form.color.takeIf { recolored },
                        palette = form.palette.takeIf { recolored },
                        url = form.url.trim().takeIf { editing.isUrl && it != editing.url.orEmpty() },
                    )
                    if (fields == CalendarFields()) close() else run({ repo.updateCalendar(editing.id, fields) })
                }
            },
            onRefresh = editing?.let { { run({ repo.refreshCalendar(it.id) }, closeAfter = false) } },
            onDelete = editing?.let { { confirmDelete = true } },
        )
    }
    if (confirmDelete && editing != null) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text(T.deleteCalendar) },
        text = { Text(T.deleteCalendarHint) },
        confirmButton = {
            TextButton({ confirmDelete = false; run({ repo.deleteCalendar(editing.id) }) }) {
                Text(T.delete, color = MaterialTheme.colorScheme.error)
            }
        },
        dismissButton = { TextButton({ confirmDelete = false }) { Text(T.cancel) } },
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalendarFormContent(
    form: CalendarForm,
    editing: BgCalendar?,
    wallpaper: Wallpaper,
    onForm: (CalendarForm) -> Unit,
    onPickFile: () -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit,
    onRefresh: (() -> Unit)? = null,
    onDelete: (() -> Unit)? = null,
) {
    val colors = MaterialTheme.colorScheme
    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 20.dp).navigationBarsPadding(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (editing == null) T.addCalendar else T.editCalendar, Modifier.weight(1f), fontSize = 22.sp, fontWeight = FontWeight.Bold)
            TextButton(onCancel) { Text(T.cancel) }
        }
        if (editing == null) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                listOf(false to T.subscription, true to T.uploadedFileChoice).forEachIndexed { i, (file, label) ->
                    SegmentedButton(
                        selected = form.fromFile == file,
                        onClick = { onForm(form.copy(fromFile = file, sourceError = "")) },
                        shape = SegmentedButtonDefaults.itemShape(i, 2),
                    ) { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                }
            }
        }
        if (!form.fromFile) {
            OutlinedTextField(
                form.url, { onForm(form.copy(url = it, sourceError = "")) }, Modifier.fillMaxWidth(),
                label = { Text(T.calendarUrl) }, placeholder = { Text("https://…/calendar.ics") }, singleLine = true,
                isError = form.sourceError.isNotEmpty(),
                supportingText = { Text(form.sourceError.ifEmpty { T.calendarUrlHint }) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                OutlinedButton(onPickFile, Modifier.fillMaxWidth().heightIn(min = 52.dp), shape = RoundedCornerShape(16.dp), enabled = !form.busy) {
                    Icon(painterResource(R.drawable.ic_upload), null, Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(form.fileName ?: if (editing == null) T.pickFile else T.uploadNewer, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                Text(form.sourceError.ifEmpty { T.fileHint }, Modifier.padding(horizontal = 4.dp), fontSize = 12.sp, lineHeight = 16.sp,
                    color = if (form.sourceError.isNotEmpty()) colors.error else colors.onSurfaceVariant)
            }
        }
        OutlinedTextField(
            form.name, { onForm(form.copy(name = it, nameError = "")) }, Modifier.fillMaxWidth(),
            label = { Text(T.name) }, placeholder = { Text(T.nameFromCalendar) }, singleLine = true,
            isError = form.nameError.isNotEmpty(),
            supportingText = if (form.nameError.isNotEmpty()) ({ Text(form.nameError) }) else null,
        )
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Material You", fontSize = 14.sp, color = colors.onSurfaceVariant)
            for (row in (1..PALETTE_SIZE).chunked(PALETTE_SIZE / 2)) ColorRow(row.map { place ->
                val hex = remember(wallpaper, place) { wallpaper.colorAt(place) }
                ColorChoice(hex, T.wallpaperColor(place, PALETTE_SIZE), form.palette == place) { onForm(form.copy(color = hex, palette = place)) }
            })
        }
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(T.fixedColors, fontSize = 14.sp, color = colors.onSurfaceVariant)
            ColorRow(BG_COLORS.mapIndexed { i, hex ->
                ColorChoice(hex, T.colorNames[i], form.palette == null && hex.equals(form.color, ignoreCase = true)) {
                    onForm(form.copy(color = hex, palette = null))
                }
            })
        }
        // How its events will look
        Row(
            Modifier.fillMaxWidth().background(colors.surfaceContainer, RoundedCornerShape(14.dp)).padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.width(20.dp), contentAlignment = Alignment.Center) { BgStripe(bgArgb(form.color)) }
            Text(T.sampleEvent, Modifier.weight(1f).padding(start = 12.dp), fontSize = 15.sp, color = colors.onSurfaceVariant,
                maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text("${T.clock(java.time.LocalTime.of(9, 15))}–${T.clock(java.time.LocalTime.of(10, 45))}",
                fontSize = 14.sp, color = colors.onSurfaceVariant)
        }
        if (form.error.isNotEmpty()) Text(form.error, fontSize = 13.sp, color = colors.error)
        if (editing != null) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (editing.isUrl && onRefresh != null) OutlinedButton(onRefresh, enabled = !form.busy) { Text(T.refreshNow, maxLines = 1) }
            if (!form.fromFile || editing.isUrl) OutlinedButton(onPickFile, enabled = !form.busy) {
                Text(T.uploadNewer, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        val ready = !form.busy && if (editing != null) true else if (form.fromFile) form.file != null else form.url.isNotBlank()
        Button(onSave, Modifier.fillMaxWidth().height(52.dp), enabled = ready, shape = RoundedCornerShape(16.dp)) {
            if (form.busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
            else Text(if (editing == null) T.add else T.save, fontSize = 16.sp)
        }
        if (onDelete != null) TextButton(onDelete, Modifier.fillMaxWidth(), enabled = !form.busy) {
            Text(T.delete, color = colors.error)
        }
    }
}

private class ColorChoice(val hex: String, val label: String, val on: Boolean, val onPick: () -> Unit)

@Composable
private fun ColorRow(choices: List<ColorChoice>) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        choices.forEach { choice ->
            Box(
                Modifier.size(40.dp).clip(CircleShape)
                    .selectable(choice.on, role = Role.RadioButton, onClick = choice.onPick)
                    .semantics { contentDescription = choice.label }
                    .let { if (choice.on) it.border(2.dp, MaterialTheme.colorScheme.onSurface, CircleShape) else it }
                    .padding(5.dp).background(Color(bgArgb(choice.hex)), CircleShape)
            )
        }
    }
}

// ── the detail of an event (detail-udalosti.html) ────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EventDetailSheet(entry: BgEntry, onClose: () -> Unit, onCreateTask: (BgEntry) -> Unit, onHide: (BgEntry) -> Unit) {
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    fun then(action: () -> Unit) = scope.launch { sheet.hide() }.invokeOnCompletion { onClose(); action() }
    ModalBottomSheet(onDismissRequest = onClose, sheetState = sheet, containerColor = MaterialTheme.colorScheme.surfaceContainerHigh) {
        EventDetailContent(entry, LocalDateTime.now(), ZoneId.systemDefault(),
            onCreateTask = { then { onCreateTask(entry) } }, onHide = { then { onHide(entry) } })
    }
}

@Composable
fun EventDetailContent(entry: BgEntry, now: LocalDateTime, zone: ZoneId, onCreateTask: () -> Unit, onHide: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val m = moments(entry.asItem(), zone)
    val over = isOver(entry, now, zone)
    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 16.dp).navigationBarsPadding(),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            BgStripe(entry.color, width = 6.dp, height = 48.dp, modifier = Modifier.padding(top = 2.dp))
            Column(Modifier.padding(start = 14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(entry.title, fontSize = 22.sp, lineHeight = 27.sp, fontWeight = FontWeight.Bold)
                Text(T.readOnly(entry.calendarName), fontSize = 13.sp, color = colors.onSurfaceVariant)
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            m?.let { DetailLine(R.drawable.ic_clock, eventWhen(it) + if (over) " · ${T.over}" else "") }
            entry.event.location.trim().takeIf { it.isNotEmpty() }?.let { DetailLine(R.drawable.ic_place, it) }
            entry.event.rrule?.takeIf { it.isNotBlank() }?.let { DetailLine(R.drawable.ic_repeat, repeatLabel(it)) }
            entry.event.notes.trim().takeIf { it.isNotEmpty() }?.let { DetailLine(R.drawable.ic_notes, it) }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(colors.outlineVariant))
        FilledTonalButton(onCreateTask, Modifier.fillMaxWidth().heightIn(min = 52.dp), shape = RoundedCornerShape(16.dp)) {
            Icon(painterResource(R.drawable.ic_add), null, Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(T.createTask, fontSize = 15.sp)
        }
        Text(T.createTaskHint, Modifier.padding(horizontal = 4.dp), fontSize = 12.sp, lineHeight = 16.sp, color = colors.onSurfaceVariant)
        TextButton(onHide, Modifier.fillMaxWidth()) { Text(T.hideCalendar(entry.calendarName), maxLines = 1, overflow = TextOverflow.Ellipsis) }
    }
}

@Composable
private fun DetailLine(icon: Int, text: String) {
    val colors = MaterialTheme.colorScheme
    Row(verticalAlignment = Alignment.Top) {
        Icon(painterResource(icon), null, Modifier.padding(top = 1.dp).size(18.dp), tint = colors.onSurfaceVariant)
        Text(text, Modifier.padding(start = 14.dp), fontSize = 15.sp, lineHeight = 21.sp, color = colors.onSurface)
    }
}
