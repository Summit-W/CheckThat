package cz.checkthat.ui

import cz.checkthat.logic.T
import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.data.ApiException
import cz.checkthat.data.CalendarFields
import cz.checkthat.data.Item
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.Draft
import cz.checkthat.logic.Shared
import cz.checkthat.logic.draftForEvent
import cz.checkthat.logic.draftForShared
import cz.checkthat.logic.splitShared
import java.time.LocalDateTime
import android.widget.Toast
import java.time.ZoneId
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.LocalDate
import cz.checkthat.data.Repo
import cz.checkthat.data.normalizeServer
import cz.checkthat.repo
import cz.checkthat.widget.Widgets
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

/** What the app was opened for from outside: a new item (also from shared text), an item or a countdown (from a reminder), a tab. */
sealed interface Request {
    data class New(val day: LocalDate? = null) : Request
    data class Share(val shared: Shared) : Request
    data class OpenItem(val id: String) : Request
    data class OpenCountdown(val id: String) : Request
    data class OpenEvent(val calendarId: String, val uid: String, val occurrence: String) : Request
    data class Calendar(val day: LocalDate? = null) : Request
    data object Countdowns : Request
}

class MainActivity : ComponentActivity() {
    private val requests = MutableStateFlow<Request?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) requests.value = request(intent)
        repo.scope.launch { Widgets.followPalette(applicationContext) }
        setContent { CheckThatTheme { AppRoot(repo, requests) } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        request(intent)?.let { requests.value = it }
    }

    private fun request(intent: Intent): Request? {
        if (intent.action == Intent.ACTION_SEND) {
            val shared = splitShared(intent.getStringExtra(Intent.EXTRA_SUBJECT), intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString())
            return shared?.let { Request.Share(it) }
        }
        intent.getStringExtra(EXTRA_ITEM)?.let { return Request.OpenItem(it) }
        intent.getStringExtra(EXTRA_COUNTDOWN)?.let { return Request.OpenCountdown(it) }
        val calendar = intent.getStringExtra(EXTRA_EVENT_CALENDAR)
        val uid = intent.getStringExtra(EXTRA_EVENT_UID)
        val occurrence = intent.getStringExtra(EXTRA_EVENT_OCCURRENCE)
        if (calendar != null && uid != null && occurrence != null) return Request.OpenEvent(calendar, uid, occurrence)
        val day = intent.getStringExtra(EXTRA_DAY)?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        if (intent.getBooleanExtra(EXTRA_NEW, false)) return Request.New(day)
        return when (intent.getStringExtra(EXTRA_TAB)) {
            "calendar" -> Request.Calendar(day)
            "countdowns" -> Request.Countdowns
            else -> null
        }
    }

    companion object {
        const val EXTRA_NEW = "new"
        const val EXTRA_DAY = "day"
        const val EXTRA_ITEM = "item"
        const val EXTRA_COUNTDOWN = "countdown"
        const val EXTRA_TAB = "tab"
        const val EXTRA_EVENT_CALENDAR = "event_calendar"
        const val EXTRA_EVENT_UID = "event_uid"
        const val EXTRA_EVENT_OCCURRENCE = "event_occurrence"
    }
}

private enum class Tab(val icon: Int) {
    Agenda(R.drawable.ic_agenda),
    Calendar(R.drawable.ic_calendar),
    Countdowns(R.drawable.ic_countdown);

    val label: String get() = when (this) {
        Agenda -> T.agenda
        Calendar -> T.calendar
        Countdowns -> T.countdowns
    }
}

/** The whole screens, in the order one opens from another. */
private enum class Screen { Tabs, Calendars, Server }

@Composable
internal fun AppRoot(repo: Repo, requests: MutableStateFlow<Request?>) {
    var configured by remember { mutableStateOf(repo.isConfigured) }
    var editingServer by remember { mutableStateOf(false) }
    var calendarsOpen by rememberSaveable { mutableStateOf(false) }
    // Where the lists of the tabs are scrolled to
    val tabs = rememberSaveableStateHolder()
    var tab by rememberSaveable { mutableStateOf(Tab.Agenda) }
    // Taps on the page that is already open
    val again = remember { Tab.entries.associateWith { MutableSharedFlow<Unit>(extraBufferCapacity = 1) } }
    var adding by rememberSaveable { mutableStateOf(false) }
    var addingDay by rememberSaveable { mutableStateOf<String?>(null) }
    var editingId by rememberSaveable { mutableStateOf<String?>(null) }
    var editing by remember { mutableStateOf<Item?>(null) }
    var countdownSheet by rememberSaveable { mutableStateOf<String?>(null) }
    var calendarDay by rememberSaveable { mutableStateOf<String?>(null) }
    var event by remember { mutableStateOf<BgEntry?>(null) }
    var taskFrom by remember { mutableStateOf<Draft?>(null) }
    // The form for shared text reopens after the screen turns (with the shared text, not
    // edits, as the other forms); saved only once confirmed
    var sharedTitle by rememberSaveable { mutableStateOf<String?>(null) }
    var sharedNotes by rememberSaveable { mutableStateOf("") }
    val context = LocalContext.current
    val screen = if (!configured || editingServer) Screen.Server else if (calendarsOpen) Screen.Calendars else Screen.Tabs
    if (screen != Screen.Server) AskForNotifications()
    if (screen != Screen.Server) LaunchedEffect(Unit) {
        requests.collect { request ->
            when (request) {
                is Request.OpenEvent -> event = repo.backgroundEntry(request.calendarId, request.uid, request.occurrence)
                is Request.New -> { adding = true; addingDay = request.day?.toString() }
                is Request.Share -> { sharedTitle = request.shared.title; sharedNotes = request.shared.notes }
                is Request.OpenItem -> editingId = request.id
                is Request.OpenCountdown -> { tab = Tab.Countdowns; countdownSheet = request.id }
                is Request.Calendar -> { tab = Tab.Calendar; request.day?.let { calendarDay = it.toString() } }
                Request.Countdowns -> tab = Tab.Countdowns
                null -> {}
            }
            if (request != null) requests.value = null
        }
    }
    LaunchedEffect(editingId) { editing = editingId?.let { repo.item(it) }?.takeIf { it.deletedAt == null } }
    val openSettings = { editingServer = true }
    val showEvent: (BgEntry) -> Unit = { event = it }
    if (screen != Screen.Server) event?.let { entry ->
        EventDetailSheet(
            entry, onClose = { event = null },
            onCreateTask = { taskFrom = draftForEvent(it, ZoneId.systemDefault()) },
            onHide = {
                repo.scope.launch {
                    val problem = repo.updateCalendar(it.calendarId, CalendarFields(hidden = true)).exceptionOrNull()
                    if (problem != null) withContext(Dispatchers.Main) {
                        Toast.makeText(context, problemText(problem), Toast.LENGTH_LONG).show()
                    }
                }
            },
        )
    }
    if (screen != Screen.Server) taskFrom?.let { draft -> NewItemSheet(repo, onClose = { taskFrom = null }, start = draft) }
    if (screen != Screen.Server) sharedTitle?.let { title ->
        val start = remember(title, sharedNotes) { draftForShared(Shared(title, sharedNotes), LocalDateTime.now()) }
        NewItemSheet(repo, onClose = { sharedTitle = null; sharedNotes = "" }, start = start)
    }
    val colors = MaterialTheme.colorScheme
    val shift = with(LocalDensity.current) { 12.dp.roundToPx() }
    AnimatedContent(screen, Modifier.background(colors.surface), label = "screen", transitionSpec = { screenChange(targetState > initialState, shift) }) { current ->
        when (current) {
            Screen.Server -> SetupScreen(repo, canGoBack = configured, onDone = { configured = true; editingServer = false })
            Screen.Calendars -> BackgroundCalendarsScreen(repo, onBack = { calendarsOpen = false })
            Screen.Tabs -> Scaffold(
                containerColor = colors.surface,
                bottomBar = {
                    NavigationBar(containerColor = colors.surfaceContainer) {
                        Tab.entries.forEach { t ->
                            NavigationBarItem(
                                selected = tab == t, onClick = { if (tab == t) again.getValue(t).tryEmit(Unit) else tab = t },
                                modifier = if (tab == t) Modifier.semantics { onClick(if (t == Tab.Calendar) T.goToThisWeek else T.goToStart, null) } else Modifier,
                                icon = { Icon(painterResource(t.icon), null, Modifier.size(22.dp)) },
                                label = { Text(t.label, fontSize = 12.sp) },
                                colors = NavigationBarItemDefaults.colors(indicatorColor = colors.secondaryContainer),
                            )
                        }
                    }
                },
                floatingActionButton = {
                    FloatingActionButton(
                        onClick = {
                            when (tab) {
                                Tab.Countdowns -> countdownSheet = ""
                                Tab.Calendar -> { adding = true; addingDay = calendarDay }
                                Tab.Agenda -> { adding = true; addingDay = null }
                            }
                        }, shape = RoundedCornerShape(18.dp),
                        containerColor = colors.primary, contentColor = colors.onPrimary,
                        modifier = Modifier.size(60.dp),
                    ) { Icon(painterResource(R.drawable.ic_add), if (tab == Tab.Countdowns) T.newCountdown else T.newItem, Modifier.size(26.dp)) }
                },
            ) { padding ->
                val modifier = Modifier.padding(padding)
                AnimatedContent(tab, label = "tab", transitionSpec = { fadeThrough() }) { shown -> tabs.SaveableStateProvider(shown) { when (shown) {
                    Tab.Agenda -> AgendaScreen(repo, onSettings = openSettings,
                        onOpen = { editingId = it }, onEvent = showEvent, modifier = modifier, tappedAgain = again.getValue(shown))
                    Tab.Calendar -> CalendarScreen(repo, calendarDay?.let(LocalDate::parse), onDay = { calendarDay = it?.toString() },
                        onOpen = { editingId = it }, onEvent = showEvent, onCalendars = { calendarsOpen = true }, onSettings = openSettings,
                        modifier = modifier, tappedAgain = again.getValue(shown))
                    Tab.Countdowns -> CountdownsScreen(repo, onOpen = { countdownSheet = it }, onSettings = openSettings,
                        modifier = modifier, tappedAgain = again.getValue(shown))
                } } }
            }
        }
    }
    if (screen != Screen.Tabs) return
    if (adding) NewItemSheet(repo, onClose = { adding = false; addingDay = null }, day = addingDay?.let(LocalDate::parse))
    editing?.let { item -> NewItemSheet(repo, onClose = { editingId = null; editing = null }, editing = item) }
    countdownSheet?.let { id -> CountdownSheet(repo, id.ifEmpty { null }, onClose = { countdownSheet = null }) }
}

@Composable
private fun AskForNotifications() {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
}

@Composable
fun SetupScreen(repo: Repo, canGoBack: Boolean, onDone: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val scope = rememberCoroutineScope()
    var address by rememberSaveable { mutableStateOf(repo.serverUrl) }
    var token by rememberSaveable { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }

    BackHandler(canGoBack) { onDone() }
    Column(
        Modifier.fillMaxSize().background(colors.surface).safeDrawingPadding().padding(vertical = 20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text("CheckThat", Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 24.dp), fontSize = 30.sp, fontWeight = FontWeight.Bold)
        Text(T.connectIntro, Modifier.padding(horizontal = TEXT_MARGIN), color = colors.onSurfaceVariant)
        OutlinedTextField(
            address, { address = it }, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN), label = { Text(T.serverAddress) },
            placeholder = { Text("http://192.168.1.5:16384") }, supportingText = { Text(T.serverAddressHint) }, singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
        )
        OutlinedTextField(
            token, { token = it.trim() }, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN), label = { Text(T.deviceToken) }, singleLine = true,
            supportingText = { Text(T.deviceTokenHint) },
        )
        Column {
        Problem(error, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 14.dp))
        Button(
            onClick = {
                val server = normalizeServer(address)
                if (server == null) {
                    error = T.notAnAddress
                    return@Button
                }
                busy = true
                error = ""
                scope.launch {
                    val result = repo.connect(server, token)
                    val problem = result.exceptionOrNull()
                    if (problem == null) {
                        repo.sync()
                        onDone()
                    } else {
                        busy = false
                        error = when ((problem as? ApiException)?.status) {
                            0 -> T.cannotReach
                            401 -> T.tokenRejected
                            null -> T.failed(problem.message)
                            else -> T.serverAnswered(problem.status)
                        }
                    }
                }
            },
            enabled = !busy && address.isNotBlank() && token.isNotBlank(),
            modifier = Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN).height(52.dp),
            shape = RoundedCornerShape(16.dp),
        ) {
            if (busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp) else Text(T.connect, fontSize = 16.sp)
        }
        }
        if (canGoBack) TextButton(onDone, Modifier.fillMaxWidth().padding(horizontal = FIELD_MARGIN)) { Text(T.back) }
        Text(
            T.batteryHint, Modifier.padding(horizontal = TEXT_MARGIN),
            fontSize = 13.sp, color = colors.onSurfaceVariant,
        )
    }
}
