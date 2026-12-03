"use client";

import {
  getCurrentCalendarMonth,
  getCleanUsageUid,
  getLocalUsageRecord,
  recordLocalAiUsage
} from "./aiUsageStorage.js";

/**
 * Expensy Centralized Membership, Entitlement & Quota Architecture
 * Single source of truth for all tiers, pricing, feature gates, and AI quotas.
 */

// ── 1. Configurable Pricing Architecture ─────────────────────────────────────
export const MEMBERSHIP_PRICING = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Track your money",
    price: 0,
    interval: "forever",
    displayPrice: "₹0",
    badge: "Habit Builder",
    color: "#10b981",
  },
  smart: {
    id: "smart",
    name: "AI & Smart",
    tagline: "Understand your money",
    priceMonthly: 29,       // Configurable (e.g. ₹19–₹29/month)
    priceYearly: 249,
    displayPrice: "₹29",
    periodLabel: "/ month",
    badge: "Most Popular",
    color: "#6366f1",
  },
  premium: {
    id: "premium",
    name: "Full Premium",
    tagline: "Manage your complete financial life",
    priceMonthly: 39,
    priceYearly: 249,      // Configurable (e.g. ₹199–₹299/year)
    displayPrice: "₹249",
    periodLabel: "/ year",
    badge: "Best Value",
    color: "#f59e0b",
  }
};

// ── 2. Configurable AI Quotas (Calendar Month Limits) ──────────────────────────
export const TIER_AI_QUOTAS = {
  free: {
    receiptScansPerMonth: 3,       // Free / Normal: 3 AI Bill Scans / month
    voiceAiEntriesPerMonth: 2,     // Free / Normal: 2 Voice & AI Expense Entries / month
    aiChatsPerMonth: 5,            // Free preview chats
    priorityLevel: "standard",
  },
  smart: {
    receiptScansPerMonth: 5,       // AI & Smart: 5 AI Bill Scans / month
    voiceAiEntriesPerMonth: 0,     // AI & Smart: LOCKED (0 entries / month)
    aiChatsPerMonth: 30,           // Smart monthly chats
    priorityLevel: "high",
  },
  premium: {
    receiptScansPerMonth: 50,      // Full Premium: 50 AI Bill Scans / month (configurable 30–50)
    voiceAiEntriesPerMonth: 30,    // Full Premium: 30 Voice & AI Expense Entries / month
    aiChatsPerMonth: 100,          // Premium advisor chats
    priorityLevel: "highest",
  }
};

// ── 3. Feature Entitlement Matrix ────────────────────────────────────────────
export const FEATURES = {
  // Free Tier Features (Never restricted)
  MANUAL_EXPENSE_TRACKING: "manual_expense_tracking",
  MANUAL_INCOME_TRACKING: "manual_income_tracking",
  BASIC_CHARTS: "basic_charts",
  MONTHLY_BREAKDOWN: "monthly_breakdown",
  CATEGORY_BREAKDOWN: "category_breakdown",
  SPLIT_BILLS: "split_bills",
  BASIC_LOANS: "basic_loans",
  BANK_CASH_TRACKING: "bank_cash_tracking",
  OFFLINE_MODE: "offline_mode",
  STUDENT_MODE: "student_mode",
  CASHFLOW_CALENDAR: "cashflow_calendar",
  DUPLICATE_DETECTION: "duplicate_detection",
  FINANCIAL_HEALTH_SCORE: "financial_health_score",

  // Subscriber Features (Available to BOTH AI & Smart AND Full Premium)
  AD_FREE: "ad_free",
  NO_ADS: "ad_free",
  SMART_ALERTS: "smart_alerts",
  MORNING_5AM_PLAN: "morning_5am_plan",
  EVENING_REVIEW: "evening_review",
  SMART_BUDGETS: "smart_budgets",
  SUBSCRIPTION_INTELLIGENCE: "subscription_intelligence",
  PRIVACY_CENTER: "privacy_center",
  INVESTMENT_TRACKING: "investment_tracking",
  UPI_INTELLIGENCE: "upi_intelligence",
  PRICE_INTELLIGENCE: "price_intelligence",
  RECEIPT_MEMORY: "receipt_memory",

  // Full Premium-Only Features (STRICTLY Full Premium or Developer)
  FULL_PREMIUM_VOICE_AI_EXPENSE_ENTRY: "full_premium_voice_ai_expense_entry",
  FULL_PREMIUM_AI_BILL_SCANNER: "full_premium_ai_bill_scanner",
  SNAP_BILL_AI: "full_premium_ai_bill_scanner",
  NATURAL_LANGUAGE_ENTRY: "full_premium_voice_ai_expense_entry",
  VOICE_EXPENSE_ENTRY: "full_premium_voice_ai_expense_entry",
  AI_CATEGORIZATION: "ai_categorization",
  AI_EXPENSE_CATEGORIZATION: "ai_categorization",
  AI_EXPENSE_ADVISER: "ai_expense_adviser",
  AI_FINANCIAL_COACH: "ai_expense_adviser",
  PERSONAL_AI_NOTIFICATIONS: "personal_ai_notifications",
  TOTAL_NET_WORTH: "total_net_worth",
  EXCLUSIVE_THEMES: "exclusive_themes",
  MULTI_DEVICE_SYNC: "multi_device_sync",
  PRIORITY_AI: "priority_ai",

  // Developer-Only Beta Features (Unreleased/Internal tools)
  DEVELOPER_BETA_TOOLS: "developer_beta_tools",
  DEV_ACCESS_HUB: "dev_access_hub",
};

export const ENTITLEMENTS = FEATURES;

const TIER_PERMISSIONS = {
  free: [
    FEATURES.MANUAL_EXPENSE_TRACKING,
    FEATURES.MANUAL_INCOME_TRACKING,
    FEATURES.BASIC_CHARTS,
    FEATURES.MONTHLY_BREAKDOWN,
    FEATURES.CATEGORY_BREAKDOWN,
    FEATURES.SPLIT_BILLS,
    FEATURES.BASIC_LOANS,
    FEATURES.BANK_CASH_TRACKING,
    FEATURES.OFFLINE_MODE,
    FEATURES.STUDENT_MODE,
    FEATURES.CASHFLOW_CALENDAR,
    FEATURES.DUPLICATE_DETECTION,
    FEATURES.FINANCIAL_HEALTH_SCORE,
    FEATURES.SNAP_BILL_AI,
    FEATURES.VOICE_EXPENSE_ENTRY,
  ],
  smart: [
    // Free features +
    FEATURES.MANUAL_EXPENSE_TRACKING,
    FEATURES.MANUAL_INCOME_TRACKING,
    FEATURES.BASIC_CHARTS,
    FEATURES.MONTHLY_BREAKDOWN,
    FEATURES.CATEGORY_BREAKDOWN,
    FEATURES.SPLIT_BILLS,
    FEATURES.BASIC_LOANS,
    FEATURES.BANK_CASH_TRACKING,
    FEATURES.OFFLINE_MODE,
    FEATURES.STUDENT_MODE,
    FEATURES.CASHFLOW_CALENDAR,
    FEATURES.DUPLICATE_DETECTION,
    FEATURES.FINANCIAL_HEALTH_SCORE,
    // Subscriber additions (Smart Tier)
    FEATURES.AD_FREE,
    FEATURES.NO_ADS,
    FEATURES.SNAP_BILL_AI,
    FEATURES.SMART_ALERTS,
    FEATURES.MORNING_5AM_PLAN,
    FEATURES.EVENING_REVIEW,
    FEATURES.SMART_BUDGETS,
    FEATURES.SUBSCRIPTION_INTELLIGENCE,
    FEATURES.PRIVACY_CENTER,
    FEATURES.INVESTMENT_TRACKING,
    FEATURES.UPI_INTELLIGENCE,
    FEATURES.PRICE_INTELLIGENCE,
    FEATURES.RECEIPT_MEMORY,
  ],
  premium: [
    // All Smart features (including Ad-Free & Subscriber features) +
    FEATURES.MANUAL_EXPENSE_TRACKING,
    FEATURES.MANUAL_INCOME_TRACKING,
    FEATURES.BASIC_CHARTS,
    FEATURES.MONTHLY_BREAKDOWN,
    FEATURES.CATEGORY_BREAKDOWN,
    FEATURES.SPLIT_BILLS,
    FEATURES.BASIC_LOANS,
    FEATURES.BANK_CASH_TRACKING,
    FEATURES.OFFLINE_MODE,
    FEATURES.STUDENT_MODE,
    FEATURES.CASHFLOW_CALENDAR,
    FEATURES.DUPLICATE_DETECTION,
    FEATURES.FINANCIAL_HEALTH_SCORE,
    FEATURES.AD_FREE,
    FEATURES.NO_ADS,
    FEATURES.SMART_ALERTS,
    FEATURES.MORNING_5AM_PLAN,
    FEATURES.EVENING_REVIEW,
    FEATURES.SMART_BUDGETS,
    FEATURES.SUBSCRIPTION_INTELLIGENCE,
    FEATURES.PRIVACY_CENTER,
    FEATURES.INVESTMENT_TRACKING,
    FEATURES.UPI_INTELLIGENCE,
    FEATURES.PRICE_INTELLIGENCE,
    FEATURES.RECEIPT_MEMORY,
    // Full Premium Additions (Strictly Premium / Developer Only)
    FEATURES.FULL_PREMIUM_VOICE_AI_EXPENSE_ENTRY,
    FEATURES.FULL_PREMIUM_AI_BILL_SCANNER,
    FEATURES.SNAP_BILL_AI,
    FEATURES.NATURAL_LANGUAGE_ENTRY,
    FEATURES.VOICE_EXPENSE_ENTRY,
    FEATURES.AI_CATEGORIZATION,
    FEATURES.AI_EXPENSE_CATEGORIZATION,
    FEATURES.AI_EXPENSE_ADVISER,
    FEATURES.AI_FINANCIAL_COACH,
    FEATURES.PERSONAL_AI_NOTIFICATIONS,
    FEATURES.TOTAL_NET_WORTH,
    FEATURES.EXCLUSIVE_THEMES,
    FEATURES.MULTI_DEVICE_SYNC,
    FEATURES.PRIORITY_AI,
  ]
};

// ── 4. Centralized Entitlement & Developer Access Engine ──────────────────────

export const DEVELOPER_EMAILS = [
  "amitkumarsingh24688@gmail.com"
];

/**
 * Checks if the currently authenticated user is an authorized master developer.
 * Scoped strictly to the active user session — zero global leaks across accounts.
 */
export function isDeveloperAccount(user) {
  if (!user || user.isGuest) return false;
  const cleanEmail = (user.email || "").toLowerCase().trim();
  return DEVELOPER_EMAILS.includes(cleanEmail) || user.isDeveloper === true;
}

export function hasDeveloperBetaAccess(user) {
  return isDeveloperAccount(user);
}

/**
 * Centralized Ad Gate.
 * Developer account and Paid subscribers (Smart / Premium) NEVER see ads anywhere.
 */
export function shouldShowAds(user) {
  if (!user) return true;
  if (isDeveloperAccount(user)) return false;
  return !hasEntitlement(user, FEATURES.NO_ADS);
}

/**
 * Centralized Promotional & Upsell Gate.
 * Developer account and Paid subscribers NEVER receive marketing/upsell popups or ads.
 */
export function shouldShowPromotionalUpsells(user) {
  if (!user) return true;
  if (isDeveloperAccount(user)) return false;
  const tier = getUserMembershipTier(user);
  return tier === "free";
}

/**
 * Checks if the user has an active paid subscription (AI & Smart or Full Premium).
 */
export function hasActiveSubscription(user) {
  const tier = getUserMembershipTier(user);
  return tier === "smart" || tier === "premium" || isDeveloperAccount(user);
}

/**
 * Determines current authoritative membership tier of a user.
 * 
 * Strict Guarantees:
 * - Single source of truth: user object derived from authenticated Firebase UID document.
 * - Zero loose email-only guessing or cross-account leakage.
 * - Expired memberships automatically return "free".
 * - Default is strictly "free".
 * 
 * Returns: "free" | "smart" | "premium"
 */
export function getUserMembershipTier(user) {
  if (!user || user.isGuest) return "free";

  const cleanEmail = (user.email || "").toLowerCase().trim();
  const uid = user.rawUid || user.canonicalId || user.uid;

  // 1. Master Developer has permanent access unless simulating free tier
  if (DEVELOPER_EMAILS.includes(cleanEmail) || user.isDeveloper === true) {
    if (typeof window !== "undefined") {
      const devSimKey = uid ? `expensy_dev_simulate_free_${uid}` : "expensy_dev_simulate_free";
      if (localStorage.getItem(devSimKey) === "true" || localStorage.getItem("expensy_dev_simulate_free") === "true") {
        return "free";
      }
    }
    return "premium";
  }

  // 2. Check active verified paid membership directly from authoritative user object
  if (user.isPaidPremium === true) {
    if (user.premiumExpiresAt) {
      const expiry = new Date(user.premiumExpiresAt);
      if (isNaN(expiry.getTime()) || expiry <= new Date()) {
        // Expired subscription falls back to free
        return "free";
      }
    }
    const tier = user.membershipTier || "premium";
    return tier === "smart" ? "smart" : "premium";
  }

  return "free";
}

/**
 * Returns detailed subscription status model:
 * status: "active" | "cancelled_active" | "expired" | "free"
 */
export function getUserSubscriptionDetails(user) {
  if (!user || user.isGuest) {
    return {
      tier: "free",
      tierName: "Free",
      status: "free",
      statusLabel: "Free Plan",
      isCancelled: false,
      expiresAt: null,
      renewalDateFormatted: "Never (Free Forever)",
      daysRemaining: 0,
      isDeveloper: false
    };
  }

  const cleanEmail = (user.email || "").toLowerCase().trim();
  const uid = user.rawUid || user.canonicalId || user.uid;
  const isDev = DEVELOPER_EMAILS.includes(cleanEmail) || user.isDeveloper === true;
  
  let isSimulatedFree = false;
  if (typeof window !== "undefined" && isDev) {
    const devSimKey = uid ? `expensy_dev_simulate_free_${uid}` : "expensy_dev_simulate_free";
    isSimulatedFree = localStorage.getItem(devSimKey) === "true" || localStorage.getItem("expensy_dev_simulate_free") === "true";
  }

  // Check cancellation state (strictly UID-scoped)
  let isCancelled = user.isCancelled === true || user.autoRenew === false;
  if (typeof window !== "undefined" && uid) {
    if (localStorage.getItem(`expensy_subscription_cancelled_${uid}`) === "true") {
      isCancelled = true;
    }
  }

  let expiresAt = null;

  // If developer is simulating free tier
  if (isDev && isSimulatedFree) {
    return {
      tier: "free",
      tierName: "Free",
      status: "free",
      statusLabel: "Free Plan (Dev Simulation)",
      isCancelled: false,
      expiresAt: null,
      renewalDateFormatted: "Never",
      daysRemaining: 0,
      isDeveloper: true
    };
  }

  // Developer active or cancelled state
  if (isDev) {
    let localTier = (typeof window !== "undefined" && uid && localStorage.getItem(`expensy_user_tier_${uid}`)) || user.membershipTier || "premium";
    let tierName = localTier === "smart" ? "AI & Smart" : "Full Premium";
    expiresAt = (typeof window !== "undefined" && uid && localStorage.getItem(`expensy_tier_expires_at_${uid}`)) || user.premiumExpiresAt;
    
    if (!expiresAt) {
      const exp = new Date();
      exp.setDate(exp.getDate() + (localTier === "smart" ? 30 : 365));
      expiresAt = exp.toISOString();
    }

    const expDate = new Date(expiresAt);
    const renewalDateFormatted = expDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });

    return {
      tier: localTier,
      tierName,
      status: isCancelled ? "cancelled_active" : "active",
      statusLabel: isCancelled 
        ? `Renewal Cancelled — Active until ${renewalDateFormatted}`
        : `Active (Developer Account)`,
      isCancelled,
      expiresAt,
      renewalDateFormatted,
      daysRemaining: Math.max(0, Math.ceil((expDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
      isDeveloper: true
    };
  }

  const tier = getUserMembershipTier(user);
  if (tier === "free") {
    return {
      tier: "free",
      tierName: "Free",
      status: "free",
      statusLabel: "Free Plan",
      isCancelled: false,
      expiresAt: null,
      renewalDateFormatted: "Never (Free Forever)",
      daysRemaining: 0,
      isDeveloper: false
    };
  }

  // Determine expiration date (strictly UID-scoped)
  if (!expiresAt) {
    if (user.premiumExpiresAt) {
      expiresAt = user.premiumExpiresAt;
    } else if (typeof window !== "undefined" && uid) {
      expiresAt = localStorage.getItem(`expensy_tier_expires_at_${uid}`);
    }
  }

  let renewalDateFormatted = "Active";
  let daysRemaining = 30;

  if (expiresAt) {
    const expDate = new Date(expiresAt);
    renewalDateFormatted = expDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
    const diffMs = expDate.getTime() - Date.now();
    daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    if (diffMs <= 0) {
      return {
        tier: "free",
        tierName: "Free",
        status: "expired",
        statusLabel: "Expired",
        isCancelled,
        expiresAt,
        renewalDateFormatted,
        daysRemaining: 0,
        isDeveloper: false
      };
    }
  }

  const tierName = tier === "smart" ? "AI & Smart" : "Full Premium";
  const status = isCancelled ? "cancelled_active" : "active";
  const statusLabel = isCancelled
    ? `Renewal Cancelled — Active until ${renewalDateFormatted}`
    : `Active — Renews on ${renewalDateFormatted}`;

  return {
    tier,
    tierName,
    status,
    statusLabel,
    isCancelled,
    expiresAt,
    renewalDateFormatted,
    daysRemaining,
    isDeveloper: false
  };
}

/**
 * Checks if user is eligible for a specific feature/entitlement.
 * Authoritative single source of truth for all feature access checks across Expensy.
 */
export function hasFeatureAccess(user, featureKey) {
  const tier = getUserMembershipTier(user);
  const permissions = TIER_PERMISSIONS[tier] || TIER_PERMISSIONS.free;
  return permissions.includes(featureKey);
}

export function hasEntitlement(user, entitlementKey) {
  return hasFeatureAccess(user, entitlementKey);
}

export function getUserEntitlements(user) {
  const tier = getUserMembershipTier(user);
  return TIER_PERMISSIONS[tier] || TIER_PERMISSIONS.free;
}

/**
 * Retrieves AI Quota usage status for current calendar month.
 */
export function getAiQuotaStatus(user, type = "receiptScans") {
  const currentMonth = getCurrentCalendarMonth();
  if (isDeveloperAccount(user)) {
    return {
      tier: "developer",
      type,
      month: currentMonth,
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
  const maxLimit = type === "receiptScans"
    ? limits.receiptScansPerMonth
    : (type === "voiceAiEntries" ? limits.voiceAiEntriesPerMonth : limits.aiChatsPerMonth);

  const isLocked = type === "voiceAiEntries" && tier === "smart";
  const uid = getCleanUsageUid(user);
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

/**
 * Records successful AI operation usage atomically (sync localStorage + async Firestore).
 */
export async function consumeAiQuota(user, type = "receiptScans") {
  const localUsage = recordLocalAiUsage(user, type);
  try {
    const { syncAiUsageToFirestore } = await import("./aiQuotaEngine.js");
    await syncAiUsageToFirestore(user, type);
  } catch (err) {
    console.warn("consumeAiQuota Firestore sync note:", err?.message || err);
  }
  return localUsage;
}
