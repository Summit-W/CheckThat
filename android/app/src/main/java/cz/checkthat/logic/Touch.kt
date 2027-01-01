package cz.checkthat.logic

/** What the phone's motor can do; decides which touches of the app are felt at all. */
enum class Motor {
    None,
    /** A plain motor: only the system's own click, whatever it makes of it */
    Simple,
    /** A precise click made for this phone */
    Crisp,
    /** Fine taps of a chosen strength one after another */
    Rich;

    companion object {
        fun of(vibrates: Boolean, primitives: Boolean, click: Boolean): Motor =
            if (!vibrates) None else if (primitives) Rich else if (click) Crisp else Simple
    }
}

/** Something small under the finger, felt as the system feels it. */
enum class Touch {
    Grab, Step, Drop, On, Off, Saved, Problem, Edge;

    fun feltWith(motor: Motor): Boolean = when (motor) {
        Motor.Rich -> true
        Motor.Crisp -> this == Grab || this == Drop
        else -> false
    }
}
