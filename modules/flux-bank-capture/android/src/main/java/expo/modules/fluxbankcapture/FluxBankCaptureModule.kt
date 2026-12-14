package expo.modules.fluxbankcapture

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import androidx.core.os.bundleOf
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class FluxBankCaptureModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext)

  companion object {
    const val CAPTURE_EVENT_NAME = "onBankCaptureQueued"
    private var bridge = WeakReference<FluxBankCaptureModule>(null)

    fun notifyQueueCount(count: Int) {
      val module = bridge.get() ?: return
      val active = runCatching { module.appContext.hasActiveReactInstance }.getOrDefault(false)
      if (!active) return
      module.sendEvent(CAPTURE_EVENT_NAME, bundleOf("count" to count))
    }
  }

  override fun definition() = ModuleDefinition {
    Name("FluxBankCapture")

    Events(CAPTURE_EVENT_NAME)

    OnStartObserving(CAPTURE_EVENT_NAME) {
      bridge = WeakReference(this@FluxBankCaptureModule)
      notifyQueueCount(CaptureStore.countEvents(context))
    }

    OnStopObserving(CAPTURE_EVENT_NAME) {
      bridge.clear()
    }

    OnActivityEntersForeground {
      notifyQueueCount(CaptureStore.countEvents(context))
    }

    Function("isAvailable") { BuildConfig.BANK_CAPTURE_ENABLED }

    Function("isAccessGranted") {
      Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
        ?.split(":")
        ?.any { component ->
          component == ComponentName(context, BankNotificationListenerService::class.java).flattenToString()
        } ?: false
    }

    Function("openAccessSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("setAllowedPackages") { patterns: List<String> ->
      CaptureStore.setAllowedPackages(context, patterns)
    }

    Function("peekEvents") {
      CaptureStore.peekEvents(context).map { event ->
        mapOf(
          "id" to event.id,
          "packageName" to event.packageName,
          "title" to event.title,
          "text" to event.text,
          "postedAt" to event.postedAt,
          "key" to event.key,
          "attempts" to event.attempts
        )
      }
    }

    Function("ackEvents") { ids: List<String> ->
      CaptureStore.ackEvents(context, ids)
    }

    Function("recordFailedAttempts") { ids: List<String> ->
      CaptureStore.recordFailedAttempts(context, ids)
    }
  }
}
