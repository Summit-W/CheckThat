package cz.checkthat.data

import kotlinx.coroutines.CancellationException
import android.util.Log
import android.content.Context
import androidx.room.withTransaction
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.Visibility
import cz.checkthat.logic.BgEntry
import cz.checkthat.logic.PALETTE_SIZE
import cz.checkthat.logic.Wallpaper
import cz.checkthat.logic.addToOutbox
import cz.checkthat.logic.bgEntries
import cz.checkthat.logic.afterSent
import cz.checkthat.logic.colorAt
import cz.checkthat.logic.completedVersion
import cz.checkthat.logic.doneVersion
import cz.checkthat.logic.incoming
import cz.checkthat.logic.mustRestart
import cz.checkthat.logic.nearestFixed
import cz.checkthat.logic.stampAfter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

data class SyncStatus(
    val state: State = State.Idle,
    val pending: Int = 0,
    val lastSync: Instant? = null,
    /** The server's complaint, or the titles of items it refused. */
    val message: String = "",
    /** How many syncs have ended, so that a quick one is not missed */
    val finished: Int = 0,
    /** The HTTP status behind [State.Error]; 0 when it wasn't an answer of the server */
    val code: Int = 0,
) {
    enum class State { Idle, Syncing, Ok, Offline, Error }
}

/**
 * The app's one way to its data: the local copy in Room, the outbox and the sync with
 * the server. Every change ends in [onChange] (widgets, reminders), set up by the app.
 */
class Repo(context: Context) {
    private val app = context.applicationContext
    private val db = CheckThatDb.open(app)
    private val dao = db.items()
    private val prefs = app.getSharedPreferences("checkthat", Context.MODE_PRIVATE)
    private val syncLock = Mutex()
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    /** Called after every change of the local copy. */
    var onChange: suspend () -> Unit = {}

    private val _version = MutableStateFlow(0L)
    /** Grows with every change, for screens that show the data. */
    val version: StateFlow<Long> = _version.asStateFlow()

    /** Shows the data again without a change (the day moved on, a tick in a widget timed out). */
    fun touch() = _version.update { it + 1 }

    private val _status = MutableStateFlow(SyncStatus())
    val status: StateFlow<SyncStatus> = _status.asStateFlow()

    val serverUrl: String get() = prefs.getString("server", "").orEmpty()
    private val token: String get() = prefs.getString("token", "").orEmpty()
    val isConfigured: Boolean get() = serverUrl.isNotEmpty() && token.isNotEmpty()

    /** What Agenda and the calendar in the app show */
    var agendaVisibility: Visibility
        get() = Visibility(ShowRange.of(prefs.getString("agenda_tasks", null), ShowRange.All) ?: ShowRange.All,
            ShowRange.of(prefs.getString("agenda_background", null), ShowRange.Week))
        set(value) {
            prefs.edit().putString("agenda_tasks", value.tasks.name).putString("agenda_background", ShowRange.nameOf(value.background)).apply()
            touch()
        }
    var calendarBackground: ShowRange?
        get() = ShowRange.of(prefs.getString("calendar_background", null), ShowRange.All)
        set(value) {
            prefs.edit().putString("calendar_background", ShowRange.nameOf(value)).apply()
            touch()
        }

    // ── reading ─────────────────────────────────────────────────

    suspend fun openItems(): List<Item> = withContext(Dispatchers.IO) { dao.openJson().map { it.toItem() } }

    suspend fun item(id: String): Item? = withContext(Dispatchers.IO) { dao.json(id)?.toItem() }

    suspend fun countdowns(): List<Countdown> = withContext(Dispatchers.IO) { dao.openCountdownJson().map { it.toCountdown() } }

    suspend fun countdown(id: String): Countdown? = withContext(Dispatchers.IO) { dao.countdownJson(id)?.toCountdown() }

    /** Ticked-off items (not deleted), for the history in the calendar. */
    suspend fun doneItems(): List<Item> = withContext(Dispatchers.IO) {
        dao.closedJson().map { it.toItem() }.filter { it.deletedAt == null && it.doneAt != null }
    }

    /** The background calendars, hidden ones too, in the user's order. */
    suspend fun calendars(): List<BgCalendar> = withContext(Dispatchers.IO) {
        dao.calendarJson().map { it.toBgCalendar() }.filter { it.deletedAt == null }.sortedWith(compareBy({ it.position }, { it.createdAt }))
    }

    /** The events of the background calendars that are shown. */
    suspend fun backgroundEntries(): List<BgEntry> = withContext(Dispatchers.IO) {
        bgEntries(calendars(), loadEvents())
    }

    /** One event, as a widget names it. */
    suspend fun backgroundEntry(calendarId: String, uid: String, occurrence: String): BgEntry? = withContext(Dispatchers.IO) {
        val calendar = calendars().firstOrNull { it.id == calendarId } ?: return@withContext null
        loadEvents()[calendarId]?.firstOrNull { it.uid == uid && it.occurrence == occurrence }
            ?.let { BgEntry(calendar.id, calendar.name, calendar.argb, it, calendar.position) }
    }

    /** The events as parsed last time, kept while their rows are the same. */
    @Volatile private var eventsCache: Pair<Map<String, Long>, Map<String, List<BgEvent>>>? = null

    private suspend fun loadEvents(): Map<String, List<BgEvent>> {
        val rows = dao.allEvents()
        val revs = rows.associate { it.calendarId to it.eventsRev }
        eventsCache?.let { (cachedRevs, events) -> if (cachedRevs == revs) return events }
        val events = rows.associate { row ->
            row.calendarId to runCatching { CheckThatJson.decodeFromString<BgEvents>(row.json).events }.getOrDefault(emptyList())
        }
        eventsCache = revs to events
        return events
    }

    // ── background calendars: changed on the server right away (it owns them) ──

    /** Adds a subscription. A failure carries the server's reason in [ApiException.code]. */
    suspend fun addCalendar(name: String?, color: ColorPick?, url: String): Result<BgCalendar> =
        calendarCall { api -> withColor(color) { api.addCalendar(name, it, url) } }

    suspend fun addCalendarFile(name: String?, color: ColorPick?, filename: String, ics: ByteArray): Result<BgCalendar> =
        calendarCall { api -> withColor(color) { api.addCalendarFile(name, it, filename, ics) } }

    suspend fun updateCalendar(id: String, fields: CalendarFields): Result<BgCalendar> = calendarCall { api ->
        withColor(fields.color?.let { ColorPick(it, fields.palette) }) { api.updateCalendar(id, fields.copy(color = it?.hex, palette = it?.palette)) }
    }

    /** A server older than colours from the wallpaper refuses them: it gets the nearest fixed one. */
    private fun withColor(color: ColorPick?, call: (ColorPick?) -> BgCalendar): BgCalendar =
        try {
            call(color)
        } catch (e: ApiException) {
            if (color?.palette == null || e.code != "invalid_color") throw e
            call(ColorPick(nearestFixed(color.hex)))
        }

    suspend fun uploadCalendarFile(id: String, ics: ByteArray): Result<BgCalendar> =
        calendarCall { it.uploadCalendarFile(id, ics) }

    suspend fun refreshCalendar(id: String): Result<BgCalendar> = calendarCall { it.refreshCalendar(id) }

    /** Deletes the calendars one by one. Returns those that stayed, with the reason. */
    suspend fun deleteCalendars(ids: Collection<String>): Map<String, Throwable> {
        val problems = ids.mapNotNull { id -> calendarCall { it.deleteCalendar(id) }.exceptionOrNull()?.let { id to it } }.toMap()
        // Deleted on another device already: that is what was asked for, a sync takes it away here too
        val failed = problems.filterValues { (it as? ApiException)?.code != "not_found" }
        if (failed.size < problems.size) sync()
        return failed
    }

    /** Puts the calendars in the order of [ids]. */
    suspend fun orderCalendars(ids: List<String>): Result<List<BgCalendar>> = calendarsCall { it.orderCalendars(ids) }

    private suspend fun calendarCall(call: (Api) -> BgCalendar): Result<BgCalendar> =
        calendarsCall { listOf(call(it)) }.map { it.single() }

    /** Runs a change on the server, keeps the calendars it returns and fetches their events if they changed. */
    private suspend fun calendarsCall(call: (Api) -> List<BgCalendar>): Result<List<BgCalendar>> = withContext(Dispatchers.IO) {
        val result = runCatching {
            val api = Api(serverUrl, token)
            val calendars = call(api)
            syncLock.withLock { storeCalendars(api, calendars) }
            calendars
        }
        if (result.isSuccess) changed()
        result
    }

    /** Keeps the calendars and downloads the events of those whose events changed; drops the deleted ones. */
    private suspend fun storeCalendars(api: Api, calendars: List<BgCalendar>) {
        for (calendar in calendars) {
            if (calendar.deletedAt != null) {
                db.withTransaction {
                    dao.deleteCalendar(calendar.id)
                    dao.deleteEvents(calendar.id)
                }
                continue
            }
            val events = if (dao.eventsRev(calendar.id) != calendar.eventsRev) api.calendarEvents(calendar.id) else null
            db.withTransaction {
                dao.putCalendars(listOf(calendar.toRow()))
                if (events != null) dao.putEvents(BgEventsRow(calendar.id, events.eventsRev,
                    CheckThatJson.encodeToString(BgEvents.serializer(), events)))
            }
        }
    }

    // ── the wallpaper's colours ─────────────────────────────────

    /** The palettes the system has now. */
    var wallpaper: () -> Wallpaper = {
        Wallpaper(app.getColor(android.R.color.system_accent1_200), app.getColor(android.R.color.system_accent2_200),
            app.getColor(android.R.color.system_accent3_200))
    }

    /**
     * After a change of the wallpaper, counts the colours made from it again in the local copy; [sendColors] then
     * sends them. Compared only with the palette this phone used last, never with the server's colours: two phones
     * with different wallpapers would otherwise overwrite each other for ever. Returns whether a colour changed.
     */
    private suspend fun recolor(now: Wallpaper): Boolean {
        val last = prefs.getString("palette", null)
        if (last == now.toString()) return false
        if (last == null) {
            // The first time there is nothing to compare: the calendars may have their colours from another phone
            prefs.edit().putString("palette", now.toString()).apply()
            return false
        }
        prefs.edit().putString("palette", UNSENT).apply()
        val changed = paletteCalendars().mapNotNull { c -> c.copy(color = now.colorAt(c.palette!!)).takeIf { it != c } }
        dao.putCalendars(changed.map { it.toRow() })
        return changed.isNotEmpty()
    }

    /** Sends the colours of a new wallpaper; a failure leaves them for the next sync. Returns whether any were sent. */
    private suspend fun sendColors(api: Api, now: Wallpaper): Boolean {
        if (prefs.getString("palette", null) != UNSENT) return false
        val calendars = paletteCalendars()
        for (id in calendars.map { it.id }) {
            // Read again: its colour may have been picked by hand while the ones before were sent
            val place = paletteCalendars().firstOrNull { it.id == id }?.palette ?: continue
            try {
                storeCalendars(api, listOf(withColor(ColorPick(now.colorAt(place), place)) {
                    api.updateCalendar(id, CalendarFields(color = it?.hex, palette = it?.palette))
                }))
            } catch (e: ApiException) {
                if (e.status != 404 && e.status != 422) throw e
                // Deleted meanwhile, or refused for good: the others still go, and the next sync
                // downloads everything, so this one shows what the server has
                Log.w("CheckThat", "the colour of calendar $id was refused: ${e.code}")
                dao.putMeta(MetaRow("data", ""))
            }
        }
        prefs.edit().putString("palette", now.toString()).apply()
        return calendars.isNotEmpty()
    }

    private suspend fun paletteCalendars() = dao.calendarJson().map { it.toBgCalendar() }
        .filter { it.deletedAt == null && it.palette in 1..PALETTE_SIZE }

    // ── changes made here ───────────────────────────────────────

    suspend fun save(item: Item) {
        withContext(Dispatchers.IO) {
            db.withTransaction {
                // The rev stays: it tells an item the server already has from one it never had
                val known = dao.json(item.id)?.toItem()?.rev
                dao.put(listOf(item.copy(rev = known).toRow()))
                val outbox = addToOutbox(loadOutbox(), item)
                dao.putOutbox(OutboxRow(item.id, CheckThatJson.encodeToString(Item.serializer(), outbox.last())))
            }
        }
        changed()
    }

    suspend fun setDone(id: String, done: Boolean) {
        val item = item(id) ?: return
        if ((item.doneAt != null) == done) return
        if (done) complete(id) else save(doneVersion(item, false, Instant.now()))
    }

    /**
     * Ticks off an item, or the occurrence on [day] of a repeating one (which moves on to
     * its next occurrence). Returns the version before, so the tick can be taken back.
     */
    suspend fun complete(id: String, day: LocalDate? = null): Item? {
        val item = item(id) ?: return null
        if (!item.isOpen) return null
        save(completedVersion(item, day, Instant.now(), ZoneId.systemDefault()))
        return item
    }

    /** Puts back an earlier version of an item, such as the one before a tick. */
    suspend fun restore(previous: Item) {
        val current = item(previous.id)
        save(previous.copy(updatedAt = stampAfter(current?.updatedAt, Instant.now()), rev = null))
    }

    suspend fun delete(id: String) {
        val item = item(id) ?: return
        val at = stampAfter(item.updatedAt, Instant.now())
        save(item.copy(deletedAt = at, updatedAt = at))
    }

    suspend fun saveCountdown(countdown: Countdown) {
        withContext(Dispatchers.IO) {
            db.withTransaction {
                val known = dao.countdownJson(countdown.id)?.toCountdown()?.rev
                dao.putCountdowns(listOf(countdown.copy(rev = known).toRow()))
                val outbox = addToOutbox(loadCountdownOutbox(), countdown)
                dao.putCountdownOutbox(CountdownOutboxRow(countdown.id,
                    CheckThatJson.encodeToString(Countdown.serializer(), outbox.last())))
            }
        }
        changed()
    }

    suspend fun deleteCountdown(id: String) {
        val countdown = countdown(id) ?: return
        val at = stampAfter(countdown.updatedAt, Instant.now())
        saveCountdown(countdown.copy(deletedAt = at, updatedAt = at))
    }

    // ── the server ──────────────────────────────────────────────

    /** What runs at the address; no token goes there. */
    suspend fun checkServer(server: String): Result<Health> = withContext(Dispatchers.IO) { runCatching { Api(server, "").health() } }

    /** The version and the live copies of the connected server. */
    suspend fun health(): Result<Health> = withContext(Dispatchers.IO) { runCatching { Api(serverUrl, token).health() } }

    /**
     * Checks the address and the token (null: the one kept here); on success keeps them and starts from an empty
     * copy if the server is new. Nothing is kept until then.
     */
    suspend fun connect(server: String, newToken: String?): Result<Unit> = withContext(Dispatchers.IO) {
        val token = newToken ?: token
        runCatching {
            Api(server, token).pull(Long.MAX_VALUE / 2)
            // Left meanwhile: nothing changes. From here on it is done to the end.
            ensureActive()
            val switched = withContext(NonCancellable) { syncLock.withLock {
                val switched = server != serverUrl
                if (switched) {
                    // Another server: its data comes down from scratch, but changes not sent yet
                    // stay and go to it (as after a restored server), none is lost
                    db.withTransaction {
                        val outbox = loadOutbox()
                        val countdownOutbox = loadCountdownOutbox()
                        dao.clear()
                        dao.clearCountdowns()
                        dao.clearCalendars()
                        dao.clearEvents()
                        dao.clearMeta()
                        dao.put(outbox.map { it.toRow() })
                        dao.putCountdowns(countdownOutbox.map { it.toRow() })
                    }
                }
                prefs.edit().putString("server", server).putString("token", token).apply()
                // What the last sync said was about the old address or token
                _status.update { SyncStatus(pending = it.pending, lastSync = it.lastSync.takeIf { !switched }, finished = it.finished) }
                switched
            } }
            if (switched) changed()
        }
    }

    /** Sends the outbox and fetches what changed. False when the server couldn't be reached or refused. */
    suspend fun sync(): Boolean = withContext(Dispatchers.IO) {
        if (!isConfigured) return@withContext false
        syncLock.withLock {
            _status.update { it.copy(state = SyncStatus.State.Syncing) }
            val api = Api(serverUrl, token)
            // Widgets and reminders follow only when the data here changed: a quiet sync
            // (most of them) leaves the alarms as they are and draws nothing again
            var dataChanged = false
            val ok = try {
                val wallpaper = wallpaper()
                dataChanged = recolor(wallpaper)
                val refused = sendOutbox(api)
                dataChanged = refused.isNotEmpty() || dataChanged
                dataChanged = pull(api) || dataChanged
                dataChanged = sendColors(api, wallpaper) || dataChanged
                _status.update {
                    it.copy(state = SyncStatus.State.Ok, lastSync = Instant.now(), code = 0,
                        message = refused.joinToString(", "))
                }
                true
            } catch (e: ApiException) {
                _status.update {
                    if (e.status == 0) it.copy(state = SyncStatus.State.Offline, message = "", code = 0)
                    else it.copy(state = SyncStatus.State.Error, code = e.status,
                        message = "${e.status}${if (e.message.isNullOrEmpty()) "" else " " + e.message}")
                }
                dataChanged = true  // (a pull can stop after part of it is stored)
                false
            } catch (e: CancellationException) {
                // (the screen that asked was left) not "syncing" for ever
                _status.update { it.copy(state = SyncStatus.State.Idle, message = "", finished = it.finished + 1) }
                throw e
            } catch (e: Exception) {
                // An answer it can't read (a newer server, a proxy's page) or a database error:
                // said in the status, instead of "syncing" for ever
                Log.w("CheckThat", "sync failed", e)
                _status.update { it.copy(state = SyncStatus.State.Error, message = e.message ?: e.javaClass.simpleName, code = 0) }
                dataChanged = true
                false
            }
            // Always gets to the end: the tile waits for it
            val pending = try {
                withContext(NonCancellable) { pendingCount() }
            } catch (e: Exception) {
                Log.w("CheckThat", "counting the waiting changes failed", e)
                _status.value.pending
            }
            _status.update { it.copy(pending = pending, finished = it.finished + 1) }
            ok to dataChanged
        }.let { (ok, dataChanged) ->
            if (dataChanged) changed()
            ok
        }
    }

    private suspend fun loadOutbox(): List<Item> = dao.outboxJson().map { it.toItem() }

    private suspend fun loadCountdownOutbox(): List<Countdown> = dao.countdownOutboxJson().map { it.toCountdown() }

    private suspend fun pendingCount() = dao.outboxCount() + dao.countdownOutboxCount()

    /** Returns the titles of what the server refused for good (it is dropped here too). */
    private suspend fun sendOutbox(api: Api): List<String> {
        val items = loadOutbox().chunked(MAX_BATCH)
        val countdowns = loadCountdownOutbox().chunked(MAX_BATCH)
        // In batches the server takes
        return (0 until maxOf(items.size, countdowns.size)).flatMap { i ->
            sendBatch(api, items.getOrElse(i) { emptyList() }, countdowns.getOrElse(i) { emptyList() })
        }
    }

    private suspend fun sendBatch(api: Api, sending: List<Item>, sendingCountdowns: List<Countdown>): List<String> {
        try {
            api.push(sending, sendingCountdowns)
            dropSent(sending, sendingCountdowns)
            return emptyList()
        } catch (e: ApiException) {
            if (e.status != 422) throw e
        }
        // One record the server refuses stops the whole batch: send them one by one
        val refused = mutableListOf<Item>()
        val refusedCountdowns = mutableListOf<Countdown>()
        for (item in sending) {
            try {
                api.push(listOf(item))
            } catch (e: ApiException) {
                if (e.status != 422) throw e
                refused += item
            }
        }
        for (countdown in sendingCountdowns) {
            try {
                api.push(emptyList(), listOf(countdown))
            } catch (e: ApiException) {
                if (e.status != 422) throw e
                refusedCountdowns += countdown
            }
        }
        db.withTransaction {
            dropSent(sending, sendingCountdowns)
            // Never on the server, and never will be: take it off the list too. One the server
            // has: the pull that follows brings everything back, its version with it
            var serverHasOne = false
            for (item in refused) {
                val kept = dao.json(item.id)?.toItem() ?: continue
                if (kept.rev == null) dao.delete(item.id) else serverHasOne = true
            }
            for (cd in refusedCountdowns) {
                val kept = dao.countdownJson(cd.id)?.toCountdown() ?: continue
                if (kept.rev == null) dao.deleteCountdown(cd.id) else serverHasOne = true
            }
            if (serverHasOne) dao.putMeta(MetaRow("data", ""))
        }
        return refused.map { it.title } + refusedCountdowns.map { it.name }
    }

    private suspend fun dropSent(sent: List<Item>, sentCountdowns: List<Countdown>) {
        db.withTransaction {
            val outbox = loadOutbox()
            val keep = afterSent(outbox, sent).map { it.id }.toSet()
            for (item in outbox) if (item.id !in keep) dao.deleteOutbox(item.id)
            val countdownOutbox = loadCountdownOutbox()
            val keepCountdowns = afterSent(countdownOutbox, sentCountdowns).map { it.id }.toSet()
            for (cd in countdownOutbox) if (cd.id !in keepCountdowns) dao.deleteCountdownOutbox(cd.id)
        }
    }

    /** Returns whether anything came down. */
    private suspend fun pull(api: Api): Boolean {
        // Versions before 0.7 skipped the countdowns: fetch everything once more to get them
        val complete = dao.meta("data") == DATA_VERSION
        val since = if (complete) dao.meta("rev")?.toLongOrNull() ?: 0L else 0L
        val changes = api.pull(since)
        if (mustRestart(dao.meta("data_id"), since, changes.rev, changes.dataId)) {
            // Restored from a backup or an older copy: download everything again, keeping what waits to be sent
            db.withTransaction {
                val outbox = loadOutbox()
                val countdownOutbox = loadCountdownOutbox()
                dao.clear()
                dao.clearCountdowns()
                dao.clearCalendars()
                dao.clearEvents()
                dao.put(outbox.map { it.toRow() })
                dao.putCountdowns(countdownOutbox.map { it.toRow() })
                dao.putMeta(MetaRow("rev", "0"))
                dao.putMeta(MetaRow("data_id", ""))
            }
            pull(api)
            return true
        }
        db.withTransaction {
            dao.put(incoming(changes.items, loadOutbox()).map { it.toRow() })
            dao.putCountdowns(incoming(changes.countdowns, loadCountdownOutbox()).map { it.toRow() })
            dao.dropDeleted()
            dao.dropDeletedCountdowns()
        }
        // The events come apart, a whole calendar at once; the rev is kept only once they are all here
        storeCalendars(api, changes.calendars)
        db.withTransaction {
            dao.putMeta(MetaRow("rev", changes.rev.toString()))
            dao.putMeta(MetaRow("data", DATA_VERSION))
            if (!changes.dataId.isNullOrEmpty()) dao.putMeta(MetaRow("data_id", changes.dataId))
        }
        return changes.items.isNotEmpty() || changes.countdowns.isNotEmpty() || changes.calendars.isNotEmpty()
    }

    private companion object {
        /** Grows when the local copy must be fetched again in full (it lacked something): 3 = background calendars, 4 = their palette and position. */
        const val DATA_VERSION = "4"
        /** In place of the last palette while its colours wait to be sent */
        const val UNSENT = "unsent"
        /** Records of each kind the server takes in one POST. */
        const val MAX_BATCH = 1000
    }

    private suspend fun changed() {
        _version.update { it + 1 }
        _status.update { it.copy(pending = pendingCount()) }
        runCatching { onChange() }
    }
}
