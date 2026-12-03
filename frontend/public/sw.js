// Expensy Service Worker (v1.2.7)
// Handles background notifications, notification click routing, and PWA integration

const CACHE_NAME = "expensy-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// ── Notification Click Handler ──────────────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const clickActionUrl = event.notification.data?.url || "/dashboard";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // If a window client is already open, focus it
      for (const client of clientList) {
        if ("focus" in client) {
          if (client.url.includes(clickActionUrl) || client.url.includes("localhost") || client.url.includes("expensy")) {
            return client.focus();
          }
        }
      }
      // Otherwise open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(clickActionUrl);
      }
    })
  );
});

// ── Push Event Handler (for Web Push / Server integrations) ────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const title = data.title || "Expensy Daily Alert";
    const options = {
      body: data.body || "",
      icon: data.icon || "/logo.png",
      badge: "/logo.png",
      vibrate: [100, 50, 100],
      data: {
        url: data.url || "/dashboard",
        type: data.type || "INFO"
      },
      tag: data.tag || "expensy_daily_alert"
    };

    event.waitUntil(self.registration.showNotification(title, options));
  } catch (err) {
    console.warn("[SW] Push event parse error:", err);
  }
});
