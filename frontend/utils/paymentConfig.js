"use client";

/**
 * Expensy Centralized Payment & Gateway Configuration
 * Single source of truth for payment environments, key IDs, pricing, and API endpoints.
 */

// 1. Environment & Gateway Credentials
const rawKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_T7n4bzm4JYPBWS";
const explicitEnv = process.env.NEXT_PUBLIC_PAYMENT_ENV || process.env.PAYMENT_ENVIRONMENT;

export const PAYMENT_CONFIG = {
  keyId: rawKeyId,
  // Auto-detect test vs live from key prefix unless explicitly set
  environment: explicitEnv || (rawKeyId.startsWith("rzp_live_") ? "live" : "test"),
  isLive: (explicitEnv === "live") || rawKeyId.startsWith("rzp_live_"),
  isTest: (explicitEnv !== "live") && !rawKeyId.startsWith("rzp_live_"),
  currency: "INR",
  companyName: "Expensy",
  themeColor: "#6366f1",
  supportEmail: "expensysupport@gmail.com"
};

// 2. Authoritative Plan Pricing Matrix (All amounts in INR & Paise)
export const PAYMENT_PLANS = {
  smart: {
    id: "smart",
    name: "AI & Smart",
    displayName: "AI & Smart Tier",
    priceInRupees: 29,
    priceInPaise: 2900,
    durationDays: 30,
    periodLabel: "/ month",
    billingCycle: "Monthly Subscription",
    themeColor: "#6366f1",
    description: "Expensy AI & Smart Plan (₹29/mo)"
  },
  premium: {
    id: "premium",
    name: "Full Premium",
    displayName: "Full Premium Tier",
    priceInRupees: 249,
    priceInPaise: 24900,
    durationDays: 365,
    periodLabel: "/ year",
    billingCycle: "Annual Subscription",
    themeColor: "#f59e0b",
    description: "Expensy Full Premium Plan (₹249/yr)"
  }
};

/**
 * Resolves the backend API base URL across Web, Localhost, and Capacitor Native.
 */
export function getApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    // If running in standard browser on web server or dev server
    if (origin && !origin.startsWith("capacitor://") && !origin.startsWith("file://") && !origin.includes("localhost:80")) {
      return origin;
    }
  }
  // Native Android/iOS or local fallback
  return "http://localhost:3000";
}

/**
 * Returns user-facing environment badge details.
 */
export function getPaymentEnvironmentInfo() {
  const isLive = PAYMENT_CONFIG.isLive;
  return {
    environment: isLive ? "live" : "test",
    label: isLive ? "Live Mode" : "Test Mode",
    isLive: isLive,
    isTest: !isLive,
    keyId: PAYMENT_CONFIG.keyId
  };
}
