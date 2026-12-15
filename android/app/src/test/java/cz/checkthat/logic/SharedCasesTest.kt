package cz.checkthat.logic

import cz.checkthat.data.CheckThatJson
import cz.checkthat.data.Countdown
import cz.checkthat.data.Item
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneId

/**
 * shared/logic-cases.json holds the answers logic.js (Plasma, GNOME, Cinnamon) gives; Windows checks
 * its rules against all of them. The Android app shares the sync and repeat rules, not the
 * desktop's labels and forms, so it checks the cases of the functions it has too. Labels that
 * are worded for each screen stay out (repeatLabel: the app names the days and the end, the
 * desktop has room for the kind of repeat only).
 */
class SharedCasesTest {
    private val fixture = CheckThatJson.parseToJsonElement(File(System.getProperty("checkthat.sharedCases")).readText()).jsonObject
    private val zone = ZoneId.of(fixture["zone"]!!.jsonPrimitive.content)

    @After fun systemLanguage() { Tx.forced = null }

    /** logic.js name → the same rule here, as JSON comparable with the saved answer. */
    private val rules: Map<String, (JsonArray) -> JsonElement> = mapOf(
        "stampAfter" to { a -> str(stampAfter(a[0].strOrNull(), instant(a[1]))) },
        "mustRestart" to { a ->
            val cache = a[0].jsonObject
            val changes = a[2].jsonObject
            JsonPrimitive(mustRestart(cache["data_id"]?.strOrNull(), a[1].jsonPrimitive.long(),
                changes["rev"]!!.jsonPrimitive.long(), changes["data_id"]?.strOrNull()))
        },
        "afterSent" to { a -> JsonArray(afterSent(items(a[0]), items(a[1])).map { minimal(it) }) },
        // Ticking off: a repeating item moves on, any other one is done
        "doneVersion" to { a -> record(completedVersion(item(a[0]), null, instant(a[1]), zone)) },
        "nextOccurrence" to { a ->
            val it = item(a[0])
            val next = completedVersion(it, null, Instant.EPOCH, zone)
            if (next.doneAt != null) JsonNull
            else buildJsonObject { put("start", next.start.json()); put("end", next.end.json()); put("rrule", next.rrule.json()) }
        },
        "nextCountdownDay" to { a ->
            val today = OffsetDateTime.parse(a[1].jsonObject["\$date"]!!.jsonPrimitive.content).atZoneSameInstant(zone).toLocalDate()
            nextOccurrence(CheckThatJson.decodeFromJsonElement<Countdown>(countdownJson(a[0])), today)
                ?.let { str(it.atStartOfDay(zone).toInstant().toString().replace("Z", ".000Z")) } ?: JsonNull
        },
        "daysWord" to { a -> lang(a[1]); str(T.daysWord(a[0].jsonPrimitive.long())) },
    )

    /** The desktop's own: its labels and forms, and its local copy as one JSON (the app keeps
     *  rows in Room). A function in the cases on neither list fails the test, so a new shared
     *  rule can't be left out unnoticed. */
    private val desktopOnly = setOf(
        "applyLocal", "brings", "buildFields", "calendarsToFetch", "countdownDayLabel", "countdownFields",
        "countdownForm", "countdownRows", "countdownsToday", "dayForClock", "deletedVersion", "editedCountdown",
        "editedItem", "eventDetail", "forServer", "groupCounts", "groupOf", "itemForm", "keptEvents", "listRows",
        "mergeChanges", "parseClock", "pickedLabel", "quickDays", "reminderLabel", "reminderOptions", "repeatLabel",
        "restart", "shortLabel", "sinceOf", "summary", "t", "upgradeCache", "uploadBody", "validReminder", "visibleRows",
    )

    @Test fun sameAnswersAsLogicJs() {
        val failures = mutableListOf<String>()
        var checked = 0
        for (case in fixture["cases"]!!.jsonArray) {
            val fn = case.jsonObject["fn"]!!.jsonPrimitive.content
            val rule = rules[fn] ?: if (fn in desktopOnly) continue
                else throw AssertionError("logic-cases.json has $fn: add it to the rules here, or to desktopOnly")
            val args = case.jsonObject["args"]!!.jsonArray
            val expected = clean(case.jsonObject["result"]!!)
            val got = runCatching { clean(rule(args)) }.getOrElse { JsonPrimitive("threw $it") }
            checked++
            if (got != expected) failures += "$fn$args\n  logic.js: $expected\n  Android:  $got"
        }
        assertTrue("no cases checked", checked > 50)
        assertEquals("${failures.size} of $checked cases differ:\n" + failures.joinToString("\n"), 0, failures.size)
    }

    private fun lang(code: JsonElement) { Tx.forced = Tx.of(code.strOrNull() ?: "cs") }
    private fun instant(date: JsonElement) = OffsetDateTime.parse(date.jsonObject["\$date"]!!.jsonPrimitive.content).toInstant()
    private fun str(s: String) = JsonPrimitive(s)
    private fun String?.json(): JsonElement = this?.let { JsonPrimitive(it) } ?: JsonNull
    private fun JsonElement.strOrNull(): String? = (this as? JsonPrimitive)?.takeIf { it.isString }?.content
    private fun JsonPrimitive.long(): Long = longOrNull ?: content.toDouble().toLong()

    // The cases' records hold only what the rule reads: fill in what the app's model requires
    private fun item(json: JsonElement): Item = CheckThatJson.decodeFromJsonElement(JsonObject(
        mapOf("title" to JsonPrimitive(""), "created_at" to JsonPrimitive("2026-01-01T00:00:00Z")) + json.jsonObject))
    private fun items(json: JsonElement) = json.jsonArray.map { item(it) }
    private fun countdownJson(json: JsonElement) = JsonObject(
        mapOf("name" to JsonPrimitive(""), "created_at" to JsonPrimitive("2026-01-01T00:00:00Z"),
            "updated_at" to JsonPrimitive("2026-01-01T00:00:00Z")) + json.jsonObject)
    private fun minimal(it: Item) = buildJsonObject { put("id", JsonPrimitive(it.id)); put("updated_at", JsonPrimitive(it.updatedAt)) }
    private fun record(it: Item): JsonElement = CheckThatJson.encodeToJsonElement(it)

    /** Both sides without what the formats differ in: nulls (left out here) and the server's rev. */
    private fun clean(e: JsonElement): JsonElement = when (e) {
        is JsonObject -> JsonObject(e.filter { (k, v) -> v != JsonNull && k != "rev" }.mapValues { clean(it.value) })
        is JsonArray -> JsonArray(e.map { clean(it) })
        else -> e
    }
}
