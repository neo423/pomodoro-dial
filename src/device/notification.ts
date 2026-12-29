export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isNotificationGranted(): boolean {
  return isNotificationSupported() && Notification.permission === 'granted';
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) {
    return false;
  }
  try {
    return (await Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

/** Shows a system notification and returns a function that dismisses it. */
export function notify(title: string, body: string): () => void {
  if (!isNotificationGranted()) {
    return () => undefined;
  }

  const options: NotificationOptions = {
    body,
    tag: 'pomodoro-dial',
    icon: `${import.meta.env.BASE_URL}icons/icon-192.png`
  };

  try {
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return () => notification.close();
  } catch {
    // Android only allows notifications that go through the service worker.
    const registration = navigator.serviceWorker?.ready;
    void registration
      ?.then((worker) => worker.showNotification(title, options))
      .catch(() => undefined);
    return () => {
      void registration
        ?.then((worker) => worker.getNotifications({ tag: options.tag }))
        .then((shown) => shown.forEach((notification) => notification.close()))
        .catch(() => undefined);
    };
  }
}
