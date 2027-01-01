package cz.checkthat.ui

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import cz.checkthat.R
import cz.checkthat.logic.T
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// What the pages of Settings and the first run are put together from (docs/design/android/nastaveni.html).

/** A page opened from another one: the header stays, the rest scrolls. [bottom] stays below, above the keyboard. */
@Composable
fun Subpage(title: String, subtitle: String, onBack: () -> Unit, bottom: (@Composable ColumnScope.() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) =
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface).safeDrawingPadding()) {
        SubpageHeader(title, subtitle, onBack)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 6.dp, bottom = 20.dp), content = content)
        bottom?.let { Column(Modifier.padding(top = 8.dp, bottom = 16.dp), Arrangement.spacedBy(10.dp), content = it) }
    }

@Composable
fun GroupTitle(text: String) = Text(
    text, Modifier.padding(horizontal = TEXT_MARGIN).padding(bottom = 8.dp).semantics { heading() }, fontSize = 14.sp, lineHeight = 18.sp,
    fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onSurfaceVariant,
)

/** Rows that belong together, on one card. */
@Composable
fun Group(content: @Composable ColumnScope.() -> Unit) = Column(
    Modifier.padding(start = ROW_MARGIN, end = ROW_MARGIN, bottom = 16.dp).fillMaxWidth().clip(ROW_SHAPE).background(MaterialTheme.colorScheme.surfaceContainer),
    content = content,
)

/** The line between two rows of a [Group] */
@Composable
fun GroupLine() = HorizontalDivider(Modifier.padding(horizontal = FIELD_MARGIN - ROW_MARGIN), color = MaterialTheme.colorScheme.outlineVariant)

/** A row of a [Group]: what it is about and below it how it is now. An arrow follows when it opens something. */
@Composable
fun SettingRow(icon: Int, title: String, detail: String, modifier: Modifier = Modifier, bad: Boolean = false, onClick: (() -> Unit)? = null, end: (@Composable () -> Unit)? = null) {
    val colors = MaterialTheme.colorScheme
    Row(
        modifier.fillMaxWidth().then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
            .heightIn(min = 64.dp).padding(start = ROW_PADDING, end = 16.dp, top = 9.dp, bottom = 9.dp),
        Arrangement.spacedBy(16.dp), Alignment.CenterVertically,
    ) {
        Icon(painterResource(icon), null, Modifier.size(22.dp), tint = if (bad) colors.error else colors.primary)
        Column(Modifier.weight(1f)) {
            Text(title, fontSize = 16.sp, lineHeight = 21.sp)
            if (detail.isNotEmpty()) Text(detail, fontSize = 13.sp, lineHeight = 18.sp, color = if (bad) colors.error else colors.onSurfaceVariant)
        }
        if (end != null) end()
        else if (onClick != null) Icon(painterResource(R.drawable.ic_chevron), null, Modifier.size(18.dp), tint = colors.onSurfaceVariant)
    }
}

/** The button of a row */
@Composable
fun RowButton(text: String, main: Boolean = false, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Button(onClick, Modifier.height(44.dp), contentPadding = PaddingValues(horizontal = 18.dp),
        colors = if (main) ButtonDefaults.buttonColors() else ButtonDefaults.buttonColors(colors.surfaceContainerHighest, colors.primary)) {
        Text(text, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
    }
}

/** A button as wide as the cards; not [main] is the quieter one. */
@Composable
fun WideButton(text: String, modifier: Modifier = Modifier, main: Boolean = true, enabled: Boolean = true, busy: Boolean = false, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Button(onClick, modifier.fillMaxWidth().padding(horizontal = ROW_MARGIN).heightIn(min = 52.dp), enabled = enabled && !busy, shape = ROW_SHAPE,
        colors = if (main) ButtonDefaults.buttonColors() else ButtonDefaults.buttonColors(colors.surfaceContainerHigh, colors.onSurface)) {
        if (busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
        else Text(text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
    }
}

/** The large round picture above a page's explanation */
@Composable
fun BigIcon(icon: Int) = Box(Modifier.size(88.dp).background(MaterialTheme.colorScheme.surfaceContainerHigh, CircleShape), contentAlignment = Alignment.Center) {
    Icon(painterResource(icon), null, Modifier.size(44.dp), tint = MaterialTheme.colorScheme.primary)
}

/** Words between the cards */
@Composable
fun PageText(text: String, modifier: Modifier = Modifier) = PageText(AnnotatedString(text), modifier)

@Composable
fun PageText(text: AnnotatedString, modifier: Modifier = Modifier) = Text(
    text, modifier.padding(start = TEXT_MARGIN, end = TEXT_MARGIN, bottom = 14.dp), fontSize = 14.sp, lineHeight = 20.sp,
    color = MaterialTheme.colorScheme.onSurfaceVariant,
)

/** A field as wide as the cards, its name inside above the text. */
@Composable
fun PageField(label: String, value: String, placeholder: String, keyboard: KeyboardOptions, modifier: Modifier = Modifier, onValue: (String) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val style = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, color = colors.onSurface)
    BasicTextField(
        // (merged: the name belongs to the field for TalkBack too)
        value, onValue, modifier.semantics(mergeDescendants = true) {}.fillMaxWidth().padding(start = ROW_MARGIN, end = ROW_MARGIN, bottom = 6.dp), textStyle = style,
        keyboardOptions = keyboard, singleLine = true, cursorBrush = SolidColor(colors.primary),
    ) { field ->
        Column(Modifier.clip(ROW_SHAPE).background(colors.surfaceContainerHigh).padding(horizontal = ROW_PADDING, vertical = 10.dp)) {
            Text(label, fontSize = 13.sp, lineHeight = 18.sp, color = colors.onSurfaceVariant)
            Box {
                if (value.isEmpty()) Text(placeholder, style = style, color = colors.outline, maxLines = 1, overflow = TextOverflow.Ellipsis)
                field()
            }
        }
    }
}

/** Who answers for the connection; stands wherever the server's address is entered. */
@Composable
fun SecurityRow() = SettingRow(R.drawable.ic_shield, T.securityTitle, T.securityText)

/** Copies a text; a tick shows for a moment that it did. */
@Composable
fun CopyTile(text: String) {
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    var copied by remember { mutableStateOf(0) }
    LaunchedEffect(copied) {
        if (copied == 0) return@LaunchedEffect
        delay(1500)
        copied = 0
    }
    AnimatedContent(copied > 0, label = "copied", transitionSpec = { crossfade() }) { done ->
        HeaderTile(if (done) R.drawable.ic_check else R.drawable.ic_copy, T.copy) {
            scope.launch { clipboard.setClipEntry(ClipEntry(ClipData.newPlainText("CheckThat", text))) }
            copied++
        }
    }
}

/** Opens the first of [intents] the phone knows. */
fun Context.open(vararg intents: Intent) {
    for (intent in intents) try {
        return startActivity(intent)
    } catch (e: ActivityNotFoundException) {
        Log.w("CheckThat", "nothing opens ${intent.action}", e)
    }
}

fun Context.openPage(address: String) = open(Intent(Intent.ACTION_VIEW, Uri.parse(address)))

const val PROJECT = "https://github.com/Summit-W/CheckThat"
const val GUIDE = "$PROJECT/blob/main/deploy/README.md"
