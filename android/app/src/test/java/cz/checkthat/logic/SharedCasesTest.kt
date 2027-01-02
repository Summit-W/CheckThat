package cz.checkthat.logic

import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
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
import cz.checkthat.data.bgArgb
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId
import kotlin.math.floor

/**
 * shared/logic-cases.json holds the answers logic.js (Plasma, GNOME, Cinnamon) gives; Windows checks
 * its rules against all of them. The Android app shares the sync and repeat rules, not the
 * desktop's labels and forms, so it checks the cases of the functions it has too. Labels that
 * are worded for each screen stay out (repeatLabel: the app names the days and the end, the
 * desktop has room for the kind of repeat only).
 */
@RunWith(RobolectricTestRunner::class)
@Config(application = android.app.Application::class, sdk = [35])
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
        "movedEnd" to { a ->
            if (listOf(0, 2, 4).any { a[it].strOrNull() == "" }) end(null, null)
            else {
                val timed = a[5].jsonPrimitive.long() >= 0
                val at = Draft.movedEnd(day(a[0]), time(a[1]), day(a[2]), time(a[3]), day(a[4])!!, time(a[5]))!!
                end(at.toLocalDate(), at.toLocalTime().takeIf { timed })
            }
        },
        // The form: the same dates, end and repeat (its reminders are chosen in another way)
        "formWithStart" to { a ->
            val draft = draft(a[0])
            val to = day(a[1])
            if (to == null || (draft.allDay && time(a[2]) != null)) SKIP
            else form(draft.withStart(to, time(a[2]) ?: draft.time).let { if (time(a[2]) == null) it.withAllDay(true, noon) else it })
        },
        "formWithAllDay" to { a -> form(draft(a[0]).withAllDay(a[1].jsonPrimitive.content == "true", local(a[2]))) },
        "formWithEnd" to { a -> form(draft(a[0]).withEnd(a[1].jsonPrimitive.content == "true")) },
        // A new item: the dates follow the text until one is picked by hand
        "newForm" to { a -> lang(a[3]); dates(Draft(defaultDay = day(a[1])).withText(a[0].strOrNull()!!, local(a[2]))) },
        "formWithText" to { a ->
            lang(a[3])
            val f = a[0].jsonObject
            val manual = f["manual"]!!.jsonPrimitive.content == "true"
            dates(draft(f).copy(manual = manual, defaultDay = day(f["defaultDay"]!!)).withText(a[1].strOrNull()!!, local(a[2])))
        },
        "typedTitle" to { a -> lang(a[2]); str(Draft().withText(a[0].strOrNull()!!, local(a[1])).title) },
        "formProblem" to { a ->
            str(when (draft(a[0]).problem(zone)) { null -> ""; T.endBeforeStart -> "end"; else -> "title" })
        },
        "withRuleEnd" to { a ->
            withRuleEnd(a[0].strOrNull(), day(a[1]), a[2].jsonPrimitive.long().toInt().takeIf { it > 0 }).json()
        },
        "customRule" to { a ->
            str(customRule(Rule.Freq.valueOf(a[0].strOrNull()!!), a[1].jsonPrimitive.long().toInt(),
                a[2].jsonArray.map { DayOfWeek.of(it.jsonPrimitive.long().toInt() + 1) }.toSet()))
        },
        "repeatForm" to { a ->
            val rrule = a[0].strOrNull()
            val rule = parseRule(rrule, zone)
            buildJsonObject {
                val choice = repeatChoice(rrule)
                put("choice", str(when (choice) { RepeatChoice.Never -> "never"; RepeatChoice.Custom -> "custom"; else -> choice.name.uppercase() }))
                put("freq", str(rule?.freq?.name ?: "WEEKLY"))
                put("interval", JsonPrimitive(rule?.interval ?: 1))
                put("weekdays", JsonArray(rule?.byDay.orEmpty().filter { it.nth == 0 }.map { it.day.value - 1 }.sorted().map { JsonPrimitive(it) }))
                put("until", str(rule?.until?.toString().orEmpty()))
                put("count", JsonPrimitive(rule?.count ?: 0))
            }
        },
        "recognize" to { a ->
            val r = recognize(a[0].strOrNull()!!, local(a[1]), Tx.of(a[2].strOrNull()!!))
            buildJsonObject {
                put("title", str(r.title)); put("day", str(r.startDay?.toString().orEmpty())); put("minutes", minutes(r.startTime))
                end(r.endDay, r.endTime).forEach { (key, value) -> put(key, value) }
            }
        },
        // The calendar
        "calendarNameOf" to { a -> str(calendarNameOf(a[0].strOrNull()!!, a[1].strOrNull()!!)) },
        "textOn" to { a -> str(if (darkTextOn(bgArgb(a[0].strOrNull()!!).toInt())) "#101014" else "#FFFFFF") },
        "daysWith" to { a ->
            lang(a[6])
            val calendars = calendars(a[1])
            JsonObject(daysWith(itemsOf(a[0]), zone, day(a[3])!!, day(a[4])!!, events(calendars, a[2]), local(a[5])).entries.associate { (day, list) ->
                day.toString() to JsonArray(list.map { e ->
                    buildJsonObject {
                        put("itemId", str(id(e.itemId))); put("title", str(e.title)); put("time", str(e.time)); put("until", str(e.until))
                        put("allDay", JsonPrimitive(e.allDay)); put("part", str(e.part.name.lowercase())); put("occurrence", str(e.occurrence?.toString().orEmpty()))
                        put("done", JsonPrimitive(e.done)); put("dim", JsonPrimitive(e.dim)); put("stripe", str(stripe(calendars, e.bg)))
                    }
                })
            })
        },
        "rangeText" to { a -> lang(a[1]); str(range(a[0]).text) },
        "weekBars" to { a ->
            lang(a[5])
            val calendars = calendars(a[1])
            JsonArray(weekBars(itemsOf(a[0]), zone, day(a[3])!!, events(calendars, a[2]).within(range(a.getOrNull(6)), local(a[4]).toLocalDate(), zone), local(a[4])).map { b ->
                buildJsonObject {
                    put("itemId", str(id(b.itemId))); put("title", str(b.title)); put("from", JsonPrimitive(b.from)); put("to", JsonPrimitive(b.to))
                    put("lane", JsonPrimitive(b.lane)); put("openLeft", JsonPrimitive(b.openLeft)); put("openRight", JsonPrimitive(b.openRight))
                    put("done", JsonPrimitive(b.done)); put("dim", JsonPrimitive(b.dim)); put("stripe", str(stripe(calendars, b.bg)))
                }
            })
        },
        "fitWeek" to { a ->
            val bars = a[0].jsonArray.map { it.jsonObject }
            val fit = fitWeek(bars.map { b ->
                fun n(key: String) = b[key]!!.jsonPrimitive.long().toInt()
                Bar(b["itemId"]!!.strOrNull()!!, "", n("from"), n("to"), n("lane"), false, false, false,
                    bg = if (b["stripe"]!!.strOrNull() == "") null else BgEntry("", "", 0, BgEvent(uid = "", occurrence = "", title = "", start = "")))
            }, a[1].jsonPrimitive.long().toInt())
            buildJsonObject {
                put("shown", JsonArray(fit.shown.map { s -> bars.first { it["lane"]!!.jsonPrimitive.long().toInt() == s.lane && it["from"]!!.jsonPrimitive.long().toInt() == s.from } }))
                put("more", JsonArray(fit.more.map { m -> buildJsonObject { put("count", JsonPrimitive(m.count)); put("own", JsonPrimitive(m.own)) } }))
            }
        },
        // The logo as the sync button (when it moves is the app's own: SyncTile)
        "logoFrame" to { a ->
            val r = a[0].jsonObject
            val run = LogoRun(LogoRun.Kind.entries.first { it.name.lowercase() == r["kind"]!!.strOrNull() }, r["was"]!!.jsonPrimitive.content == "true",
                r["answer"]!!.jsonPrimitive.content.toDouble(), r["problem"]!!.jsonPrimitive.content == "true")
            val frame = logoFrame(run, a[1].jsonPrimitive.content.toDouble())
            fun n(x: Double) = JsonPrimitive(x)
            buildJsonObject {
                put("bright", n(frame.bright)); put("grey", n(frame.grey))
                put("shapes", JsonArray(frame.shapes.map { s ->
                    buildJsonObject {
                        put("tone", str(s.tone.name.lowercase())); put("alpha", n(s.alpha)); put("width", n(s.width))
                        val lines = s.lines
                        if (lines != null) {
                            put("kind", str("lines"))
                            put("lines", JsonArray(lines.toList().chunked(4).map { line -> JsonArray(line.map(::n)) }))
                        } else {
                            put("kind", str("circle")); put("at", JsonArray(s.at!!.map(::n))); put("r", n(s.r))
                        }
                    }
                }))
            }
        },
        // The motion of ticking off, and the time a ticked row waits (the desktop rounds it)
        "tickFrame" to { a -> frame(tickFrame(num(a[0]))) },
        "untickFrame" to { a -> frame(untickFrame(num(a[0]), num(a[1]))) },
        "quietTickFrame" to { a -> frame(quietTickFrame(num(a[0]))) },
        "waitTicked" to { a -> waiting(waitingOf(a[0]).ticked(a[1].strOrNull()!!, num(a[2]).toLong(), still = a[3].jsonPrimitive.content == "true")) },
        "waitBack" to { a -> waiting(waitingOf(a[0]).back(a[1].jsonArray.map { it.strOrNull()!! })) },
        "waitLeft" to { a -> thousandths(waitingOf(a[0]).left(a[1].strOrNull()!!, num(a[2]).toLong())) },
        "waitLeftBySeconds" to { a -> thousandths(waitingOf(a[0]).leftBySeconds(a[1].strOrNull()!!, num(a[2]).toLong())) },
        "waitBeat" to { a -> thousandths(waitingOf(a[0]).beat(num(a[1]).toLong())) },
        "rowAway" to { a -> thousandths(rowAway(num(a[0]), num(a[1]).toInt())) },
        "gapShut" to { a -> thousandths(gapShut(num(a[0]), num(a[1]).toInt())) },
        "leavingLength" to { a -> thousandths(leavingLength(num(a[0]).toInt())) },
        "daysWord" to { a -> lang(a[1]); str(T.daysWord(a[0].jsonPrimitive.long())) },
    )

    private fun num(a: JsonElement) = a.jsonPrimitive.content.toDouble()
    private fun thousandths(x: Double) = JsonPrimitive(floor(x * 1000 + 0.5) / 1000)

    private fun frame(f: TickFrame) = buildJsonObject {
        put("pen", JsonArray(f.pen.map(::thousandths)))
        for ((name, value) in listOf("scale" to f.scale, "edge" to f.edge, "fill" to f.fill, "size" to f.size, "ink" to f.ink, "ring" to f.ring,
            "ringRadius" to f.ringRadius, "ringWidth" to f.ringWidth, "rays" to f.rays, "rayFrom" to f.rayFrom, "rayLength" to f.rayLength,
            "strike" to f.strike, "grey" to f.grey)) put(name, thousandths(value))
    }

    private fun waitingOf(a: JsonElement) = Waiting(
        a.jsonObject["rows"]!!.jsonObject.mapValues { (_, row) -> Waiting.Row(num(row.jsonObject["was"]!!), num(row.jsonObject["reset"]!!).toLong()) },
        num(a.jsonObject["due"]!!).toLong(),
    )

    private fun waiting(w: Waiting) = buildJsonObject {
        put("rows", JsonObject(w.rows.mapValues { (_, row) -> buildJsonObject { put("was", thousandths(row.was)); put("reset", JsonPrimitive(row.reset)) } }))
        put("due", JsonPrimitive(w.due))
    }

    /** 'none', 'short'…; nothing given: all */
    private fun range(name: JsonElement?) = name?.strOrNull().let { given -> if (given == "none") null else ShowRange.entries.firstOrNull { it.name.lowercase() == given } ?: ShowRange.All }

    /** A case that has no counterpart here (the app has no way to take a date away, or to give an all-day item a time without withAllDay) */
    private val SKIP get() = JsonPrimitive("skip")

    /** The desktop's own: its labels and forms, and its local copy as one JSON (the app keeps
     *  rows in Room). A function in the cases on neither list fails the test, so a new shared
     *  rule can't be left out unnoticed. */
    private val desktopOnly = setOf(
        "addOnText", "applyLocal", "brings", "buildFields", "calendarsToFetch", "canUndo", "countdownDayLabel", "countdownFields",
        "countdownForm", "countdownRows", "countdownsToday", "dayForClock", "dayRows", "dayTitle", "deletedVersion", "editedCountdown",
        "editedItem", "eventDetail", "eventForm", "formRecognized", "forServer", "groupCounts", "groupOf", "itemForm", "keptEvents", "listRows",
        "mergeChanges", "monthJump", "monthLabel", "monthTitle", "newFields", "panelRule", "panelWith", "panelWithWeekday", "parseClock", "pickedLabel", "recognizedLabel",
        "reminderChoices", "reminderLabel", "reminderOptions", "reopenedVersion", "repeatLabel", "repeatPanel", "repeatText", "restart", "shortLabel",
        "sinceOf", "summary", "syncText", "t", "undoLabel", "undoneVersion", "upgradeCache", "uploadBody", "validReminder", "visibleRows", "weekDots",
        "calendarChanges", "calendarColors", "calendarForm", "calendarFormReady", "calendarProblem", "calendarRows", "calendarsShown", "freeColor",
        "movedCalendar", "newCalendarFields", "problemCode", "fitTabs", "dayHeight", "weekAt", "weekInView", "weekIndex", "weekLabel", "weekMonth", "weeksIn", "springStep", "pushedTo", "glideFrom", "sheetHeight", "logoTap", "logoNext", "logoWake", "logoTells", "listChanges",
        "nextText", "rowKey", "tickOff", "tickBack", "boxTap", "boxFollow", "boxFrame", "boxMoves", "waitNextSecond", "leavingPlaces",
    )

    @Test fun sameAnswersAsLogicJs() {
        val failures = mutableListOf<String>()
        var checked = 0
        for (case in fixture["cases"]!!.jsonArray) {
            val fn = case.jsonObject["fn"]!!.jsonPrimitive.content
            val rule = rules[fn] ?: if (fn in desktopOnly) continue
                else throw AssertionError("logic-cases.json has $fn: add it to the rules here, or to desktopOnly")
            val args = case.jsonObject["args"]!!.jsonArray
            val got = runCatching { clean(rule(args)) }.getOrElse { JsonPrimitive("threw $it") }
            if (got == SKIP) continue
            // Of a form only what both sides have
            val expected = clean(case.jsonObject["result"]!!).let { e ->
                if (fn.startsWith("formWith") || fn == "newForm") JsonObject(e.jsonObject.filterKeys { it in (got as? JsonObject).orEmpty() }) else e
            }
            checked++
            if (got != expected) failures += "$fn$args\n  logic.js: $expected\n  Android:  $got"
        }
        assertTrue("no cases checked", checked > 50)
        assertEquals("${failures.size} of $checked cases differ:\n" + failures.joinToString("\n"), 0, failures.size)
    }

    private val noon = LocalDateTime.of(2026, 11, 24, 12, 0)
    private fun local(date: JsonElement) = instant(date).atZone(zone).toLocalDateTime()
    private fun day(e: JsonElement) = e.strOrNull()?.takeIf { it.isNotEmpty() }?.let(LocalDate::parse)
    private fun time(e: JsonElement) = e.jsonPrimitive.long().toInt().takeIf { it >= 0 }?.let { LocalTime.of(it / 60, it % 60) }
    private fun minutes(t: LocalTime?) = JsonPrimitive(t?.let { it.hour * 60 + it.minute } ?: -1)
    private fun end(day: LocalDate?, time: LocalTime?) = buildJsonObject {
        put("endDay", str(day?.toString().orEmpty())); put("endMinutes", minutes(time.takeIf { day != null }))
    }

    /** The desktop's form as the app's: all day keeps its times aside. */
    private fun draft(json: JsonElement): Draft {
        val f = json.jsonObject
        val allDay = time(f["minutes"]!!) == null
        val endDay = day(f["endDay"]!!)
        return Draft(
            text = f["title"]!!.strOrNull()!!, day = day(f["day"]!!), allDay = allDay, hasEnd = endDay != null, endDay = endDay,
            time = time(f[if (allDay) "keptMinutes" else "minutes"]!!), endTime = time(f[if (allDay) "keptEndMinutes" else "endMinutes"]!!),
            rrule = f["rrule"]!!.strOrNull()?.ifEmpty { null }, manual = true,
        )
    }

    private fun form(d: Draft) = JsonObject(dates(d) + ("rrule" to str(d.rrule.orEmpty())))

    private fun dates(d: Draft) = buildJsonObject {
        put("day", str(d.day?.toString().orEmpty())); put("minutes", minutes(d.time.takeIf { !d.allDay }))
        end(d.endDay.takeIf { d.hasEnd }, d.endTime.takeIf { !d.allDay }).forEach { (key, value) -> put(key, value) }
    }

    private fun itemsOf(json: JsonElement) = json.jsonObject.values.map { item(it) }
    private fun calendars(json: JsonElement) = json.jsonObject.values.map { CheckThatJson.decodeFromJsonElement<BgCalendar>(it) }
    private fun events(calendars: List<BgCalendar>, json: JsonElement) = bgEntries(calendars, json.jsonObject.mapValues { (_, kept) ->
        kept.jsonObject["events"]!!.jsonArray.map { CheckThatJson.decodeFromJsonElement<BgEvent>(it) }
    })
    private fun stripe(calendars: List<BgCalendar>, bg: BgEntry?) =
        if (bg == null) "" else calendars.first { it.id == bg.calendarId }.color.ifEmpty { "#8F889B" }
    /** An event's id as the desktop writes it */
    private fun id(id: String) = if (id.startsWith("bg\u0000")) id.split("\u0000").let { (bg, cal, uid, occurrence) -> "$bg|$cal|$occurrence|$uid" } else id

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
        // (12 and 12.0 alike)
        is JsonPrimitive -> e.takeUnless { it.isString }?.content?.toDoubleOrNull()?.let { JsonPrimitive(it + 0.0) } ?: e
    }
}
