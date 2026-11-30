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
}

@Database(
    entities = [ItemRow::class, OutboxRow::class, MetaRow::class, CountdownRow::class, CountdownOutboxRow::class],
    version = 2,
    autoMigrations = [AutoMigration(from = 1, to = 2)],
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
