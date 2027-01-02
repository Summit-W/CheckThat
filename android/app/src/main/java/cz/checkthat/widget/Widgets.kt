package cz.checkthat.widget

import cz.checkthat.logic.T
import android.app.AlarmManager
import android.appwidget.AppWidgetManager
import androidx.glance.GlanceId
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.SizeMode
import androidx.glance.state.GlanceStateDefinition
import androidx.glance.state.PreferencesGlanceStateDefinition
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.Log
import android.content.res.ColorStateList
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.Dp
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.size
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.LOGO_BRAKE
import cz.checkthat.logic.LOGO_CROSS
import cz.checkthat.logic.TICK_HIT
import cz.checkthat.logic.TICK_LENGTH
import cz.checkthat.logic.TICK_WAIT
import cz.checkthat.logic.Waiting
import kotlin.math.abs
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color
import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.appwidget.state.getAppWidgetState
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.appwidget.updateAll
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import cz.checkthat.data.CheckThatJson
import cz.checkthat.data.Item
import cz.checkthat.R
import cz.checkthat.repo
import cz.checkthat.ui.MainActivity
import cz.checkthat.ui.SystemColors
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.Tick
import cz.checkthat.logic.Visibility
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import java.time.LocalDate
import java.time.ZoneId
import java.time.LocalDateTime
import cz.checkthat.logic.nextEnd
import java.util.concurrent.TimeUnit

/** The look of each widget: transparent by default, light text unless set dark for a light wallpaper. */
data class WidgetLook(
    val opacity: Int = 0,
    val darkText: Boolean = false,
) {
    /** The colours of this look in the wallpaper's palettes. */
    fun colors(system: SystemColors) = WidgetColors(
        darkText = darkText,
        background = system(if (darkText) android.R.color.system_neutral1_10 else android.R.color.system_neutral1_900).copy(alpha = opacity / 100f),
        text = system(if (darkText) android.R.color.system_neutral1_900 else android.R.color.system_neutral1_50),
        muted = system(if (darkText) android.R.color.system_neutral1_700 else android.R.color.system_neutral1_200),
        accent = system(if (darkText) android.R.color.system_accent1_600 else android.R.color.system_accent1_200),
        overdue = (if (darkText) lightColorScheme() else darkColorScheme()).error,
    )

    companion object {
        val OPACITY = intPreferencesKey("opacity")
        val DARK_TEXT = booleanPreferencesKey("dark_text")
        val RANGE = stringPreferencesKey("range")
        val BACKGROUND_RANGE = stringPreferencesKey("background_range")

        /** What a widget has set; its background and text come from the [shared] look until it has its own. */
        fun from(prefs: Preferences, shared: WidgetLook = WidgetLook()) = WidgetLook(
            opacity = prefs[OPACITY] ?: shared.opacity,
            darkText = prefs[DARK_TEXT] ?: shared.darkText,
        )
    }
}

/** What a widget has set to show, or what one of its kind starts with. */
fun visibilityFrom(prefs: Preferences, kind: WidgetKind): Visibility {
    val default = if (kind == WidgetKind.Week) ShowRange.All else ShowRange.Week
    return Visibility(ShowRange.of(prefs[WidgetLook.RANGE], default) ?: default, ShowRange.of(prefs[WidgetLook.BACKGROUND_RANGE], default))
}

/** Writes the background and the text. */
private fun MutablePreferences.setLook(look: WidgetLook) {
    this[WidgetLook.OPACITY] = look.opacity
    this[WidgetLook.DARK_TEXT] = look.darkText
}

/**
 * The background and the text of the widgets, set in one place. Every widget keeps its own look in its state and is
 * drawn from it; while the look is [shared], a change is written into all of them.
 */
data class WidgetLooks(
    val shared: Boolean,
    /** The shared look; also what a widget placed later starts with */
    val look: WidgetLook,
)

/** What the looks of the widgets already on the home screen say about sharing: the same (or no widget) is shared. */
fun looksFrom(widgets: List<WidgetLook>): WidgetLooks {
    val looks = widgets.distinct()
    return if (looks.size > 1) WidgetLooks(false, WidgetLook()) else WidgetLooks(true, looks.firstOrNull() ?: WidgetLook())
}

/** What a widget is drawn with; the text is light or dark so that it reads on the wallpaper. */
data class WidgetColors(
    val darkText: Boolean,
    val background: Color,
    val text: Color,
    val muted: Color,
    /** The days left in Countdowns */
    val accent: Color,
    val overdue: Color,
) {
    val lines: Color get() = text.copy(alpha = 0.12f)
}

/**
 * What the logo shows in the widgets. The launcher plays each drawing by itself (android/widget-motion.mjs makes them);
 * each is a layout of its own, so that it starts from its beginning.
 */
enum class WidgetLogo(val layout: Int) {
    Rest(R.layout.widget_logo_rest), Turning(R.layout.widget_logo_turning), Tick(R.layout.widget_logo_tick),
    Stopping(R.layout.widget_logo_stopping), Crossed(R.layout.widget_logo_crossed);

    /** Shown only for a moment, by the sync that was tapped */
    val passing get() = this == Turning || this == Tick || this == Stopping

    companion object {
        private const val DRAWN = "logo"
        private var now: MutableStateFlow<WidgetLogo>? = null
        private fun drawn(context: Context) = context.getSharedPreferences("widget_logo", Context.MODE_PRIVATE)

        /** Those shown for a moment belong to a sync of this process: after its end they are the logo again. */
        @Synchronized
        fun shown(context: Context): MutableStateFlow<WidgetLogo> = now
            ?: MutableStateFlow(if (drawn(context).getString(DRAWN, null) == Crossed.name) Crossed else Rest).also { now = it }

        private const val MINUTE = 62_000L
        private var since = 0L

        /** It shows a sync that was tapped. One that never got to its end (the turning has stopped by itself) is over. */
        suspend fun busy(context: Context): Boolean {
            if (!shown(context).value.passing) return false
            if (SystemClock.elapsedRealtime() - since < MINUTE) return true
            show(context, Rest)
            return false
        }

        /** Without a connection: it brakes, and then stays crossed out. */
        suspend fun stop(context: Context) {
            show(context, Stopping)
            delay((LOGO_BRAKE + LOGO_CROSS).toLong())
            show(context, Crossed)
        }

        /** Says how it goes and has the widgets with the logo drawn again. */
        suspend fun show(context: Context, logo: WidgetLogo) {
            // What the launcher has, also from a process that was ended in the middle
            val launcher = drawn(context).getString(DRAWN, Rest.name)
            if (logo != shown(context).value) since = SystemClock.elapsedRealtime()
            shown(context).value = logo
            if (launcher == logo.name) return
            drawn(context).edit().putString(DRAWN, logo.name).apply()
            AgendaWidget().updateAll(context)
            WeekWidget().updateAll(context)
        }
    }
}

object Widgets {
    private const val PREFS = "widgets"
    private const val SHARED = "shared_look"
    /** One change after another, in the order they were made */
    private val changes = Mutex()

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** The shared look, for a widget that has none of its own yet */
    fun sharedLook(context: Context) = prefs(context).let {
        WidgetLook(it.getInt(WidgetLook.OPACITY.name, 0), it.getBoolean(WidgetLook.DARK_TEXT.name, false))
    }

    private fun save(context: Context, looks: WidgetLooks) = prefs(context).edit()
        .putBoolean(SHARED, looks.shared).putInt(WidgetLook.OPACITY.name, looks.look.opacity)
        .putBoolean(WidgetLook.DARK_TEXT.name, looks.look.darkText).apply()

    private fun ids(context: Context, kind: WidgetKind): List<Int> =
        AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, kind.receiver)).toList()

    /** Null when the widget was removed from the home screen meanwhile */
    private fun glanceId(context: Context, widgetId: Int): GlanceId? = try {
        GlanceAppWidgetManager(context).getGlanceIdBy(widgetId)
    } catch (e: IllegalArgumentException) {
        Log.w("CheckThat", "widget $widgetId is gone", e)
        null
    }

    private suspend fun state(context: Context, widgetId: Int): Preferences =
        glanceId(context, widgetId)?.let { getAppWidgetState(context, PreferencesGlanceStateDefinition, it) } ?: emptyPreferences()

    /** The look of one widget */
    suspend fun look(context: Context, widgetId: Int) = WidgetLook.from(state(context, widgetId), sharedLook(context))

    /** Whether the look is shared, and which. [placing] is a widget that may only be being added; without a look of its own it has no say in it. */
    suspend fun looks(context: Context, placing: Int? = null): WidgetLooks = changes.withLock {
        val prefs = prefs(context)
        if (prefs.contains(SHARED)) return@withLock WidgetLooks(prefs.getBoolean(SHARED, true), sharedLook(context))
        // From a version where every widget had only its own look
        val widgets = WidgetKind.entries.flatMap { ids(context, it) }.map { it to state(context, it) }
            .filter { (id, state) -> id != placing || WidgetLook.OPACITY in state }.map { (_, state) -> WidgetLook.from(state) }
        looksFrom(widgets).also { save(context, it) }
    }

    /** Shares [look] among all widgets, or stops sharing: they keep it and each one can be changed on its own. */
    suspend fun setLooks(context: Context, looks: WidgetLooks) = changes.withLock {
        save(context, looks)
        // (when sharing ends, a widget without a look of its own gets the one it was drawn with)
        change(context, WidgetKind.entries.flatMap { ids(context, it) }) { setLook(looks.look) }
    }

    /** The look of one widget, while they are not shared */
    suspend fun setLook(context: Context, widgetId: Int, look: WidgetLook) = changes.withLock { change(context, listOf(widgetId)) { setLook(look) } }

    /** What a widget shows */
    suspend fun visibility(context: Context, widgetId: Int, kind: WidgetKind) = visibilityFrom(state(context, widgetId), kind)

    /** What each widget of a kind shows */
    suspend fun visibilities(context: Context, kind: WidgetKind) = changes.withLock { ids(context, kind).map { visibility(context, it, kind) } }

    /** How far ahead the tasks show in one widget; without [widgetId] in every one of the [kind] */
    suspend fun setTasks(context: Context, kind: WidgetKind, range: ShowRange, widgetId: Int? = null) =
        setRange(context, kind, WidgetLook.RANGE, range, widgetId)

    /** The same for background calendars; null hides them */
    suspend fun setBackground(context: Context, kind: WidgetKind, range: ShowRange?, widgetId: Int? = null) =
        setRange(context, kind, WidgetLook.BACKGROUND_RANGE, range, widgetId)

    private suspend fun setRange(context: Context, kind: WidgetKind, key: Preferences.Key<String>, range: ShowRange?, widgetId: Int?) = changes.withLock {
        change(context, widgetId?.let(::listOf) ?: ids(context, kind)) { this[key] = ShowRange.nameOf(range) }
    }

    private suspend fun change(context: Context, widgetIds: List<Int>, set: MutablePreferences.() -> Unit) {
        widgetIds.mapNotNull { glanceId(context, it) }.forEach { id -> updateAppWidgetState(context, id) { it.set() } }
        // Each class redraws only its own widgets
        updateAll(context)
    }

    suspend fun updateAll(context: Context) {
        AgendaWidget().updateAll(context)
        CountdownsWidget().updateAll(context)
        WeekWidget().updateAll(context)
        scheduleMidnight(context)
    }

    /** Draws the widgets again when the wallpaper's palette is another than the last time (their text is in its colours). */
    suspend fun followPalette(context: Context) {
        looks(context)  // (after an update: settles whether the look is shared before a widget is added)
        val prefs = prefs(context)
        val palette = listOf(android.R.color.system_accent1_200, android.R.color.system_neutral1_200).joinToString { context.getColor(it).toString(16) }
        if (prefs.getString("palette", null) == palette) return
        updateAll(context)
        prefs.edit().putString("palette", palette).apply()
    }

    /**
     * Redraws the widgets just after midnight, so they move on to the new day even without a network,
     * or sooner when a background event ends (it leaves the widgets then).
     */
    suspend fun scheduleMidnight(context: Context) {
        val manager = context.getSystemService(AlarmManager::class.java)
        val zone = ZoneId.systemDefault()
        val midnight = LocalDate.now(zone).plusDays(1).atStartOfDay(zone).plusSeconds(5)
        val eventEnd = runCatching { nextEnd(context.repo.backgroundEntries(), LocalDateTime.now(zone), zone) }.getOrNull()
            ?.atZone(zone)?.plusSeconds(5)
        val at = (if (eventEnd != null && eventEnd < midnight) eventEnd else midnight).toInstant().toEpochMilli()
        val intent = PendingIntent.getBroadcast(
            context, 0, Intent(context, MidnightReceiver::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        if (manager.canScheduleExactAlarms()) manager.setExactAndAllowWhileIdle(AlarmManager.RTC, at, intent)
        else manager.setAndAllowWhileIdle(AlarmManager.RTC, at, intent)
    }

    fun openApp(context: Context, configure: Intent.() -> Unit = {}): Intent =
        Intent(context, MainActivity::class.java).apply(configure)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
}

/** Just after midnight: the widgets show the new day. No sync, that waits for the network. */
class MidnightReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val result = goAsync()
        val app = context.applicationContext
        CoroutineScope(Dispatchers.IO).launch {
            try {
                app.repo.touch()
                Widgets.updateAll(app)
            } finally {
                result.finish()
            }
        }
    }
}

// Ticks in the Agenda widget stay struck through for a while, so they can be taken back.

/** How a ticked row is drawn: written, then waiting with a ring that runs out, or one that fills up again first. */
enum class TickLook(val layout: Int, internal val left: Double = 1.0) {
    Writing(R.layout.widget_tick_writing), Ring(R.layout.widget_tick_ring),
    // (the same twice: the launcher starts a drawing anew only in another layout)
    Quarter(R.layout.widget_tick_refill_1_a, 0.25), Half(R.layout.widget_tick_refill_2_a, 0.5), Most(R.layout.widget_tick_refill_3_a, 0.75),
    QuarterAgain(R.layout.widget_tick_refill_1_b, 0.25), HalfAgain(R.layout.widget_tick_refill_2_b, 0.5), MostAgain(R.layout.widget_tick_refill_3_b, 0.75);

    /** The ring of a row that has [left] of it when another one is ticked */
    fun again(left: Double): TickLook {
        val set = if (this in listOf(Quarter, Half, Most)) listOf(QuarterAgain, HalfAgain, MostAgain) else listOf(Quarter, Half, Most)
        return set.minBy { abs(it.left - left) }
    }
}

/** [until]: when it leaves; [at]: when it was ticked; [look]: the ring it was given by a later tick. */
@Serializable
data class StoredTick(val shown: Item, val previous: Item, val until: Long, val at: Long = 0, val look: TickLook? = null) {
    private val written get() = at + TICK_LENGTH.toLong()

    /** Calm once it is written: what the launcher builds again (the list scrolls) must not bang for the second time. */
    fun look(now: Long) = when {
        now < written -> TickLook.Writing
        else -> look ?: TickLook.Ring
    }

    /** When it is to be drawn in another way, or leaves */
    fun next(now: Long) = if (now < written) written else until

    /** Another row was ticked: this one waits with it. */
    fun waits(now: Long) = copy(until = now + WidgetTicks.WAIT,
        look = if (now < written) look else look(now).again(Waiting(mapOf(shown.id to Waiting.Row(1.0, 0)), until).left(shown.id, now)))
}

object WidgetTicks {
    /** How long a ticked item stays in the widget, from the tap: as in the app. */
    const val WAIT = TICK_HIT.toLong() + TICK_WAIT
    private const val PREFS = "widget_ticks"
    private val _changes = MutableStateFlow(0)
    /** Grows with every tick and every one taken back */
    val changes: StateFlow<Int> = _changes.asStateFlow()

    private fun load(context: Context): List<StoredTick> {
        val text = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("ticks", null) ?: return emptyList()
        return runCatching { CheckThatJson.decodeFromString(ListSerializer(StoredTick.serializer()), text) }.getOrDefault(emptyList())
    }

    private fun store(context: Context, ticks: List<StoredTick>) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("ticks", CheckThatJson.encodeToString(ListSerializer(StoredTick.serializer()), ticks)).apply()
        _changes.update { it + 1 }
    }

    fun current(context: Context, now: Long = System.currentTimeMillis()): List<StoredTick> = load(context).filter { it.until > now }

    @Synchronized
    fun add(context: Context, tick: Tick, now: Long = System.currentTimeMillis()) {
        store(context, current(context, now).filter { it.shown.id != tick.shown.id }.map { it.waits(now) } +
            StoredTick(tick.shown, tick.previous, now + WAIT, now))
        // (the widget lets them go by itself; this is for when the system ends the app meanwhile)
        val request = OneTimeWorkRequestBuilder<TicksExpired>().setInitialDelay(WAIT + 1000, TimeUnit.MILLISECONDS).build()
        WorkManager.getInstance(context).enqueueUniqueWork("widget-ticks", ExistingWorkPolicy.REPLACE, request)
    }

    /** The tick is taken back. */
    @Synchronized
    fun remove(context: Context, tick: StoredTick) =
        store(context, current(context).filter { it.shown.id != tick.shown.id && it.previous.id != tick.previous.id })
}

class TicksExpired(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        applicationContext.repo.touch()
        AgendaWidget().updateAll(applicationContext)
        return Result.success()
    }
}

/** What a widget draws. It changes all at once: the end of a sync together with what it brought. */
internal class Drawn(val items: List<Item>, val background: List<BgEntry>, val ticks: List<StoredTick>, val logo: WidgetLogo, private val changes: Int) {
    /** While the launcher plays something, what a sync brings waits for its end: only a tap is shown at once. */
    fun waits(logo: WidgetLogo, changes: Int, now: Long) =
        logo == this.logo && changes == this.changes && (logo.passing || ticks.any { it.look(now) == TickLook.Writing })

    companion object {
        suspend fun load(context: Context): Drawn {
            val logo = WidgetLogo.shown(context).value
            val changes = WidgetTicks.changes.value
            return Drawn(context.repo.openItems(), context.repo.backgroundEntries(), WidgetTicks.current(context), logo, changes)
        }
    }
}

@Composable
internal fun drawn(context: Context, first: Drawn): Drawn {
    val version by context.repo.version.collectAsState()
    val logo by WidgetLogo.shown(context).collectAsState()
    val changes by WidgetTicks.changes.collectAsState()
    var drawn by remember { mutableStateOf(first) }
    LaunchedEffect(version, logo, changes) {
        if (!drawn.waits(logo, changes, System.currentTimeMillis())) drawn = Drawn.load(context)
        // The ticked rows: calm once they are written, gone when their time runs out
        while (true) {
            val now = System.currentTimeMillis()
            val next = drawn.ticks.minOfOrNull { it.next(now) } ?: break
            delay((next - now).coerceAtLeast(0) + 20)
            drawn = Drawn.load(context)
        }
    }
    return drawn
}

/** A drawing that the launcher plays, in one colour. */
@Composable
internal fun Moving(layout: Int, label: String, color: Color) {
    val context = LocalContext.current
    AndroidRemoteViews(RemoteViews(context.packageName, layout).apply {
        setColorStateList(R.id.widget_motion, "setIndeterminateTintList", ColorStateList.valueOf(color.toArgb()))
        setContentDescription(R.id.widget_motion, label)
    })
}

/** The logo as the sync button; grey when it is crossed out. */
@Composable
internal fun LogoButton(logo: WidgetLogo, look: WidgetColors, size: Dp) {
    Box(GlanceModifier.size(size).cornerRadius(size / 2).clickable(actionRunCallback<SyncNow>()), contentAlignment = Alignment.Center) {
        Moving(logo.layout, T.sync, if (logo == WidgetLogo.Crossed) look.muted else look.text)
    }
}

/**
 * The base of the three widgets. The content follows the widget actually on the home screen
 * (its receiver), not the class that asked for the update: Glance keeps one session per
 * widget id, so an update from the wrong class would otherwise draw one widget as another.
 */
abstract class CheckThatWidget(private val own: WidgetKind) : GlanceAppWidget() {
    override val stateDefinition: GlanceStateDefinition<*> = PreferencesGlanceStateDefinition
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val kind = runCatching {
            val appWidgetId = GlanceAppWidgetManager(context).getAppWidgetId(id)
            WidgetKind.find(AppWidgetManager.getInstance(context).getAppWidgetInfo(appWidgetId)?.provider?.className)
        }.getOrNull() ?: own
        when (kind) {
            WidgetKind.Agenda -> provideAgenda(context)
            WidgetKind.Countdowns -> provideCountdowns(context)
            WidgetKind.Week -> provideWeek(context)
        }
    }
}
