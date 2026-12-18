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
import android.content.Context
import android.content.Intent
import androidx.compose.ui.graphics.Color
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.appwidget.updateAll
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import cz.checkthat.data.CheckThatJson
import cz.checkthat.data.Item
import cz.checkthat.repo
import cz.checkthat.ui.MainActivity
import cz.checkthat.logic.Tick
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import java.time.LocalDate
import java.time.ZoneId
import java.time.LocalDateTime
import cz.checkthat.logic.nextEnd
import java.util.concurrent.TimeUnit

/** What the Agenda widget shows, set in [WidgetConfigActivity] (docs/design/android/nastaveni-widgetu.html). */
enum class WidgetRange(val days: Long?) {
    Short(1),
    Week(7),
    All(null);

    val label: String get() = when (this) {
        Short -> T.rangeShort
        Week -> T.rangeWeek
        All -> T.rangeAll
    }

    fun lastDay(today: LocalDate): LocalDate? = days?.let { today.plusDays(it) }
}

/** The look of each widget: transparent by default, light text unless set dark for a light wallpaper. */
data class WidgetLook(
    val opacity: Int = 0,
    val darkText: Boolean = false,
    val range: WidgetRange = WidgetRange.Week,
    /** How far ahead background calendars show in Agenda; null hides them. */
    val backgroundRange: WidgetRange? = WidgetRange.Week,
) {
    val background: Color get() = (if (darkText) Color.White else Color(0xFF121016)).copy(alpha = opacity / 100f)
    val text: Color get() = if (darkText) Color(0xFF1C1A20) else Color(0xFFF4F2F7)
    val muted: Color get() = if (darkText) Color(0xFF4F4A57) else Color(0xFFB9B4C2)
    val overdue: Color get() = if (darkText) Color(0xFFB3261E) else Color(0xFFFFB4AB)
    val lines: Color get() = if (darkText) Color(0x1F000000) else Color(0x1FFFFFFF)

    companion object {
        val OPACITY = intPreferencesKey("opacity")
        val DARK_TEXT = booleanPreferencesKey("dark_text")
        val RANGE = stringPreferencesKey("range")
        val BACKGROUND_RANGE = stringPreferencesKey("background_range")
        private const val OFF = "Off"

        fun rangeName(range: WidgetRange?) = range?.name ?: OFF

        fun from(prefs: Preferences) = WidgetLook(
            opacity = prefs[OPACITY] ?: 0,
            darkText = prefs[DARK_TEXT] ?: false,
            range = prefs[RANGE]?.let(::rangeOf) ?: WidgetRange.Week,
            backgroundRange = prefs[BACKGROUND_RANGE].let { if (it == OFF) null else it?.let(::rangeOf) ?: WidgetRange.Week },
        )

        private fun rangeOf(name: String) = WidgetRange.entries.firstOrNull { it.name == name }
    }
}

object Widgets {
    suspend fun updateAll(context: Context) {
        AgendaWidget().updateAll(context)
        CountdownsWidget().updateAll(context)
        WeekWidget().updateAll(context)
        scheduleMidnight(context)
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

@Serializable
private data class StoredTick(val shown: Item, val previous: Item, val until: Long)

object WidgetTicks {
    /** How long a ticked item stays in the widget. */
    const val SECONDS = 8L
    private const val PREFS = "widget_ticks"

    private fun load(context: Context): List<StoredTick> {
        val text = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("ticks", null) ?: return emptyList()
        return runCatching { CheckThatJson.decodeFromString(ListSerializer(StoredTick.serializer()), text) }.getOrDefault(emptyList())
    }

    private fun store(context: Context, ticks: List<StoredTick>) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("ticks", CheckThatJson.encodeToString(ListSerializer(StoredTick.serializer()), ticks)).apply()
    }

    fun current(context: Context, now: Long = System.currentTimeMillis()): List<Tick> =
        load(context).filter { it.until > now }.mapIndexed { i, t -> Tick(t.shown, t.previous, i.toLong()) }

    fun add(context: Context, tick: Tick) {
        val now = System.currentTimeMillis()
        store(context, load(context).filter { it.until > now && it.shown.id != tick.shown.id } +
            StoredTick(tick.shown, tick.previous, now + SECONDS * 1000))
        val request = OneTimeWorkRequestBuilder<TicksExpired>().setInitialDelay(SECONDS + 1, TimeUnit.SECONDS).build()
        WorkManager.getInstance(context).enqueueUniqueWork("widget-ticks", ExistingWorkPolicy.REPLACE, request)
    }

    /** Takes back a tick; returns it, or null if it is gone already. */
    fun remove(context: Context, shownId: String): Tick? {
        val all = load(context)
        val found = all.firstOrNull { it.shown.id == shownId } ?: return null
        store(context, all.filter { it.shown.id != shownId && it.previous.id != found.previous.id })
        return Tick(found.shown, found.previous, 0)
    }
}

class TicksExpired(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        applicationContext.repo.touch()
        AgendaWidget().updateAll(applicationContext)
        return Result.success()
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
