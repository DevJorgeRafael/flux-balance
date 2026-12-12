package expo.modules.fluxbankcapture

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import android.service.notification.NotificationListenerService
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FluxBankCaptureModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("FluxBankCapture")

    Function("isAvailable") { true }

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

    Function("drainEvents") {
      CaptureStore.drainEvents(context).map { event ->
        mapOf(
          "packageName" to event.packageName,
          "title" to event.title,
          "text" to event.text,
          "postedAt" to event.postedAt,
          "key" to event.key
        )
      }
    }
  }
}
