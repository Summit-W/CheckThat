package cz.checkthat.widget

import android.app.Activity
import android.app.Application
import android.graphics.Color
import android.widget.FrameLayout
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceTheme
import androidx.glance.appwidget.ExperimentalGlanceRemoteViewsApi
import androidx.glance.appwidget.GlanceRemoteViews
import androidx.glance.layout.Column
import com.github.takahirom.roborazzi.captureRoboImage
import cz.checkthat.data.BgCalendar
import cz.checkthat.data.BgEvent
import cz.checkthat.data.Item
import cz.checkthat.logic.ShowRange
import cz.checkthat.logic.Tick
import cz.checkthat.logic.bgEntries
import cz.checkthat.logic.weekBars
import cz.checkthat.logic.withTicks
import cz.checkthat.ui.PINK
import cz.checkthat.ui.paletteOf
import kotlinx.coroutines.runBlocking
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/** The Week widget as the launcher draws it, in build/outputs/roborazzi. */
@OptIn(ExperimentalGlanceRemoteViewsApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h892dp-night-xhdpi")
class WeekWidgetTest {
    private fun item(title: String, start: String, end: String? = null) = Item(id = title, title = title, start = start, end = end,
        allDay = true, createdAt = "2026-11-01T00:00:00Z", updatedAt = "2026-11-01T00:00:00Z")

    private val items = listOf(
        item("Víkend na chatě", "2026-11-28", "2026-11-30"), item("Dovolená", "2026-11-20", "2026-11-24"),
        item("Konference", "2026-11-24", "2026-11-26"), item("Zubař", "2026-11-25"), item("Nákup", "2026-11-25"),
    )
    private val shifts = bgEntries(listOf(BgCalendar(id = "s", name = "Práce", color = "#E08A3C")), mapOf(
        "s" to (24..27).map { BgEvent(uid = "$it", occurrence = "$it", title = "Směna", start = "2026-11-$it", allDay = true) },
    ))

    private fun draw(name: String, height: Int, look: WidgetLook = WidgetLook()) {
        val monday = LocalDate.of(2026, 11, 23)
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()
        val views = runBlocking {
            GlanceRemoteViews().compose(activity, DpSize(380.dp, height.dp)) {
                GlanceTheme {
                    WeekContent((0L until 7).map(monday::plusDays), weekBars(items, ZoneId.of("Europe/Prague"), monday, shifts),
                        LocalDate.of(2026, 11, 24), look.colors(paletteOf(PINK)))
                }
            }.remoteViews
        }
        val density = activity.resources.displayMetrics.density
        val parent = FrameLayout(activity)
        parent.setBackgroundColor(if (look.darkText) Color.LTGRAY else Color.DKGRAY)
        activity.setContentView(parent, FrameLayout.LayoutParams((380 * density).toInt(), (height * density).toInt()))
        parent.addView(views.apply(activity, parent))
        parent.captureRoboImage("build/outputs/roborazzi/widget-tyden-$name.png")
    }

    /** The Agenda widget with the logo in each of its states */
    @Test fun agenda() {
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()
        val density = activity.resources.displayMetrics.density
        val column = android.widget.LinearLayout(activity).apply { orientation = android.widget.LinearLayout.VERTICAL; setBackgroundColor(Color.DKGRAY) }
        activity.setContentView(column, FrameLayout.LayoutParams((380 * density).toInt(), (WidgetLogo.entries.size * 150 * density).toInt()))
        val rows = widgetSections(items, ShowRange.All, LocalDateTime.of(2026, 11, 24, 12, 0))
        for (logo in WidgetLogo.entries) {
            val views = runBlocking {
                GlanceRemoteViews().compose(activity, DpSize(380.dp, 150.dp)) { AgendaContent(rows, WidgetLook().colors(paletteOf(PINK)), true, logo) }.remoteViews
            }
            column.addView(views.apply(activity, column), android.widget.LinearLayout.LayoutParams((380 * density).toInt(), (150 * density).toInt()))
        }
        column.captureRoboImage("build/outputs/roborazzi/widget-agenda-logo.png")
    }

    /** The rows of the Agenda widget that are ticked, each in another moment of its waiting (the list itself isn't drawn here) */
    @Test fun ticked() {
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()
        val density = activity.resources.displayMetrics.density
        val parent = FrameLayout(activity).apply { setBackgroundColor(Color.DKGRAY) }
        activity.setContentView(parent, FrameLayout.LayoutParams((380 * density).toInt(), (230 * density).toInt()))
        val day = (1..5).map { item("Úkol $it", "2026-11-24") }
        val ticks = day.take(4).mapIndexed { i, one -> Tick(one.copy(doneAt = "2026-11-24T11:00:00Z"), one, i.toLong()) }
        val looks = ticks.map { it.shown.id }.zip(listOf(TickLook.Ring, TickLook.Most, TickLook.Half, TickLook.Writing)).toMap()
        val rows = widgetSections(withTicks(day, ticks), ShowRange.All, LocalDateTime.of(2026, 11, 24, 12, 0))
        val views = runBlocking {
            GlanceRemoteViews().compose(activity, DpSize(380.dp, 230.dp)) {
                Column { rows.flatMap { it.rows }.forEach { ItemRow(it, WidgetLook().colors(paletteOf(PINK)), activity, looks[it.id]) } }
            }.remoteViews
        }
        parent.addView(views.apply(activity, parent))
        parent.captureRoboImage("build/outputs/roborazzi/widget-agenda-odskrtnute.png")
    }

    @Test fun small() = draw("4x2", 180)

    @Test fun tall() = draw("4x4", 380, WidgetLook(opacity = 60, darkText = true))
}
