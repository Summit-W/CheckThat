package cz.checkthat.ui

import android.Manifest
import android.content.Intent
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextIndent
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.data.Repo
import cz.checkthat.data.normalizeServer
import cz.checkthat.logic.T
import cz.checkthat.reminder.ReminderAccess
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import java.time.ZoneId

// The first run (docs/design/android/nastaveni.html): what to start on the server, its address, the token and what
// the system has to allow. Nothing is lost on the way back.

private enum class Step { Intro, Server, Address, Access, Done }

private const val IMAGE = "ghcr.io/summit-w/checkthat-server"
private const val COMPOSE = "$PROJECT/blob/main/deploy/docker-compose.yml"
private const val DOCKER = "https://docs.docker.com/engine/install/"
/** Stands for the name the user chooses: in italics, without brackets the shell would take for a redirection */
private const val DEVICE_NAME = "device-name"
private const val TOKEN_COMMAND = "docker exec checkthat checkthat token create $DEVICE_NAME"

/** One way to start the server, for a computer without Docker so far. */
internal fun startCommands(zone: String) = listOf(
    "mkdir checkthat && cd checkthat",
    "curl -fsSLO https://raw.githubusercontent.com/Summit-W/CheckThat/main/deploy/docker-compose.yml",
    "echo \"TZ=$zone\" > .env",
    "docker compose up -d",
)

@Composable
fun SetupScreen(repo: Repo, onDone: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var step by rememberSaveable { mutableStateOf(Step.Intro) }
    var address by rememberSaveable { mutableStateOf(repo.serverUrl) }
    var acknowledged by rememberSaveable { mutableStateOf(false) }
    // (a token isn't written into the saved state)
    var token by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    var addingWidget by remember { mutableStateOf(false) }
    val access = rememberAccess()
    var checking by remember { mutableStateOf<Job?>(null) }
    fun go(to: Step) {
        error = ""
        step = to
    }
    /** [work] returns what went wrong; without a problem the next step comes. */
    fun next(to: Step, work: suspend () -> String) {
        busy = true
        error = ""
        checking = scope.launch {
            val problem = work()
            busy = false
            if (problem.isEmpty()) go(to) else error = problem
        }
    }
    val back = {
        checking?.cancel()
        busy = false
        go(Step.entries[step.ordinal - 1])
    }
    BackHandler(step != Step.Intro) { if (step == Step.Done) onDone() else back() }
    val shift = with(LocalDensity.current) { 12.dp.roundToPx() }
    AnimatedContent(step, Modifier.background(MaterialTheme.colorScheme.surface), label = "step",
        transitionSpec = { screenChange(targetState > initialState, shift) }) { shown ->
        when (shown) {
            Step.Intro -> SetupIntro(onStart = { go(Step.Server) }, onRunning = { go(Step.Address) })
            Step.Server -> SetupServer(ZoneId.systemDefault().id, back) { go(Step.Address) }
            Step.Address -> SetupAddress(address, { address = it }, acknowledged, { acknowledged = it }, busy, error, back) {
                next(Step.Access) { normalizeServer(address)?.let { checkProblem(repo, it) } ?: T.notAnAddress }
            }
            Step.Access -> SetupAccess(token, { token = it }, busy, error, back) { next(Step.Done) { tryToConnect(repo, address, token) } }
            Step.Done -> SetupDone(access, canAddWidgets(context), onAddWidget = { addingWidget = true }, onDone)
        }
    }
    if (addingWidget) AddWidgetDialog { addingWidget = false }
}

/** One of the three numbered steps. */
@Composable
private fun StepPage(number: Int, title: String, onBack: () -> Unit, bottom: @Composable ColumnScope.() -> Unit, content: @Composable ColumnScope.() -> Unit) =
    Subpage(title, T.stepOf(number), onBack, bottom) {
        val colors = MaterialTheme.colorScheme
        Row(Modifier.fillMaxWidth().padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 16.dp), Arrangement.spacedBy(6.dp)) {
            for (i in 1..3) Box(Modifier.weight(1f).height(4.dp).background(if (i <= number) colors.primary else colors.secondaryContainer, CircleShape))
        }
        content()
    }

@Composable
fun SetupIntro(onStart: () -> Unit, onRunning: () -> Unit) = Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface).safeDrawingPadding()) {
    PageHeader(PageTop("CheckThat") { HeaderLine(T.introSubtitle) }, onSettings = null)
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 6.dp, bottom = 20.dp)) {
        Box(Modifier.fillMaxWidth().padding(top = 6.dp, bottom = 20.dp), contentAlignment = Alignment.Center) { BigIcon(R.drawable.ic_logo) }
        PageText(T.introText)
        GroupTitle(T.steps)
        Group {
            SettingRow(R.drawable.ic_server, T.stepServer, T.stepServerHint)
            GroupLine()
            SettingRow(R.drawable.ic_language, T.stepAddress, T.stepAddressHint)
            GroupLine()
            SettingRow(R.drawable.ic_key, T.stepAccess, T.stepAccessHint)
        }
    }
    Column(Modifier.padding(top = 8.dp, bottom = 16.dp), Arrangement.spacedBy(10.dp)) {
        WideButton(T.startSetup, onClick = onStart)
        WideButton(T.alreadyRunning, main = false, onClick = onRunning)
    }
}

@Composable
fun SetupServer(zone: String, onBack: () -> Unit, startOpen: Boolean = false, onNext: () -> Unit) = StepPage(1, T.stepServer, onBack, { WideButton(T.serverRunning, onClick = onNext) }) {
    val context = LocalContext.current
    PageText(T.runText)
    GroupTitle(T.containerDetails)
    Group {
        Detail(T.containerImage, IMAGE, copy = IMAGE)
        GroupLine()
        Detail(T.port, "16384")
        GroupLine()
        Detail(T.timeZone, "TZ=$zone", T.timeZoneHint, copy = "TZ=$zone")
        GroupLine()
        Column(Modifier.padding(horizontal = ROW_PADDING, vertical = 11.dp)) {
            Text(T.storage, fontSize = 13.sp, lineHeight = 18.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(linked(T.storageHint("docker-compose.yml"), "docker-compose.yml", COMPOSE), fontSize = 14.sp, lineHeight = 20.sp)
        }
    }
    var open by rememberSaveable { mutableStateOf(startOpen) }
    val turn by animateFloatAsState(if (open) -90f else 90f, small(), label = "arrow")
    val commands = startCommands(zone)
    Group {
        SettingRow(R.drawable.ic_server, T.dockerFirst, T.dockerFirstHint, onClick = { open = !open }) {
            Icon(painterResource(R.drawable.ic_chevron), null, Modifier.size(18.dp).rotate(turn), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        AnimatedVisibility(open, enter = opening, exit = closing) {
            Column {
                Text(linked(T.dockerText, "Docker", DOCKER), Modifier.padding(start = ROW_PADDING, end = ROW_PADDING, top = 2.dp, bottom = 12.dp),
                    fontSize = 14.sp, lineHeight = 20.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Commands(T.serverCommands, commands, Modifier.padding(start = 12.dp, end = 12.dp, bottom = 12.dp))
                GroupLine()
                SettingRow(R.drawable.ic_send, T.sendCommands, T.sendCommandsHint, onClick = {
                    val text = (commands + "" + GUIDE).joinToString("\n")
                    context.open(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))
                })
            }
        }
        GroupLine()
        SettingRow(R.drawable.ic_info, T.guide, T.guideHint, onClick = { context.openPage(GUIDE) })
    }
}

/** A detail of the container, as it is written there */
@Composable
private fun Detail(label: String, value: String, hint: String = "", copy: String? = null) = Row(
    Modifier.fillMaxWidth().heightIn(min = 62.dp).padding(start = ROW_PADDING, end = 10.dp, top = 9.dp, bottom = 9.dp),
    Arrangement.spacedBy(8.dp), Alignment.CenterVertically,
) {
    val colors = MaterialTheme.colorScheme
    Column(Modifier.weight(1f)) {
        Text(label, fontSize = 13.sp, lineHeight = 18.sp, color = colors.onSurfaceVariant)
        Text(value, fontSize = 14.sp, lineHeight = 20.sp, fontFamily = FontFamily.Monospace)
        if (hint.isNotEmpty()) Text(hint, fontSize = 13.sp, lineHeight = 18.sp, color = colors.onSurfaceVariant)
    }
    if (copy != null) CopyTile(copy)
}

/** Commands to copy, each line on its own with a hanging indent */
@Composable
private fun Commands(label: String, lines: List<String>, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val inside = ROW_PADDING - 4.dp
    Column(modifier.fillMaxWidth().clip(ROW_SHAPE).background(colors.surfaceContainerLowest)) {
        Row(Modifier.padding(start = inside, end = 10.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(label, Modifier.weight(1f), fontSize = 13.sp, color = colors.onSurfaceVariant)
            CopyTile(lines.joinToString("\n"))
        }
        Column(Modifier.padding(start = inside, end = inside, top = 4.dp, bottom = 14.dp)) {
            lines.forEach {
                Text(withDeviceName(it), fontSize = 13.sp, fontFamily = FontFamily.Monospace, color = colors.primary,
                    style = MaterialTheme.typography.bodyMedium.copy(lineHeight = 20.sp, textIndent = TextIndent(restLine = 14.sp)))
            }
        }
    }
}

/** The text with [DEVICE_NAME] in italics */
private fun withDeviceName(text: String) = buildAnnotatedString {
    append(text)
    val at = text.indexOf(DEVICE_NAME)
    if (at >= 0) addStyle(SpanStyle(fontStyle = FontStyle.Italic), at, at + DEVICE_NAME.length)
}

/** The last [word] of the text as a link; the text as it is when it doesn't have it. */
@Composable
private fun linked(text: String, word: String, address: String): AnnotatedString {
    val context = LocalContext.current
    val color = MaterialTheme.colorScheme.primary
    return buildAnnotatedString {
        append(text)
        val at = text.lastIndexOf(word)
        if (at >= 0) addLink(LinkAnnotation.Clickable(address, TextLinkStyles(SpanStyle(color = color))) { context.openPage(address) }, at, at + word.length)
    }
}

@Composable
fun SetupAddress(
    address: String, onAddress: (String) -> Unit, acknowledged: Boolean, onAcknowledged: (Boolean) -> Unit,
    busy: Boolean, error: String, onBack: () -> Unit, onNext: () -> Unit,
) = StepPage(2, T.stepAddress, onBack, {
    Problem(error, Modifier.padding(horizontal = TEXT_MARGIN))
    WideButton(T.verifyConnection, enabled = address.isNotBlank() && acknowledged, busy = busy, onClick = onNext)
}) {
    PageText(T.addressText)
    AddressField(address, onAddress, Modifier.trembling(error, busy))
    PageHint("${T.localNetwork}: http://192.168.1.5:16384\nVPN: http://my-server:16384\nHTTPS: https://tasks.example.com")
    Group {
        SecurityRow()
        GroupLine()
        val motion = rememberTickMotion(acknowledged)
        Row(Modifier.fillMaxWidth().toggleable(acknowledged, role = Role.Checkbox, onValueChange = { motion.tap(); onAcknowledged(it) }).heightIn(min = 52.dp)
            .padding(horizontal = ROW_PADDING), Arrangement.spacedBy(16.dp), Alignment.CenterVertically) {
            TickBox({ motion.frame }, 22.dp, MaterialTheme.colorScheme.outline)
            Text(T.acknowledge, fontSize = 16.sp)
        }
    }
}

@Composable
fun SetupAccess(token: String, onToken: (String) -> Unit, busy: Boolean, error: String, onBack: () -> Unit, onNext: () -> Unit) = StepPage(3, T.stepAccess, onBack, {
    Problem(error, Modifier.padding(horizontal = TEXT_MARGIN))
    WideButton(T.connect, enabled = token.isNotBlank(), busy = busy, onClick = onNext)
}) {
    PageText(T.tokenText)
    Commands(T.serverCommands, listOf(TOKEN_COMMAND), Modifier.padding(start = ROW_MARGIN, end = ROW_MARGIN, bottom = 14.dp))
    PageText(withDeviceName(T.tokenNote))
    PageText(T.tokenCommandNote)
    TokenField(token, onToken, Modifier.trembling(error, busy))
}

@Composable
fun SetupDone(access: ReminderAccess, canAddWidget: Boolean, onAddWidget: () -> Unit, onDone: () -> Unit) {
    val context = LocalContext.current
    val colors = MaterialTheme.colorScheme
    // The system asks only for the first time; then its settings are the way
    var asked by rememberSaveable { mutableStateOf(false) }
    var granted by remember { mutableStateOf(false) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
    Column(Modifier.fillMaxSize().background(colors.surface).safeDrawingPadding()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 74.dp, bottom = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            BigIcon(R.drawable.ic_check)
            Text(T.phoneConnected, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, top = 20.dp, bottom = 8.dp).semantics { heading() },
                fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
            Text(T.phoneConnectedText, Modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 26.dp),
                fontSize = 14.sp, lineHeight = 20.sp, color = colors.onSurfaceVariant, textAlign = TextAlign.Center)
            Column {
                GroupTitle(T.recommended)
                Group {
                    Permission(R.drawable.ic_bell, T.notifications, T.notificationsHint, access.notifications || granted) {
                        if (Build.VERSION.SDK_INT >= 33 && !asked) {
                            asked = true
                            launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
                        } else context.openNotificationSettings()
                    }
                    if (!access.exactAlarms) {
                        GroupLine()
                        Permission(R.drawable.ic_clock, T.exactAlarms, T.timelyReminders, false) { context.openExactAlarms() }
                    }
                    GroupLine()
                    Permission(R.drawable.ic_background_run, T.backgroundRun, T.timelyReminders, access.background) { context.askForBackground() }
                    if (canAddWidget) {
                        GroupLine()
                        SettingRow(R.drawable.ic_widgets, T.addWidget, widgetNames(), onClick = onAddWidget)
                    }
                }
            }
        }
        WideButton(T.openAgenda, Modifier.padding(top = 8.dp, bottom = 16.dp), onClick = onDone)
    }
}

@Composable
private fun Permission(icon: Int, title: String, why: String, given: Boolean, onAllow: () -> Unit) = SettingRow(icon, title, why) {
    if (given) Text(T.allowed, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) else RowButton(T.allow, onClick = onAllow)
}
