// frontend/utils/tour.js
"use client";

import { normalizeAppPath, resolveAppHref } from "./navigation";

export const TOUR_STEPS = [
  {
    id: "header",
    target: '[data-tour="header"], #dashboard-header-section, header',
    title: "Home Header & Quick Controls",
    badge: "STEP 1 of 8",
    badgeColor: "#6366f1",
    description: "Your personalized daily greeting and essential controls. Toggle Light & Dark mode, check system & budget alerts, or tap your profile picture to access settings, accounts, and preferences.",
    highlights: [
      "Personalized time-based greeting",
      "1-Tap Dark/Light mode theme switch",
      "Notification center & profile avatar"
    ]
  },
  {
    id: "net-worth",
    target: '[data-tour="net-worth"], #networth-card-section',
    title: "Total Net Worth Hub",
    badge: "STEP 2 of 8",
    badgeColor: "#f59e0b",
    description: "Your live consolidated financial standing. Expensy calculates your complete net worth across bank cash reserves, stocks, and investments minus any active borrowings and debts.",
    highlights: [
      "Live valuation across cash & investment assets",
      "Subtracts all active loans & liabilities",
      "Tap to view full asset allocation history"
    ]
  },
  {
    id: "safe-to-spend",
    target: '[data-tour="safe-to-spend"], #safe-to-spend-section',
    title: "Safe-to-Spend™ Daily Pacing",
    badge: "STEP 3 of 8",
    badgeColor: "#10b981",
    description: "Our core mathematical pacing indicator: (Remaining Budget - Subscriptions - Savings) ÷ Days Left. It tells you exactly how much you can comfortably spend each day without breaking your month-end goal.",
    highlights: [
      "Recalculates in real-time with every logged expense",
      "Factors in upcoming recurring bills & subscriptions",
      "Adjusts daily recommendation to keep you on budget"
    ]
  },
  {
    id: "monthly-budget",
    target: '[data-tour="monthly-budget"], #budget-card-section',
    title: "Monthly Budget & Spending Tracker",
    badge: "STEP 4 of 8",
    badgeColor: "#3b82f6",
    description: "Keep a steady pulse on your monthly financial ceiling. View your total budget limit, money spent so far, percentage consumed, and an instant 'ON TRACK' health indicator.",
    highlights: [
      "Interactive progress ring with instant spend stats",
      "Categorized transaction history on 1-tap",
      "Visual budget warning threshold alerts"
    ]
  },
  {
    id: "loans",
    target: '[data-tour="loans"], #loans-card-section',
    title: "Total Borrowed & Loan Manager",
    badge: "STEP 5 of 8",
    badgeColor: "#8b5cf6",
    description: "Keep track of money you've borrowed (Udhar) or lent to friends and colleagues. View pending balances, upcoming repayment due dates, and mark loans settled with 1 tap.",
    highlights: [
      "Tracks both borrowed & lent funds",
      "Integrated settlement celebration & push reminders",
      "Directly syncs with your Net Worth calculation"
    ]
  },
  {
    id: "spending-analysis",
    target: '[data-tour="spending-analysis"], #spending-graphs-section',
    title: "Visual Spending Analysis & Heatmaps",
    badge: "STEP 6 of 8",
    badgeColor: "#ec4899",
    description: "Deep dive into your spending habits. Inspect top category breakdowns, daily spending velocity, and our interactive calendar heatmap with Indian National and festival badges.",
    highlights: [
      "Category distribution bars and breakdown charts",
      "Daily spending calendar with intensity heatmaps",
      "Surplus and month-end projection forecasting"
    ]
  },
  {
    id: "add-button",
    target: '[data-tour="add-button"], #fab-add-button',
    title: "Floating '+' Quick Action Button",
    badge: "STEP 7 of 8",
    badgeColor: "#6366f1",
    description: "Your shortcut to log anything in seconds! Tap '+' to quickly add an expense, record a loan, or snap a physical paper receipt with our on-device AI camera scanner.",
    highlights: [
      "1-Tap manual expense & loan entry",
      "On-device Google ML Kit receipt scanner",
      "Multimodal Gemini AI automatic item extraction"
    ]
  },
  {
    id: "bottom-navigation",
    target: '[data-tour="bottom-navigation"], #bottom-navigation-bar, nav',
    title: "Bottom Navigation Hub",
    badge: "STEP 8 of 8",
    badgeColor: "#10b981",
    description: "Switch seamlessly between core hub sections: Home Dashboard, AI Analytics & Leaderboards, and your 24/7 Gemini Financial Coach for instant advice.",
    highlights: [
      "Home: Real-time financial dashboard & quick actions",
      "Analytics: Deep trend charts, forecast & leaderboard",
      "AI Chat: 24/7 intelligent money assistant"
    ]
  }
];

/**
 * Trigger the Interactive Home Tour globally
 */
export function startExpensyTour(stepIndex = 0) {
  if (typeof window === "undefined") return;

  sessionStorage.setItem("forceRunTour", "true");
  sessionStorage.setItem("tourInitialStep", String(stepIndex || 0));

  const isDashboard = normalizeAppPath(window.location.pathname) === "/dashboard";
  if (isDashboard) {
    window.dispatchEvent(new CustomEvent("expensy-start-tour", { detail: { stepIndex: stepIndex || 0 } }));
  } else {
    window.location.href = resolveAppHref(`/dashboard?startTutorial=true&step=${stepIndex || 0}`);
  }
}

/**
 * Mark tour as completed in local storage and cloud
 */
export async function markTourCompleted(uid = null) {
  if (typeof window === "undefined") return;

  sessionStorage.removeItem("forceRunTour");
  sessionStorage.removeItem("tourInitialStep");
  localStorage.setItem("hasSeenTutorial", "true");

  const targetUid = uid || (() => {
    try {
      const c = localStorage.getItem("expensy_cached_user");
      return c ? JSON.parse(c)?.uid : null;
    } catch (_) { return null; }
  })();

  if (targetUid) {
    localStorage.setItem(`hasSeenTutorial_${targetUid}`, "true");
    localStorage.setItem(`hasCompletedTour_${targetUid}`, "true");

    try {
      const { db } = await import("./firebase");
      if (db) {
        const { doc, setDoc } = await import("firebase/firestore");
        await setDoc(doc(db, "users", targetUid), { hasSeenTutorial: true }, { merge: true });
      }
    } catch (e) {
      console.warn("Tour completion cloud sync notice:", e);
    }
  }
}
