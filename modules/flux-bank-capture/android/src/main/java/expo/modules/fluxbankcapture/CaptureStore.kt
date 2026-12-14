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
  val key: String,
  val id: String = "",
  val attempts: Int = 0
)

internal object CaptureStore {
  private const val PREFS_NAME = "flux_bank_capture"
  private const val KEY_ALLOWED = "allowed_packages"
  private const val QUEUE_DIR = "notification_events"
  private const val TTL_MS = 10 * 60 * 1000L
  private const val MAX_AGE_MS = 24 * 60 * 60 * 1000L
  private const val MAX_ATTEMPTS = 3
  private const val MAX_EVENTS = 50
  private const val MAX_PATTERNS = 50
  private const val MAX_TEXT_LENGTH = 2000
  private const val SHELL_PACKAGE = "com.android.shell"

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun queueDir(context: Context) = File(context.getDir(QUEUE_DIR, Context.MODE_PRIVATE), "events")

  private fun eventFiles(directory: File): List<File> =
    directory.listFiles()?.filter { !it.name.endsWith(".tmp") } ?: emptyList()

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

  fun enqueue(context: Context, event: QueuedNotification): Boolean {
    cleanup(context)
    val directory = queueDir(context)
    if (!directory.exists() && !directory.mkdirs()) return false

    val id = UUID.randomUUID().toString()
    val json = JSONObject()
      .put("id", id)
      .put("packageName", event.packageName)
      .put("title", event.title)
      .put("text", event.text)
      .put("postedAt", event.postedAt)
      .put("key", event.key)
      .put("attempts", 0)
      .toString()

    return try {
      File(directory, "${event.postedAt}-$id.json").writeText(json)
      true
    } catch (_: Exception) {
      false
    }
  }

  fun peekEvents(context: Context): List<QueuedNotification> {
    cleanup(context)
    val directory = queueDir(context)
    if (!directory.exists()) return emptyList()

    val result = mutableListOf<QueuedNotification>()
    eventFiles(directory).sortedBy { it.name }.forEach { file ->
      val event = parseEvent(file)
      if (event == null) file.delete() else result.add(event)
    }
    return result
  }

  fun ackEvents(context: Context, ids: Collection<String>) {
    if (ids.isEmpty()) return
    val directory = queueDir(context)
    if (!directory.exists()) return
    val safeParent = directory.canonicalFile

    eventFiles(directory).forEach { file ->
      val safeFile = file.canonicalFile
      if (safeFile.parentFile != safeParent) return@forEach
      val id = parseEvent(file)?.id ?: file.nameWithoutExtension
      if (id in ids) file.delete()
    }
  }

  fun recordFailedAttempts(context: Context, ids: Collection<String>) {
    if (ids.isEmpty()) return
    val directory = queueDir(context)
    if (!directory.exists()) return
    val safeParent = directory.canonicalFile

    eventFiles(directory).forEach { file ->
      val safeFile = file.canonicalFile
      if (safeFile.parentFile != safeParent) return@forEach
      val event = parseEvent(file) ?: return@forEach
      if (event.id !in ids) return@forEach
      val json = JSONObject()
        .put("id", event.id)
        .put("packageName", event.packageName)
        .put("title", event.title)
        .put("text", event.text)
        .put("postedAt", event.postedAt)
        .put("key", event.key)
        .put("attempts", event.attempts + 1)
        .toString()
      writeAtomically(file, json)
    }
  }

  fun countEvents(context: Context): Int {
    cleanup(context)
    return eventFiles(queueDir(context)).size
  }

  private fun parseEvent(file: File): QueuedNotification? = try {
    val json = JSONObject(file.readText())
    QueuedNotification(
      id = json.optString("id").ifBlank { file.nameWithoutExtension },
      packageName = json.getString("packageName"),
      title = json.getString("title"),
      text = json.getString("text"),
      postedAt = json.getLong("postedAt"),
      key = json.getString("key"),
      attempts = json.optInt("attempts", 0)
    )
  } catch (_: Exception) {
    null
  }

  private fun writeAtomically(file: File, json: String): Boolean {
    val temp = File(file.parentFile, "${file.name}.tmp")
    return try {
      temp.writeText(json)
      if (temp.renameTo(file)) true
      else {
        file.writeText(json)
        temp.delete()
        true
      }
    } catch (_: Exception) {
      temp.delete()
      false
    }
  }

  private fun cleanup(context: Context) {
    val directory = queueDir(context)
    if (!directory.exists()) return

    val now = System.currentTimeMillis()
    val files = eventFiles(directory).sortedBy { it.lastModified() }
    files.forEachIndexed { index, file ->
      val event = parseEvent(file)
      val age = now - (event?.postedAt ?: file.lastModified())
      val exceedsLimit = files.size > MAX_EVENTS && index < files.size - MAX_EVENTS
      val expired = age > MAX_AGE_MS ||
        (event != null && event.attempts >= MAX_ATTEMPTS) ||
        (event != null && event.attempts == 0 && age > TTL_MS)
      if (expired || exceedsLimit) file.delete()
    }
  }
}
