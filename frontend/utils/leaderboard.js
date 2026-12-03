"use client";

import { db } from "./firebase.js";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  onSnapshot
} from "firebase/firestore";
import { StorageService } from "./storage.js";

/**
 * Returns current period key:
 * - "month": "YYYY-MM" (e.g. "2026-08")
 * - "year": "YYYY" (e.g. "2026")
 */
export function getCurrentPeriodKey(period = "month") {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  if (period === "year") {
    return String(year);
  }
  if (period === "all") {
    return "all_time";
  }
  return `${year}-${month}`;
}

/**
 * Deterministic Savings & Spending Calculator using Expensy's official budget formula.
 * Savings Percentage = ((Budget - Spending) / Budget) * 100
 */
export function calculateUserLeaderboardStats(expenses = [], budget = 0, period = "month") {
  const periodKey = getCurrentPeriodKey(period);
  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentYearPrefix = String(now.getFullYear());

  const periodExpenses = (expenses || []).filter((e) => {
    if (!e || !e.date) return false;
    const dateStr = String(e.date).trim();
    if (period === "year") {
      return dateStr.startsWith(currentYearPrefix);
    }
    if (period === "all") {
      return true;
    }
    return dateStr.startsWith(currentMonthPrefix);
  });

  const totalSpent = periodExpenses.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
  const numBudget = Number(budget) || 0;
  const effectiveBudget = period === "year" ? numBudget * 12 : period === "all" ? (numBudget > 0 ? numBudget * 12 : 0) : numBudget;

  if (effectiveBudget <= 0) {
    return {
      spent: totalSpent,
      budget: 0,
      usedPct: 0,
      savedPct: 0,
      hasValidBudget: false,
      periodKey
    };
  }

  const usedPct = Math.max(0, (totalSpent / effectiveBudget) * 100);
  const savedPct = Math.max(0, Math.min(100, 100 - usedPct));

  return {
    spent: totalSpent,
    budget: effectiveBudget,
    usedPct,
    savedPct,
    hasValidBudget: true,
    periodKey
  };
}

/**
 * Syncs the authenticated user's real-time financial stats to the Firestore public leaderboard.
 * If user has opted out, deletes their public entries.
 */
export async function syncUserToLeaderboard({ user, expenses = [], budget = 0 }) {
  if (!db || !user || user.isGuest) return;

  const uid = user.canonicalId || user.rawUid || user.uid;
  if (!uid || uid.startsWith("guest_")) return;

  const optedIn = user.leaderboardOptIn !== false; // Opt-in by default
  const monthKey = getCurrentPeriodKey("month");
  const yearKey = getCurrentPeriodKey("year");
  const allKey = getCurrentPeriodKey("all");

  const monthDocId = `month_${monthKey}_${uid}`;
  const yearDocId = `year_${yearKey}_${uid}`;
  const allDocId = `all_${allKey}_${uid}`;

  try {
    if (!optedIn) {
      // Remove from public leaderboard if user opted out
      await deleteDoc(doc(db, "public_leaderboard", monthDocId)).catch(() => {});
      await deleteDoc(doc(db, "public_leaderboard", yearDocId)).catch(() => {});
      await deleteDoc(doc(db, "public_leaderboard", allDocId)).catch(() => {});
      return;
    }

    const monthStats = calculateUserLeaderboardStats(expenses, budget, "month");
    const yearStats = calculateUserLeaderboardStats(expenses, budget, "year");
    const allStats = calculateUserLeaderboardStats(expenses, budget, "all");

    // Only publish if user has a configured budget > 0
    if (monthStats.hasValidBudget) {
      const displayName = (user.leaderboardDisplayName || user.displayName || user.name || (user.email ? user.email.split("@")[0] : "Saver")).trim();
      const photoURL = user.photoURL || user.profileImage || null;
      const isPaidPremium = !!(user.isPaidPremium && (!user.premiumExpiresAt || new Date(user.premiumExpiresAt) > new Date()));

      await setDoc(
        doc(db, "public_leaderboard", monthDocId),
        {
          uid,
          name: displayName,
          photoURL,
          period: "month",
          periodKey: monthKey,
          spent: monthStats.spent,
          budget: monthStats.budget,
          usedPct: Math.round(monthStats.usedPct * 100) / 100,
          savedPct: Math.round(monthStats.savedPct * 100) / 100,
          isPaidPremium,
          optedIn: true,
          updatedAt: new Date().toISOString(),
          achievedAt: Date.now()
        },
        { merge: true }
      );

      await setDoc(
        doc(db, "public_leaderboard", yearDocId),
        {
          uid,
          name: displayName,
          photoURL,
          period: "year",
          periodKey: yearKey,
          spent: yearStats.spent,
          budget: yearStats.budget,
          usedPct: Math.round(yearStats.usedPct * 100) / 100,
          savedPct: Math.round(yearStats.savedPct * 100) / 100,
          isPaidPremium,
          optedIn: true,
          updatedAt: new Date().toISOString(),
          achievedAt: Date.now()
        },
        { merge: true }
      );

      await setDoc(
        doc(db, "public_leaderboard", allDocId),
        {
          uid,
          name: displayName,
          photoURL,
          period: "all",
          periodKey: allKey,
          spent: allStats.spent,
          budget: allStats.budget,
          usedPct: Math.round(allStats.usedPct * 100) / 100,
          savedPct: Math.round(allStats.savedPct * 100) / 100,
          isPaidPremium,
          optedIn: true,
          updatedAt: new Date().toISOString(),
          achievedAt: Date.now()
        },
        { merge: true }
      );
    }
  } catch (err) {
    console.warn("Leaderboard sync notice:", err?.message || err);
  }
}

/**
 * Subscribes to real-time leaderboard updates from Firestore for real registered users only.
 */
export function subscribeToLeaderboard(period = "month", currentUid = null, onUpdate = () => {}) {
  if (!db) {
    onUpdate([]);
    return () => {};
  }

  const periodKey = getCurrentPeriodKey(period);

  try {
    const q = query(
      collection(db, "public_leaderboard"),
      where("period", "==", period),
      where("periodKey", "==", periodKey)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rawEntries = [];
        snapshot.forEach((d) => {
          const data = d.data();
          if (data && data.uid && data.savedPct !== undefined) {
            rawEntries.push(data);
          }
        });

        // Deterministic multi-criteria sorting:
        // 1. Highest savedPct
        // 2. Lowest usedPct
        // 3. Earliest achievedAt timestamp
        rawEntries.sort((a, b) => {
          if (b.savedPct !== a.savedPct) {
            return b.savedPct - a.savedPct;
          }
          if (a.usedPct !== b.usedPct) {
            return a.usedPct - b.usedPct;
          }
          return (a.achievedAt || 0) - (b.achievedAt || 0);
        });

        // 1-indexed ranks and current user identification
        const ranked = rawEntries.map((entry, index) => ({
          ...entry,
          rank: index + 1,
          isCurrentUser: !!(currentUid && entry.uid === currentUid)
        }));

        onUpdate(ranked);
      },
      (error) => {
        console.warn("Leaderboard snapshot error:", error);
        onUpdate([]);
      }
    );

    return unsubscribe;
  } catch (err) {
    console.error("Failed to subscribe to leaderboard:", err);
    onUpdate([]);
    return () => {};
  }
}

/**
 * Checks if a reward for the given period has already been claimed by the user.
 */
export async function checkRewardClaimed(uid, periodKey) {
  if (!uid || !periodKey) return false;

  if (typeof window !== "undefined") {
    const local = localStorage.getItem(`expensy_lb_claimed_${periodKey}_${uid}`);
    if (local === "true") return true;
  }

  if (!db) return false;

  try {
    const claimDoc = await getDoc(doc(db, "leaderboard_rewards", `${periodKey}_${uid}`));
    if (claimDoc.exists()) {
      if (typeof window !== "undefined") {
        localStorage.setItem(`expensy_lb_claimed_${periodKey}_${uid}`, "true");
      }
      return true;
    }
  } catch (_) {}

  return false;
}

/**
 * Securely processes Top 3 Premium Reward Claim.
 * Grants 30 Days Full Premium, saves record to Firestore, and updates user entitlements across devices.
 */
export async function claimLeaderboardReward({ user, period = "month", rank, savedPct }) {
  if (!user || user.isGuest) {
    throw new Error("You must be signed in with an Expensy account to claim rewards.");
  }

  const uid = user.canonicalId || user.rawUid || user.uid;
  if (!uid || uid.startsWith("guest_")) {
    throw new Error("Guest accounts are not eligible for server-verified rewards.");
  }

  if (rank > 3 || savedPct <= 0) {
    throw new Error("Only Top 3 savers with positive savings are eligible for this reward.");
  }

  const periodKey = getCurrentPeriodKey(period);
  const claimDocId = `${periodKey}_${uid}`;

  // 1. Verify not already claimed in Firestore
  if (db) {
    const existing = await getDoc(doc(db, "leaderboard_rewards", claimDocId)).catch(() => null);
    if (existing && existing.exists()) {
      if (typeof window !== "undefined") {
        localStorage.setItem(`expensy_lb_claimed_${periodKey}_${uid}`, "true");
      }
      throw new Error("You have already claimed your reward for this period.");
    }
  }

  const now = new Date();
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 30); // 30 days Full Premium

  const claimRecord = {
    uid,
    periodKey,
    period,
    rank,
    savedPct,
    claimed: true,
    claimedAt: now.toISOString(),
    expiresAt: expiryDate.toISOString(),
    rewardType: "full_premium_30_days"
  };

  // 2. Write permanent claim record to Firestore
  if (db) {
    await setDoc(doc(db, "leaderboard_rewards", claimDocId), claimRecord);
  }

  // 3. Update User Entitlements in StorageService & Firestore
  const updatedUser = await StorageService.updateUser({
    isPaidPremium: true,
    membershipTier: "premium",
    premiumSource: "leaderboard_reward",
    premiumClaimedAt: now.toISOString(),
    premiumExpiresAt: expiryDate.toISOString(),
    premiumClaimedPeriod: periodKey
  });

  if (typeof window !== "undefined") {
    localStorage.setItem(`expensy_lb_claimed_${periodKey}_${uid}`, "true");
    localStorage.setItem("expensy_user_tier", "premium");
    localStorage.setItem(`expensy_user_tier_${uid}`, "premium");
    localStorage.setItem(`expensy_tier_expires_at_${uid}`, expiryDate.toISOString());
    window.dispatchEvent(new Event("user-updated"));
    window.dispatchEvent(new Event("storage-updated"));
  }

  return {
    success: true,
    expiresAt: expiryDate.toISOString(),
    user: updatedUser
  };
}
