package cz.checkthat.logic

import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.util.Locale

// Every text the app shows, in English and Czech. The logic stays pure (no Android Context), so the
// texts live here rather than in strings.xml; only what Android itself reads (the app and widget
// names in the launcher) is in res/values*/strings.xml.
//
// The language follows the system: Czech for a Czech system, English for everything else.
// Adding a text: add it to [Texts] and to both [EnTexts] and [CsTexts]. Keep the English one
// about as short as the Czech one – rows, chips and widgets have little room.

/** The texts in effect: the system's language, or the one a test has set. */
val T: Texts get() = Tx.forced ?: Tx.forLocale(Locale.getDefault())

object Tx {
    /** Set by tests (and reset to null) to pin a language. */
    @Volatile var forced: Texts? = null

    /** 24-hour clock for English, from the system setting (the app sets it on start). Czech always uses 24 hours. */
    @Volatile var clock24: Boolean = true

    fun forLocale(locale: Locale): Texts = if (locale.language == "cs") CsTexts else EnTexts
}

fun String.capitalized() = replaceFirstChar { it.uppercase() }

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
    /** 'st 25. 11.' / 'Wed 25 Nov' */
    fun shortDate(day: LocalDate) = "${short(day)} ${date(day)}"
    /** 'středa 25. listopadu' / 'Wednesday 25 November' */
    fun longDate(day: LocalDate): String
    /** '27.–31. 12.' / '27–31 Dec', both days in one month */
    fun dayRange(first: LocalDate, last: LocalDate): String
    fun monthTitle(month: YearMonth) = "${months[month.monthValue - 1].capitalized()} ${month.year}"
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
    val allDay: String
    fun until(what: String): String
    val nothingPlanned: String
    val done: String
    val markDone: String
    val undo: String
    val previousMonth: String
    val nextMonth: String
    val previousWeek: String
    val nextWeek: String
    val openCalendar: String
    val addItem: String

    // ── sync and the server ──
    val sync: String
    val syncing: String
    val synced: String
    val offline: String
    val error: String
    fun pending(n: Int): String
    fun serverError(message: String): String
    fun serverRejected(message: String): String
    val moreOptions: String
    val serverAndToken: String
    val connectIntro: String
    val serverAddress: String
    val serverAddressHint: String
    val deviceToken: String
    val deviceTokenHint: String
    val notAnAddress: String
    val cannotReach: String
    val tokenRejected: String
    fun failed(message: String?): String
    fun serverAnswered(status: Int): String
    val connect: String
    val back: String
    val batteryHint: String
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
    val noReminders: String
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
    /** 'denně', 'každé 2 týdny' / 'daily', 'every 2 weeks' – unit: 0 day, 1 week, 2 month, 3 year */
    fun every(n: Int, unit: Int): String
    /** The custom repeat dialog: 'Každé' + '2' + 'týdny' / 'Every' + '2' + 'weeks' */
    fun everyWord(n: Int): String
    fun unitWord(n: Int, unit: Int): String
    /** '2. po' / '2nd Mon', -1 = last */
    fun nthWeekday(nth: Int, weekdayShort: String): String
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
    fun years(n: Int): String
    /** The word after the number of days: 'den', 'dny', 'dní' / 'day', 'days'; 'dnes' / 'today' for 0 */
    fun daysWord(n: Long): String
    /** 'za 3 dny' / 'in 3 days' */
    fun inDays(n: Long): String

    // ── widgets ──
    fun widgetTitle(kind: String): String
    val widgetBackground: String
    val transparent: String
    val darkText: String
    val darkTextHint: String
    val show: String
    val rangeShort: String
    val rangeWeek: String
    val rangeAll: String
    val sampleItems: List<String>
    val sampleCountdowns: List<String>
}

object EnTexts : Texts {
    override val code = "en"

    override val weekdaysShort = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
    override val weekdays = listOf("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
    override val months = listOf("January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December")
    private fun mon(day: LocalDate) = months[day.monthValue - 1].take(3)
    override fun date(day: LocalDate) = "${day.dayOfMonth} ${mon(day)}"
    override fun dateWithYear(day: LocalDate) = "${date(day)} ${day.year}"
    override fun clock(time: LocalTime): String {
        if (Tx.clock24) return "${time.hour}:${"%02d".format(time.minute)}"
        val hour = (time.hour + 11) % 12 + 1
        return "$hour:${"%02d".format(time.minute)} ${if (time.hour < 12) "AM" else "PM"}"
    }
    override fun longDate(day: LocalDate) = "${weekdays[day.dayOfWeek.value - 1]} ${day.dayOfMonth} ${months[day.monthValue - 1]}"
    override fun dayRange(first: LocalDate, last: LocalDate) = "${first.dayOfMonth}–${date(last)}"
    override fun weekNumber(n: Int) = "W$n"

    override val agenda = "Agenda"
    override val calendar = "Calendar"
    override val countdowns = "Countdowns"
    override val week = "Week"
    override val overdue = "Overdue"
    override val noDate = "No date"
    override val today = "Today"
    override val todayLower = "today"
    override val tomorrow = "Tomorrow"
    override val tomorrowLower = "tomorrow"
    override val yesterday = "Yesterday"
    override val allDay = "all day"
    override fun until(what: String) = "until $what"
    override val nothingPlanned = "Nothing planned"
    override val done = "Done"
    override val markDone = "Mark as done"
    override val undo = "Undo"
    override val previousMonth = "Previous month"
    override val nextMonth = "Next month"
    override val previousWeek = "Previous week"
    override val nextWeek = "Next week"
    override val openCalendar = "Open the calendar"
    override val addItem = "Add an item"

    override val sync = "Sync"
    override val syncing = "Syncing…"
    override val synced = "Synced"
    override val offline = "Offline"
    override val error = "Error"
    override fun pending(n: Int) = "Waiting: $n"
    override fun serverError(message: String) = "The server answered with an error: $message"
    override fun serverRejected(message: String) = "The server refused: $message"
    override val moreOptions = "More options"
    override val serverAndToken = "Server and token"
    override val connectIntro = "Connect to your CheckThat server."
    override val serverAddress = "Server address"
    override val serverAddressHint = "IP or name with the port, or https://…"
    override val deviceToken = "Device token"
    override val deviceTokenHint = "checkthat token create <device name>"
    override val notAnAddress = "This is not a server address"
    override val cannotReach = "Can't reach the server. Is the address right and is the server reachable from this network?"
    override val tokenRejected = "The server did not accept the token"
    override fun failed(message: String?) = "Failed: $message"
    override fun serverAnswered(status: Int) = "The server answered with error $status"
    override val connect = "Connect"
    override val back = "Back"
    override val batteryHint = "For reminders on time: Settings → Apps → CheckThat → Battery → Unrestricted."
    override val connectFirst = "Open the app and connect a server"

    override val newItem = "New item"
    override val editItem = "Edit item"
    override val cancel = "Cancel"
    override val save = "Save"
    override val delete = "Delete"
    override val ok = "OK"
    override val title = "Title"
    override val whatAndWhen = "What and when"
    override val whatAndWhenExample = "Meeting tomorrow 13:30"
    override val recognized = "Recognized:"
    override val start = "Start"
    override val end = "End"
    override val time = "Time"
    override val dateLabel = "Date"
    override val add = "Add"
    override val removeEnd = "Remove the end"
    override val repeat = "Repeat"
    override val reminder = "Reminder"
    override val dateFirst = "pick a date first"
    override val note = "Note"
    override val noteHint = "Room, link…"
    override val deleteItem = "Delete the item?"
    override val deleteSeries = "The whole repeating series will be deleted."
    override val writeTitle = "Enter a title"
    override val writeWhatAndWhen = "Type what and when"
    override val endBeforeStart = "The end is before the start"

    override val reminders = "Reminders"
    override val noReminder = "No reminder"
    override val noReminders = "No reminders"
    override val atStart = "At the start"
    override fun minutesBefore(n: Int) = "$n min before"
    override val hourBefore = "1 h before"
    override val dayBefore = "1 day before"
    override val onTheDayAt9 get() = "On the day at ${clock(LocalTime.of(9, 0))}"
    override val dayBeforeAt9 get() = "Day before at ${clock(LocalTime.of(9, 0))}"
    override val twoDaysBeforeAt9 get() = "2 days before at ${clock(LocalTime.of(9, 0))}"
    override fun daysBeforeAt(days: Int, at: String) = "$days d before at $at"
    override val snooze10 = "In 10 min"
    override val snooze60 = "In 1 h"
    override val remindersChannel = "Reminders"

    override val never = "Never"
    override val daily = "Daily"
    override val weekly = "Weekly"
    override val monthly = "Monthly"
    override val yearly = "Yearly"
    override val customChoice = "Custom…"
    override val custom = "Custom"
    override fun every(n: Int, unit: Int) =
        if (n == 1) listOf("daily", "weekly", "monthly", "yearly")[unit] else "every $n ${unitWord(n, unit)}"
    override fun everyWord(n: Int) = "Every"
    override fun unitWord(n: Int, unit: Int) = listOf("day", "week", "month", "year")[unit] + if (n == 1) "" else "s"
    override fun nthWeekday(nth: Int, weekdayShort: String) = when {
        nth == -1 -> "last $weekdayShort"
        nth > 0 -> "${ordinal(nth)} $weekdayShort"
        else -> weekdayShort
    }
    override fun monthDay(n: Int) = if (n > 0) ordinal(n) else "last day"
    override fun timesMore(n: Int) = "$n× more"
    private fun ordinal(n: Int) = "$n" + when {
        n % 100 in 11..13 -> "th"
        n % 10 == 1 -> "st"
        n % 10 == 2 -> "nd"
        n % 10 == 3 -> "rd"
        else -> "th"
    }

    override val newCountdown = "New countdown"
    override val editCountdown = "Edit countdown"
    override val name = "Name"
    override val birthday = "Birthday"
    override val pick = "Pick"
    override val yearOfBirthKnown = "Year of birth known"
    override val withYear = "Include the year"
    override val defaultReminders = "Default reminders"
    override val defaultRemindersShort get() = "3 days before and on the day at ${clock(LocalTime.of(9, 0))}"
    override val defaultRemindersLong get() = "3 days before and on the day, always at ${clock(LocalTime.of(9, 0))}"
    override fun defaultRemindersExplained(missing: Int) =
        "New countdowns get reminders 3 days before and on the day, always at ${clock(LocalTime.of(9, 0))}." +
            if (missing > 0) "\n\nCountdowns without reminders: $missing. Give them the defaults?" else ""
    override val setUp = "Set"
    override val noCountdowns = "No countdowns"
    override val deleteCountdown = "Delete the countdown?"
    override val everyYear = "every year"
    override fun turns(age: Int) = "turns $age"
    override fun years(n: Int) = if (n == 1) "1 year" else "$n years"
    override fun daysWord(n: Long) = when (n) {
        0L -> "today"
        1L -> "day"
        else -> "days"
    }
    override fun inDays(n: Long) = "in $n ${daysWord(n)}"

    override fun widgetTitle(kind: String) = "$kind widget"
    override val widgetBackground = "Widget background"
    override val transparent = "Transparent"
    override val darkText = "Dark text"
    override val darkTextHint = "For a light wallpaper"
    override val show = "Show"
    override val rangeShort = "Today and tomorrow"
    override val rangeWeek = "Today, tomorrow and 7 days"
    override val rangeAll = "All"
    override val sampleItems = listOf("Meeting", "Shopping", "Prepare", "Lecture")
    override val sampleCountdowns = listOf("Peter (21 years)", "New Year", "Jane")
}

object CsTexts : Texts {
    override val code = "cs"

    override val weekdaysShort = listOf("po", "út", "st", "čt", "pá", "so", "ne")
    override val weekdays = listOf("pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota", "neděle")
    override val months = listOf("leden", "únor", "březen", "duben", "květen", "červen",
        "červenec", "srpen", "září", "říjen", "listopad", "prosinec")
    private val monthsOf = listOf("ledna", "února", "března", "dubna", "května", "června",
        "července", "srpna", "září", "října", "listopadu", "prosince")
    override fun date(day: LocalDate) = "${day.dayOfMonth}. ${day.monthValue}."
    override fun dateWithYear(day: LocalDate) = "${date(day)} ${day.year}"
    override fun clock(time: LocalTime) = "${time.hour}:${"%02d".format(time.minute)}"
    override fun longDate(day: LocalDate) = "${weekdays[day.dayOfWeek.value - 1]} ${day.dayOfMonth}. ${monthsOf[day.monthValue - 1]}"
    override fun dayRange(first: LocalDate, last: LocalDate) = "${first.dayOfMonth}.–${date(last)}"
    override fun weekNumber(n: Int) = "T$n"

    override val agenda = "Agenda"
    override val calendar = "Kalendář"
    override val countdowns = "Odpočty"
    override val week = "Týden"
    override val overdue = "Prošlé"
    override val noDate = "Bez data"
    override val today = "Dnes"
    override val todayLower = "dnes"
    override val tomorrow = "Zítra"
    override val tomorrowLower = "zítra"
    override val yesterday = "Včera"
    override val allDay = "celý den"
    override fun until(what: String) = "do $what"
    override val nothingPlanned = "Nic naplánováno"
    override val done = "Hotovo"
    override val markDone = "Označit jako hotové"
    override val undo = "Vrátit"
    override val previousMonth = "Předchozí měsíc"
    override val nextMonth = "Další měsíc"
    override val previousWeek = "Předchozí týden"
    override val nextWeek = "Další týden"
    override val openCalendar = "Otevřít kalendář"
    override val addItem = "Přidat položku"

    override val sync = "Synchronizovat"
    override val syncing = "Synchronizuji…"
    override val synced = "Synchronizováno"
    override val offline = "Bez spojení"
    override val error = "Chyba"
    override fun pending(n: Int) = "Čeká: $n"
    override fun serverError(message: String) = "Server odpověděl chybou: $message"
    override fun serverRejected(message: String) = "Server nepřijal: $message"
    override val moreOptions = "Další možnosti"
    override val serverAndToken = "Server a token"
    override val connectIntro = "Připoj se ke svému serveru CheckThat."
    override val serverAddress = "Adresa serveru"
    override val serverAddressHint = "IP adresa nebo název i s portem, případně https://…"
    override val deviceToken = "Token zařízení"
    override val deviceTokenHint = "checkthat token create <název zařízení>"
    override val notAnAddress = "Tohle není adresa serveru"
    override val cannotReach = "Server nejde zastihnout. Je adresa správně a je server dostupný z téhle sítě?"
    override val tokenRejected = "Server token nepřijal"
    override fun failed(message: String?) = "Nepovedlo se: $message"
    override fun serverAnswered(status: Int) = "Server odpověděl chybou $status"
    override val connect = "Připojit"
    override val back = "Zpět"
    override val batteryHint = "Aby připomínky chodily včas: Nastavení → Aplikace → CheckThat → Baterie → Neomezeno."
    override val connectFirst = "Otevři aplikaci a připoj server"

    override val newItem = "Nová položka"
    override val editItem = "Upravit položku"
    override val cancel = "Zrušit"
    override val save = "Uložit"
    override val delete = "Smazat"
    override val ok = "OK"
    override val title = "Název"
    override val whatAndWhen = "Co a kdy"
    override val whatAndWhenExample = "Konzultace zítra 13:30"
    override val recognized = "Rozpoznáno:"
    override val start = "Začátek"
    override val end = "Konec"
    override val time = "Čas"
    override val dateLabel = "Datum"
    override val add = "Přidat"
    override val removeEnd = "Odebrat konec"
    override val repeat = "Opakovat"
    override val reminder = "Připomínka"
    override val dateFirst = "nejdřív datum"
    override val note = "Poznámka"
    override val noteHint = "Místnost, odkaz…"
    override val deleteItem = "Smazat položku?"
    override val deleteSeries = "Smaže se celá opakovaná řada."
    override val writeTitle = "Napiš název"
    override val writeWhatAndWhen = "Napiš, co a kdy"
    override val endBeforeStart = "Konec je před začátkem"

    override val reminders = "Připomínky"
    override val noReminder = "Bez připomínky"
    override val noReminders = "Bez připomínek"
    override val atStart = "V čas začátku"
    override fun minutesBefore(n: Int) = "$n min předem"
    override val hourBefore = "1 h předem"
    override val dayBefore = "1 den předem"
    override val onTheDayAt9 = "V den v 9:00"
    override val dayBeforeAt9 = "Den předem v 9:00"
    override val twoDaysBeforeAt9 = "2 dny předem v 9:00"
    override fun daysBeforeAt(days: Int, at: String) = "$days d předem v $at"
    override val snooze10 = "Za 10 min"
    override val snooze60 = "Za 1 h"
    override val remindersChannel = "Připomínky"

    override val never = "Nikdy"
    override val daily = "Denně"
    override val weekly = "Týdně"
    override val monthly = "Měsíčně"
    override val yearly = "Ročně"
    override val customChoice = "Vlastní…"
    override val custom = "Vlastní"
    private val once = listOf("denně", "týdně", "měsíčně", "ročně")
    private val few = listOf("dny", "týdny", "měsíce", "roky")
    private val many = listOf("dní", "týdnů", "měsíců", "let")
    override fun every(n: Int, unit: Int) = when (n) {
        1 -> once[unit]
        in 2..4 -> "každé $n ${few[unit]}"
        else -> "každých $n ${many[unit]}"
    }
    override fun everyWord(n: Int) = when {
        n == 1 -> "Každý"
        n in 2..4 -> "Každé"
        else -> "Každých"
    }
    override fun unitWord(n: Int, unit: Int) = when (n) {
        1 -> listOf("den", "týden", "měsíc", "rok")[unit]
        in 2..4 -> few[unit]
        else -> many[unit]
    }
    override fun nthWeekday(nth: Int, weekdayShort: String) =
        (if (nth > 0) "$nth. " else if (nth == -1) "posl. " else "") + weekdayShort
    override fun monthDay(n: Int) = if (n > 0) "$n." else "posl."
    override fun timesMore(n: Int) = "ještě $n×"

    override val newCountdown = "Nový odpočet"
    override val editCountdown = "Upravit odpočet"
    override val name = "Název"
    override val birthday = "Narozeniny"
    override val pick = "Vybrat"
    override val yearOfBirthKnown = "Známý rok narození"
    override val withYear = "Uvést rok"
    override val defaultReminders = "Výchozí připomínky"
    override val defaultRemindersShort = "3 dny předem a v den v 9:00"
    override val defaultRemindersLong = "3 dny předem a v den, vždy v 9:00"
    override fun defaultRemindersExplained(missing: Int) =
        "Nové odpočty dostanou připomínky 3 dny předem a v den, vždy v 9:00." +
            if (missing > 0) "\n\nOdpočty bez připomínek: $missing. Nastavit jim výchozí?" else ""
    override val setUp = "Nastavit"
    override val noCountdowns = "Žádné odpočty"
    override val deleteCountdown = "Smazat odpočet?"
    override val everyYear = "každý rok"
    override fun turns(age: Int) = "bude $age"
    override fun years(n: Int) = when {
        n == 1 -> "1 rok"
        n in 2..4 -> "$n roky"
        else -> "$n let"
    }
    override fun daysWord(n: Long) = when {
        n == 0L -> "dnes"
        n == 1L -> "den"
        n in 2..4 -> "dny"
        else -> "dní"
    }
    override fun inDays(n: Long) = "za $n ${daysWord(n)}"

    override fun widgetTitle(kind: String) = "Widget $kind"
    override val widgetBackground = "Pozadí widgetu"
    override val transparent = "Průhledné"
    override val darkText = "Tmavý text"
    override val darkTextHint = "Pro světlou tapetu"
    override val show = "Zobrazit"
    override val rangeShort = "Dnes a zítra"
    override val rangeWeek = "Dnes, zítra a 7 dní"
    override val rangeAll = "Vše"
    override val sampleItems = listOf("Konzultace", "Nákup", "Příprava", "Přednáška")
    override val sampleCountdowns = listOf("Petr (21 let)", "Nový rok", "Jana")
}
