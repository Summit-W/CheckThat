package cz.checkthat.ui

import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.material3.ButtonColors
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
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
import cz.checkthat.logic.moved
import cz.checkthat.logic.repeatLabel
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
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
    // (null until loaded)
    var loaded by remember { mutableStateOf<List<BgCalendar>?>(null) }
    val calendars = loaded.orEmpty()
    var sheet by remember { mutableStateOf<BgCalendar?>(null) }
    var adding by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    // The ids picked in the selection; null outside it
    var selected by remember { mutableStateOf<Set<String>?>(null) }
    var confirmDelete by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    // Orders go to the server one after another, only the newest of those waiting
    val ordering = remember { Mutex() }
    var newestOrder by remember { mutableStateOf(emptyList<String>()) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(version) {
        val now = repo.calendars()
        loaded = now
        // One deleted on another device can't stay selected
        selected = selected?.filter { id -> now.any { it.id == id } }?.toSet()
        if (selected.isNullOrEmpty()) confirmDelete = false
    }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { scope.launch { repo.sync() } }
    BackHandler { if (selected != null) selected = null else onBack() }
    BackgroundCalendarsContent(
        calendars = loaded,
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
        selected = selected,
        onSelect = { selected = it; error = "" },
        onDelete = { confirmDelete = true },
        deleting = deleting,
        onOrder = { ids ->
            // Shown at once; back in the old order when the server doesn't take it
            loaded = calendars.sortedBy { ids.indexOf(it.id) }
            newestOrder = ids
            scope.launch {
                // Finished even when the screen is left
                withContext(NonCancellable) {
                    ordering.withLock {
                        if (ids !== newestOrder) return@withLock
                        val problem = repo.orderCalendars(ids).exceptionOrNull()
                        if (ids !== newestOrder) return@withLock
                        error = problem?.let(::problemText).orEmpty()
                        if (problem != null) loaded = repo.calendars()
                    }
                }
            }
        },
    )
    if (adding) CalendarSheet(repo, null, calendars, onClose = { adding = false })
    sheet?.let { calendar -> CalendarSheet(repo, calendar, calendars, onClose = { sheet = null }) }
    val picked = selected.orEmpty()
    if (confirmDelete && picked.isNotEmpty()) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text(T.deleteCalendars(picked.size)) },
        text = { Text(T.deleteCalendarsHint) },
        confirmButton = {
            TextButton({
                confirmDelete = false
                deleting = true
                scope.launch {
                    val failed = withContext(NonCancellable) { repo.deleteCalendars(picked) }
                    // What the server didn't delete stays selected, with the reason above (unless the selection was left)
                    selected = selected?.let { it - picked + failed.keys }?.ifEmpty { null }
                    error = failed.values.firstOrNull()?.let(::problemText).orEmpty()
                    deleting = false
                }
            }) { Text(T.delete, color = MaterialTheme.colorScheme.error) }
        },
        dismissButton = { TextButton({ confirmDelete = false }) { Text(T.cancel) } },
    )
}

@Composable
fun BackgroundCalendarsContent(
    /** null until loaded */
    calendars: List<BgCalendar>?,
    now: Instant,
    error: String,
    onBack: () -> Unit,
    onOpen: (BgCalendar) -> Unit,
    onAdd: () -> Unit,
    onShow: (BgCalendar, Boolean) -> Unit,
    modifier: Modifier = Modifier,
    /** The ids picked for deleting; null outside the selection, which holding a card starts */
    selected: Set<String>? = null,
    onSelect: (Set<String>?) -> Unit = {},
    onDelete: () -> Unit = {},
    deleting: Boolean = false,
    onOrder: (List<String>) -> Unit = {},
) {
    val colors = MaterialTheme.colorScheme
    val zone = ZoneId.systemDefault()
    val list = rememberLazyListState()
    val drag = rememberDragOrder(list)
    val ids = calendars.orEmpty().map { it.id }
    fun shown(calendars: List<BgCalendar>) = drag.order?.let { order -> calendars.sortedBy { c -> order.indexOf(c.id).let { if (it < 0) order.size else it } } } ?: calendars
    Column(modifier.fillMaxSize().background(colors.surface).safeDrawingPadding()) {
        SubpageHeader(
            T.backgroundCalendars,
            calendars?.let { if (it.isEmpty()) T.noCalendars else T.calendarsShown(it.count { c -> !c.hidden }, it.size) }.orEmpty(),
            onBack, selection = selected?.let { picked -> {
                // (the box in line with those of the cards, 44 dp wide as the back tile)
                Checkbox(ids.isNotEmpty() && picked.size == ids.size, { onSelect(if (it) ids.toSet() else emptySet()) },
                    Modifier.offset(x = (-12).dp).width(44.dp).semantics { contentDescription = T.selectAll })
                SubpageTitle(T.selectedCount(picked.size))
                TextButton({ onSelect(null) }, Modifier.offset(x = 12.dp)) { Text(T.cancel) }
            } },
        )
        Problem(error, Modifier.padding(horizontal = TEXT_MARGIN, vertical = 6.dp))
        Box(Modifier.weight(1f)) { ListOrEmpty(calendars, { NoCalendars(onAdd) }) { filled -> LazyColumn(
            Modifier.fillMaxSize(), state = list,
            contentPadding = PaddingValues(top = 6.dp, bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item {
                Text(T.backgroundIntro, Modifier.padding(horizontal = TEXT_MARGIN, vertical = 4.dp), fontSize = 14.sp,
                    lineHeight = 20.sp, color = colors.onSurfaceVariant)
            }
            items(shown(filled), key = { it.id }) { calendar ->
                val row = draggedRow(drag, calendar.id)
                val at = ids.indexOf(calendar.id)
                CalendarCard(
                    calendar, now, zone, picked = selected?.contains(calendar.id), onOpen, onShow,
                    onHold = { onSelect(setOf(calendar.id)) },
                    onSelect = { on -> selected?.let { onSelect(if (on) it + calendar.id else it - calendar.id) } },
                    onUp = if (at > 0) ({ onOrder(ids.moved(at, at - 1)) }) else null,
                    onDown = if (at < ids.lastIndex) ({ onOrder(ids.moved(at, at + 1)) }) else null,
                    handle = Modifier.dragHandle(drag, calendar.id, ids, onOrder), row,
                )
            }
            if (selected == null) {
                item(key = "add") {
                    AddCalendarButton(onAdd, row(), ButtonDefaults.filledTonalButtonColors(colors.surfaceContainerHigh, colors.onSurface))
                }
                item(key = "hint") {
                    Text(T.backgroundHint, row().padding(horizontal = TEXT_MARGIN), fontSize = 13.sp, lineHeight = 18.sp, color = colors.onSurfaceVariant)
                }
            }
        } } }
        AnimatedVisibility(selected != null, enter = opening, exit = closing) { Box(Modifier.fillMaxWidth().background(colors.surfaceContainer).padding(horizontal = FIELD_MARGIN, vertical = 8.dp)) {
            TextButton(onDelete, Modifier.fillMaxWidth().height(48.dp), enabled = !selected.isNullOrEmpty() && !deleting,
                colors = ButtonDefaults.textButtonColors(contentColor = colors.error)) {
                if (deleting) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp) else Text(T.delete, fontSize = 16.sp)
            }
        } }
    }
}

@Composable
private fun AddCalendarButton(onAdd: () -> Unit, modifier: Modifier = Modifier, colors: ButtonColors = ButtonDefaults.buttonColors()) =
    Button(onAdd, modifier.fillMaxWidth().padding(horizontal = ROW_MARGIN).height(52.dp), shape = ROW_SHAPE, colors = colors) {
        Text(T.addCalendar, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
    }

@Composable
private fun NoCalendars(onAdd: () -> Unit) = Column(
    Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 88.dp, bottom = 32.dp), horizontalAlignment = Alignment.CenterHorizontally,
) {
    val colors = MaterialTheme.colorScheme
    Box(Modifier.size(88.dp).background(colors.surfaceContainerHigh, CircleShape), contentAlignment = Alignment.Center) {
        Icon(painterResource(R.drawable.ic_calendar_link), null, Modifier.size(44.dp), tint = colors.primary)
    }
    Text(T.connectCalendar, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 20.dp, bottom = 8.dp),
        fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
    Text(T.backgroundIntro, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 28.dp),
        fontSize = 14.sp, lineHeight = 20.sp, color = colors.onSurfaceVariant, textAlign = TextAlign.Center)
    AddCalendarButton(onAdd)
}

/**
 * One calendar. In the selection ([picked] isn't null) it has a check box in front and a handle to drag in place of
 * the switch; holding the card starts it.
 */
@Composable
private fun CalendarCard(
    calendar: BgCalendar, now: Instant, zone: ZoneId, picked: Boolean?, onOpen: (BgCalendar) -> Unit, onShow: (BgCalendar, Boolean) -> Unit,
    onHold: () -> Unit, onSelect: (Boolean) -> Unit, onUp: (() -> Unit)?, onDown: (() -> Unit)?, handle: Modifier, modifier: Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val selecting = picked != null
    // (as it was, while the box goes away)
    var ticked by remember { mutableStateOf(picked == true) }
    if (picked != null && ticked != picked) ticked = picked
    val fill by animateColorAsState(if (picked == true) colors.surfaceContainerHighest else colors.surfaceContainer, small(), label = "card")
    // The box and the handle have their own empty space around
    val startGap by animateDpAsState(if (selecting) 2.dp else 0.dp, small(), label = "start")
    val endGap by animateDpAsState(if (selecting) 16.dp else 0.dp, small(), label = "end")
    val click =
        // (holding vibrates by itself)
        if (!selecting) Modifier.combinedClickable(onLongClick = onHold) { onOpen(calendar) }
        else Modifier.toggleable(picked == true, role = Role.Checkbox, onValueChange = onSelect)
            // Dragging is out of reach for a screen reader
            .semantics {
                customActions = listOfNotNull(
                    onUp?.let { CustomAccessibilityAction(T.moveUp) { it(); true } },
                    onDown?.let { CustomAccessibilityAction(T.moveDown) { it(); true } },
                )
            }
    Row(modifier.tile(click, startGap, endGap, fill).padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        AnimatedVisibility(selecting, enter = fadeIn(small()) + expandHorizontally(small()), exit = fadeOut(small()) + shrinkHorizontally(small())) {
            Checkbox(ticked, null, Modifier.padding(end = 14.dp))
        }
        CalendarInfo(calendar, now, zone)
        AnimatedContent(selecting, label = "control", transitionSpec = { crossfade() }, contentAlignment = Alignment.CenterEnd) {
            if (it) Box(handle.size(48.dp).testTag("handle"), contentAlignment = Alignment.Center) {
                Icon(painterResource(R.drawable.ic_drag), null, tint = colors.onSurfaceVariant)
            }
            else Switch(!calendar.hidden, { show -> if (!selecting) onShow(calendar, show) }, Modifier.semantics { contentDescription = T.showCalendar(calendar.name) })
        }
    }
}

@Composable
private fun RowScope.CalendarInfo(calendar: BgCalendar, now: Instant, zone: ZoneId) {
    val colors = MaterialTheme.colorScheme
    Box(Modifier.size(14.dp).alpha(if (calendar.hidden) 0.45f else 1f).background(Color(calendar.argb), CircleShape))
    Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
        Text(calendar.name, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis,
            color = if (calendar.hidden) colors.onSurfaceVariant else colors.onSurface)
        // (a number stays with its unit)
        Text(calendarState(calendar, now, zone).replace(Regex("(\\d) (?=\\p{L})"), "$1\u00A0"), fontSize = 13.sp, lineHeight = 17.sp,
            color = if (calendar.errorCode != null) colors.error else colors.onSurfaceVariant)
        Text(calendarCount(calendar, zone), fontSize = 13.sp, color = colors.onSurfaceVariant)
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
        )
    }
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
) {
    val colors = MaterialTheme.colorScheme
    Column(
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(bottom = 20.dp).navigationBarsPadding(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(Modifier.padding(start = TEXT_MARGIN, end = FIELD_MARGIN), verticalAlignment = Alignment.CenterVertically) {
            Text(if (editing == null) T.addCalendar else T.editCalendar, Modifier.weight(1f), fontSize = 22.sp, fontWeight = FontWeight.Bold)
            TextButton(onCancel) { Text(T.cancel) }
        }
        if (editing == null) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN)) {
                listOf(false to T.subscription, true to T.uploadedFileChoice).forEachIndexed { i, (file, label) ->
                    SegmentedButton(
                        selected = form.fromFile == file,
                        onClick = { onForm(form.copy(fromFile = file, sourceError = "")) },
                        shape = SegmentedButtonDefaults.itemShape(i, 2),
                    ) { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                }
            }
        }
        AnimatedContent(form.fromFile, label = "source", transitionSpec = { fadeThrough() }) { fromFile -> if (!fromFile) {
            OutlinedTextField(
                form.url, { onForm(form.copy(url = it, sourceError = "")) }, Modifier.animateContentSize(appearing()).fillMaxWidth().padding(horizontal = FIELD_MARGIN),
                label = { Text(T.calendarUrl) }, placeholder = { Text("https://…/calendar.ics") }, singleLine = true,
                isError = form.sourceError.isNotEmpty(),
                supportingText = { Text(form.sourceError.ifEmpty { T.calendarUrlHint }) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                OutlinedButton(onPickFile, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).heightIn(min = 52.dp), shape = RoundedCornerShape(16.dp), enabled = !form.busy) {
                    Icon(painterResource(R.drawable.ic_upload), null, Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(form.fileName ?: if (editing == null) T.pickFile else T.uploadNewer, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                Text(form.sourceError.ifEmpty { T.fileHint }, Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 12.sp, lineHeight = 16.sp,
                    color = if (form.sourceError.isNotEmpty()) colors.error else colors.onSurfaceVariant)
            }
        } }
        OutlinedTextField(
            form.name, { onForm(form.copy(name = it, nameError = "")) }, Modifier.animateContentSize(appearing()).fillMaxWidth().padding(horizontal = FIELD_MARGIN),
            label = { Text(T.name) }, placeholder = { Text(T.nameFromCalendar) }, singleLine = true,
            isError = form.nameError.isNotEmpty(),
            supportingText = if (form.nameError.isNotEmpty()) ({ Text(form.nameError) }) else null,
        )
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Material You", Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 14.sp, color = colors.onSurfaceVariant)
            for (row in (1..PALETTE_SIZE).chunked(PALETTE_SIZE / 2)) ColorRow(row.map { place ->
                val hex = remember(wallpaper, place) { wallpaper.colorAt(place) }
                ColorChoice(hex, T.wallpaperColor(place, PALETTE_SIZE), form.palette == place) { onForm(form.copy(color = hex, palette = place)) }
            })
        }
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(T.fixedColors, Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 14.sp, color = colors.onSurfaceVariant)
            ColorRow(BG_COLORS.mapIndexed { i, hex ->
                ColorChoice(hex, T.colorNames[i], form.palette == null && hex.equals(form.color, ignoreCase = true)) {
                    onForm(form.copy(color = hex, palette = null))
                }
            })
        }
        // How its events will look
        Row(
            Modifier.tile(startGap = 0.dp, fill = colors.surfaceContainer).padding(vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BgStripe(bgArgb(form.color))
            Text(T.sampleEvent, Modifier.weight(1f).padding(start = 12.dp), fontSize = 15.sp, color = colors.onSurfaceVariant,
                maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text("${T.clock(java.time.LocalTime.of(9, 15))}–${T.clock(java.time.LocalTime.of(10, 45))}",
                fontSize = 14.sp, color = colors.onSurfaceVariant)
        }
        if (editing != null) Row(Modifier.padding(horizontal = FIELD_MARGIN), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (editing.isUrl && onRefresh != null) OutlinedButton(onRefresh, enabled = !form.busy) { Text(T.refreshNow, maxLines = 1) }
            if (!form.fromFile || editing.isUrl) OutlinedButton(onPickFile, enabled = !form.busy) {
                Text(T.uploadNewer, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        val ready = !form.busy && if (editing != null) true else if (form.fromFile) form.file != null else form.url.isNotBlank()
        Column {
            Problem(form.error, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 12.dp))
            Button(onSave, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).height(52.dp), enabled = ready, shape = RoundedCornerShape(16.dp)) {
                if (form.busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
                else Text(if (editing == null) T.add else T.save, fontSize = 16.sp)
            }
        }
    }
}

private class ColorChoice(val hex: String, val label: String, val on: Boolean, val onPick: () -> Unit)

@Composable
private fun ColorRow(choices: List<ColorChoice>) {
    // (the circles are 5 dp inside their selection ring)
    Row(Modifier.fillMaxWidth().padding(horizontal = ROW_MARGIN + ROW_PADDING - 5.dp), horizontalArrangement = Arrangement.SpaceBetween) {
        choices.forEach { choice ->
            val ring by animateFloatAsState(if (choice.on) 1f else 0f, small(), label = "ring")
            Box(
                Modifier.size(40.dp).clip(CircleShape)
                    .selectable(choice.on, role = Role.RadioButton, onClick = choice.onPick)
                    .semantics { contentDescription = choice.label }
                    .let { if (ring > 0) it.border(2.dp, MaterialTheme.colorScheme.onSurface.copy(alpha = ring), CircleShape) else it }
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
        Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(bottom = 16.dp).navigationBarsPadding(),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        val edge = Modifier.padding(horizontal = ROW_MARGIN + ROW_PADDING)
        Row(edge, verticalAlignment = Alignment.Top) {
            BgStripe(entry.color, width = 6.dp, height = 48.dp, modifier = Modifier.padding(top = 2.dp))
            Column(Modifier.padding(start = 14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(entry.title, fontSize = 22.sp, lineHeight = 27.sp, fontWeight = FontWeight.Bold)
                Text(T.readOnly(entry.calendarName), fontSize = 13.sp, color = colors.onSurfaceVariant)
            }
        }
        Column(edge, verticalArrangement = Arrangement.spacedBy(10.dp)) {
            m?.let { DetailLine(R.drawable.ic_clock, eventWhen(it) + if (over) " · ${T.over}" else "") }
            entry.event.location.trim().takeIf { it.isNotEmpty() }?.let { DetailLine(R.drawable.ic_place, it) }
            entry.event.rrule?.takeIf { it.isNotBlank() }?.let { DetailLine(R.drawable.ic_repeat, repeatLabel(it)) }
            entry.event.notes.trim().takeIf { it.isNotEmpty() }?.let { DetailLine(R.drawable.ic_notes, it) }
        }
        RowLine()
        FilledTonalButton(onCreateTask, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).heightIn(min = 52.dp), shape = RoundedCornerShape(16.dp)) {
            Icon(painterResource(R.drawable.ic_add), null, Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(T.createTask, fontSize = 15.sp)
        }
        Text(T.createTaskHint, Modifier.padding(horizontal = TEXT_MARGIN), fontSize = 12.sp, lineHeight = 16.sp, color = colors.onSurfaceVariant)
        TextButton(onHide, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN)) { Text(T.hideCalendar(entry.calendarName), maxLines = 1, overflow = TextOverflow.Ellipsis) }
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
