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

@Serializable
data class SyncPull(val rev: Long, val items: List<Item> = emptyList(), val countdowns: List<Countdown> = emptyList())

@Serializable
data class SyncPush(val items: List<Item>, val countdowns: List<Countdown> = emptyList())

@Serializable
data class SyncPushResult(val rev: Long, val applied: List<String> = emptyList(), val stale: List<String> = emptyList())

val CheckThatJson = Json {
    ignoreUnknownKeys = true // fields added later
    explicitNulls = false
    encodeDefaults = true
}
