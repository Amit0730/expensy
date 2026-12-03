"use client";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { 
  generateWeeklyBudgetNotification,
  generateMorning5AMBudgetNotification,
  generateNight930PMReviewNotification
} from "./smartNotifications";
import { getCurrentMonthExpenses } from "./financialEngine";

export const NotificationService = {
  async sendNotification(title, body, options = {}) {
    if (typeof window === "undefined") return;
    const notificationData = {
      id: "notif_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: title || "Expensy Alert",
      body: body || "",
      largeBody: options.largeBody || body || "",
      type: options.type || "INFO",
      timestamp: new Date().toISOString(),
      read: false,
    };

    try {
      const history = JSON.parse(localStorage.getItem("expensy_notifications_history") || "[]");
      const updated = [notificationData, ...history.filter(n => n.id !== notificationData.id).slice(0, 49)];
      localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (e) {}

    try {
      if (Capacitor.getPlatform() !== "web") {
        await LocalNotifications.schedule({
          notifications: [
            {
              title: notificationData.title,
              body: notificationData.body,
              largeBody: notificationData.largeBody || notificationData.body,
              summaryText: options.summaryText || "Expensy",
              id: Math.floor(Math.random() * 100000),
              channelId: "expensy_daily_alerts",
              schedule: { at: new Date(Date.now() + 500) },
              extra: { type: notificationData.type },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#4F46E5"
            }
          ]
        });
      } else if ("Notification" in window && Notification.permission === "granted") {
        new Notification(notificationData.title, {
          body: notificationData.body,
          icon: "/logo.png"
        });
      }
    } catch (e) {
      console.warn("Failed to deliver notification:", e);
    }

    return notificationData;
  },

  async getNotifications() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem("expensy_notifications_history");
      if (data) return JSON.parse(data);
      const isCleared = localStorage.getItem("expensy_notifications_cleared") === "true";
      if (isCleared) return [];
      return [];
    } catch (e) {
      return [];
    }
  },

  async markAsRead() {
    if (typeof window === "undefined") return;
    try {
      const existing = await this.getNotifications();
      const updated = existing.map(n => ({ ...n, read: true }));
      localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (e) {}
  },

  async clearNotifications() {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("expensy_notifications_history", JSON.stringify([]));
      localStorage.setItem("expensy_notifications_cleared", "true");
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (e) {}
  },

  async checkPermissions() {
    try {
      const { PushNotificationService } = await import("./push-notifications");
      return await PushNotificationService.checkPermissions();
    } catch (e) {
      return "default";
    }
  },

  async requestPermissions() {
    try {
      const { PushNotificationService } = await import("./push-notifications");
      return await PushNotificationService.requestPermissions();
    } catch (e) {
      console.warn("Notification permission request failed:", e);
      return false;
    }
  },

  // ── 🌅 5:00 AM Morning AI Daily Budget Plan ────────────────────────────────
  async checkAndAutoTriggerDaily5AMBudget({ expenses = [], budget = 0, isPremium = false, user = null }) {
    if (typeof window === "undefined") return;
    try {
      const { PushNotificationService, isMorning5AMEnabled } = await import("./push-notifications");
      
      if (!isMorning5AMEnabled()) {
        return;
      }

      // 1. Ensure OS background 5:00 AM alarm is scheduled on device
      await PushNotificationService.scheduleMorning5AMBudgetNotification({ expenses, budget, isPremium, user });

      // 2. Hydrate in-app notification inbox history if past 5:00 AM today
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const lastTriggered = localStorage.getItem("expensy_last_daily_5am_notif");

      if (now.getHours() >= 5 && lastTriggered !== todayStr) {
        localStorage.setItem("expensy_last_daily_5am_notif", todayStr);

        const morningData = generateMorning5AMBudgetNotification({ expenses, budget, isPremium, user });

        const notificationData = {
          id: "notif_5am_" + todayStr,
          title: morningData.title,
          body: morningData.largeBody || morningData.body,
          shortBody: morningData.body,
          type: "DAILY_5AM_BUDGET",
          timestamp: morningData.timestamp,
          read: false,
        };

        const history = JSON.parse(localStorage.getItem("expensy_notifications_history") || "[]");
        const updated = [notificationData, ...history.filter(n => n.id !== notificationData.id).slice(0, 49)];
        localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
        window.dispatchEvent(new Event("notifications-updated"));
      }
    } catch (e) {
      console.warn("Auto 5AM daily budget check error:", e);
    }
  },

  // ── 🌙 9:30 PM Night Daily Review & Rating ─────────────────────────────────
  async checkAndAutoTriggerDaily930PMReview({ expenses = [], budget = 0, isPremium = false, user = null }) {
    if (typeof window === "undefined") return;
    try {
      const { PushNotificationService, isNight930PMEnabled } = await import("./push-notifications");

      if (!isNight930PMEnabled()) {
        return;
      }

      // 1. Ensure OS background 9:30 PM alarm is scheduled on device
      await PushNotificationService.scheduleNight930PMReviewNotification({ expenses, budget, isPremium, user });

      // 2. Hydrate in-app notification inbox history if past 9:30 PM (21:30) today
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const lastTriggered = localStorage.getItem("expensy_last_daily_930pm_notif");

      const isPast930PM = (now.getHours() > 21) || (now.getHours() === 21 && now.getMinutes() >= 30);

      if (isPast930PM && lastTriggered !== todayStr) {
        localStorage.setItem("expensy_last_daily_930pm_notif", todayStr);

        const nightData = generateNight930PMReviewNotification({ expenses, budget, isPremium, user });

        const notificationData = {
          id: "notif_930pm_" + todayStr,
          title: nightData.title,
          body: nightData.largeBody || nightData.body,
          shortBody: nightData.body,
          type: "DAILY_930PM_REVIEW",
          timestamp: nightData.timestamp,
          read: false,
        };

        const history = JSON.parse(localStorage.getItem("expensy_notifications_history") || "[]");
        const updated = [notificationData, ...history.filter(n => n.id !== notificationData.id).slice(0, 49)];
        localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
        window.dispatchEvent(new Event("notifications-updated"));
      }
    } catch (e) {
      console.warn("Auto 9:30PM night review check error:", e);
    }
  },

  // ── 📊 Weekly Wrap ────────────────────────────────────────────────────────
  async triggerWeeklyNotification({ expenses = [], budget = 50000, isPremium = false }) {
    const notificationData = generateWeeklyBudgetNotification(expenses, budget, isPremium);

    if (typeof window !== "undefined") {
      try {
        const history = JSON.parse(localStorage.getItem("expensy_notifications_history") || "[]");
        const inboxItem = {
          ...notificationData,
          body: notificationData.largeBody || notificationData.body,
          shortBody: notificationData.body
        };
        const updated = [inboxItem, ...history.filter(n => n.id !== notificationData.id).slice(0, 49)];
        localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
        window.dispatchEvent(new Event("notifications-updated"));
      } catch (e) {}
    }

    try {
      if (Capacitor.getPlatform() !== "web") {
        await LocalNotifications.schedule({
          notifications: [
            {
              title: notificationData.title,
              body: notificationData.body,
              largeBody: notificationData.largeBody || notificationData.body,
              summaryText: "Weekly Financial Wrap",
              id: Math.floor(Math.random() * 100000),
              channelId: "expensy_daily_alerts",
              schedule: { at: new Date(Date.now() + 500) },
              extra: { type: "WEEKLY_REPORT" },
              smallIcon: "ic_stat_notification",
              largeIcon: "ic_launcher",
              iconColor: "#4F46E5"
            }
          ]
        });
      } else if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "granted") {
          new Notification(notificationData.title, {
            body: notificationData.body,
            icon: isPremium ? "/logo-premium.png" : "/logo.png"
          });
        }
      }
    } catch (e) {
      console.warn("Failed to deliver device notification:", e);
    }

    return notificationData;
  },

  async checkAndAutoTriggerWeeklyWrap({ expenses = [], budget = 50000, isPremium = false }) {
    if (typeof window === "undefined") return;
    try {
      const now = new Date();
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      const pastDays = (now - startOfYear) / 86400000;
      const weekNum = Math.ceil((pastDays + startOfYear.getDay() + 1) / 7);
      const currentWeekKey = `${now.getFullYear()}-W${weekNum}`;

      const lastTriggered = localStorage.getItem("expensy_last_weekly_wrap");
      if (lastTriggered !== currentWeekKey) {
        localStorage.setItem("expensy_last_weekly_wrap", currentWeekKey);
        await this.triggerWeeklyNotification({ expenses, budget, isPremium });
      }
    } catch (e) {
      console.warn("Auto weekly wrap check error:", e);
    }
  },

  async checkAndAutoTriggerAppUpdateNotification() {
    if (typeof window === "undefined") return;
    try {
      const UPDATE_ID = "update_v1_2_1";
      const lastUpdateSeen = localStorage.getItem("expensy_last_app_update_notif");
      if (lastUpdateSeen !== UPDATE_ID) {
        localStorage.setItem("expensy_last_app_update_notif", UPDATE_ID);
        await this.sendNotification(
          "🎉 New Expensy Update Released!",
          "Expensy has been upgraded with faster AI response, Split Group Dodge mode, 5:00 AM daily budget plan, 9:30 PM night financial reviews, and performance enhancements.",
          { type: "UPDATE" }
        );
      }
    } catch (e) {
      console.warn("App update notification check error:", e);
    }
  },

  async checkBudget(addedAmount = 0, budget = 0, threshold = 95) {
    if (typeof window === "undefined") return;
    const numericBudget = Number(budget) || 0;
    if (numericBudget <= 0) return;

    try {
      const { StorageService } = await import("./storage");
      const allExpenses = await StorageService.getExpenses();
      const monthExpenses = getCurrentMonthExpenses(allExpenses);
      const totalSpent = monthExpenses.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0) || (Number(addedAmount) || 0);
      const pctUsed = Math.round((totalSpent / numericBudget) * 100);

      if (pctUsed >= 100) {
        await this.sendNotification(
          "Monthly Budget Exceeded 🛑",
          `You have spent ₹${Math.round(totalSpent).toLocaleString("en-IN")} (${pctUsed}% of your ₹${Math.round(numericBudget).toLocaleString("en-IN")} budget).`,
          { type: "BUDGET_EXCEEDED" }
        );
      } else if (pctUsed >= (Number(threshold) || 95)) {
        await this.sendNotification(
          "Budget Threshold Alert ⚠️",
          `You've used ${pctUsed}% of your monthly budget (₹${Math.round(totalSpent).toLocaleString("en-IN")} / ₹${Math.round(numericBudget).toLocaleString("en-IN")}).`,
          { type: "BUDGET_WARNING" }
        );
      }
    } catch (e) {
      console.warn("Budget alert check error:", e);
    }
  }
};
