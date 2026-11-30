package cz.checkthat.data

import java.io.IOException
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

/** A problem talking to the server. status 0 = no connection at all. */
class ApiException(val status: Int, message: String) : IOException(message)

/** The sync API over plain HttpURLConnection, http or https. */
class Api(private val baseUrl: String, private val token: String) {

    fun pull(since: Long): SyncPull =
        CheckThatJson.decodeFromString(request("GET", "/api/v1/sync?since=$since", null))

    fun push(items: List<Item>, countdowns: List<Countdown> = emptyList()): SyncPushResult =
        CheckThatJson.decodeFromString(
            request("POST", "/api/v1/sync", CheckThatJson.encodeToString(
                SyncPush(items.map { it.copy(rev = null) }, countdowns.map { it.copy(rev = null) })))
        )

    /** Once more after a broken connection: a kept-alive one may have died with a server restart. Safe, a push can repeat. */
    private fun request(method: String, path: String, body: String?): String =
        try {
            requestOnce(method, path, body)
        } catch (e: ApiException) {
            if (e.status != 0) throw e
            requestOnce(method, path, body)
        }

    private fun requestOnce(method: String, path: String, body: String?): String {
        val connection = try {
            (URL(baseUrl + path).openConnection() as HttpURLConnection).apply {
                requestMethod = method
                connectTimeout = 10_000
                readTimeout = 30_000
                setRequestProperty("Authorization", "Bearer $token")
                setRequestProperty("Accept", "application/json")
            }
        } catch (e: Exception) {
            throw ApiException(0, e.message ?: "bad address")
        }
        try {
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.outputStream.use { it.write(body.toByteArray()) }
            }
            val status = connection.responseCode
            if (status !in 200..299) {
                val detail = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                val message = Regex("\"detail\"\\s*:\\s*\"([^\"]*)\"").find(detail)?.groupValues?.get(1) ?: ""
                throw ApiException(status, message)
            }
            return connection.inputStream.bufferedReader().use { it.readText() }
        } catch (e: ApiException) {
            throw e
        } catch (e: IOException) {
            throw ApiException(0, e.message ?: "no connection")
        } finally {
            connection.disconnect()
        }
    }
}
