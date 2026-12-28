package cz.checkthat.data

import java.io.IOException
import java.security.cert.CertificateException
import javax.net.ssl.SSLPeerUnverifiedException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL

const val DEFAULT_PORT = 16384

/**
 * What the user typed as the server's address, made into a base URL. A bare host gets http and the
 * server's default port; a full URL keeps its own scheme and port:
 * "server" → "http://server:16384", "192.168.1.5:8080/" → "http://192.168.1.5:8080",
 * "https://tasks.example.com/checkthat" → "https://tasks.example.com/checkthat". Null if it can't be one.
 */
fun normalizeServer(input: String): String? {
    var text = input.trim().trimEnd('/')
    if (text.isEmpty()) return null
    val bare = !text.contains("://")
    if (bare) text = "http://$text"
    val uri = try { URI(text) } catch (_: Exception) { return null }
    if (uri.scheme !in setOf("http", "https") || uri.host.isNullOrEmpty()) return null
    val port = when {
        uri.port != -1 -> ":${uri.port}"
        bare -> ":$DEFAULT_PORT"
        else -> ""
    }
    val path = uri.rawPath.orEmpty().trimEnd('/')
    return "${uri.scheme}://${uri.host}$port$path"
}

/** A problem talking to the server. status 0 = no connection at all; [code] the server's reason, such as "not_ical". */
class ApiException(val status: Int, message: String, val code: String? = null) : IOException(message)

/** [ApiException.code] of an https address whose certificate the phone doesn't trust */
const val NOT_TRUSTED = "certificate"

class NotCheckThat : IOException("not a CheckThat server")

/** The server's version and the live copies of its data (the paths stay on the server). */
@kotlinx.serialization.Serializable
data class Health(val status: String, val version: String, val mirrors: List<Mirror> = emptyList()) {
    @kotlinx.serialization.Serializable
    data class Mirror(val ok: Boolean, @kotlinx.serialization.SerialName("last_copy") val lastCopy: String? = null)
}

/** The sync API over plain HttpURLConnection, http or https. */
class Api(private val baseUrl: String, private val token: String) {

    /**
     * What runs at the address, without a token. Anything but a CheckThat server (a router's page, another
     * program) throws [NotCheckThat].
     */
    fun health(): Health {
        val answer = try {
            request("GET", "/api/v1/health", null)
        } catch (e: ApiException) {
            // No connection, a redirect, a proxy whose server is down: that says nothing about what runs there
            if (e.status !in 400..499) throw e
            throw NotCheckThat()
        }
        return try {
            CheckThatJson.decodeFromString<Health>(answer)
        } catch (_: IllegalArgumentException) {
            throw NotCheckThat()
        }
    }

    fun pull(since: Long): SyncPull =
        CheckThatJson.decodeFromString(request("GET", "/api/v1/sync?since=$since", null))

    fun push(items: List<Item>, countdowns: List<Countdown> = emptyList()): SyncPushResult =
        CheckThatJson.decodeFromString(
            request("POST", "/api/v1/sync", CheckThatJson.encodeToString(
                SyncPush(items.map { it.copy(rev = null) }, countdowns.map { it.copy(rev = null) })))
        )

    // ── background calendars ──

    fun calendarEvents(id: String): BgEvents =
        CheckThatJson.decodeFromString(request("GET", "/api/v1/calendars/${enc(id)}/events", null))

    /** A subscription; the server downloads it at once and refuses a bad address (422 with a code). */
    fun addCalendar(name: String?, color: ColorPick?, url: String): BgCalendar =
        CheckThatJson.decodeFromString(request("POST", "/api/v1/calendars",
            CheckThatJson.encodeToString(CalendarFields(name, color?.hex, color?.palette, url = url))))

    /** An uploaded .ics file. */
    fun addCalendarFile(name: String?, color: ColorPick?, filename: String, ics: ByteArray): BgCalendar {
        val query = listOfNotNull(name?.let { "name=${enc(it)}" }, color?.let { "color=${enc(it.hex)}" },
            color?.palette?.let { "palette=$it" }, "filename=${enc(filename)}")
        return CheckThatJson.decodeFromString(request("POST", "/api/v1/calendars?" + query.joinToString("&"), ics, "text/calendar"))
    }

    /** POST, the same as PATCH on the server: HttpURLConnection can't send PATCH everywhere. */
    fun updateCalendar(id: String, fields: CalendarFields): BgCalendar =
        CheckThatJson.decodeFromString(request("POST", "/api/v1/calendars/${enc(id)}", CheckThatJson.encodeToString(fields)))

    fun uploadCalendarFile(id: String, ics: ByteArray): BgCalendar =
        CheckThatJson.decodeFromString(request("PUT", "/api/v1/calendars/${enc(id)}/file", ics, "text/calendar"))

    fun refreshCalendar(id: String): BgCalendar =
        CheckThatJson.decodeFromString(request("POST", "/api/v1/calendars/${enc(id)}/refresh", null))

    /** Puts the calendars in this order; returns all of them. */
    fun orderCalendars(ids: List<String>): List<BgCalendar> =
        CheckThatJson.decodeFromString<CalendarList>(request("PUT", "/api/v1/calendars/order", CheckThatJson.encodeToString(CalendarOrder(ids)))).calendars

    fun deleteCalendar(id: String): BgCalendar =
        CheckThatJson.decodeFromString(request("DELETE", "/api/v1/calendars/${enc(id)}", null))

    private fun enc(text: String) = java.net.URLEncoder.encode(text, "UTF-8").replace("+", "%20")

    private fun request(method: String, path: String, body: String?): String =
        request(method, path, body?.toByteArray(), "application/json")

    /** Once more after a broken connection: a kept-alive one may have died with a server restart. Safe, a push can repeat. */
    private fun request(method: String, path: String, body: ByteArray?, contentType: String): String =
        try {
            requestOnce(method, path, body, contentType)
        } catch (e: ApiException) {
            if (e.status != 0 || method == "POST" && body != null && path.startsWith("/api/v1/calendars")) throw e
            requestOnce(method, path, body, contentType)
        }

    private fun requestOnce(method: String, path: String, body: ByteArray?, contentType: String): String {
        val connection = try {
            (URL(baseUrl + path).openConnection() as HttpURLConnection).apply {
                requestMethod = method
                connectTimeout = 10_000
                readTimeout = 30_000
                if (token.isNotEmpty()) setRequestProperty("Authorization", "Bearer $token")
                setRequestProperty("Accept", "application/json")
            }
        } catch (e: Exception) {
            throw ApiException(0, e.message ?: "bad address")
        }
        try {
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", contentType)
                connection.outputStream.use { it.write(body) }
            }
            val status = connection.responseCode
            if (status !in 200..299) {
                val detail = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                val message = Regex("\"detail\"\\s*:\\s*\"([^\"]*)\"").find(detail)?.groupValues?.get(1) ?: ""
                val code = Regex("\"code\"\\s*:\\s*\"([^\"]*)\"").find(detail)?.groupValues?.get(1)
                throw ApiException(status, message, code)
            }
            return connection.inputStream.bufferedReader().use { it.readText() }
        } catch (e: ApiException) {
            throw e
        } catch (e: IOException) {
            val certificate = generateSequence<Throwable>(e) { it.cause }.any { it is CertificateException || it is SSLPeerUnverifiedException }
            throw ApiException(0, e.message ?: "no connection", if (certificate) NOT_TRUSTED else null)
        } finally {
            connection.disconnect()
        }
    }
}

@kotlinx.serialization.Serializable
private data class CalendarOrder(val ids: List<String>)

@kotlinx.serialization.Serializable
private data class CalendarList(val calendars: List<BgCalendar>)

/** A calendar's colour as chosen: a fixed one, or one made from the wallpaper with its place in the [palette]. */
data class ColorPick(val hex: String, val palette: Int? = null)

/** What can change on a background calendar; null fields stay as they are. */
@kotlinx.serialization.Serializable
data class CalendarFields(
    val name: String? = null,
    /** Alone a fixed colour; with [palette] one made from the wallpaper */
    val color: String? = null,
    val palette: Int? = null,
    val hidden: Boolean? = null,
    val url: String? = null,
)
