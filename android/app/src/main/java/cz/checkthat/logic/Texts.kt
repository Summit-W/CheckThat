package cz.checkthat.logic

import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.util.Locale

// Every text the app shows, in every language. The logic stays pure (no Android Context), so the
// texts live in TextTables.g.kt (generated from shared/i18n by shared/i18n/generate.mjs) rather
// than in strings.xml; only what Android itself reads (the app and widget names in the launcher)
// is in res/values*/strings.xml, generated from the same files.
//
// The language follows the system (the app's own language in Android 13+ settings); English for
// a language without texts. Adding a text: add it to [Texts], to [TableTexts] and to
// shared/i18n/*.json, then run node shared/i18n/generate.mjs.

/** The texts in effect: the system's language, or the one a test has set. */
val T: Texts get() = Tx.forced ?: Tx.forLocale(Locale.getDefault())

object Tx {
    /** Set by tests (and reset to null) to pin a language. */
    @Volatile var forced: Texts? = null

    /** 24-hour clock for languages that also use 12 hours (English), from the system setting (the app sets it on start). */
    @Volatile var clock24: Boolean = true

    private val cache = java.util.concurrent.ConcurrentHashMap<String, Texts>()

    /** The texts of a language code ("cs", "de"…), English for one without texts. */
    fun of(code: String): Texts = cache.getOrPut(if (code in TextTables.codes) code else "en") { TableTexts(code) }

    fun forLocale(locale: Locale): Texts = of(code(locale.language))

    /** The language code for a system language: Norwegian is Bokmål, Serbian in any script is Cyrillic. */
    fun code(language: String): String = when (val code = language.lowercase(Locale.ROOT)) {
        "no", "nn" -> "nb"
        else -> code
    }

    /** [code, name] of every language, in the order a picker shows them */
    val languages: List<Pair<String, String>> get() = TextTables.names
}

fun String.capitalized() = replaceFirstChar { it.uppercase() }

/** The CLDR plural category of a whole number (the same rules as shared/i18n/rules.mjs). */
fun pluralCategory(rule: String, number: Long): String {
    val n = kotlin.math.abs(number)
    val n10 = n % 10
    val n100 = n % 100
    val teen = n100 in 12..14
    return when (rule) {
        "fr" -> if (n == 0L || n == 1L) "one" else "other"
        "cs" -> if (n == 1L) "one" else if (n in 2..4) "few" else "other"
        "pl" -> if (n == 1L) "one" else if (n10 in 2..4 && !teen) "few" else "many"
        "ru" -> if (n10 == 1L && n100 != 11L) "one" else if (n10 in 2..4 && !teen) "few" else "many"
        "hr" -> if (n10 == 1L && n100 != 11L) "one" else if (n10 in 2..4 && !teen) "few" else "other"
        "sl" -> when (n100) { 1L -> "one"; 2L -> "two"; 3L, 4L -> "few"; else -> "other" }
        "lt" -> if (n100 in 11..19) "other" else if (n10 == 1L) "one" else if (n10 >= 2) "few" else "other"
        "lv" -> if (n10 == 0L || n100 in 11..19) "zero" else if (n10 == 1L) "one" else "other"
        "ro" -> if (n == 1L) "one" else if (n == 0L || n100 in 1..19) "few" else "other"
        "mk" -> if (n10 == 1L && n100 != 11L) "one" else "other"
        "ga" -> when (n) { 1L -> "one"; 2L -> "two"; in 3..6 -> "few"; in 7..10 -> "many"; else -> "other" }
        else -> if (n == 1L) "one" else "other"
    }
}

/** The CLDR ordinal category ('1st', '2nd'…) for the languages whose ordinals change with the number. */
fun ordinalCategory(rule: String, n: Long): String = when (rule) {
    "en" -> when {
        n % 10 == 1L && n % 100 != 11L -> "one"
        n % 10 == 2L && n % 100 != 12L -> "two"
        n % 10 == 3L && n % 100 != 13L -> "few"
        else -> "other"
    }
    "fr" -> if (n == 1L) "one" else "other"
    "ca" -> when (n) { 1L, 3L -> "one"; 2L -> "two"; 4L -> "few"; else -> "other" }
    "sv" -> if ((n % 10 == 1L || n % 10 == 2L) && n % 100 != 11L && n % 100 != 12L) "one" else "other"
    "mk" -> when {
        n % 10 == 1L && n % 100 != 11L -> "one"
        n % 10 == 2L && n % 100 != 12L -> "two"
        (n % 10 == 7L || n % 10 == 8L) && n % 100 != 17L && n % 100 != 18L -> "many"
        else -> "other"
    }
    "be" -> if ((n % 10 == 2L || n % 10 == 3L) && n % 100 != 12L && n % 100 != 13L) "few" else "other"
    "uk" -> if (n % 10 == 3L && n % 100 != 13L) "few" else "other"
    "sq" -> if (n == 1L) "one" else if (n % 10 == 4L && n % 100 != 14L) "many" else "other"
    "bg" -> when {
        n % 10 == 1L && n % 100 != 11L -> "one"
        n % 10 == 2L && n % 100 != 12L -> "two"
        (n % 10 == 3L || n % 10 == 4L) && n % 100 != 13L && n % 100 != 14L -> "few"
        (n % 10 == 7L || n % 10 == 8L) && n % 100 != 17L && n % 100 != 18L -> "many"
        else -> "other"
    }
    else -> "other"
}

interface Texts {
    val code: String

    // ── dates and times ──
    val weekdaysShort: List<String>
    val weekdays: List<String>
    val months: List<String>
    fun short(day: LocalDate) = weekdaysShort[day.dayOfWeek.value - 1]
    /** '25. 11.' / '25 Nov' */
    fun date(day: LocalDate): String
    /** '25. 11. 2005' / '25 Nov 2005' */
    fun dateWithYear(day: LocalDate): String
    /** '13:30' / '13:30' or '1:30 PM' */
    fun clock(time: LocalTime): String
    /** Whether [clock] shows 24 hours (always, or by the system setting in a language that also uses 12) */
    val clock24: Boolean
    /** 'st 25. 11.' / 'Wed 25 Nov' */
    fun shortDate(day: LocalDate) = "${short(day)} ${date(day)}"
    /** 'středa 25. listopadu' / 'Wednesday 25 November' */
    fun longDate(day: LocalDate): String
    /** '27.–31. 12.' / '27–31 Dec', both days in one month */
    fun dayRange(first: LocalDate, last: LocalDate): String
    /** The calendar's week number label: 'T48' / 'W48' */
    fun weekNumber(n: Int): String

    // ── agenda, calendar ──
    val agenda: String
    val calendar: String
    val countdowns: String
    val week: String
    val overdue: String
    val noDate: String
    val today: String
    val todayLower: String
    val tomorrow: String
    val tomorrowLower: String
    val yesterday: String
    val yesterdayLower: String
    val allDay: String
    fun until(what: String): String
    val nothingPlanned: String
    val done: String
    val markDone: String
    val completed: String
    val undo: String
    val previousWeek: String
    val nextWeek: String
    val thisWeek: String
    val addItem: String

    // ── sync and the server ──
    val sync: String
    val syncing: String
    val synced: String
    val offline: String
    val offlineLong: String
    val error: String
    fun pending(n: Int): String
    fun serverError(message: String): String
    fun serverRejected(message: String): String
    val settings: String
    /** What tapping the page that is already open does, for screen readers */
    val goToThisWeek: String
    val goToStart: String
    val serverAddress: String
    val serverAddressHint: String
    val deviceToken: String
    val notAnAddress: String
    val tokenRejected: String
    fun failed(message: String?): String
    fun serverAnswered(status: Int): String
    val connect: String
    val back: String
    /** Who answers for the connection's security (the same text as in the widgets) */
    val securityTitle: String
    val securityText: String
    val server: String
    val connected: String
    val serverHint: String
    val tokenRejectedHint: String
    val homeWidgets: String
    val addWidget: String
    val backgroundRun: String
    val unrestricted: String
    val batteryLimited: String
    val allow: String
    val allowed: String
    val notifications: String
    val notificationsOff: String
    val exactAlarms: String
    val exactAlarmsOff: String
    val countdownReminders: String
    val sound: String
    val soundHint: String
    val about: String
    val language: String
    /** 'Podle systému ({language})' */
    fun languageSystem(language: String): String
    val version: String
    /** 'Aplikace {version}' */
    fun versionApp(version: String): String
    /** 'server {version}' */
    fun versionServer(version: String): String
    val sourceCode: String
    val tokenSaved: String
    val change: String
    val saveAndVerify: String
    val data: String
    val copies: String
    /** 'Aktuální na {n} dalších umístěních' */
    fun copiesOk(n: Int): String
    val copiesNone: String
    /** 'Kopii se nepodařilo uložit na {failed} z {n} umístění.' */
    fun copiesFailed(failed: Int, n: Int): String
    /** 'Poslední úspěšná: {time}' */
    fun lastCopy(time: String): String
    val copiesUnknown: String
    val introSubtitle: String
    val introText: String
    val steps: String
    val stepServer: String
    val stepServerHint: String
    val stepAddress: String
    val stepAddressHint: String
    val stepAccess: String
    val stepAccessHint: String
    val startSetup: String
    val alreadyRunning: String
    /** 'Krok {n} ze 3' */
    fun stepOf(n: Int): String
    val runText: String
    val containerDetails: String
    val containerImage: String
    val port: String
    val timeZone: String
    val timeZoneHint: String
    val storage: String
    /** 'Umístění dat zvolte podle svého prostředí. Důrazně se doporučuje ukládat kopii také na jeden nebo více dalších disků. Možnosti popisuje soubor {file}.' */
    fun storageHint(file: String): String
    val copy: String
    val dockerFirst: String
    val dockerFirstHint: String
    val dockerText: String
    val serverCommands: String
    val sendCommands: String
    val sendCommandsHint: String
    val guide: String
    val guideHint: String
    val serverRunning: String
    val addressText: String
    val localNetwork: String
    val acknowledge: String
    val verifyConnection: String
    val notCheckThat: String
    val notTrusted: String
    val tokenText: String
    val tokenNote: String
    val tokenCommandNote: String
    val tokenPlaceholder: String
    val phoneConnected: String
    val phoneConnectedText: String
    val recommended: String
    val notificationsHint: String
    val timelyReminders: String
    val openAgenda: String
    val look: String
    val widgetLook: String
    val widgetLookSubtitle: String
    val sharedLook: String
    val sharedLookHint: String
    val perWidget: String
    /** 'Pozadí {n} %, světlý text' */
    fun lookLight(n: Int): String
    /** 'Pozadí {n} %, tmavý text' */
    fun lookDark(n: Int): String
    val connectFirst: String

    // ── items ──
    val newItem: String
    val editItem: String
    val cancel: String
    val save: String
    val delete: String
    val ok: String
    val title: String
    val whatAndWhen: String
    val whatAndWhenExample: String
    val recognized: String
    val start: String
    val end: String
    val time: String
    val dateLabel: String
    val add: String
    val removeEnd: String
    val repeat: String
    val reminder: String
    val dateFirst: String
    val note: String
    val noteHint: String
    val deleteItem: String
    val deleteSeries: String
    val writeTitle: String
    val writeWhatAndWhen: String
    val endBeforeStart: String

    // ── reminders ──
    val reminders: String
    val noReminder: String
    val atStart: String
    fun minutesBefore(n: Int): String
    val hourBefore: String
    val dayBefore: String
    val onTheDayAt9: String
    val dayBeforeAt9: String
    val twoDaysBeforeAt9: String
    fun daysBeforeAt(days: Int, at: String): String
    val snooze10: String
    val snooze60: String
    val remindersChannel: String

    // ── repeats ──
    val never: String
    val daily: String
    val weekly: String
    val monthly: String
    val yearly: String
    val customChoice: String
    val custom: String
    /** 'denně', 'každý 2. týden' / 'daily', 'every 2 weeks' – unit: 0 day, 1 week, 2 month, 3 year */
    fun every(n: Int, unit: Int): String
    /** The custom repeat dialog: 'Každý' + '2' + '.' + 'týden' / 'Every' + '2' + '' + 'weeks' */
    fun everyWord(n: Int, unit: Int): String
    val afterInterval: String
    /** The end of the repeat: never, on a date, or after a number of occurrences */
    val repeatEnd: String
    val repeatUntil: String
    val repeatCount: String
    fun unitWord(n: Int, unit: Int): String
    /** '2. po' / '2nd Mon', -1 = last; weekday 0 = Monday */
    fun nthWeekday(nth: Int, weekday: Int): String
    fun monthDay(n: Int): String
    fun timesMore(n: Int): String

    // ── countdowns ──
    val newCountdown: String
    val editCountdown: String
    val name: String
    val birthday: String
    val pick: String
    val yearOfBirthKnown: String
    val withYear: String
    val defaultReminders: String
    val defaultRemindersShort: String
    val defaultRemindersLong: String
    fun defaultRemindersExplained(missing: Int): String
    val setUp: String
    val noCountdowns: String
    val deleteCountdown: String
    val everyYear: String
    fun turns(age: Int): String
    fun anniversary(n: Int): String
    fun years(n: Int): String
    /** The word after the number of days: 'den', 'dny', 'dní' / 'day', 'days'; 'dnes' / 'today' for 0 */
    fun daysWord(n: Long): String
    /** 'za 3 dny' / 'in 3 days' */
    fun inDays(n: Long): String
    /** 'Další: Nový rok za 4 dny' */
    fun nextCountdown(name: String, days: Long): String

    // ── widgets ──
    fun widgetTitle(kind: String): String
    val widgetBackground: String
    val transparent: String
    val darkText: String
    val darkTextHint: String
    val showTasks: String
    val rangeOff: String
    val rangeShort: String
    val rangeWeek: String
    val rangeMonth: String
    val rangeAll: String
    val visibility: String
    val appAndWidgets: String
    val inApp: String
    val display: String
    val visibilityHint: String
    val tasks: String
    val sampleItems: List<String>
    val sampleCountdowns: List<String>
    val widgetAgendaDescription: String
    val widgetCountdownsDescription: String
    val widgetWeekDescription: String

    // ── background calendars ──
    /** 'LED' / 'JAN', above the 1st of a month in the calendar */
    val monthsShort: List<String>
    val backgroundCalendars: String
    val backgroundIntro: String
    val backgroundHint: String
    val noCalendars: String
    val addCalendar: String
    val editCalendar: String
    val subscription: String
    val uploadedFile: String
    val fromAddress: String
    val fromFile: String
    val calendarUrl: String
    val calendarUrlHint: String
    val pickFile: String
    val fileHint: String
    val nameFromCalendar: String
    val colorNames: List<String>
    val fixedColors: String
    fun wallpaperColor(place: Int, total: Int): String
    val sampleEvent: String
    val uploadNewer: String
    val refreshNow: String
    fun deleteCalendars(n: Int): String
    val deleteCalendarsHint: String
    fun selectedCount(n: Int): String
    /** 'Zobrazeno 3 ze 4' */
    fun calendarsShown(n: Int, total: Int): String
    val connectCalendar: String
    val selectAll: String
    val moveUp: String
    val moveDown: String
    fun showCalendar(name: String): String
    fun updated(ago: String): String
    val justNow: String
    fun minutesAgo(n: Int): String
    fun hoursAgo(n: Int): String
    val retryInAnHour: String
    fun events(n: Int): String
    fun eventsFrom(count: String, date: String): String
    val hiddenLower: String
    /** The server's reason (its error code) in words */
    fun calendarError(code: String?): String
    val needsServer: String
    fun readOnly(calendar: String): String
    val over: String
    val createTask: String
    val createTaskHint: String
    val hideCalendar: String
    val untitled: String
    val doneLower: String
    val close: String

    // ── what the new item's text recognises (Recognize.kt) ──
    val recognizeToday: List<String>
    val recognizeTomorrow: List<String>
    val recognizeAfterTomorrow: List<String>
    /** Words that go with a recognised day or time out of the title: 'at', 'v', 'um'… */
    val recognizeBefore: List<String>
}


/** The texts of one language, from its table in TextTables.g.kt. */
class TableTexts(override val code: String) : Texts {
    private val table = TextTables.table(code)
    private val fallback = if (code == "en") table else TextTables.table("en")
    private val plural = s("locale.plural")
    private val tag = s("locale.tag")

    private fun raw(key: String): Any = table[key] ?: fallback[key] ?: key
    private fun s(key: String): String = raw(key) as? String ?: key
    @Suppress("UNCHECKED_CAST")
    private fun list(key: String): List<String> = raw(key) as? List<String> ?: emptyList()

    /** The text with {name} filled in; plural forms are chosen by [count] (or by {n}). */
    @Suppress("UNCHECKED_CAST")
    private fun f(key: String, vararg values: Pair<String, Any?>, count: Long? = null): String {
        var text = when (val value = raw(key)) {
            is Map<*, *> -> {
                val forms = value as Map<String, String>
                val n = count ?: (values.firstOrNull { it.first == "n" }?.second as? Number)?.toLong() ?: 0L
                forms[pluralCategory(plural, n)] ?: forms.getValue("other")
            }
            else -> value as String
        }
        val n = values.firstOrNull { it.first == "n" }?.second as? Number
        if (n != null && "{nth}" in text) text = text.replace("{nth}", ordinal(n.toInt()))
        for ((name, v) in values)
            text = text.replace("{$name}", v.toString())
        return text
    }

    private fun format(pattern: String, day: LocalDate, first: LocalDate? = null): String {
        val weekday = day.dayOfWeek.value - 1
        val month = day.monthValue - 1
        return Regex("\\{(\\w+)\\}").replace(pattern) { m ->
            when (m.groupValues[1]) {
                "d" -> day.dayOfMonth.toString()
                "d1" -> (first ?: day).dayOfMonth.toString()
                "m" -> day.monthValue.toString()
                "y" -> day.year.toString()
                "mon" -> list("locale.monthsShort")[month]
                "month" -> months[month]
                "monthOf" -> list("locale.monthsOf")[month]
                "weekday" -> weekdays[weekday]
                "wd" -> weekdaysShort[weekday]
                else -> m.value
            }
        }
    }

    /** '2nd', '2.', '2-я'…: the language's ordinal forms; "F" and "N" are the feminine and neuter ones */
    @Suppress("UNCHECKED_CAST")
    private fun ordinal(n: Int, gender: String = ""): String {
        val forms = (table["locale.ordinalForms$gender"] ?: raw("locale.ordinalForms")) as Map<String, String>
        val form = forms[ordinalCategory(s("locale.ordinal"), n.toLong())] ?: forms.getValue("other")
        return form.replace("{n}", n.toString())
    }

    /** A template that is one text, or one per weekday (where the weekday's gender changes the words) */
    @Suppress("UNCHECKED_CAST")
    private fun perWeekday(key: String, weekday: Int): String = when (val value = raw(key)) {
        is List<*> -> (value as List<String>)[weekday]
        else -> value as String
    }

    private fun withOrdinals(template: String, n: Int, vararg more: Pair<String, String>): String {
        var text = template
            .replace("{nth}", ordinal(n)).replace("{nthF}", ordinal(n, "F")).replace("{nthN}", ordinal(n, "N"))
            .replace("{n}", n.toString())
        for ((name, value) in more) text = text.replace("{$name}", value)
        return text
    }

    private val at9 get() = clock(LocalTime.of(9, 0))
    private val unitKeys = listOf("Day", "Week", "Month", "Year")

    // ── dates and times ──
    override val weekdaysShort = list("locale.weekdaysShort")
    override val weekdays = list("locale.weekdays")
    override val months = list("locale.months")
    override fun date(day: LocalDate) = format(s("locale.date"), day)
    override fun dateWithYear(day: LocalDate) = format(s("locale.dateYear"), day)
    override val clock24 get() = s("locale.clock12").isEmpty() || Tx.clock24
    override fun clock(time: LocalTime): String {
        if (clock24) return "${time.hour}:${"%02d".format(time.minute)}"
        val hour = (time.hour + 11) % 12 + 1
        return "$hour:${"%02d".format(time.minute)} ${if (time.hour < 12) s("locale.am") else s("locale.pm")}"
    }
    override fun longDate(day: LocalDate) = format(s("locale.longDate"), day)
    override fun dayRange(first: LocalDate, last: LocalDate) = format(s("locale.dayRange"), last, first)
    override fun weekNumber(n: Int) = s("locale.weekNumber").replace("{n}", n.toString())

    // ── agenda, calendar ──
    override val agenda = s("agenda")
    override val calendar = s("calendar")
    override val countdowns = s("countdowns")
    override val week = s("week")
    override val overdue = s("overdue")
    override val noDate = s("noDate")
    override val today = s("today")
    override val todayLower = s("todayLower")
    override val tomorrow = s("tomorrow")
    override val tomorrowLower = s("tomorrowLower")
    override val yesterday = s("yesterday")
    override val yesterdayLower = s("yesterdayLower")
    override val allDay = s("allDay")
    override fun until(what: String) = f("until", "when" to what)
    override val nothingPlanned = s("nothingPlanned")
    override val done = s("done")
    override val markDone = s("markDone")
    override val completed = s("completed")
    override val undo = s("undo")
    override val previousWeek = s("previousWeek")
    override val nextWeek = s("nextWeek")
    override val thisWeek = s("thisWeek")
    override val addItem = s("addItem")

    // ── sync and the server ──
    override val sync = s("sync")
    override val syncing = s("syncing")
    override val synced = s("synced")
    override val offline = s("offline")
    override val offlineLong = s("offlineLong")
    override val error = s("error")
    override fun pending(n: Int) = f("pending", "n" to n)
    override fun serverError(message: String) = f("serverError", "message" to message)
    override fun serverRejected(message: String) = f("serverRejected", "message" to message)
    override val settings = s("settings")
    override val goToThisWeek = s("goToThisWeek")
    override val goToStart = s("goToStart")
    override val serverAddress = s("serverAddress")
    override val serverAddressHint = s("serverAddressHint")
    override val deviceToken = s("deviceToken")
    override val notAnAddress = s("notAnAddress")
    override val tokenRejected = s("tokenRejected")
    override fun failed(message: String?) = f("failed", "message" to message)
    override fun serverAnswered(status: Int) = f("serverAnswered", "status" to status)
    override val connect = s("connect")
    override val back = s("back")
    override val securityTitle = s("securityTitle")
    override val securityText = s("securityText")
    override val server = s("server")
    override val connected = s("connected")
    override val serverHint = s("serverHint")
    override val tokenRejectedHint = s("tokenRejectedHint")
    override val homeWidgets = s("homeWidgets")
    override val addWidget = s("addWidget")
    override val backgroundRun = s("backgroundRun")
    override val unrestricted = s("unrestricted")
    override val batteryLimited = s("batteryLimited")
    override val allow = s("allow")
    override val allowed = s("allowed")
    override val notifications = s("notifications")
    override val notificationsOff = s("notificationsOff")
    override val exactAlarms = s("exactAlarms")
    override val exactAlarmsOff = s("exactAlarmsOff")
    override val countdownReminders = s("countdownReminders")
    override val sound = s("sound")
    override val soundHint = s("soundHint")
    override val about = s("about")
    override val language = s("language")
    override fun languageSystem(language: String) = f("languageSystem", "language" to language)
    override val version = s("version")
    override fun versionApp(version: String) = f("versionApp", "version" to version)
    override fun versionServer(version: String) = f("versionServer", "version" to version)
    override val sourceCode = s("sourceCode")
    override val tokenSaved = s("tokenSaved")
    override val change = s("change")
    override val saveAndVerify = s("saveAndVerify")
    override val data = s("data")
    override val copies = s("copies")
    override fun copiesOk(n: Int) = f("copiesOk", "n" to n)
    override val copiesNone = s("copiesNone")
    override fun copiesFailed(failed: Int, n: Int) = f("copiesFailed", "failed" to failed, "n" to n)
    override fun lastCopy(time: String) = f("lastCopy", "time" to time)
    override val copiesUnknown = s("copiesUnknown")
    override val introSubtitle = s("introSubtitle")
    override val introText = s("introText")
    override val steps = s("steps")
    override val stepServer = s("stepServer")
    override val stepServerHint = s("stepServerHint")
    override val stepAddress = s("stepAddress")
    override val stepAddressHint = s("stepAddressHint")
    override val stepAccess = s("stepAccess")
    override val stepAccessHint = s("stepAccessHint")
    override val startSetup = s("startSetup")
    override val alreadyRunning = s("alreadyRunning")
    override fun stepOf(n: Int) = f("stepOf", "n" to n)
    override val runText = s("runText")
    override val containerDetails = s("containerDetails")
    override val containerImage = s("containerImage")
    override val port = s("port")
    override val timeZone = s("timeZone")
    override val timeZoneHint = s("timeZoneHint")
    override val storage = s("storage")
    override fun storageHint(file: String) = f("storageHint", "file" to file)
    override val copy = s("copy")
    override val dockerFirst = s("dockerFirst")
    override val dockerFirstHint = s("dockerFirstHint")
    override val dockerText = s("dockerText")
    override val serverCommands = s("serverCommands")
    override val sendCommands = s("sendCommands")
    override val sendCommandsHint = s("sendCommandsHint")
    override val guide = s("guide")
    override val guideHint = s("guideHint")
    override val serverRunning = s("serverRunning")
    override val addressText = s("addressText")
    override val localNetwork = s("localNetwork")
    override val acknowledge = s("acknowledge")
    override val verifyConnection = s("verifyConnection")
    override val notCheckThat = s("notCheckThat")
    override val notTrusted = s("notTrusted")
    override val tokenText = s("tokenText")
    override val tokenNote = s("tokenNote")
    override val tokenCommandNote = s("tokenCommandNote")
    override val tokenPlaceholder = s("tokenPlaceholder")
    override val phoneConnected = s("phoneConnected")
    override val phoneConnectedText = s("phoneConnectedText")
    override val recommended = s("recommended")
    override val notificationsHint = s("notificationsHint")
    override val timelyReminders = s("timelyReminders")
    override val openAgenda = s("openAgenda")
    override val look = s("look")
    override val widgetLook = s("widgetLook")
    override val widgetLookSubtitle = s("widgetLookSubtitle")
    override val sharedLook = s("sharedLook")
    override val sharedLookHint = s("sharedLookHint")
    override val perWidget = s("perWidget")
    override fun lookLight(n: Int) = f("lookLight", "n" to n)
    override fun lookDark(n: Int) = f("lookDark", "n" to n)
    override val connectFirst = s("connectFirst")

    // ── items ──
    override val newItem = s("newItem")
    override val editItem = s("editItem")
    override val cancel = s("cancel")
    override val save = s("save")
    override val delete = s("delete")
    override val ok = s("ok")
    override val title = s("title")
    override val whatAndWhen = s("whatAndWhen")
    override val whatAndWhenExample = s("whatAndWhenExample")
    override val recognized = s("recognized")
    override val start = s("start")
    override val end = s("end")
    override val time = s("time")
    override val dateLabel = s("dateLabel")
    override val add = s("add")
    override val removeEnd = s("removeEnd")
    override val repeat = s("repeat")
    override val reminder = s("reminder")
    override val dateFirst = s("dateFirst")
    override val note = s("note")
    override val noteHint = s("noteHint")
    override val deleteItem = s("deleteItem")
    override val deleteSeries = s("deleteSeries")
    override val writeTitle = s("writeTitle")
    override val writeWhatAndWhen = s("writeWhatAndWhen")
    override val endBeforeStart = s("endBeforeStart")

    // ── reminders ──
    override val reminders = s("reminders")
    override val noReminder = s("noReminder")
    override val atStart = s("atStart")
    override fun minutesBefore(n: Int) = f("minutesBefore", "n" to n)
    override val hourBefore = s("hourBefore")
    override val dayBefore = s("dayBefore")
    override val onTheDayAt9 get() = f("onTheDayAt", "time" to at9)
    override val dayBeforeAt9 get() = f("dayBeforeAt", "time" to at9)
    override val twoDaysBeforeAt9 get() = f("twoDaysBeforeAt", "time" to at9)
    override fun daysBeforeAt(days: Int, at: String) = f("daysBeforeAt", "n" to days, "time" to at)
    override val snooze10 = s("snooze10")
    override val snooze60 = s("snooze60")
    override val remindersChannel = s("remindersChannel")

    // ── repeats ──
    override val never = s("never")
    override val daily = s("daily")
    override val weekly = s("weekly")
    override val monthly = s("monthly")
    override val yearly = s("yearly")
    override val customChoice = s("customChoice")
    override val custom = s("custom")
    override fun every(n: Int, unit: Int) =
        if (n == 1) list("repeatOnce")[unit] else f("every" + unitKeys[unit], "n" to n)
    override fun everyWord(n: Int, unit: Int) = f("everyWord" + unitKeys[unit], count = n.toLong())
    override val afterInterval = s("afterInterval")
    override val repeatEnd = s("repeatEnd")
    override val repeatUntil = s("repeatUntil")
    override val repeatCount = s("repeatCount")
    override fun unitWord(n: Int, unit: Int) = f("unit" + unitKeys[unit], count = n.toLong())
    override fun nthWeekday(nth: Int, weekday: Int) = when {
        nth == -1 -> perWeekday("lastWeekday", weekday).replace("{weekday}", weekdaysShort[weekday])
        nth > 0 -> withOrdinals(perWeekday("nthWeekday", weekday), nth, "weekday" to weekdaysShort[weekday])
        else -> weekdaysShort[weekday]
    }
    override fun monthDay(n: Int) = if (n > 0) withOrdinals(s("monthDay"), n) else s("lastDay")
    override fun timesMore(n: Int) = f("timesMore", "n" to n)

    // ── countdowns ──
    override val newCountdown = s("newCountdown")
    override val editCountdown = s("editCountdown")
    override val name = s("name")
    override val birthday = s("birthday")
    override val pick = s("pick")
    override val yearOfBirthKnown = s("yearOfBirthKnown")
    override val withYear = s("withYear")
    override val defaultReminders = s("defaultReminders")
    override val defaultRemindersShort get() = f("defaultRemindersShort", "time" to at9)
    override val defaultRemindersLong get() = f("defaultRemindersLong", "time" to at9)
    override fun defaultRemindersExplained(missing: Int) =
        f("defaultRemindersExplained", "time" to at9) +
            if (missing > 0) "\n\n" + f("defaultRemindersMissing", "n" to missing) else ""
    override val setUp = s("setUp")
    override val noCountdowns = s("noCountdowns")
    override val deleteCountdown = s("deleteCountdown")
    override val everyYear = s("everyYearLower")
    override fun turns(age: Int) = f("turns", "n" to age)
    override fun anniversary(n: Int) = f("anniversary", "n" to n)
    override fun years(n: Int) = f("years", "n" to n)
    override fun daysWord(n: Long) = if (n == 0L) s("daysToday") else f("daysWord", count = n)
    override fun inDays(n: Long) = f("inDays", "n" to n)
    override fun nextCountdown(name: String, days: Long) = f("nextCountdown", "when" to inDays(days), "name" to name)

    // ── widgets ──
    override fun widgetTitle(kind: String) = f("widgetTitle", "kind" to kind)
    override val widgetBackground = s("widgetBackground")
    override val transparent = s("transparent")
    override val darkText = s("darkText")
    override val darkTextHint = s("darkTextHint")
    override val showTasks = s("showTasks")
    override val rangeOff = s("rangeOff")
    override val rangeShort = s("rangeShort")
    override val rangeWeek = s("rangeWeek")
    override val rangeMonth = s("rangeMonth")
    override val rangeAll = s("rangeAll")
    override val visibility = s("visibility")
    override val appAndWidgets = s("appAndWidgets")
    override val inApp = s("inApp")
    override val display = s("display")
    override val visibilityHint = s("visibilityHint")
    override val tasks = s("tasks")
    override val sampleItems = list("sampleItems")
    override val sampleCountdowns = list("sampleCountdowns")
    override val widgetAgendaDescription = s("widgetAgendaDescription")
    override val widgetCountdownsDescription = s("widgetCountdownsDescription")
    override val widgetWeekDescription = s("widgetWeekDescription")

    // ── background calendars ──
    override val monthsShort = list("locale.monthsShort").map { it.uppercase(Locale.forLanguageTag(tag)) }
    override val backgroundCalendars = s("backgroundCalendars")
    override val backgroundIntro = s("backgroundIntro")
    override val backgroundHint = s("backgroundHint")
    override val noCalendars = s("noCalendars")
    override val addCalendar = s("addCalendar")
    override val editCalendar = s("editCalendar")
    override val subscription = s("subscription")
    override val uploadedFile = s("uploadedFile")
    override val fromAddress = s("fromAddress")
    override val fromFile = s("fromFile")
    override val calendarUrl = s("calendarUrl")
    override val calendarUrlHint = s("calendarUrlHint")
    override val pickFile = s("pickFile")
    override val fileHint = s("fileHint")
    override val nameFromCalendar = s("nameFromCalendar")
    override val colorNames = list("colorNames")
    override val fixedColors = s("fixedColors")
    override fun wallpaperColor(place: Int, total: Int) = f("wallpaperColor", "place" to place, "total" to total)
    override val sampleEvent = s("sampleEvent")
    override val uploadNewer = s("uploadNewer")
    override val refreshNow = s("refreshNow")
    override fun deleteCalendars(n: Int) = f("deleteCalendars", "n" to n)
    override val deleteCalendarsHint = s("deleteCalendarsHint")
    override fun selectedCount(n: Int) = f("selectedCount", "n" to n)
    override fun calendarsShown(n: Int, total: Int) = f("calendarsShown", "n" to n, "total" to total, count = total.toLong())
    override val connectCalendar = s("connectCalendar")
    override val selectAll = s("selectAll")
    override val moveUp = s("moveUp")
    override val moveDown = s("moveDown")
    override fun showCalendar(name: String) = f("showCalendar", "name" to name)
    override fun updated(ago: String) = f("updated", "ago" to ago)
    override val justNow = s("justNow")
    override fun minutesAgo(n: Int) = f("minutesAgo", "n" to n)
    override fun hoursAgo(n: Int) = f("hoursAgo", "n" to n)
    override val retryInAnHour = s("retryInAnHour")
    override fun events(n: Int) = f("events", "n" to n)
    override fun eventsFrom(count: String, date: String) = f("eventsFrom", "count" to count, "date" to date)
    override val hiddenLower = s("hiddenLower")
    override fun calendarError(code: String?) =
        s(if (code != null && table.containsKey("calendarError_$code")) "calendarError_$code" else "calendarError_other")
    override val needsServer = s("needsServer")
    override fun readOnly(calendar: String) = f("readOnly", "calendar" to calendar)
    override val over = s("over")
    override val createTask = s("createTask")
    override val createTaskHint = s("createTaskHint")
    override val hideCalendar = s("hideCalendar")
    override val untitled = s("untitled")
    override val doneLower = s("doneLower")
    override val close = s("close")

    @Suppress("UNCHECKED_CAST")
    override val recognizeToday = raw("recognize.today") as List<String>
    @Suppress("UNCHECKED_CAST")
    override val recognizeTomorrow = raw("recognize.tomorrow") as List<String>
    @Suppress("UNCHECKED_CAST")
    override val recognizeAfterTomorrow = raw("recognize.afterTomorrow") as List<String>
    @Suppress("UNCHECKED_CAST")
    override val recognizeBefore = raw("recognize.before") as List<String>
}
