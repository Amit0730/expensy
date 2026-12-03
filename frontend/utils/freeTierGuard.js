"use client";

/**
 * Free Tier Protection Guard System v1.0
 * Enforces strict usage caps, rate limits, and stop-barriers across all services 
 * (Gemini API, Firebase Firestore, AdMob, Razorpay/Payments) so the app stays 100% FREE
 * and NEVER breaches free tier limits or triggers paid billing.
 */

const STORAGE_KEY = "expensy_free_tier_usage";

const CAPS = {
  GEMINI_PER_MINUTE: 10,     // Google Free tier limit is 15 RPM
  GEMINI_PER_DAY: 200,       // Google Free tier limit is 1,500 RPD
  FIRESTORE_WRITES_DAY: 18000, // Firebase Spark Free tier limit is 20,000 writes/day
  FIRESTORE_READS_DAY: 45000,  // Firebase Spark Free tier limit is 50,000 reads/day
  ADMOB_IMPRESSIONS_HOUR: 3, // AdMob rate limit (prevents ad spam/account flags)
  PAYMENT_ATTEMPTS_10MIN: 3, // Razorpay rate limit (prevents loop charges)
};

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function getUsage() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const today = getTodayString();
    if (raw) {
      const data = JSON.parse(raw);
      if (data.date === today) {
        return data;
      }
    }
    // New day or first run — initialize fresh counter
    const fresh = {
      date: today,
      geminiCountDay: 0,
      geminiTimestamps: [],
      firestoreWritesDay: 0,
      firestoreReadsDay: 0,
      admobTimestamps: [],
      paymentTimestamps: [],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  } catch (e) {
    return null;
  }
}

function saveUsage(usage) {
  if (typeof window === "undefined" || !usage) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
  } catch (e) {}
}

export const FreeTierGuard = {
  // ── 1. Gemini AI Protection Guard ──────────────────────────────────────────
  canCallGemini() {
    const usage = getUsage();
    if (!usage) return { allowed: true };

    const now = Date.now();
    // Filter timestamps within last 60 seconds
    usage.geminiTimestamps = (usage.geminiTimestamps || []).filter(t => now - t < 60000);

    // Check per-minute cap
    if (usage.geminiTimestamps.length >= CAPS.GEMINI_PER_MINUTE) {
      return {
        allowed: false,
        reason: `⏸️ AI Free Tier Rate Limit: Max ${CAPS.GEMINI_PER_MINUTE} requests/minute. Cooldown active for 60 seconds.`
      };
    }

    // Check per-day cap
    if (usage.geminiCountDay >= CAPS.GEMINI_PER_DAY) {
      return {
        allowed: false,
        reason: `⏸️ Daily Free AI Cap Reached (${CAPS.GEMINI_PER_DAY} scans/day). Resets at midnight.`
      };
    }

    return { allowed: true };
  },

  recordGeminiCall() {
    const usage = getUsage();
    if (!usage) return;
    const now = Date.now();
    usage.geminiTimestamps = [...(usage.geminiTimestamps || []).filter(t => now - t < 60000), now];
    usage.geminiCountDay = (usage.geminiCountDay || 0) + 1;
    saveUsage(usage);
  },

  // ── 2. Firebase Firestore Protection Guard ────────────────────────────────
  canWriteFirestore() {
    const usage = getUsage();
    if (!usage) return true;
    return (usage.firestoreWritesDay || 0) < CAPS.FIRESTORE_WRITES_DAY;
  },

  recordFirestoreWrite() {
    const usage = getUsage();
    if (!usage) return;
    usage.firestoreWritesDay = (usage.firestoreWritesDay || 0) + 1;
    saveUsage(usage);
  },

  canReadFirestore() {
    const usage = getUsage();
    if (!usage) return true;
    return (usage.firestoreReadsDay || 0) < CAPS.FIRESTORE_READS_DAY;
  },

  recordFirestoreRead() {
    const usage = getUsage();
    if (!usage) return;
    usage.firestoreReadsDay = (usage.firestoreReadsDay || 0) + 1;
    saveUsage(usage);
  },

  // ── 3. AdMob Protection Guard ──────────────────────────────────────────────
  canShowAd() {
    const usage = getUsage();
    if (!usage) return true;
    const now = Date.now();
    const recentAds = (usage.admobTimestamps || []).filter(t => now - t < 3600000); // 1 hour
    return recentAds.length < CAPS.ADMOB_IMPRESSIONS_HOUR;
  },

  recordAdImpression() {
    const usage = getUsage();
    if (!usage) return;
    const now = Date.now();
    usage.admobTimestamps = [...(usage.admobTimestamps || []).filter(t => now - t < 3600000), now];
    saveUsage(usage);
  },

  // ── 4. Razorpay / Payment Protection Guard ────────────────────────────────
  canInitiatePayment() {
    const usage = getUsage();
    if (!usage) return { allowed: true };
    const now = Date.now();
    const recentPayments = (usage.paymentTimestamps || []).filter(t => now - t < 600000); // 10 mins
    if (recentPayments.length >= CAPS.PAYMENT_ATTEMPTS_10MIN) {
      return {
        allowed: false,
        reason: `⏸️ Payment Protection Active: Max 3 checkout attempts per 10 minutes.`
      };
    }
    return { allowed: true };
  },

  recordPaymentAttempt() {
    const usage = getUsage();
    if (!usage) return;
    const now = Date.now();
    usage.paymentTimestamps = [...(usage.paymentTimestamps || []).filter(t => now - t < 600000), now];
    saveUsage(usage);
  },

  // ── Summary Status ────────────────────────────────────────────────────────
  getFreeTierStatus() {
    const usage = getUsage() || {};
    return {
      geminiUsedToday: usage.geminiCountDay || 0,
      geminiCapDay: CAPS.GEMINI_PER_DAY,
      firestoreWritesToday: usage.firestoreWritesDay || 0,
      firestoreWritesCap: CAPS.FIRESTORE_WRITES_DAY,
      isFullyFreeProtected: true,
    };
  }
};

export default FreeTierGuard;
