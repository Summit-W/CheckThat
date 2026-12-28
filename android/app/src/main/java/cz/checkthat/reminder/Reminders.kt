package cz.checkthat.reminder

import kotlinx.coroutines.CancellationException
import android.util.Log
import cz.checkthat.logic.missedCountdownAlarms
import cz.checkthat.logic.missedAlarms
import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import cz.checkthat.logic.T
import cz.checkthat.R
import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import cz.checkthat.logic.agenda
import cz.checkthat.logic.countdownAlarms
import cz.checkthat.logic.countdownReminderText
import cz.checkthat.logic.shiftedTo
import cz.checkthat.logic.upcomingAlarms
import cz.checkthat.refreshOutside
import cz.checkthat.repo
import cz.checkthat.sync.SyncWorker
import cz.checkthat.ui.MainActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

// Reminders are planned on the phone (works offline): exact alarms for the nearest
// reminders of open items (each occurrence of a repeating one) and of countdowns.
// A notification offers "Hotovo" and snoozing; tapping it opens the item.

/**
 * What a reminder is about: an item (and the [day] of the occurrence of a repeating
 * one) or a countdown and its date. As text in URIs: 'i/<id>/<day or ->', 'c/<id>/<day>'.
 */
data class Target(val countdown: Boolean, val id: String, val day: LocalDate?) {
    val path: String get() = (if (countdown) "c/" else "i/") + id + "/" + (day?.toString() ?: "-")
    val notificationId: Int get() = path.hashCode()

    companion object {
        fun parse(segments: List<String>): Target? {
            if (segments.size < 3 || segments[0] !in setOf("i", "c")) return null
            return Target(segments[0] == "c", segments[1], segments[2].takeIf { it != "-" }?.let { runCatching { LocalDate.parse(it) }.getOrNull() })
        }
    }
}

object Alarms {
    private const val PREFS = "alarms"
    /** Snoozed reminders still to ring again: 'epochMillis|target path'. */
    private const val SNOOZES = "snoozes"

    private fun pending(context: Context, key: String, flags: Int): PendingIntent? =
        PendingIntent.getBroadcast(
            context, 0,
            Intent(context, AlarmReceiver::class.java).setData(Uri.parse("checkthat://alarm/$key")),
            flags or PendingIntent.FLAG_IMMUTABLE,
        )

    // One planning at a time (a sync, a reminder ringing, a snooze, a restart can come
    // together), each from data read inside it: an older read can't undo a newer plan
    private val planning = Mutex()
    private val prefsLock = Any()

    /** Plans the alarms for what is in the app now. */
    suspend fun refresh(context: Context) = planning.withLock {
        val repo = context.repo
        reschedule(context, repo.openItems(), repo.countdowns())
    }

    /** Plans exactly the reminders of [items] and [countdowns] still to come (and the snoozed ones), and cancels the rest. */
    fun reschedule(context: Context, items: List<Item>, countdowns: List<Countdown>) = synchronized(prefsLock) {
        val manager = context.getSystemService(AlarmManager::class.java)
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val zone = ZoneId.systemDefault()
        val now = Instant.now()
        val planned = mutableListOf<Pair<String, Instant>>()
        upcomingAlarms(items, zone, now).forEach {
            planned += "${Target(false, it.itemId, it.day).path}/${it.index}" to it.at
        }
        countdownAlarms(countdowns, zone, now).take(100).forEach {
            planned += "${Target(true, it.countdownId, it.day).path}/${it.index}" to it.at
        }
        val openItems = items.filter { it.isOpen }.map { it.id }.toSet()
        val liveCountdowns = countdowns.filter { it.deletedAt == null }.map { it.id }.toSet()
        val snoozes = prefs.getStringSet(SNOOZES, emptySet()).orEmpty().mapNotNull { entry ->
            val (millis, path) = entry.split('|', limit = 2).takeIf { it.size == 2 } ?: return@mapNotNull null
            val at = millis.toLongOrNull()?.let(Instant::ofEpochMilli) ?: return@mapNotNull null
            val target = Target.parse(path.split('/')) ?: return@mapNotNull null
            val alive = if (target.countdown) target.id in liveCountdowns else target.id in openItems
            if (at > now && alive) Triple(entry, "s/$path", at) else null
        }
        snoozes.forEach { planned += it.second to it.third }
        prefs.edit().putStringSet(SNOOZES, snoozes.map { it.first }.toSet()).apply()

        val keys = planned.map { it.first }.toSet()
        for (old in prefs.getStringSet("keys", emptySet()).orEmpty() - keys)
            pending(context, old, PendingIntent.FLAG_NO_CREATE)?.let(manager::cancel)
        val exact = manager.canScheduleExactAlarms()
        for ((key, instant) in planned) {
            val intent = pending(context, key, PendingIntent.FLAG_UPDATE_CURRENT) ?: continue
            val at = instant.toEpochMilli()
            if (exact) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
            else manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        }
        prefs.edit().putStringSet("keys", keys).putLong(PLANNED_AT, now.toEpochMilli()).apply()
    }

    private const val PLANNED_AT = "planned_at"

    /** After the phone starts (or its clock jumps): the reminders it missed, shown now. */
    suspend fun showMissed(context: Context) = planning.withLock {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val plannedAt = prefs.getLong(PLANNED_AT, 0L).takeIf { it > 0 }?.let(Instant::ofEpochMilli)
        val repo = context.repo
        val zone = ZoneId.systemDefault()
        val now = Instant.now()
        val items = repo.openItems().associateBy { it.id }
        for (alarm in missedAlarms(items.values.toList(), zone, plannedAt, now))
            items[alarm.itemId]?.let { Notifications.showItem(context, it, alarm.day) }
        val countdowns = repo.countdowns().associateBy { it.id }
        for (alarm in missedCountdownAlarms(countdowns.values.toList(), zone, plannedAt, now))
            countdowns[alarm.countdownId]?.let { Notifications.showCountdown(context, it, alarm.day) }
    }

    /** The reminder about [target] rings again in [minutes]. */
    fun snooze(context: Context, target: Target, minutes: Long) = synchronized(prefsLock) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val at = Instant.now().plusSeconds(minutes * 60).toEpochMilli()
        val others = prefs.getStringSet(SNOOZES, emptySet()).orEmpty().filterNot { it.endsWith("|" + target.path) }
        prefs.edit().putStringSet(SNOOZES, (others + "$at|${target.path}").toSet()).apply()
    }
}

object Notifications {
    const val CHANNEL = "reminders"

    fun createChannel(context: Context) {
        val channel = NotificationChannel(CHANNEL, T.remindersChannel, NotificationManager.IMPORTANCE_HIGH)
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    private fun broadcast(context: Context, receiver: Class<*>, uri: String) = PendingIntent.getBroadcast(
        context, 0, Intent(context, receiver).setData(Uri.parse(uri)), PendingIntent.FLAG_IMMUTABLE,
    )

    private fun builder(context: Context, target: Target, title: String, text: String?, notes: String): NotificationCompat.Builder {
        val open = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java)
                .setData(Uri.parse("checkthat://open/${target.path}"))
                .putExtra(if (target.countdown) MainActivity.EXTRA_COUNTDOWN else MainActivity.EXTRA_ITEM, target.id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_check)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(notes.takeIf { it.isNotBlank() }?.let {
                NotificationCompat.BigTextStyle().bigText(listOfNotNull(text, it).joinToString("\n"))
            })
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(open)
            .setAutoCancel(true)
    }

    private fun NotificationCompat.Builder.snoozes(context: Context, target: Target) = apply {
        addAction(0, T.snooze10, broadcast(context, SnoozeReceiver::class.java, "checkthat://snooze/10/${target.path}"))
        addAction(0, T.snooze60, broadcast(context, SnoozeReceiver::class.java, "checkthat://snooze/60/${target.path}"))
    }

    fun showItem(context: Context, item: Item, day: LocalDate?) {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val zone = ZoneId.systemDefault()
        val target = Target(false, item.id, day)
        // This occurrence, as a single item
        val occurrence = (if (day != null) item.shiftedTo(day, zone) else item).copy(rrule = null)
        val section = agenda(listOf(occurrence), LocalDateTime.now(), zone).firstOrNull()
        val whenText = section?.let { s -> listOf(s.label, s.rows.first().time).filter { it.isNotEmpty() }.joinToString(" · ") }
        val notification = builder(context, target, item.title, whenText, item.notes)
            .addAction(R.drawable.ic_check, T.done, broadcast(context, DoneReceiver::class.java, "checkthat://done/${target.path}"))
            .snoozes(context, target)
            .build()
        NotificationManagerCompat.from(context).notify(target.notificationId, notification)
    }

    fun showCountdown(context: Context, countdown: Countdown, day: LocalDate) {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val target = Target(true, countdown.id, day)
        val text = countdownReminderText(countdown, day, LocalDate.now())
        val notification = builder(context, target, countdown.name, text, "").snoozes(context, target).build()
        NotificationManagerCompat.from(context).notify(target.notificationId, notification)
    }

    fun cancel(context: Context, target: Target) = NotificationManagerCompat.from(context).cancel(target.notificationId)
}

private fun BroadcastReceiver.work(context: Context, block: suspend (Context) -> Unit) {
    val result = goAsync()
    val app = context.applicationContext
    CoroutineScope(Dispatchers.IO).launch {
        try { block(app) } finally { result.finish() }
    }
}

/** checkthat://alarm/<target path>/<index>, or checkthat://alarm/s/<target path> for a snoozed one. */
class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = work(context) { app ->
        val segments = intent.data?.pathSegments.orEmpty()
        val target = Target.parse(if (segments.firstOrNull() == "s") segments.drop(1) else segments)
        if (target != null) {
            if (target.countdown) {
                val countdown = app.repo.countdown(target.id)
                if (countdown != null && countdown.deletedAt == null && target.day != null) Notifications.showCountdown(app, countdown, target.day)
            } else {
                val item = app.repo.item(target.id)
                if (item != null && item.isOpen) Notifications.showItem(app, item, target.day)
            }
        }
        // The next ones beyond the nearest batch
        Alarms.refresh(app)
    }
}

/** checkthat://done/i/<id>/<day> */
class DoneReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = work(context) { app ->
        val target = Target.parse(intent.data?.pathSegments.orEmpty()) ?: return@work
        Notifications.cancel(app, target)
        app.repo.complete(target.id, target.day)
        SyncWorker.now(app)
    }
}

/** checkthat://snooze/<minutes>/<target path> */
class SnoozeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = work(context) { app ->
        val segments = intent.data?.pathSegments.orEmpty()
        val minutes = segments.firstOrNull()?.toLongOrNull() ?: return@work
        val target = Target.parse(segments.drop(1)) ?: return@work
        Notifications.cancel(app, target)
        Alarms.snooze(app, target, minutes)
        Alarms.refresh(app)
    }
}

/** After a restart, an update of the app or a change of the clock, the alarms are planned again. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = work(context) { app ->
        // Only after the phone was off: when the clock jumps, the system rings what's due itself.
        // Before the planning below moves its time on; a failure here mustn't stop that planning
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            try {
                Alarms.showMissed(app)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w("CheckThat", "showing missed reminders failed", e)
            }
        }
        refreshOutside(app)
        SyncWorker.schedulePeriodic(app)
    }
}

/** What reminders need from the system; without it they come late or not at all. */
data class ReminderAccess(val notifications: Boolean, val exactAlarms: Boolean, val background: Boolean)

fun reminderAccess(context: Context): ReminderAccess {
    val manager = context.getSystemService(NotificationManager::class.java)
    return ReminderAccess(
        notifications = manager.areNotificationsEnabled() &&
            manager.getNotificationChannel(Notifications.CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE,
        exactAlarms = context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms(),
        background = context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName),
    )
}
