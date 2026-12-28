package cz.checkthat

import android.app.Application
import android.content.Context
import android.content.res.Configuration
import android.text.format.DateFormat
import androidx.glance.appwidget.updateAll
import cz.checkthat.data.Repo
import cz.checkthat.logic.Tx
import cz.checkthat.reminder.Alarms
import cz.checkthat.reminder.Notifications
import cz.checkthat.sync.SyncWorker
import cz.checkthat.widget.Widgets
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch

/** (open for the tests, which start WorkManager by hand) */
open class App : Application() {
    lateinit var repo: Repo
        private set

    override fun onCreate() {
        super.onCreate()
        Tx.clock24 = DateFormat.is24HourFormat(this)
        repo = Repo(this)
        repo.onChange = { refreshOutside(this) }
        Notifications.createChannel(this)
        SyncWorker.schedulePeriodic(this)
    }

    /** The system language or clock changed: texts follow it, so redraw what lives outside the app. */
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        Tx.clock24 = DateFormat.is24HourFormat(this)
        Notifications.createChannel(this)
        MainScope().launch { Widgets.updateAll(this@App) }
    }
}

val Context.repo: Repo get() = (applicationContext as App).repo

/** After the data changed: the widgets show it and the reminders follow it. */
suspend fun refreshOutside(context: Context) {
    val app = context.applicationContext
    Alarms.refresh(app)
    Widgets.updateAll(app)
}
