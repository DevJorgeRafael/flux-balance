package expo.modules.fluxbankcapture

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

internal data class QueuedNotification(
  val packageName: String,
  val title: String,
  val text: String,
  val postedAt: Long,
  val key: String
)

internal object CaptureStore {
  private const val PREFS_NAME = "flux_bank_capture"
  private const val KEY_ALLOWED = "allowed_packages"
  private const val QUEUE_DIR = "notification_events"
  private const val TTL_MS = 10 * 60 * 1000L
  private const val MAX_EVENTS = 50
  private const val MAX_PATTERNS = 50
  private const val MAX_TEXT_LENGTH = 2000
  private const val SHELL_PACKAGE = "com.android.shell"

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun queueDir(context: Context) = File(context.getDir(QUEUE_DIR, Context.MODE_PRIVATE), "events")

  fun setAllowedPackages(context: Context, patterns: List<String>) {
    val array = JSONArray()
    patterns.filter { it.isNotBlank() }.take(MAX_PATTERNS).forEach { array.put(it) }
    prefs(context).edit().putString(KEY_ALLOWED, array.toString()).apply()
  }

  fun isPackageAllowed(context: Context, packageName: String): Boolean {
    if (packageName == context.packageName) return false
    if (BuildConfig.DEBUG && packageName == SHELL_PACKAGE) return true

    val raw = prefs(context).getString(KEY_ALLOWED, "[]") ?: "[]"
    return try {
      val patterns = JSONArray(raw)
      (0 until patterns.length()).any { index ->
        runCatching { Regex(patterns.getString(index)).matches(packageName) }.getOrDefault(false)
      }
    } catch (_: Exception) {
      false
    }
  }

  fun cap(value: String?): String =
    (value ?: "").take(MAX_TEXT_LENGTH)

  fun enqueue(context: Context, event: QueuedNotification) {
    cleanup(context)
    val directory = queueDir(context)
    if (!directory.exists() && !directory.mkdirs()) return

    val json = JSONObject()
      .put("packageName", event.packageName)
      .put("title", event.title)
      .put("text", event.text)
      .put("postedAt", event.postedAt)
      .put("key", event.key)
      .toString()

    File(directory, "${event.postedAt}-${UUID.randomUUID()}.json").writeText(json)
  }

  fun drainEvents(context: Context): List<QueuedNotification> {
    cleanup(context)
    val directory = queueDir(context)
    if (!directory.exists()) return emptyList()

    val result = mutableListOf<QueuedNotification>()
    directory.listFiles()?.sortedBy { it.name }?.forEach { file ->
      try {
        val json = JSONObject(file.readText())
        result.add(
          QueuedNotification(
            packageName = json.getString("packageName"),
            title = json.getString("title"),
            text = json.getString("text"),
            postedAt = json.getLong("postedAt"),
            key = json.getString("key")
          )
        )
      } catch (_: Exception) {
        // Descarta archivos corruptos sin registrar contenido.
      } finally {
        file.delete()
      }
    }
    return result
  }

  private fun cleanup(context: Context) {
    val directory = queueDir(context)
    if (!directory.exists()) return

    val now = System.currentTimeMillis()
    val files = directory.listFiles()?.sortedBy { it.lastModified() } ?: return
    files.forEachIndexed { index, file ->
      val exceedsLimit = files.size > MAX_EVENTS && index < files.size - MAX_EVENTS
      if (file.lastModified() < now - TTL_MS || exceedsLimit) {
        file.delete()
      }
    }
  }
}
