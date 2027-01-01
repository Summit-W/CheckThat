package cz.checkthat

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import cz.checkthat.logic.Motor
import cz.checkthat.logic.Touch
import cz.checkthat.ui.CheckThatTheme
import cz.checkthat.ui.LocalVibrations
import cz.checkthat.ui.SecondStrength
import cz.checkthat.ui.TaskTick
import cz.checkthat.ui.TickStrength
import cz.checkthat.ui.VibrationChoice
import cz.checkthat.ui.WaitingRows
import cz.checkthat.ui.foundMotor
import cz.checkthat.ui.rememberTickMotion

/** Only in the debug build: the strengths of the vibrations tried out on a phone. What is chosen holds in the app too, until it is closed. */
class VibrationLab : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { CheckThatTheme { Surface(Modifier.fillMaxSize()) { Lab() } } }
    }
}

@Composable
private fun Lab() = Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp), Arrangement.spacedBy(16.dp)) {
    val vibrations = LocalVibrations.current
    Text("Vibrace – výběr síly", style = MaterialTheme.typography.headlineSmall)
    Choice("Úder při odškrtnutí", listOf("Jemná", "Střední", "Výrazná").zip(TickStrength.entries), VibrationChoice.tick) { VibrationChoice.tick = it }
    Choice("Tikání při čekání", listOf("Jemná", "Střední", "Výrazná").zip(SecondStrength.entries), VibrationChoice.second) { VibrationChoice.second = it }
    Choice("Úroveň telefonu", listOf("Zjištěná" to null, "Jemné prvky" to Motor.Rich, "Přesné cvaknutí" to Motor.Crisp,
        "Obyčejný motorek" to Motor.Simple, "Bez vibrací" to Motor.None), VibrationChoice.motor) { VibrationChoice.motor = it }
    Text("Zjištěná úroveň: " + when (foundMotor(LocalView.current.context)) {
        Motor.Rich -> "jemné prvky"
        Motor.Crisp -> "přesné cvaknutí (bez tikání)"
        Motor.Simple -> "obyčejný motorek (bez tikání)"
        Motor.None -> "bez vibrací"
    })
    Text("Odškrtnutí s čekáním 5 s", style = MaterialTheme.typography.titleMedium)
    var round by remember { mutableStateOf(0) }
    key(round) {
        var done by remember { mutableStateOf(false) }
        // (the box follows what it is told, as a row of the Agenda does)
        val motion = rememberTickMotion(done)
        val waiting = remember { WaitingRows(vibrations) }
        LaunchedEffect(Unit) { waiting.run(5000, { false }, { listOf("lab") }) { round++ } }
        Box(Modifier.padding(20.dp).align(Alignment.CenterHorizontally)) {
            TaskTick(motion, 132.dp, 60.dp, MaterialTheme.colorScheme.outline, onTap = {
                motion.tap()
                done = motion.done
                if (motion.done) waiting.ticked("lab") else waiting.back(listOf("lab"))
            }, fades = true, left = { waiting.left("lab") }, beat = waiting::beat)
        }
    }
    Text("Synchronizace", style = MaterialTheme.typography.titleMedium)
    Buttons(listOf("Rozjezd" to { vibrations?.windUp() }, "Rána" to { vibrations?.bang() }))
    Text("Ostatní místa", style = MaterialTheme.typography.titleMedium)
    Buttons(listOf("Uchopení" to Touch.Grab, "Přeskočení" to Touch.Step, "Dosednutí" to Touch.Drop, "Zapnuto" to Touch.On, "Vypnuto" to Touch.Off,
        "Uložení" to Touch.Saved, "Chyba" to Touch.Problem, "Mez panelu" to Touch.Edge).map { (name, touch) -> name to { vibrations?.feel(touch) } })
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun <V> Choice(title: String, choices: List<Pair<String, V>>, now: V, onPick: (V) -> Unit) {
    var picked by remember { mutableStateOf(now) }
    Text(title, style = MaterialTheme.typography.titleMedium)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        for ((name, value) in choices) FilterChip(picked == value, { picked = value; onPick(value) }, { Text(name) })
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Buttons(all: List<Pair<String, () -> Unit?>>) = FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
    for ((name, play) in all) Button({ play() }) { Text(name) }
}
