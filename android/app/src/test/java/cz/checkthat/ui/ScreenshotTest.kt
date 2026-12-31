package cz.checkthat.ui

import android.app.Application
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import com.github.takahirom.roborazzi.captureRoboImage
import androidx.compose.foundation.lazy.rememberLazyListState
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.Item
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.T
import cz.checkthat.logic.Visibility
import cz.checkthat.logic.bgEntries
import cz.checkthat.logic.colorAt
import cz.checkthat.data.Reminder
import cz.checkthat.data.SyncStatus
import cz.checkthat.logic.Draft
import cz.checkthat.logic.draftForShared
import cz.checkthat.logic.splitShared
import cz.checkthat.logic.agenda
import cz.checkthat.widget.WidgetLook
import cz.checkthat.widget.WidgetKind
import cz.checkthat.data.Countdown
import cz.checkthat.logic.countdownRows
import java.time.YearMonth
import cz.checkthat.widget.WidgetLookContent
import cz.checkthat.widget.WidgetLooks
import cz.checkthat.widget.WidgetSettings
import cz.checkthat.logic.StateLine
import cz.checkthat.logic.Tx
import cz.checkthat.reminder.ReminderAccess
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.annotation.Config
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * The screens with fixed data, as images in build/outputs/roborazzi (./gradlew recordRoborazziDebug).
 * Compare them with docs/design/android/ when the look changes. Every screen is drawn in Czech and
 * English (name-cs.png, name-en.png, English also with a 12-hour clock), to check the texts fit, and
 * in any other language listed in CHECKTHAT_SCREEN_LANGS.
 */
@RunWith(ParameterizedRobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class ScreenshotTest(private val lang: String) {
    companion object {
        @JvmStatic
        @ParameterizedRobolectricTestRunner.Parameters(name = "{0}")
        fun languages() = (listOf("cs", "en", "en12") +
            // More to check the texts fit, e.g. CHECKTHAT_SCREEN_LANGS=de,fi,el,ru (any of shared/i18n)
            (System.getenv("CHECKTHAT_SCREEN_LANGS")?.split(',')?.map { it.trim() }?.filter { it.isNotEmpty() } ?: emptyList()))
            .map { arrayOf<Any>(it) }
    }

    @Before fun pinLanguage() {
        Tx.forced = Tx.of(lang.removeSuffix("12"))
        Tx.clock24 = lang != "en12"
    }

    @After fun reset() {
        Tx.forced = null
        Tx.clock24 = true
    }

    /** The sample data in the screen's language */
    private fun tr(cs: String, en: String) = if (lang == "cs") cs else en

    private val zone = ZoneId.of("Europe/Prague")
    private val now = LocalDateTime.of(2026, 11, 24, 10, 0)

    private fun item(title: String, start: String?, end: String? = null, allDay: Boolean = false, notes: String = "", done: Boolean = false) =
        Item(id = title, title = title, notes = notes, start = start, end = end, allDay = allDay,
            doneAt = if (done) "2026-11-24T09:00:00Z" else null,
            createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    private val items = listOf(
        item(tr("Konzultace – projekt", "Consultation – project"), "2026-11-24T13:30:00+01:00"),
        item(tr("Vyzvednout balík", "Pick up a parcel"), "2026-11-24T18:00:00+01:00", done = true),
        item(tr("Příprava var. A", "Prepare the slides"), "2026-11-25T09:00:00+01:00"),
        item(tr("Odevzdat projekt", "Submit the project"), "2026-11-25", allDay = true),
        item(tr("Zubař", "Dentist"), "2026-11-27T10:00:00+01:00"),
        item(tr("Víkendová akce", "Weekend trip"), "2026-11-28T08:00:00+01:00", "2026-11-29T16:00:00+01:00"),
        item(tr("Konzultace – projekt ", "Consultation – project "), "2026-11-30T14:00:00+01:00"),
        item(tr("Prázdniny", "Holidays"), "2026-12-27", "2026-12-31", allDay = true, notes = tr("chata", "cottage")),
        item(tr("Prezentace", "Presentation"), "2027-01-04T11:30:00+01:00"),
        item(tr("Zkouška – matematika", "Exam – maths"), "2027-01-08T09:00:00+01:00", notes = tr("Místnost B005", "Room B005")),
        item(tr("Zaplatit nájem", "Pay the rent"), "2026-11-23T09:00:00+01:00"),
    )

    private val timetable = BgCalendar(id = "t", name = tr("Rozvrh", "Timetable"), color = "#2FA39A", source = "url",
        url = "https://example.com/rozvrh.ics", lastFetchAt = "2026-11-24T07:00:00Z", eventCount = 124)
    private val shifts = BgCalendar(id = "s", name = tr("Práce", "Work"), color = "#E08A3C", source = "file",
        lastFetchAt = "2026-11-20T10:00:00Z", eventCount = 18)
    private val holidays = BgCalendar(id = "h", name = tr("Svátky", "Holidays"), color = "#C26ACF", source = "url",
        url = "https://example.com/svatky.ics", lastFetchAt = "2026-11-24T05:00:00Z", eventCount = 24)
    private val sport = BgCalendar(id = "x", name = "Sport", color = "#6DAE4F", source = "url", hidden = true,
        url = "https://example.com/sport.ics", lastFetchAt = "2026-11-21T10:00:00Z", errorCode = "unreachable", eventCount = 40)

    private fun event(title: String, start: String, end: String? = null, allDay: Boolean = false, location: String = "", rrule: String? = null) =
        BgEvent(uid = title + start, occurrence = start, title = title, start = start, end = end, allDay = allDay, location = location, rrule = rrule)

    private val lecture = tr("Matematika – přednáška", "Maths lecture")
    private val background = bgEntries(listOf(timetable, shifts, holidays), mapOf(
        "t" to listOf(
            event(lecture, "2026-11-23T09:15:00+01:00", "2026-11-23T10:45:00+01:00"),
            event(lecture, "2026-11-24T08:00:00+01:00", "2026-11-24T09:30:00+01:00", location = tr("Místnost B005", "Room B005"), rrule = "FREQ=WEEKLY;BYDAY=TU"),
            event(tr("Fyzika – cvičení", "Physics class"), "2026-11-24T14:30:00+01:00", "2026-11-24T16:00:00+01:00"),
            event(lecture, "2026-11-26T09:15:00+01:00", "2026-11-26T10:45:00+01:00"),
            event(lecture, "2026-12-01T08:00:00+01:00", "2026-12-01T09:30:00+01:00"),
            event(lecture, "2026-12-08T08:00:00+01:00", "2026-12-08T09:30:00+01:00"),
        ),
        "s" to listOf(
            event(tr("Směna", "Shift"), "2026-11-25T07:00:00+01:00", "2026-11-25T15:30:00+01:00"),
            event(tr("Směna", "Shift"), "2026-12-02T07:00:00+01:00", "2026-12-02T15:30:00+01:00"),
        ),
        "h" to listOf(
            event(tr("Den boje za svobodu", "Freedom Day"), "2026-11-17", allDay = true),
            event(tr("Den otevřených dveří", "Open day"), "2026-11-27", allDay = true),
            event(tr("Vánoce", "Christmas"), "2026-12-24", "2026-12-26", allDay = true),
        ),
    ))

    private fun shot(name: String, colors: ColorScheme = SampleColors, fontScale: Float = 1f, content: @Composable () -> Unit) =
        captureRoboImage("build/outputs/roborazzi/$name-$lang.png") {
            CheckThatTheme(colors) {
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, fontScale)) {
                    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)) { content() }
                }
            }
        }

    /** With the font of the system enlarged: the longest rows still have to fit. */
    @Test fun largeFont() {
        val item = item(tr("Víkendová akce", "Weekend trip"), "2026-11-28T08:00:00+01:00", "2026-11-29T16:00:00+01:00")
            .copy(rrule = "FREQ=WEEKLY;INTERVAL=2;BYDAY=SA", reminders = listOf(Reminder.before(15)))
        shot("velke-pismo-polozka", fontScale = 1.3f) { NewItemContent(Draft.of(item, zone), onDraft = {}, onCancel = {}, onSave = {}, now = { now }) }
        shot("velke-pismo-odpocet", fontScale = 1.3f) { CountdownForm(countdown(tr("Petr", "Peter"), "2005-12-28"), onSave = {}, onDelete = {}, onCancel = {}) }
        shot("velke-pismo-pristup", fontScale = 1.3f) { SetupAccess("", {}, false, "", {}) {} }
        shot("velke-pismo-odpocty", fontScale = 1.3f) { Countdowns() }
        shot("velke-pismo-widget", fontScale = 1.3f) { WidgetSettings(WidgetKind.Agenda, WidgetLook(opacity = 40), Visibility(ShowRange.Week, ShowRange.Week), true, emptyList(), onLook = {}, onSaveLook = {}, onShared = {}, onTasks = {}, onBackground = {}, onDone = {}) }
    }

    @Test fun agenda() = shot("agenda") { Agenda() }

    /** The colours of two wallpapers */
    @Test fun wallpapers() {
        for ((name, hue) in listOf("ruzova" to PINK, "modra" to BLUE)) {
            val palette = paletteOf(hue)
            val scheme = wallpaperScheme(palette)
            shot("paleta-$name-agenda", scheme) { Agenda() }
            shot("paleta-$name-kalendar", scheme) { Calendar() }
            shot("paleta-$name-odpocty", scheme) { Countdowns() }
            shot("paleta-$name-widget", scheme) {
                WidgetSettings(WidgetKind.Countdowns, WidgetLook(opacity = 40), Visibility(ShowRange.Week, ShowRange.Week), true, emptyList(), onLook = {}, onSaveLook = {}, onShared = {}, onTasks = {}, onBackground = {}, onDone = {}, system = palette)
            }
            shot("paleta-$name-widget-tydne", scheme) {
                WidgetSettings(WidgetKind.Week, WidgetLook(opacity = 40, darkText = true), Visibility(ShowRange.Week, ShowRange.Week), true, emptyList(), onLook = {}, onSaveLook = {}, onShared = {}, onTasks = {}, onBackground = {}, onDone = {}, system = palette)
            }
        }
    }

    @Composable private fun Agenda() {
        AgendaContent(
            today = now.toLocalDate(),
            sections = agenda(items, now, zone, background = background),
            status = SyncStatus(SyncStatus.State.Ok, lastSync = Instant.EPOCH),
            onToggle = {}, onOpen = {}, onSync = {},
        )
    }

    @Test fun newItem() = shot("nova-polozka") {
        val draft = Draft().withText(tr("Víkendová akce pozítří 8:00 – 16:00", "Trip the day after tomorrow 8:00 – 4pm"), now).copy(reminder = Reminder.before(15))
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            NewItemContent(draft, onDraft = {}, onCancel = {}, onSave = {}, now = { now })
        }
    }

    @Test fun shared() = shot("sdileni") {
        val text = tr("Zubař zítra 9:00\nObjednáno telefonem, vzít kartičku pojišťovny.", "Dentist tomorrow 9:00\nBooked by phone, bring the insurance card.")
        val draft = draftForShared(splitShared(null, text)!!, now)
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            NewItemContent(draft, onDraft = {}, onCancel = {}, onSave = {}, now = { now })
        }
    }

    @Test fun widgetSettings() = shot("nastaveni-widgetu") {
        WidgetSettings(WidgetKind.Agenda, WidgetLook(opacity = 40), Visibility(ShowRange.Week, ShowRange.Week), true, emptyList(), onLook = {}, onSaveLook = {}, onShared = {}, onTasks = {}, onBackground = {}, onDone = {})
    }

    @Test fun widgetSettingsOfItsOwn() = shot("nastaveni-widgetu-vlastni") {
        WidgetSettings(WidgetKind.Week, WidgetLook(opacity = 40, darkText = true), Visibility(ShowRange.Week, ShowRange.Week), false, emptyList(), onLook = {}, onSaveLook = {}, onShared = {}, onTasks = {}, onBackground = {}, onDone = {})
    }

    @Test fun widgetLook() = shot("vzhled-widgetu") { WidgetLookContent(WidgetLooks(true, WidgetLook(opacity = 20)), emptyList(), {}, {}, {}, {}) }
    @Test fun widgetLookPerWidget() = shot("vzhled-widgetu-podle-widgetu") { WidgetLookContent(WidgetLooks(false, WidgetLook()), emptyList(), {}, {}, {}, {}) }

    @Test fun editItem() = shot("upravit-polozku") {
        val item = item(tr("Konzultace – projekt", "Consultation – project"), "2026-11-24T13:30:00+01:00", notes = tr("Místnost B005", "Room B005"))
            .copy(rrule = "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;COUNT=10", reminders = listOf(Reminder.before(15)))
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            NewItemContent(Draft.of(item, zone), onDraft = {}, onCancel = {}, onSave = {}, onDelete = {}, now = { now })
        }
    }

    private val month = items + listOf(
        item(tr("Chata", "Cottage"), "2026-10-30", "2026-11-01", allDay = true), item(tr("Schůzka", "Meeting"), "2026-10-27T10:00:00+01:00"),
        item(tr("Konference", "Conference"), "2026-11-03", allDay = true), item(tr("Přednáška", "Lecture"), "2026-11-04T10:45:00+01:00"),
        item(tr("Servis auta", "Car service"), "2026-11-04", allDay = true), item(tr("Den otevřených dveří", "Open day"), "2026-11-11", allDay = true),
        item(tr("Napsat Petrovi", "Write to Peter"), "2026-11-25T12:00:00+01:00"), item(tr("Zubař", "Dentist"), "2026-11-20T08:00:00+01:00"),
    )

    @Test fun calendar() = shot("kalendar") { Calendar() }

    @Composable private fun Calendar() {
        CalendarContent(month, background, zone, now, null, onDay = {}, onOpen = {}, onToggle = {},
            state = rememberLazyListState(53 - 3))
    }

    @Test fun calendarDay() = shot("kalendar-den") {
        CalendarContent(month, background, zone, now, now.toLocalDate(), onDay = {}, onOpen = {}, onToggle = {},
            state = rememberLazyListState(53 - 1))
    }

    @Test fun backgroundCalendars() = shot("nastaveni-podkladu") {
        BackgroundCalendarsContent(listOf(timetable, shifts, holidays, sport), Instant.parse("2026-11-24T09:00:00Z"), "",
            onBack = {}, onOpen = {}, onAdd = {}, onShow = { _, _ -> })
    }

    @Test fun noBackgroundCalendars() = shot("podklady-prazdne") {
        BackgroundCalendarsContent(emptyList(), Instant.parse("2026-11-24T09:00:00Z"), "", onBack = {}, onOpen = {}, onAdd = {}, onShow = { _, _ -> })
    }

    @Test fun selectingCalendars() = shot("vyber-podkladu") {
        BackgroundCalendarsContent(listOf(timetable, shifts, holidays, sport), Instant.parse("2026-11-24T09:00:00Z"), "",
            onBack = {}, onOpen = {}, onAdd = {}, onShow = { _, _ -> }, selected = setOf("s", "x"))
    }

    @Test fun addCalendar() = shot("pridat-podklad") {
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            CalendarFormContent(CalendarForm(url = "https://example.com/rozvrh.ics", name = tr("Rozvrh", "Timetable"), color = wallpaperOf(BLUE).colorAt(3), palette = 3),
                null, wallpaperOf(BLUE), onForm = {}, onPickFile = {}, onCancel = {}, onSave = {})
        }
    }

    @Test fun editCalendar() = shot("upravit-podklad") {
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            CalendarFormContent(CalendarForm(url = sport.url!!, name = sport.name, color = sport.color, sourceError = T.calendarError("unreachable")),
                sport, wallpaperOf(BLUE), onForm = {}, onPickFile = {}, onCancel = {}, onSave = {}, onRefresh = {})
        }
    }

    @Test fun eventDetail() = shot("detail-udalosti") {
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surfaceContainerHigh), contentAlignment = Alignment.BottomCenter) {
            EventDetailContent(background.first { it.event.rrule != null }, now, zone, onCreateTask = {}, onHide = {})
        }
    }

    private fun countdown(name: String, date: String, yearKnown: Boolean = true, kind: String = "birthday") =
        Countdown(id = name, name = name, date = date, yearKnown = yearKnown, kind = kind,
            createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-01T00:00:00Z")

    @Test fun countdowns() = shot("odpocty") { Countdowns() }

    @Composable private fun Countdowns() {
        CountdownsContent(
            countdownRows(listOf(
                countdown(tr("Petr", "Peter"), "2005-12-28"), countdown(tr("Nový rok", "New Year"), "2000-01-01", false, "other"),
                countdown(tr("Jana", "Jane"), "2000-01-06", false), countdown(tr("Marie", "Mary"), "2000-01-14", false),
                countdown(tr("Pavel", "Paul"), "2006-02-28"), countdown(tr("Tereza", "Theresa"), "2007-03-23"),
            ), now.toLocalDate()),
            onOpen = {},
        )
    }

    // ── Settings and the first run ───────────────────────────

    private val allowed = ReminderAccess(notifications = true, exactAlarms = true, background = true)
    private fun settings(access: ReminderAccess, server: StateLine, looks: WidgetLooks = WidgetLooks(true, WidgetLook(opacity = 20))) =
        SettingsState("0.18.0", server, "0.18.0", looks, true, access, T.languageSystem("English"))

    @Test fun settings() = shot("nastaveni") {
        SettingsContent(settings(allowed.copy(background = false), StateLine(T.connected, "${T.synced} · ${T.minutesAgo(2)}")), {}) {}
    }

    @Test fun settingsWithProblems() = shot("nastaveni-problemy") {
        SettingsContent(settings(ReminderAccess(false, false, false), StateLine(T.offlineLong, "${T.serverHint} ${T.pending(2)}.", bad = true),
            WidgetLooks(false, WidgetLook())), {}) {}
    }

    @Test fun visibility() = shot("viditelnost") {
        val week = Visibility(ShowRange.Week, ShowRange.Week)
        VisibilityContent(VisibilityState(Visibility(ShowRange.All, ShowRange.Week), ShowRange.All, listOf(week, week.copy(background = null)),
            listOf(Visibility(ShowRange.All, ShowRange.Month))), {}) {}
    }

    @Test fun visibilityOfAWidget() = shot("viditelnost-widget") {
        VisibilityOfContent(ShownIn.AgendaWidget, listOf(Visibility(ShowRange.Week, ShowRange.Week)), {}, {}) {}
    }

    @Composable private fun Server(token: String?, copies: StateLine, error: String = "") =
        ServerContent(ServerState("${T.connected} · 0.18.0", copies, false), "https://tasks.example.com", token, false, error, {}, {}, {}, {}, {})

    @Test fun server() = shot("server") { Server(null, StateLine(T.copies, T.copiesOk(2))) }

    @Test fun serverProblems() = shot("server-problemy") {
        Server("", StateLine(T.copies, "${T.copiesFailed(1, 2)} ${T.lastCopy(T.hoursAgo(5))}", bad = true), T.notCheckThat)
    }

    @Test fun setupIntro() = shot("pruvodce-uvod") { SetupIntro({}, {}) }
    @Test fun setupServer() = shot("pruvodce-server") { SetupServer("Europe/London", {}) {} }
    @Test fun setupDocker() = shot("pruvodce-docker") { SetupServer("Europe/London", {}, startOpen = true) {} }
    @Test fun setupAddress() = shot("pruvodce-adresa") { SetupAddress("http://192.168.1.5:16384", {}, true, {}, false, "", {}) {} }
    @Test fun setupAccess() = shot("pruvodce-pristup") { SetupAccess("", {}, false, T.tokenRejected, {}) {} }
    @Test fun setupDone() = shot("pruvodce-hotovo") { SetupDone(allowed.copy(background = false), true, {}, {}) }
}
