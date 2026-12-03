"use client";

import { db } from "./firebase.js";
import { doc, getDoc, setDoc, onSnapshot, increment, serverTimestamp } from "firebase/firestore";
import { getUserMembershipTier, isDeveloperAccount } from "./entitlements.js";
import {
  getCurrentCalendarMonth,
  getCleanUsageUid,
  getLocalUsageRecord,
  setLocalUsageRecord,
  recordLocalAiUsage
} from "./aiUsageStorage.js";

export { getCurrentCalendarMonth, getLocalUsageRecord, setLocalUsageRecord };

// ── 1. Configurable AI Quotas (Calendar Month Limits) ──────────────────────────
export const TIER_AI_QUOTAS = {
  free: {
    receiptScansPerMonth: 3,       // Free / Normal User: 3 AI Bill Scans / month
    voiceAiEntriesPerMonth: 2,     // Free / Normal User: 2 Voice & AI Expense Entries / month
    aiChatsPerMonth: 10,           // Free / Normal User: 10 AI chats / month
    priorityLevel: "standard",
  },
  smart: {
    receiptScansPerMonth: 5,       // AI & Smart: 5 AI Bill Scans / month
    voiceAiEntriesPerMonth: 0,     // AI & Smart: LOCKED (0 entries / month, Full Premium only)
    aiChatsPerMonth: 15,           // AI & Smart: 15 AI chats / month
    priorityLevel: "high",
  },
  premium: {
    receiptScansPerMonth: 50,      // Full Premium: 50 AI Bill Scans / month
    voiceAiEntriesPerMonth: 30,    // Full Premium: 30 Voice & AI Expense Entries / month
    aiChatsPerMonth: 30,           // Full Premium: 30 AI chats / month
    priorityLevel: "highest",
  }
};

function getCleanUid(user) {
  return getCleanUsageUid(user);
}

/**
 * Retrieves AI Quota usage status for current calendar month.
 * @param {object} user - Authenticated user object
 * @param {string} type - "receiptScans" | "voiceAiEntries" | "aiChats"
 */
export function getAiQuota(user, type = "receiptScans") {
  const isDev = isDeveloperAccount(user) || (user?.email && user.email.toLowerCase().trim() === "amitkumarsingh24688@gmail.com");
  if (isDev) {
    return {
      tier: "developer",
      type,
      month: getCurrentCalendarMonth(),
      isUnlimited: true,
      maxLimit: Infinity,
      used: 0,
      remaining: Infinity,
      isAllowed: true,
      isExhausted: false,
      isLocked: false,
      priorityLevel: "highest"
    };
  }

  const tier = getUserMembershipTier(user);
  const limits = TIER_AI_QUOTAS[tier] || TIER_AI_QUOTAS.free;
  const currentMonth = getCurrentCalendarMonth();
  const uid = getCleanUid(user);

  let maxLimit = 0;
  if (type === "receiptScans") {
    maxLimit = limits.receiptScansPerMonth;
  } else if (type === "voiceAiEntries") {
    maxLimit = limits.voiceAiEntriesPerMonth;
  } else if (type === "aiChats") {
    maxLimit = limits.aiChatsPerMonth;
  }

  // Voice & AI is explicitly locked for AI & Smart
  const isLocked = (type === "voiceAiEntries" && tier === "smart");

  const usage = getLocalUsageRecord(uid);
  const used = Number(usage[`${type}Used`]) || 0;

  const remaining = isLocked ? 0 : Math.max(0, maxLimit - used);
  const isExhausted = !isLocked && remaining <= 0;
  const isAllowed = !isLocked && remaining > 0;

  return {
    tier,
    type,
    month: currentMonth,
    maxLimit,
    used,
    remaining,
    isAllowed,
    isExhausted,
    isLocked,
    priorityLevel: limits.priorityLevel
  };
}

export async function syncAiUsageToFirestore(user, type = "receiptScans") {
  const uid = getCleanUid(user);
  const currentMonth = getCurrentCalendarMonth();

  if (db && uid !== "guest" && !user?.isGuest) {
    try {
      const usageDocRef = doc(db, "users", uid, "aiUsage", currentMonth);
      const incField = `${type}Used`;
      await setDoc(
        usageDocRef,
        {
          month: currentMonth,
          updatedAt: serverTimestamp(),
          [incField]: increment(1)
        },
        { merge: true }
      );
    } catch (err) {
      console.warn(`[AI Quota Engine] Firestore atomic sync notice for ${type}:`, err?.message);
    }
  }
}

/**
 * ATOMIC & SECURE: Record successful AI feature usage in Firestore and local cache.
 * @param {object} user - Authenticated user object
 * @param {string} type - "receiptScans" | "voiceAiEntries" | "aiChats"
 */
export async function recordSuccessfulAiUsage(user, type = "receiptScans") {
  const localUsage = recordLocalAiUsage(user, type);
  await syncAiUsageToFirestore(user, type);
  return localUsage;
}

/**
 * Subscribes to real-time AI quota usage updates from Firestore.
 * Automatically synchronizes quota across multiple devices.
 */
export function subscribeToAiUsage(user, onUpdate) {
  const uid = getCleanUid(user);
  if (!uid || uid === "guest" || !db) return () => {};

  try {
    const docRef = doc(db, "users", uid, "usage", "ai");
    const unsubscribe = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const currentMonth = getCurrentCalendarMonth();
        if (data.month === currentMonth) {
          const syncedUsage = {
            month: currentMonth,
            receiptScansUsed: Number(data.receiptScansUsed) || 0,
            voiceAiEntriesUsed: Number(data.voiceAiEntriesUsed) || 0,
            aiChatsUsed: Number(data.aiChatsUsed) || 0,
          };
          setLocalUsageRecord(uid, syncedUsage);
          if (onUpdate) onUpdate(syncedUsage);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("ai-usage-updated", { detail: { uid, usage: syncedUsage } }));
          }
        }
      }
    }, (err) => {
      console.warn("[AiQuotaEngine] Usage onSnapshot listener note:", err);
    });

    return unsubscribe;
  } catch (err) {
    console.warn("[AiQuotaEngine] Failed to subscribe to AI usage:", err);
    return () => {};
  }
}

/**
 * Returns contextual message when monthly quota limit is reached
 */
export function getAiLimitModalDetails(user, type = "receiptScans") {
  const quota = getAiQuota(user, type);
  const tier = quota.tier;

  if (type === "receiptScans") {
    if (tier === "free") {
      return {
        title: "Free AI Scans Used",
        message: `You've used all ${quota.maxLimit} AI Bill Scans for this month. Your quota resets on the 1st of next month.`,
        ctaText: "Upgrade to AI & Smart (5 Scans) or Full Premium (50 Scans)",
        canUpgrade: true,
        targetTier: "smart"
      };
    } else if (tier === "smart") {
      return {
        title: "Monthly AI Scans Limit Reached",
        message: `You've used all ${quota.maxLimit} AI Bill Scans included in your AI & Smart plan. Your quota resets next month.`,
        ctaText: "Upgrade to Full Premium for 50 Scans/Month",
        canUpgrade: true,
        targetTier: "premium"
      };
    } else {
      return {
        title: "Monthly Limit Reached",
        message: `You've used all ${quota.maxLimit} AI Bill Scans for this month. Your allowance resets on the 1st of next month.`,
        ctaText: "Limit Resets Next Month",
        canUpgrade: false,
        targetTier: null
      };
    }
  } else if (type === "voiceAiEntries") {
    if (tier === "smart") {
      return {
        title: "Full Premium Feature",
        message: "Voice & AI Expense Entry is exclusive to Full Premium members (30 entries/month).",
        ctaText: "Upgrade to Full Premium",
        canUpgrade: true,
        targetTier: "premium"
      };
    } else if (tier === "free") {
      return {
        title: "Free Voice Entries Used",
        message: `You've used your ${quota.maxLimit} free Voice & AI Expense Entries for this month. Your limit resets next month.`,
        ctaText: "Upgrade to Full Premium for 30 Entries/Month",
        canUpgrade: true,
        targetTier: "premium"
      };
    } else {
      return {
        title: "Monthly Limit Reached",
        message: `You've reached your monthly limit of ${quota.maxLimit} Voice & AI Expense Entries. Your allowance resets on the 1st of next month.`,
        ctaText: "Limit Resets Next Month",
        canUpgrade: false,
        targetTier: null
      };
    }
  }

  return {
    title: "Limit Reached",
    message: "You have reached your monthly allowance.",
    ctaText: "Upgrade Plan",
    canUpgrade: true,
    targetTier: "premium"
  };
}
