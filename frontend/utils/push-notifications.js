"use client";

import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { 
  generateMorning5AMBudgetNotification, 
  generateNight930PMReviewNotification, 
  generateWeeklyBudgetNotification 
} from "./smartNotifications.js";

// ── Master Schedule Constants ────────────────────────────────────────────────
export const NOTIF_IDS = {
  MORNING_5AM: 5001,
  NIGHT_930PM: 9030,
  WEEKLY_WRAP: 9002,
  DEV_TEST: 9999,
};

export const CHANNEL_ID = "expensy_daily_alerts";

/**
 * Calculates the next occurrence of a specific hour:minute in user's LOCAL timezone.
 * Handles both "later today" and "tomorrow" cases accurately.
 */
export function calculateNextLocalTime(targetHour, targetMinute) {
  const now = new Date();
  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    targetHour,
    targetMinute,
    0,
    0
  );
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

/**
 * Platform Detection Helper
 */
export function getAppPlatform() {
  if (typeof window === "undefined") return "SERVER";
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform().toUpperCase(); // "ANDROID" or "IOS"
  }
  if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) {
    return "PWA";
  }
  return "WEB";
}

/**
 * Checks if Master Notifications are enabled in user settings
 */
export function areNotificationsEnabled() {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem("expensy_notifications_enabled");
    return val !== "false";
  } catch (_) {
    return true;
  }
}

/**
 * Checks if Morning 5:00 AM plan is enabled in user settings
 */
export function isMorning5AMEnabled() {
  if (!areNotificationsEnabled()) return false;
  try {
    const val = localStorage.getItem("expensy_daily_5am_plan_enabled");
    return val !== "false";
  } catch (_) {
    return true;
  }
}

/**
 * Checks if Night 9:30 PM review is enabled in user settings
 */
export function isNight930PMEnabled() {
  if (!areNotificationsEnabled()) return false;
  try {
    const val = localStorage.getItem("expensy_daily_930pm_review_enabled");
    return val !== "false";
  } catch (_) {
    return true;
  }
}

export const PushNotificationService = {
  _isInitialized: false,

  /**
   * Initializes notification channels and registers service worker
   */
  async initialize() {
    if (typeof window === "undefined") return;
    if (this._isInitialized) return;

    try {
      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");

        // Create High-Priority Notification Channel for Android 8.0+
        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: "Daily Financial Alerts",
          description: "Morning 5:00 AM budget plans, 9:30 PM night reviews & expense alerts",
          importance: 5, // High / Urgent
          visibility: 1, // Public on lockscreen
          sound: "res_ringtone.wav",
          vibration: true,
          lights: true,
          lightColor: "#8b5cf6"
        });

        // Register for push notifications if already granted
        try {
          const status = await PushNotifications.checkPermissions();
          if (status.receive === "granted") {
            await PushNotifications.register();
          }
        } catch (_) {}
      } else {
        // Register Service Worker for Web / PWA
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.register("/sw.js").catch((err) => {
            console.warn("[SW] Registration notice:", err);
          });
        }
      }

      this._isInitialized = true;
    } catch (e) {
      console.warn("Push notification initialization notice:", e);
    }
  },

  /**
   * Checks current permission state without prompting
   * Returns: 'granted' | 'denied' | 'default' | 'unsupported'
   */
  async checkPermissions() {
    if (typeof window === "undefined") return "default";

    try {
      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        const status = await LocalNotifications.checkPermissions();
        if (status.display === "granted") return "granted";
        if (status.display === "denied") return "denied";
        return "default";
      }

      if ("Notification" in window) {
        return Notification.permission; // "granted", "denied", or "default"
      }

      return "unsupported";
    } catch (e) {
      console.warn("Permission check notice:", e);
      return "default";
    }
  },

  /**
   * Explicitly requests notification permission from the user
   */
  async requestPermissions() {
    if (typeof window === "undefined") return false;
    await this.initialize();

    try {
      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        const status = await LocalNotifications.requestPermissions();
        if (status.display === "granted") {
          try {
            const pushStatus = await PushNotifications.requestPermissions();
            if (pushStatus.receive === "granted") {
              await PushNotifications.register();
            }
          } catch (_) {}
          return true;
        }
        return false;
      }

      if ("Notification" in window) {
        const result = await Notification.requestPermission();
        return result === "granted";
      }

      return false;
    } catch (e) {
      console.warn("Explicit permission request notice:", e);
      return false;
    }
  },

  async register() {
    return this.initialize();
  },

  // ── 🌅 5:00 AM Morning Daily Budget & AI Spending Plan Notification ─────────
  async scheduleMorning5AMBudgetNotification({ expenses = [], budget = 0, isPremium = false, user = null, force = false } = {}) {
    try {
      await this.initialize();

      // Check user setting
      if (!isMorning5AMEnabled() && !force) {
        await this.cancelSchedule(NOTIF_IDS.MORNING_5AM);
        localStorage.removeItem("expensy_scheduled_5am");
        return;
      }

      const morningData = generateMorning5AMBudgetNotification({ expenses, budget, isPremium, user });
      const nextTime = calculateNextLocalTime(5, 0);

      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");

        // Cancel previous 5AM notification to prevent duplicates
        try {
          await LocalNotifications.cancel({ notifications: [{ id: NOTIF_IDS.MORNING_5AM }] });
        } catch (_) {}

        await LocalNotifications.schedule({
          notifications: [
            {
              id: NOTIF_IDS.MORNING_5AM,
              title: morningData.title,
              body: morningData.body,
              largeBody: morningData.largeBody || morningData.body,
              summaryText: "Daily Spend Limit",
              channelId: CHANNEL_ID,
              schedule: {
                on: { hour: 5, minute: 0 },
                repeats: true,
                allowWhileIdle: true
              },
              extra: { type: "MORNING_5AM_BUDGET" },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#4F46E5"
            }
          ]
        });
      }

      // Record local schedule record for diagnostics & in-app delivery
      try {
        localStorage.setItem("expensy_scheduled_5am", JSON.stringify({
          id: NOTIF_IDS.MORNING_5AM,
          registeredAt: new Date().toISOString(),
          nextTrigger: nextTime.toISOString(),
          title: morningData.title
        }));
      } catch (_) {}
    } catch (e) {
      console.warn("Morning 5AM notification schedule notice:", e);
    }
  },

  async scheduleDailyBudgetDigest(args = {}) {
    return this.scheduleMorning5AMBudgetNotification(args);
  },

  // ── 🌙 9:30 PM Night Review & Daily Financial Rating Notification ──────────
  async scheduleNight930PMReviewNotification({ expenses = [], budget = 0, isPremium = false, user = null, force = false } = {}) {
    try {
      await this.initialize();

      // Check user setting
      if (!isNight930PMEnabled() && !force) {
        await this.cancelSchedule(NOTIF_IDS.NIGHT_930PM);
        localStorage.removeItem("expensy_scheduled_930pm");
        return;
      }

      const nightData = generateNight930PMReviewNotification({ expenses, budget, isPremium, user });
      const nextTime = calculateNextLocalTime(21, 30);

      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");

        // Cancel previous 9:30 PM notification to prevent duplicates
        try {
          await LocalNotifications.cancel({ notifications: [{ id: NOTIF_IDS.NIGHT_930PM }] });
        } catch (_) {}

        await LocalNotifications.schedule({
          notifications: [
            {
              id: NOTIF_IDS.NIGHT_930PM,
              title: nightData.title,
              body: nightData.body,
              largeBody: nightData.largeBody || nightData.body,
              summaryText: "Night Financial Review",
              channelId: CHANNEL_ID,
              schedule: {
                on: { hour: 21, minute: 30 },
                repeats: true,
                allowWhileIdle: true
              },
              extra: { type: "NIGHT_930PM_REVIEW" },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#4F46E5"
            }
          ]
        });
      }

      // Record local schedule record for diagnostics & in-app delivery
      try {
        localStorage.setItem("expensy_scheduled_930pm", JSON.stringify({
          id: NOTIF_IDS.NIGHT_930PM,
          registeredAt: new Date().toISOString(),
          nextTrigger: nextTime.toISOString(),
          title: nightData.title
        }));
      } catch (_) {}
    } catch (e) {
      console.warn("Night 9:30 PM notification schedule notice:", e);
    }
  },

  // ── 🧪 Development-Only Short Interval Test Trigger (10 Seconds) ───────────
  async scheduleTestNotification({ delaySeconds = 10, title = "🧪 Expensy Test Alert", body = "Notification pipeline verified! Arrived on schedule." } = {}) {
    try {
      await this.initialize();
      const triggerTime = new Date(Date.now() + Math.max(1, delaySeconds) * 1000);

      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");

        // Cancel any previous test notification
        try {
          await LocalNotifications.cancel({ notifications: [{ id: NOTIF_IDS.DEV_TEST }] });
        } catch (_) {}

        await LocalNotifications.schedule({
          notifications: [
            {
              id: NOTIF_IDS.DEV_TEST,
              title,
              body,
              summaryText: "Expensy Test",
              channelId: CHANNEL_ID,
              schedule: {
                at: triggerTime,
                allowWhileIdle: true
              },
              extra: { type: "DEV_TEST" },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#10B981"
            }
          ]
        });
      } else {
        // Web / Service Worker Delivery
        if ("Notification" in window && Notification.permission === "granted") {
          setTimeout(() => {
            if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
              navigator.serviceWorker.controller.postMessage({
                type: "SHOW_TEST_NOTIF",
                title,
                body
              });
            } else {
              new Notification(title, {
                body,
                icon: "/logo.png"
              });
            }
          }, delaySeconds * 1000);
        }
      }

      return {
        id: NOTIF_IDS.DEV_TEST,
        triggerTime,
        delaySeconds
      };
    } catch (e) {
      console.warn("Test notification schedule notice:", e);
      throw e;
    }
  },

  // ── 📊 Sunday 9:00 AM Weekly Financial Wrap ────────────────────────────────
  async scheduleSundayMorningWeeklyWrap({ expenses = [], budget = 0, isPremium = false }) {
    try {
      await this.initialize();
      if (!areNotificationsEnabled()) return;

      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        const report = generateWeeklyBudgetNotification(expenses, budget, isPremium);
        const wrapBody = report.body || "Check your weekly spending digest in Expensy!";
        const wrapLargeBody = report.largeBody || report.body;

        try {
          await LocalNotifications.cancel({ notifications: [{ id: NOTIF_IDS.WEEKLY_WRAP }] });
        } catch (_) {}

        await LocalNotifications.schedule({
          notifications: [
            {
              id: NOTIF_IDS.WEEKLY_WRAP,
              title: report.title || "📊 Sunday Weekly Financial Wrap",
              body: wrapBody,
              largeBody: wrapLargeBody,
              summaryText: "Weekly Financial Wrap",
              channelId: CHANNEL_ID,
              schedule: {
                on: { weekday: 1, hour: 9, minute: 0 }, // Sunday 9:00 AM
                repeats: true,
                allowWhileIdle: true
              },
              extra: { type: "SUNDAY_WEEKLY_WRAP" },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#4F46E5"
            }
          ]
        });
      }
    } catch (e) {
      console.warn("Sunday weekly wrap notification notice:", e);
    }
  },

  /**
   * Cancel specific scheduled notification by ID
   */
  async cancelSchedule(id) {
    try {
      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        await LocalNotifications.cancel({ notifications: [{ id }] });
      }
      if (id === NOTIF_IDS.MORNING_5AM) localStorage.removeItem("expensy_scheduled_5am");
      if (id === NOTIF_IDS.NIGHT_930PM) localStorage.removeItem("expensy_scheduled_930pm");
    } catch (e) {
      console.warn(`Cancel schedule notice for ID ${id}:`, e);
    }
  },

  /**
   * Cancel all scheduled notifications (used when user disables notifications in settings)
   */
  async cancelAllSchedules() {
    try {
      if (Capacitor.isNativePlatform()) {
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        await LocalNotifications.cancel({
          notifications: [
            { id: NOTIF_IDS.MORNING_5AM },
            { id: NOTIF_IDS.NIGHT_930PM },
            { id: NOTIF_IDS.WEEKLY_WRAP },
            { id: NOTIF_IDS.DEV_TEST }
          ]
        });
      }
      localStorage.removeItem("expensy_scheduled_5am");
      localStorage.removeItem("expensy_scheduled_930pm");
    } catch (e) {
      console.warn("Cancel all schedules notice:", e);
    }
  },

  /**
   * Diagnostics reporter for UI / Developer verification
   */
  async getDiagnostics() {
    const permission = await this.checkPermissions();
    const platform = getAppPlatform();
    const isMasterOn = areNotificationsEnabled();
    const is5amOn = isMorning5AMEnabled();
    const is930pmOn = isNight930PMEnabled();

    const next5amDate = calculateNextLocalTime(5, 0);
    const next930pmDate = calculateNextLocalTime(21, 30);

    let morningStatus = !isMasterOn ? "MASTER_OFF" : !is5amOn ? "DISABLED" : "REGISTERED";
    let eveningStatus = !isMasterOn ? "MASTER_OFF" : !is930pmOn ? "DISABLED" : "REGISTERED";

    let mechanism = "Web Notification API & In-App Delivery";
    if (platform === "ANDROID" || platform === "IOS") {
      mechanism = "@capacitor/local-notifications (Android AlarmManager Exact Alarm)";
    } else if (platform === "PWA") {
      mechanism = "PWA Service Worker & Web Notification API";
    }

    return {
      permission: permission.toUpperCase(),
      platform,
      isMasterOn,
      morningStatus,
      eveningStatus,
      next5am: next5amDate.toISOString(),
      next5amFormatted: next5amDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      next930pm: next930pmDate.toISOString(),
      next930pmFormatted: next930pmDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      mechanism
    };
  }
};
