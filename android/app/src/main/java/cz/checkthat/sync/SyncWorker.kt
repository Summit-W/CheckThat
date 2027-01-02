package cz.checkthat.sync

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import cz.checkthat.logic.LOGO_BACK
import cz.checkthat.logic.LOGO_BOOM
import cz.checkthat.logic.LOGO_CHARGE
import cz.checkthat.logic.LOGO_HOLD
import cz.checkthat.repo
import cz.checkthat.widget.WidgetLogo
import cz.checkthat.widget.Widgets
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

/**
 * Sync in the background: about every 15 minutes, and right after a change made
 * outside the app (widget, notification). Nothing runs in between.
 */
class SyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        // Ends in refreshOutside(), which also moves the widgets on to the next day
        val tapped = inputData.getBoolean(TAPPED, false)
        val started = System.currentTimeMillis()
        try {
            if (tapped) WidgetLogo.show(applicationContext, WidgetLogo.Turning)
            // (without changes the server refused, as on the logo in the app)
            val ok = applicationContext.repo.sync() && applicationContext.repo.status.value.message.isEmpty()
            // After a tap on the logo in a widget: it winds up to the end, then the bang with the tick
            if (tapped) {
                delay(LOGO_CHARGE.toLong() - (System.currentTimeMillis() - started))
                if (ok) {
                    WidgetLogo.show(applicationContext, WidgetLogo.Tick)
                    delay((LOGO_BOOM + LOGO_HOLD + LOGO_BACK).toLong())
                }
            }
            if (tapped && !ok && applicationContext.repo.isConfigured) WidgetLogo.stop(applicationContext)
            else if (tapped || !WidgetLogo.busy(applicationContext))
                WidgetLogo.show(applicationContext, if (ok || !applicationContext.repo.isConfigured) WidgetLogo.Rest else WidgetLogo.Crossed)
        } finally {
            // (stopped by the system in the middle)
            if (tapped && shownNow().passing) withContext(NonCancellable) {
                WidgetLogo.show(applicationContext, if (shownNow() == WidgetLogo.Stopping) WidgetLogo.Crossed else WidgetLogo.Rest)
            }
        }
        Widgets.followPalette(applicationContext)
        return Result.success()
    }

    private fun shownNow() = WidgetLogo.shown(applicationContext).value

    companion object {
        private const val TAPPED = "tapped"
        private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        fun schedulePeriodic(context: Context) {
            val request = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES).setConstraints(online).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork("sync", ExistingPeriodicWorkPolicy.KEEP, request)
        }

        /** [tapped]: on the logo in a widget, which then shows how it goes. */
        fun now(context: Context, tapped: Boolean = false) {
            val request = OneTimeWorkRequestBuilder<SyncWorker>().setConstraints(online).setInputData(workDataOf(TAPPED to tapped)).build()
            WorkManager.getInstance(context).enqueueUniqueWork("sync-now", ExistingWorkPolicy.APPEND_OR_REPLACE, request)
        }
    }
}
