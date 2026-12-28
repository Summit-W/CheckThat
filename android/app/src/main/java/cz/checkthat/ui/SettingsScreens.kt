package cz.checkthat.ui

import android.annotation.SuppressLint
import android.app.LocaleManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import cz.checkthat.R
import cz.checkthat.data.Health
import cz.checkthat.data.NotCheckThat
import cz.checkthat.data.Repo
import cz.checkthat.data.SyncStatus
import cz.checkthat.data.normalizeServer
import cz.checkthat.logic.DEFAULT_COUNTDOWN_REMINDERS
import cz.checkthat.logic.StateLine
import cz.checkthat.logic.T
import cz.checkthat.logic.connectProblem
import cz.checkthat.logic.copiesLine
import cz.checkthat.logic.serverLine
import cz.checkthat.logic.stampAfter
import cz.checkthat.reminder.Notifications
import cz.checkthat.reminder.ReminderAccess
import cz.checkthat.reminder.reminderAccess
import cz.checkthat.widget.RangeGroup
import cz.checkthat.widget.WidgetKind
import cz.checkthat.widget.WidgetLook
import cz.checkthat.widget.WidgetLookContent
import cz.checkthat.widget.WidgetLooks
import cz.checkthat.widget.Widgets
import cz.checkthat.widget.changeWidgets
import cz.checkthat.widget.rememberSample
import cz.checkthat.widget.summary
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId
import java.util.Locale

// ── Settings ─────────────────────────────────────────────────

/** What the rows of Settings show. */
data class SettingsState(
    val version: String,
    val server: StateLine,
    /** Null when the server can't be asked */
    val serverVersion: String?,
    /** Null until read */
    val looks: WidgetLooks?,
    /** The looks of the Agenda widgets on the home screen */
    val agendas: List<WidgetLook>,
    /** The launcher can put a widget on the home screen by itself */
    val canAddWidgets: Boolean,
    val access: ReminderAccess,
    /** Null before Android 13, which has no language of an app */
    val language: String?,
)

/** The rows that open something. */
enum class SettingsRow { Server, Look, AgendaRange, AddWidget, Notifications, ExactAlarms, Background, CountdownReminders, Sound, Language, Source }

@Composable
fun SettingsScreen(repo: Repo, onBack: () -> Unit, onServer: () -> Unit, onLook: () -> Unit, onAgendaRange: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val status = settledStatus(repo)
    val health = rememberHealth(repo)
    val access = rememberAccess()
    var now by remember { mutableStateOf(Instant.now()) }
    var dialog by rememberSaveable { mutableStateOf<SettingsRow?>(null) }
    val version by repo.version.collectAsState()
    var looks by remember { mutableStateOf<WidgetLooks?>(null) }
    var agendas by remember { mutableStateOf(emptyList<WidgetLook>()) }
    var missing by remember { mutableStateOf(0) }
    LaunchedEffect(version) { missing = repo.countdowns().count { it.reminders.isEmpty() } }
    LaunchedEffect(status) { now = Instant.now() }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        now = Instant.now()
        repo.scope.launch { repo.sync() }
        // (a widget may have been added or set up meanwhile)
        scope.launch {
            looks = Widgets.looks(context)
            agendas = Widgets.looks(context, WidgetKind.Agenda)
        }
    }
    BackHandler(onBack = onBack)
    SettingsContent(
        SettingsState(
            version = appVersion(context), server = serverLine(status, health?.getOrNull(), now, ZoneId.systemDefault()),
            serverVersion = health?.getOrNull()?.version, looks = looks, agendas = agendas, canAddWidgets = canAddWidgets(context), access = access, language = appLanguage(context),
        ), onBack,
    ) { row ->
        when (row) {
            SettingsRow.Server -> onServer()
            SettingsRow.Look -> onLook()
            SettingsRow.AgendaRange -> onAgendaRange()
            SettingsRow.AddWidget, SettingsRow.CountdownReminders -> dialog = row
            SettingsRow.Notifications, SettingsRow.Sound -> context.openNotificationSettings()
            SettingsRow.ExactAlarms -> context.openExactAlarms()
            SettingsRow.Background -> context.askForBackground()
            SettingsRow.Language -> if (Build.VERSION.SDK_INT >= 33) context.open(Intent(Settings.ACTION_APP_LOCALE_SETTINGS, context.appUri()), context.appDetails())
            SettingsRow.Source -> context.openPage(PROJECT)
        }
    }
    if (dialog == SettingsRow.AddWidget) AddWidgetDialog { dialog = null }
    if (dialog == SettingsRow.CountdownReminders) AlertDialog(
        onDismissRequest = { dialog = null },
        title = { Text(T.countdownReminders) },
        text = { Text(T.defaultRemindersExplained(missing)) },
        confirmButton = {
            TextButton({
                dialog = null
                if (missing > 0) repo.scope.launch { giveDefaultReminders(repo) }
            }) { Text(if (missing > 0) T.setUp else T.ok) }
        },
        dismissButton = { if (missing > 0) TextButton({ dialog = null }) { Text(T.cancel) } },
    )
}

/** Countdowns without reminders get the default ones. */
private suspend fun giveDefaultReminders(repo: Repo) {
    val now = Instant.now()
    repo.countdowns().filter { it.reminders.isEmpty() }.forEach {
        repo.saveCountdown(it.copy(reminders = DEFAULT_COUNTDOWN_REMINDERS, updatedAt = stampAfter(it.updatedAt, now)))
    }
    repo.sync()
}

@Composable
fun SettingsContent(state: SettingsState, onBack: () -> Unit, onOpen: (SettingsRow) -> Unit) = Subpage(T.settings, "CheckThat ${state.version}", onBack) {
    @Composable fun row(row: SettingsRow, icon: Int, title: String, detail: String) = SettingRow(icon, title, detail, onClick = { onOpen(row) })
    /** Something the system doesn't let the app do */
    @Composable fun denied(row: SettingsRow, icon: Int, title: String, detail: String) =
        SettingRow(icon, title, detail, bad = true) { RowButton(T.allow, main = true) { onOpen(row) } }

    GroupTitle(T.server)
    Group { SettingRow(R.drawable.ic_server, state.server.title, state.server.detail, bad = state.server.bad, onClick = { onOpen(SettingsRow.Server) }) }
    GroupTitle(T.homeWidgets)
    Group {
        row(SettingsRow.Look, R.drawable.ic_look, T.look, state.looks?.let { if (it.shared) it.look.summary else T.perWidget }.orEmpty())
        // Agendas that differ are set each on its own, from the home screen
        val ranges = state.agendas.map { it.range to it.backgroundRange }.distinct()
        if (ranges.isNotEmpty()) {
            GroupLine()
            if (ranges.size == 1) row(SettingsRow.AgendaRange, R.drawable.ic_agenda, T.agenda, ranges[0].first.label)
            else SettingRow(R.drawable.ic_agenda, T.agenda, T.perWidget)
        }
        if (state.canAddWidgets) {
            GroupLine()
            row(SettingsRow.AddWidget, R.drawable.ic_add, T.addWidget, widgetNames())
        }
    }
    GroupTitle(T.reminders)
    Group {
        if (!state.access.notifications) {
            denied(SettingsRow.Notifications, R.drawable.ic_bell, T.notifications, T.notificationsOff)
            GroupLine()
        }
        if (!state.access.exactAlarms) {
            denied(SettingsRow.ExactAlarms, R.drawable.ic_clock, T.exactAlarms, T.exactAlarmsOff)
            GroupLine()
        }
        if (state.access.background) SettingRow(R.drawable.ic_background_run, T.backgroundRun, T.unrestricted)
        else denied(SettingsRow.Background, R.drawable.ic_background_run, T.backgroundRun, T.batteryLimited)
        GroupLine()
        row(SettingsRow.CountdownReminders, R.drawable.ic_bell, T.countdownReminders, T.defaultRemindersLong)
        GroupLine()
        row(SettingsRow.Sound, R.drawable.ic_sound, T.sound, T.soundHint)
    }
    GroupTitle(T.about)
    Group {
        if (state.language != null) {
            row(SettingsRow.Language, R.drawable.ic_language, T.language, state.language)
            GroupLine()
        }
        SettingRow(R.drawable.ic_info, T.version, listOfNotNull(T.versionApp(state.version), state.serverVersion?.let(T::versionServer)).joinToString(" · "))
        GroupLine()
        row(SettingsRow.Source, R.drawable.ic_code, T.sourceCode, "GitHub · MIT")
    }
}

// ── the widgets ──────────────────────────────────────────────

@Composable
fun WidgetLookScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    var looks by remember { mutableStateOf<WidgetLooks?>(null) }
    LaunchedEffect(Unit) { looks = Widgets.looks(context) }
    BackHandler(onBack = onBack)
    fun save() = looks?.let { new -> context.changeWidgets { Widgets.setLooks(it, new) } }
    val sample = rememberSample()
    looks?.let { current ->
        WidgetLookContent(current, sample, onLook = { looks = current.copy(look = it) }, onSaveLook = { save() },
            onShared = { looks = current.copy(shared = it); save() }, onBack)
    }
}

/** The ranges of all Agenda widgets, which are the same */
@Composable
fun AgendaRangeScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    var look by remember { mutableStateOf<WidgetLook?>(null) }
    LaunchedEffect(Unit) { look = Widgets.looks(context, WidgetKind.Agenda).firstOrNull() ?: WidgetLook() }
    BackHandler(onBack = onBack)
    look?.let { current ->
        Subpage(T.widgetTitle(T.agenda), current.range.label, onBack) {
            RangeGroup(current) { new ->
                look = new
                context.changeWidgets { Widgets.setRanges(it, new) }
            }
        }
    }
}

// ── the server ───────────────────────────────────────────────

/** What the page of the server shows apart from what is being typed. */
data class ServerState(val subtitle: String, val copies: StateLine, val copiesMissing: Boolean)

@Composable
fun ServerScreen(repo: Repo, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val status = settledStatus(repo)
    val health = rememberHealth(repo)
    var address by rememberSaveable { mutableStateOf(repo.serverUrl) }
    // Null keeps the token this phone has; one being typed isn't saved with the screen
    var token by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    BackHandler(onBack = onBack)
    val now = remember(health) { Instant.now() }
    val zone = ZoneId.systemDefault()
    val line = serverLine(status, null, now, zone)
    val known = health?.getOrNull()
    ServerContent(
        ServerState(
            subtitle = listOfNotNull(line.title, known?.version).joinToString(" · "),
            copies = known?.let { copiesLine(it, now, zone) } ?: StateLine(T.copies, if (health == null) "" else T.copiesUnknown),
            copiesMissing = known?.mirrors?.isEmpty() == true,
        ),
        address, token, busy, error, onBack, onAddress = { address = it }, onToken = { token = it },
        onSave = {
            busy = true
            error = ""
            scope.launch {
                error = tryToConnect(repo, address, token)
                busy = false
                if (error.isEmpty()) onBack()
            }
        },
        onCopies = { context.openPage("$GUIDE#live-copies-of-the-data") },
    )
}

/** Verifies the address and then the token, keeps them and starts a sync. Returns what went wrong, or nothing. */
internal suspend fun tryToConnect(repo: Repo, address: String, token: String?): String {
    val server = normalizeServer(address) ?: return T.notAnAddress
    // (the token goes only to a CheckThat server)
    checkProblem(repo, server).let { if (it.isNotEmpty()) return it }
    repo.connect(server, token).exceptionOrNull()?.let { return connectProblem(it) }
    repo.scope.launch { repo.sync() }
    return ""
}

internal suspend fun checkProblem(repo: Repo, server: String): String =
    repo.checkServer(server).exceptionOrNull()?.let { if (it is NotCheckThat) T.notCheckThat else connectProblem(it) }.orEmpty()

@Composable
fun ServerContent(
    state: ServerState, address: String, token: String?, busy: Boolean, error: String, onBack: () -> Unit,
    onAddress: (String) -> Unit, onToken: (String?) -> Unit, onSave: () -> Unit, onCopies: () -> Unit,
) = Subpage(T.server, state.subtitle, onBack) {
    AddressField(address, onAddress)
    PageHint(T.serverAddressHint)
    Group { SecurityRow() }
    if (token == null) Group { SettingRow(R.drawable.ic_key, T.deviceToken, T.tokenSaved) { RowButton(T.change) { onToken("") } } }
    else {
        TokenField(token, onToken)
        PageHint(T.stepAccessHint)
    }
    Problem(error, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 14.dp))
    WideButton(T.saveAndVerify, Modifier.padding(bottom = 20.dp), enabled = address.isNotBlank() && token?.isBlank() != true, busy = busy, onClick = onSave)
    GroupTitle(T.data)
    Group { SettingRow(R.drawable.ic_copies, state.copies.title, state.copies.detail, bad = state.copies.bad, onClick = if (state.copiesMissing) onCopies else null) }
}

/** What belongs to the field above it */
@Composable
fun PageHint(text: String) = Text(text, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 18.dp), fontSize = 13.sp, lineHeight = 19.sp,
    color = MaterialTheme.colorScheme.onSurfaceVariant)

@Composable
fun AddressField(address: String, onAddress: (String) -> Unit) =
    PageField(T.serverAddress, address, "http://192.168.1.5:16384", KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Uri), onAddress)

@Composable
fun TokenField(token: String, onToken: (String) -> Unit) =
    // (a keyboard for passwords doesn't learn it)
    PageField(T.deviceToken, token, T.tokenPlaceholder, KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Password)) { onToken(it.trim()) }

// ── what the rows ask about ──────────────────────────────────

/** The status without the syncs in between, so that the row doesn't blink with each of them. */
@Composable
private fun settledStatus(repo: Repo): SyncStatus {
    val status by repo.status.collectAsState()
    var settled by remember { mutableStateOf(status) }
    if (status.state != SyncStatus.State.Syncing && settled != status) settled = status
    return settled
}

/** The server's own state, asked for again after every sync. Null until the first answer. */
@Composable
private fun rememberHealth(repo: Repo): Result<Health>? {
    val status by repo.status.collectAsState()
    var health by remember { mutableStateOf<Result<Health>?>(null) }
    LaunchedEffect(status.finished) { health = repo.health() }
    return health
}

/** What the system allows, read again on the way back from its settings. */
@Composable
internal fun rememberAccess(): ReminderAccess {
    val context = LocalContext.current
    var access by remember { mutableStateOf(reminderAccess(context)) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { access = reminderAccess(context) }
    return access
}

fun canAddWidgets(context: Context) = AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported

fun widgetNames() = WidgetKind.entries.joinToString(", ") { it.title }

/** One of the three widgets to put on the home screen; the launcher asks where. */
@Composable
fun AddWidgetDialog(onClose: () -> Unit) {
    val context = LocalContext.current
    AlertDialog(
        onDismissRequest = onClose, title = { Text(T.addWidget) },
        text = {
            Column {
                WidgetKind.entries.forEach { kind ->
                    Text(kind.title, Modifier.fillMaxWidth().clickable(role = Role.Button) {
                        AppWidgetManager.getInstance(context).requestPinAppWidget(ComponentName(context, kind.receiver), null, null)
                        onClose()
                    }.heightIn(min = 48.dp).wrapContentHeight(), fontSize = 16.sp)
                }
            }
        },
        confirmButton = { TextButton(onClose) { Text(T.cancel) } },
    )
}

private fun appVersion(context: Context) = context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()

private fun appLanguage(context: Context): String? {
    if (Build.VERSION.SDK_INT < 33) return null
    val locale = Locale.forLanguageTag(T.code)
    val name = locale.getDisplayLanguage(locale)
    return if (context.getSystemService(LocaleManager::class.java).applicationLocales.isEmpty) T.languageSystem(name) else name
}

private fun Context.appUri() = Uri.fromParts("package", packageName, null)
private fun Context.appDetails() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, appUri())

/** The channel of the reminders, or the whole app when its notifications are off. */
internal fun Context.openNotificationSettings() {
    val all = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
    val on = getSystemService(android.app.NotificationManager::class.java).areNotificationsEnabled()
    if (on) open(Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
        .putExtra(Settings.EXTRA_CHANNEL_ID, Notifications.CHANNEL), all)
    else open(all, appDetails())
}

internal fun Context.openExactAlarms() = open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, appUri()), appDetails())

// (not on Google Play, which would want a reason; reminders on time are one)
@SuppressLint("BatteryLife")
internal fun Context.askForBackground() = open(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, appUri()),
    Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), appDetails())
