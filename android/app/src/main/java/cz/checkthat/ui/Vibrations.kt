package cz.checkthat.ui

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibrationEffect.Composition
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.view.View
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.core.view.HapticFeedbackConstantsCompat
import androidx.core.view.ViewCompat
import cz.checkthat.logic.LOGO_TAPS
import cz.checkthat.logic.Motor
import cz.checkthat.logic.TICK_DOWN
import cz.checkthat.logic.TICK_HIT
import cz.checkthat.logic.Touch

/** The phone moves with what moves on the screen, only after a tap of the user and only when touch feedback is on in the system. */
interface Vibrations {
    /** The logo winds up: weak taps closer and closer together */
    fun windUp()
    /** The strong one when the sync is done */
    fun bang()
    /** The pen touches down and the box fills; [still]: only the bang, at once */
    fun tick(still: Boolean)
    /** A second of the waiting, as a stopwatch; left out when something else is felt around it */
    fun second()
    /** The ticked rows leave */
    fun leave()
    fun feel(touch: Touch)
    fun stop()
}

val LocalVibrations = staticCompositionLocalOf<Vibrations?> { null }

/** How strong the bang of a tick is and how strong a second of the waiting. */
enum class TickStrength(val primitive: Int, val scale: Float) {
    Gentle(Composition.PRIMITIVE_TICK, 0.7f), Middle(Composition.PRIMITIVE_CLICK, 0.55f), Strong(Composition.PRIMITIVE_CLICK, 0.9f)
}
enum class SecondStrength(val scale: Float) { Gentle(0.1f), Middle(0.2f), Strong(0.35f) }

/** Set only by the debug build, where the strengths are tried out on a phone (src/debug). */
object VibrationChoice {
    var tick = TickStrength.Strong
    var second = SecondStrength.Gentle
    var motor: Motor? = null
}

/** What this phone's motor was found to be. */
fun foundMotor(context: Context): Motor = PhoneVibrations.motorOf(context.getSystemService(VibratorManager::class.java)?.defaultVibrator)

class PhoneVibrations(private val view: View) : Vibrations {
    private val context: Context = view.context
    private val vibrator: Vibrator? = context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    private val handler = Handler(Looper.getMainLooper())
    /** Until when the last one goes on, with a gap after it */
    private var busyUntil = 0L

    private val motor: Motor get() = VibrationChoice.motor ?: motorOf(vibrator)

    override fun windUp() {
        if (motor != Motor.Rich) return
        play(composed(LOGO_TAPS.map { (at, strength) -> Tap(at, Composition.PRIMITIVE_LOW_TICK, strength) }), LOGO_TAPS.last().first)
    }

    override fun bang() {
        if (motor == Motor.None) return
        play(if (motor == Motor.Rich && vibrator!!.areAllPrimitivesSupported(Composition.PRIMITIVE_THUD))
            VibrationEffect.startComposition().addPrimitive(Composition.PRIMITIVE_THUD).compose()
        else VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK))
    }

    override fun tick(still: Boolean) {
        stop()
        val hit = if (still) 0L else TICK_HIT.toLong()
        when (motor) {
            Motor.None -> {}
            Motor.Rich -> {
                val strength = VibrationChoice.tick
                // (one composition, so that the phone keeps the time itself)
                play(composed(listOfNotNull(Tap(TICK_DOWN.toLong(), Composition.PRIMITIVE_LOW_TICK, 0.4f).takeIf { !still },
                    Tap(hit, strength.primitive, strength.scale))), hit)
            }
            else -> {
                busyUntil = SystemClock.uptimeMillis() + hit + GAP
                handler.postDelayed({ play(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)) }, hit)
            }
        }
    }

    override fun second() = low(VibrationChoice.second.scale)
    override fun leave() = low((VibrationChoice.second.scale * 2.2f).coerceAtMost(1f))

    private fun low(scale: Float) {
        // A phone without the faintest tap stays quiet: buzzing every second would disturb
        if (motor != Motor.Rich || SystemClock.uptimeMillis() < busyUntil) return
        play(composed(listOf(Tap(0, Composition.PRIMITIVE_LOW_TICK, scale))))
    }

    override fun feel(touch: Touch) {
        if (!touch.feltWith(motor)) return
        busyUntil = SystemClock.uptimeMillis() + GAP
        // (older versions of Android get the nearest one they have; the system's own switch counts here too)
        ViewCompat.performHapticFeedback(view, when (touch) {
            Touch.Grab -> HapticFeedbackConstantsCompat.DRAG_START
            Touch.Step -> HapticFeedbackConstantsCompat.SEGMENT_FREQUENT_TICK
            Touch.Drop -> HapticFeedbackConstantsCompat.GESTURE_END
            Touch.On -> HapticFeedbackConstantsCompat.TOGGLE_ON
            Touch.Off -> HapticFeedbackConstantsCompat.TOGGLE_OFF
            Touch.Saved -> HapticFeedbackConstantsCompat.CONFIRM
            Touch.Problem -> HapticFeedbackConstantsCompat.REJECT
            Touch.Edge -> HapticFeedbackConstantsCompat.GESTURE_THRESHOLD_ACTIVATE
        })
    }

    override fun stop() {
        handler.removeCallbacksAndMessages(null)
        busyUntil = 0
        vibrator?.cancel()
    }

    private class Tap(val at: Long, val primitive: Int, val strength: Float)

    /** Taps at their times from the start; each of them takes a while of its own. */
    private fun composed(taps: List<Tap>): VibrationEffect {
        val effect = VibrationEffect.startComposition()
        var end = 0L
        for (tap in taps) {
            effect.addPrimitive(tap.primitive, tap.strength, (tap.at - end).coerceAtLeast(0).toInt())
            end = maxOf(tap.at, end) + vibrator!!.getPrimitiveDurations(tap.primitive)[0]
        }
        return effect.compose()
    }

    /** [length]: when its last tap comes */
    private fun play(effect: VibrationEffect, length: Long = 0) {
        @Suppress("DEPRECATION")  // (from Android 13 the attributes say the same; below it nothing else does)
        if (Settings.System.getInt(context.contentResolver, Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return
        busyUntil = SystemClock.uptimeMillis() + length + GAP
        if (Build.VERSION.SDK_INT >= 33) vibrator?.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH))
        else vibrator?.vibrate(effect)
    }

    internal companion object {
        /** Two closer together than this feel like a mistake */
        private const val GAP = 150L
        /** The phone stays the same, so it is asked once. */
        private var found: Motor? = null

        fun motorOf(vibrator: Vibrator?): Motor = found ?: Motor.of(
            vibrates = vibrator?.hasVibrator() == true,
            primitives = vibrator?.areAllPrimitivesSupported(
                Composition.PRIMITIVE_LOW_TICK, Composition.PRIMITIVE_TICK, Composition.PRIMITIVE_CLICK) == true,
            click = vibrator?.areEffectsSupported(VibrationEffect.EFFECT_CLICK)?.firstOrNull() == Vibrator.VIBRATION_EFFECT_SUPPORT_YES,
        ).also { found = it }
    }
}
