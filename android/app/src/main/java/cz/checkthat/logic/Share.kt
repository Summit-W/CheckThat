package cz.checkthat.logic

import java.time.LocalDateTime

/** Longest title taken from shared text; a longer one is cut at a word boundary. */
const val SHARED_TITLE_MAX = 100

/** Longest notes from shared text: what the server takes (characters; a Kotlin length is never fewer). */
const val SHARED_NOTES_MAX = 10_000

/** Title and notes of text shared from another app (Share → CheckThat). */
data class Shared(val title: String, val notes: String)

/**
 * With a subject (an e-mail), it is the title and the whole text the notes; otherwise the
 * first non-empty line is the title and the rest the notes. A title too long is shortened,
 * and the whole line it came from stays at the top of the notes; very long notes are cut. Null when nothing was shared.
 */
fun splitShared(subject: String?, text: String?, max: Int = SHARED_TITLE_MAX): Shared? {
    val body = text.orEmpty().replace("\r\n", "\n").trim()
    val head = subject.orEmpty().replace(Regex("\\s+"), " ").trim()
    val line: String
    var notes: String
    if (head.isNotEmpty()) {
        line = head
        notes = body
    } else {
        if (body.isEmpty()) return null
        line = body.substringBefore('\n').trim()
        notes = body.substringAfter('\n', "").trim()
    }
    val title = shorten(line, max)
    if (title != line) notes = if (notes.isEmpty()) line else "$line\n\n$notes"
    if (notes.length > SHARED_NOTES_MAX) notes = notes.take(SHARED_NOTES_MAX - 1).trimEnd().trimEnd { it.isHighSurrogate() } + "…"
    return Shared(title, notes)
}

/** The new item form filled in from shared text; the date and time are looked for in the title. */
fun draftForShared(shared: Shared, now: LocalDateTime): Draft = Draft().withText(shared.title, now).copy(notes = shared.notes)

private fun shorten(line: String, max: Int): String {
    if (line.length <= max) return line
    val space = line.lastIndexOf(' ', max - 1)
    val cut = if (space > max / 2) line.substring(0, space) else line.substring(0, max - 1)
    return cut.trimEnd() + "…"
}
