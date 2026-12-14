package expo.modules.fluxbankcapture

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.app.Notification

class BankNotificationListenerService : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    super.onNotificationPosted(sbn)
    if (sbn.isOngoing) return
    if (!CaptureStore.isPackageAllowed(this, sbn.packageName)) return

    val extras = sbn.notification.extras
    val title = CaptureStore.cap(extras?.getString(Notification.EXTRA_TITLE))
    val text = CaptureStore.cap(
      extras?.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
        ?: extras?.getCharSequence(Notification.EXTRA_TEXT)?.toString()
    )
    if (title.isEmpty() && text.isEmpty()) return

    val queued = CaptureStore.enqueue(
      this,
      QueuedNotification(
        packageName = sbn.packageName,
        title = title,
        text = text,
        postedAt = sbn.postTime,
        key = sbn.key ?: ""
      )
    )
    if (queued) {
      FluxBankCaptureModule.notifyQueueCount(CaptureStore.countEvents(this))
    }
  }
}
