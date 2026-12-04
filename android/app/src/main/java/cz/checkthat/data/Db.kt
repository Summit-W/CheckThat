package cz.checkthat.data

import android.content.Context
import androidx.room.AutoMigration
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

// The local copy: items as the JSON the server speaks (no schema migrations when the
// API grows), `open` to load only what the screens show; the outbox; the last rev.

@Entity(tableName = "items")
data class ItemRow(@PrimaryKey val id: String, val json: String, val open: Boolean)

@Entity(tableName = "outbox")
data class OutboxRow(@PrimaryKey val id: String, val json: String)

@Entity(tableName = "countdowns")
data class CountdownRow(@PrimaryKey val id: String, val json: String, val open: Boolean)

@Entity(tableName = "countdown_outbox")
data class CountdownOutboxRow(@PrimaryKey val id: String, val json: String)

/** A background calendar, as the server sent it. */
@Entity(tableName = "calendars")
data class BgCalendarRow(@PrimaryKey val id: String, val json: String)

/** All events of a background calendar in one piece: they always change together. */
@Entity(tableName = "calendar_events")
data class BgEventsRow(@PrimaryKey val calendarId: String, val eventsRev: Long, val json: String)

@Entity(tableName = "meta")
data class MetaRow(@PrimaryKey val key: String, val value: String)

@Dao
interface ItemDao {
    @Query("SELECT json FROM items WHERE open = 1")
    suspend fun openJson(): List<String>

    @Query("SELECT json FROM items WHERE id = :id")
    suspend fun json(id: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun put(rows: List<ItemRow>)

    @Query("DELETE FROM items")
    suspend fun clear()

    @Query("DELETE FROM items WHERE id = :id")
    suspend fun delete(id: String)

    @Query("SELECT json FROM outbox")
    suspend fun outboxJson(): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putOutbox(row: OutboxRow)

    @Query("DELETE FROM outbox WHERE id = :id")
    suspend fun deleteOutbox(id: String)

    @Query("SELECT COUNT(*) FROM outbox")
    suspend fun outboxCount(): Int

    @Query("SELECT value FROM meta WHERE `key` = :key")
    suspend fun meta(key: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putMeta(row: MetaRow)

    @Query("DELETE FROM outbox")
    suspend fun clearOutbox()

    @Query("DELETE FROM meta")
    suspend fun clearMeta()

    // countdowns, the same way

    @Query("SELECT json FROM countdowns WHERE open = 1")
    suspend fun openCountdownJson(): List<String>

    @Query("SELECT json FROM countdowns WHERE id = :id")
    suspend fun countdownJson(id: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putCountdowns(rows: List<CountdownRow>)

    @Query("DELETE FROM countdowns")
    suspend fun clearCountdowns()

    @Query("DELETE FROM countdowns WHERE id = :id")
    suspend fun deleteCountdown(id: String)

    @Query("SELECT json FROM countdown_outbox")
    suspend fun countdownOutboxJson(): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putCountdownOutbox(row: CountdownOutboxRow)

    @Query("DELETE FROM countdown_outbox WHERE id = :id")
    suspend fun deleteCountdownOutbox(id: String)

    @Query("SELECT COUNT(*) FROM countdown_outbox")
    suspend fun countdownOutboxCount(): Int

    @Query("DELETE FROM countdown_outbox")
    suspend fun clearCountdownOutbox()

    /** Deleted ones are needed nowhere once the server has them (the outbox keeps its own copy). */
    @Query("DELETE FROM items WHERE open = 0 AND json LIKE '%\"deleted_at\":%'")
    suspend fun dropDeleted()

    @Query("DELETE FROM countdowns WHERE open = 0")
    suspend fun dropDeletedCountdowns()

    /** Ticked-off and deleted items, for the history in the calendar */
    @Query("SELECT json FROM items WHERE open = 0")
    suspend fun closedJson(): List<String>

    // background calendars

    @Query("SELECT json FROM calendars")
    suspend fun calendarJson(): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putCalendars(rows: List<BgCalendarRow>)

    @Query("DELETE FROM calendars WHERE id = :id")
    suspend fun deleteCalendar(id: String)

    @Query("DELETE FROM calendars")
    suspend fun clearCalendars()

    @Query("SELECT * FROM calendar_events")
    suspend fun allEvents(): List<BgEventsRow>

    @Query("SELECT eventsRev FROM calendar_events WHERE calendarId = :id")
    suspend fun eventsRev(id: String): Long?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putEvents(row: BgEventsRow)

    @Query("DELETE FROM calendar_events WHERE calendarId = :id")
    suspend fun deleteEvents(id: String)

    @Query("DELETE FROM calendar_events")
    suspend fun clearEvents()
}

@Database(
    entities = [ItemRow::class, OutboxRow::class, MetaRow::class, CountdownRow::class, CountdownOutboxRow::class,
        BgCalendarRow::class, BgEventsRow::class],
    version = 3,
    autoMigrations = [AutoMigration(from = 1, to = 2), AutoMigration(from = 2, to = 3)],
)
abstract class CheckThatDb : RoomDatabase() {
    abstract fun items(): ItemDao

    companion object {
        fun open(context: Context): CheckThatDb =
            Room.databaseBuilder(context, CheckThatDb::class.java, "checkthat.db").build()
    }
}

fun Item.toRow() = ItemRow(id, CheckThatJson.encodeToString(Item.serializer(), this), isOpen)
fun String.toItem(): Item = CheckThatJson.decodeFromString(Item.serializer(), this)
fun Countdown.toRow() = CountdownRow(id, CheckThatJson.encodeToString(Countdown.serializer(), this), deletedAt == null)
fun String.toCountdown(): Countdown = CheckThatJson.decodeFromString(Countdown.serializer(), this)
fun BgCalendar.toRow() = BgCalendarRow(id, CheckThatJson.encodeToString(BgCalendar.serializer(), this))
fun String.toBgCalendar(): BgCalendar = CheckThatJson.decodeFromString(BgCalendar.serializer(), this)
