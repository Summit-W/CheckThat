package cz.checkthat.ui

import android.content.Context
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibrationEffect.Composition
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import cz.checkthat.logic.LOGO_TAPS

/** The phone moves with the logo after a tap: weak taps closer and closer together, one strong with the bang. */
class LogoVibration(private val context: Context) {
    private val vibrator: Vibrator? = context.getSystemService(VibratorManager::class.java)?.defaultVibrator?.takeIf { it.hasVibrator() }

    fun windUp() {
        if (!canPlay(Composition.PRIMITIVE_LOW_TICK)) return
        val length = vibrator!!.getPrimitiveDurations(Composition.PRIMITIVE_LOW_TICK)[0]
        val taps = VibrationEffect.startComposition()
        var end = 0L
        for ((at, strength) in LOGO_TAPS) {
            taps.addPrimitive(Composition.PRIMITIVE_LOW_TICK, strength, (at - end).coerceAtLeast(0).toInt())
            end = maxOf(at, end) + length
        }
        play(taps.compose())
    }

    fun bang() = play(
        if (canPlay(Composition.PRIMITIVE_THUD)) VibrationEffect.startComposition().addPrimitive(Composition.PRIMITIVE_THUD).compose()
        else VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK)
    )

    fun stop() { vibrator?.cancel() }

    private fun canPlay(primitive: Int) = vibrator?.areAllPrimitivesSupported(primitive) == true

    /** Only when touch feedback is switched on in the system. */
    private fun play(effect: VibrationEffect) {
        @Suppress("DEPRECATION")  // (from Android 13 the attributes say the same; below it nothing else does)
        if (Settings.System.getInt(context.contentResolver, Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return
        if (Build.VERSION.SDK_INT >= 33) vibrator?.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH))
        else vibrator?.vibrate(effect)
    }
}
