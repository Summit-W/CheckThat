package cz.checkthat.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

// The records of the sync API, as in server/model.go.

/** {"kind":"before","minutes":15} for timed items, {"kind":"day","days_before":3,"at":"09:00"} for all-day ones. */
@Serializable
data class Reminder(
    val kind: String,
    val minutes: Int? = null,
    @SerialName("days_before") val daysBefore: Int? = null,
    val at: String? = null,
) {
    companion object {
        fun before(minutes: Int) = Reminder("before", minutes = minutes)
        fun day(daysBefore: Int, at: String = "09:00") = Reminder("day", daysBefore = daysBefore, at = at)
    }
}

/** A task or an event. All-day items use dates (2026-11-28), timed ones datetimes with an offset. */
@Serializable
data class Item(
    val id: String,
    val title: String,
    val notes: String = "",
    val start: String? = null,
    val end: String? = null,
    @SerialName("all_day") val allDay: Boolean = false,
    val tz: String = java.time.ZoneId.systemDefault().id,
    val rrule: String? = null,
    val reminders: List<Reminder> = emptyList(),
    @SerialName("done_at") val doneAt: String? = null,
    @SerialName("created_at") val createdAt: String,
    @SerialName("updated_at") val updatedAt: String,
    @SerialName("deleted_at") val deletedAt: String? = null,
    /** The server's counter; null for a change made here that the server hasn't confirmed yet. */
    val rev: Long? = null,
) {
    val isOpen: Boolean get() = doneAt == null && deletedAt == null
}

/** A yearly date to count down to, such as a birthday. [date] keeps the year (for the age) when [yearKnown]. */
@Serializable
data class Countdown(
    val id: String,
    val name: String,
    val date: String,
    @SerialName("year_known") val yearKnown: Boolean = false,
    /** "birthday" or "other" */
    val kind: String = "birthday",
    val reminders: List<Reminder> = emptyList(),
    @SerialName("created_at") val createdAt: String,
    @SerialName("updated_at") val updatedAt: String,
    @SerialName("deleted_at") val deletedAt: String? = null,
    val rev: Long? = null,
) {
    val isBirthday: Boolean get() = kind != "other"
}

/**
 * A background calendar (docs/archiv/podklady.md): someone else's .ics calendar the server keeps and refreshes.
 * Its events show beside the items, read-only. The server owns them: they are never sent back in a sync.
 */
@Serializable
data class BgCalendar(
    val id: String,
    val name: String,
    /** '#2FA39A': one of [BG_COLORS], or any when it comes from a wallpaper */
    val color: String,
    /** The place (1–16) of a colour made from the wallpaper (logic/Palette.kt); null for a fixed one */
    val palette: Int? = null,
    /** The user's order, from 1; 0 from a server that has none */
    val position: Int = 0,
    /** "url" or "file" */
    val source: String = "url",
    val url: String? = null,
    val hidden: Boolean = false,
    /** The last successful download, or the upload */
    @SerialName("last_fetch_at") val lastFetchAt: String? = null,
    @SerialName("last_error") val lastError: String? = null,
    /** unreachable, http_status, not_ical, too_large, too_many_events; null when fine */
    @SerialName("error_code") val errorCode: String? = null,
    @SerialName("event_count") val eventCount: Int = 0,
    /** Grows when the events change: then they are downloaded again */
    @SerialName("events_rev") val eventsRev: Long = 0,
    @SerialName("created_at") val createdAt: String = "",
    @SerialName("updated_at") val updatedAt: String = "",
    @SerialName("deleted_at") val deletedAt: String? = null,
    val rev: Long? = null,
) {
    val isUrl: Boolean get() = source == "url"
    /** The colour as ARGB */
    val argb: Long get() = bgArgb(color)
}

/** The fixed colours a background calendar can have, in this order. */
val BG_COLORS = listOf("#2FA39A", "#E08A3C", "#C26ACF", "#5BB8E8", "#6DAE4F", "#D9605A", "#C9A43A", "#8F889B",
    "#5C7FD6", "#9A7BE0", "#A5B93B", "#A9795A", "#B04A6E", "#E89A86", "#6CCBA0", "#B5A2E6")

fun bgArgb(hex: String): Long = 0xFF000000 or (hex.removePrefix("#").toLongOrNull(16) ?: 0x8F889B)

/** One occurrence of a background event; repeats are already unfolded by the server. [start]/[end] as in [Item]. */
@Serializable
data class BgEvent(
    val uid: String,
    val occurrence: String,
    val title: String = "",
    val notes: String = "",
    val location: String = "",
    val start: String,
    val end: String? = null,
    @SerialName("all_day") val allDay: Boolean = false,
    val tz: String = "",
    /** The original rule, only to describe the repeat */
    val rrule: String? = null,
)

@Serializable
data class BgEvents(
    @SerialName("calendar_id") val calendarId: String,
    @SerialName("events_rev") val eventsRev: Long,
    val events: List<BgEvent> = emptyList(),
)

@Serializable
data class SyncPull(
    val rev: Long,
    /** Which data the server holds: a new one after a restore (older servers send none). */
    @SerialName("data_id") val dataId: String? = null,
    val items: List<Item> = emptyList(),
    val countdowns: List<Countdown> = emptyList(),
    val calendars: List<BgCalendar> = emptyList(),
)

@Serializable
data class SyncPush(val items: List<Item>, val countdowns: List<Countdown> = emptyList())

@Serializable
data class SyncPushResult(val rev: Long, val applied: List<String> = emptyList(), val stale: List<String> = emptyList())

val CheckThatJson = Json {
    ignoreUnknownKeys = true // fields added later
    explicitNulls = false
    encodeDefaults = true
}
