"use client";

import { hasEntitlement, ENTITLEMENTS } from "./entitlements";
import { NotificationService } from "./notifications";

const DEFAULT_SETTINGS = {
  enabled: true,
  frequency: "smart", // "smart" | "weekly" | "important_only" | "off"
  lastNotifiedAt: null,
  processedEvents: []
};

export const PersonalAiNotificationService = {
  /**
   * Retrieves AI notification preferences for the active user.
   */
  getSettings(user) {
    if (!user || user.isGuest) return { ...DEFAULT_SETTINGS, enabled: false };
    const uid = user.rawUid || user.canonicalId || user.uid;
    if (typeof window === "undefined" || !uid) return DEFAULT_SETTINGS;

    try {
      const raw = localStorage.getItem(`expensy_ai_notifs_${uid}`);
      if (raw) return JSON.parse(raw);
    } catch (_) {}

    return DEFAULT_SETTINGS;
  },

  /**
   * Updates AI notification preferences in local cache and Firestore.
   */
  async updateSettings(user, updates = {}) {
    if (!user || user.isGuest) return;
    const uid = user.rawUid || user.canonicalId || user.uid;
    if (!uid) return;

    const current = this.getSettings(user);
    const updated = { ...current, ...updates };

    if (typeof window !== "undefined") {
      localStorage.setItem(`expensy_ai_notifs_${uid}`, JSON.stringify(updated));
    }

    try {
      const { db } = await import("./firebase");
      const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
      if (db && !uid.startsWith("guest_")) {
        const docRef = doc(db, "users", uid, "settings", "aiExpenseNotifications");
        await setDoc(docRef, { ...updated, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
      }
    } catch (_) {}

    return updated;
  },

  /**
   * Evaluates user expenses and dispatches a personalized AI advice notification if a meaningful condition is met.
   */
  async evaluateAndTriggerAdvice(user, expenses = [], budget = 0, triggerContext = "expense_added") {
    if (!user || user.isGuest) return;

    const isEntitled = hasEntitlement(user, ENTITLEMENTS.PERSONAL_AI_NOTIFICATIONS);
    if (!isEntitled) return; // Full Premium exclusive

    const settings = this.getSettings(user);
    if (!settings.enabled || settings.frequency === "off") return;

    const uid = user.rawUid || user.canonicalId || user.uid;
    const now = new Date();
    const currentMonthStr = now.toISOString().slice(0, 7); // "YYYY-MM"

    // Throttle checks based on frequency
    if (settings.lastNotifiedAt) {
      const lastTime = new Date(settings.lastNotifiedAt).getTime();
      const elapsedHours = (now.getTime() - lastTime) / (1000 * 60 * 60);

      if (settings.frequency === "smart" && elapsedHours < 8) return;
      if (settings.frequency === "weekly" && elapsedHours < 120) return; // 5 days
      if (settings.frequency === "important_only" && elapsedHours < 24) return;
    }

    const processed = new Set(settings.processedEvents || []);

    // 1. Analyze Monthly Spending vs Budget
    const userMonthExpenses = (expenses || []).filter(e => e && e.date && String(e.date).startsWith(currentMonthStr));
    const totalMonthSpent = userMonthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    const numBudget = parseFloat(budget) || 0;

    let candidateNotification = null;

    // Condition A: Severe Budget Overrun / Warning
    if (numBudget > 0) {
      const budgetPct = Math.round((totalMonthSpent / numBudget) * 100);
      const remainingDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();

      if (budgetPct >= 90 && !processed.has(`budget_90_${currentMonthStr}`)) {
        candidateNotification = {
          eventId: `budget_90_${currentMonthStr}`,
          title: "AI Budget Alert ⚠️",
          body: `You've utilized ${budgetPct}% of your monthly budget (₹${Math.round(totalMonthSpent).toLocaleString('en-IN')}) with ${remainingDays} days remaining. Pacing non-essential spending is recommended.`,
          type: "ALERT"
        };
      } else if (budgetPct >= 75 && settings.frequency === "smart" && !processed.has(`budget_75_${currentMonthStr}`)) {
        candidateNotification = {
          eventId: `budget_75_${currentMonthStr}`,
          title: "AI Spending Pace 💡",
          body: `Your spending reached 75% of your recorded budget. At your current daily pace, you are on track to stay within limits.`,
          type: "INFO"
        };
      }
    }

    // Condition B: Category Spike Detection
    if (!candidateNotification && userMonthExpenses.length >= 5) {
      const categoryMap = {};
      userMonthExpenses.forEach(e => {
        const cat = e.category || "General";
        categoryMap[cat] = (categoryMap[cat] || 0) + (parseFloat(e.amount) || 0);
      });

      // Find top category
      let topCategory = "";
      let topAmount = 0;
      Object.entries(categoryMap).forEach(([cat, amt]) => {
        if (amt > topAmount && cat !== "General") {
          topAmount = amt;
          topCategory = cat;
        }
      });

      const catEventId = `cat_spike_${topCategory}_${currentMonthStr}`;
      if (topAmount >= 3000 && !processed.has(catEventId) && settings.frequency !== "important_only") {
        candidateNotification = {
          eventId: catEventId,
          title: `AI Insight: ${topCategory} Spending 📊`,
          body: `You've spent ₹${Math.round(topAmount).toLocaleString('en-IN')} on ${topCategory} this month, accounting for ${Math.round((topAmount / (totalMonthSpent || 1)) * 100)}% of your monthly expenditure.`,
          type: "INSIGHT"
        };
      }
    }

    // Deliver Notification
    if (candidateNotification) {
      await NotificationService.sendNotification(
        candidateNotification.title,
        candidateNotification.body,
        { type: candidateNotification.type }
      );

      const updatedProcessed = [...processed, candidateNotification.eventId].slice(-30);
      await this.updateSettings(user, {
        lastNotifiedAt: now.toISOString(),
        processedEvents: updatedProcessed
      });
    }
  }
};
