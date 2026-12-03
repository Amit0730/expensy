"use client";

/**
 * Pure ESM localStorage helpers for calendar-month AI quota tracking.
 * Extracted as a leaf module so entitlements.js and aiQuotaEngine.js share
 * one source of truth without circular imports or CommonJS require().
 */

export function getCurrentCalendarMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getCleanUsageUid(user) {
  if (!user || user.isGuest) return "guest";
  return user.rawUid || user.canonicalId || user.uid || "guest";
}

export function getLocalUsageRecord(uid) {
  const currentMonth = getCurrentCalendarMonth();
  if (typeof window === "undefined") {
    return { month: currentMonth, receiptScansUsed: 0, voiceAiEntriesUsed: 0, aiChatsUsed: 0 };
  }
  try {
    const raw = localStorage.getItem(`expensy_ai_usage_${uid}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.month === currentMonth) {
        return {
          month: currentMonth,
          receiptScansUsed: Number(parsed.receiptScansUsed) || 0,
          voiceAiEntriesUsed: Number(parsed.voiceAiEntriesUsed) || 0,
          aiChatsUsed: Number(parsed.aiChatsUsed) || 0,
        };
      }
    }
  } catch (_) {}
  return { month: currentMonth, receiptScansUsed: 0, voiceAiEntriesUsed: 0, aiChatsUsed: 0 };
}

export function setLocalUsageRecord(uid, usage) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`expensy_ai_usage_${uid}`, JSON.stringify(usage));
  } catch (_) {}
}

export function recordLocalAiUsage(user, type = "receiptScans") {
  const uid = getCleanUsageUid(user);
  const currentMonth = getCurrentCalendarMonth();
  const localUsage = getLocalUsageRecord(uid);
  localUsage[`${type}Used`] = (Number(localUsage[`${type}Used`]) || 0) + 1;
  localUsage.month = currentMonth;
  setLocalUsageRecord(uid, localUsage);

  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    const evt = typeof Event !== "undefined" ? new Event("ai-usage-updated") : { type: "ai-usage-updated" };
    window.dispatchEvent(evt);
  }
  return localUsage;
}
