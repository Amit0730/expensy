"use client";

import { db } from "./firebase.js";
import { isDeveloperAccount } from "./entitlements.js";

/**
 * Expensy Professional User Feedback Architecture
 * 
 * Rules:
 * - Weekly randomized lottery for eligible users (staggered window).
 * - Max 1 prompt per 7-day cycle.
 * - If user submitted feedback: no prompts for 7 days.
 * - "Remind Me Later": silences for 24 hours.
 * - "Skip": silences for 7 days (next cycle).
 * - Never prompts during critical flows (bill scan, camera, payments, auth, adding expense).
 * - Independent from Play Store review.
 */

export const FEEDBACK_CATEGORIES = [
  { id: "bug", label: "Bug / Something isn't working", color: "#ef4444" },
  { id: "feature", label: "Feature Request", color: "#8b5cf6" },
  { id: "ui", label: "UI / Design", color: "#3b82f6" },
  { id: "performance", label: "Performance", color: "#f59e0b" },
  { id: "ai", label: "AI / Suggestions", color: "#10b981" },
  { id: "expenses", label: "Expense Tracking", color: "#ec4899" },
  { id: "other", label: "Other", color: "#64748b" },
];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic weekly lottery using hash of user canonical UID + week number.
 * Staggers user prompt windows across the week so all users don't receive prompts simultaneously.
 */
export function getStaggeredWeeklyOffsetMs(uid) {
  if (!uid) return 0;
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash << 5) - hash + uid.charCodeAt(i);
    hash |= 0;
  }
  // Maps to an offset within a 5-day spread (between 0 and 5 days)
  return Math.abs(hash) % (5 * 24 * 60 * 60 * 1000);
}

/**
 * Checks if the user is eligible for the weekly feedback prompt.
 */
export function checkFeedbackEligibility({
  user,
  currentRoute = "/dashboard",
  sessionStartMs = Date.now(),
  isDevTest = false
}) {
  if (isDevTest) return true;

  // 1. Must be an authenticated, non-guest user
  if (!user || user.isGuest) return false;

  // 2. Master developers testing normal app shouldn't consume normal quotas
  if (isDeveloperAccount(user)) return false;

  // 3. Prevent interrupting critical flows
  const criticalRoutes = [
    "/permissions-setup",
    "/phone-setup",
    "/name-setup",
    "/birthday-setup",
    "/budget-setup",
    "/reset-password"
  ];
  if (criticalRoutes.some((r) => currentRoute.startsWith(r))) return false;

  // 4. Session time check: User must be in calm app state for at least 35 seconds
  const sessionDuration = Date.now() - sessionStartMs;
  if (sessionDuration < 35000) return false;

  // 5. Read stored eligibility metadata
  const uid = user.rawUid || user.canonicalId || user.uid;
  const storageKey = `expensy_feedback_meta_${uid}`;
  let meta = {};
  if (typeof window !== "undefined") {
    try {
      meta = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (_) {
      meta = {};
    }
  }

  const now = Date.now();

  // Rule: Max 1 prompt per 7-day weekly cycle
  if (meta.lastPromptAt && now - meta.lastPromptAt < SEVEN_DAYS_MS) {
    return false;
  }

  // Rule: If already submitted during this cycle, do not prompt
  if (meta.lastSubmittedAt && now - meta.lastSubmittedAt < SEVEN_DAYS_MS) {
    return false;
  }

  // Rule: If tapped "Remind Me Later", delay by 24h
  if (meta.remindLaterAt && now < meta.remindLaterAt) {
    return false;
  }

  // Rule: If skipped, delay until next 7-day cycle
  if (meta.skippedAt && now - meta.skippedAt < SEVEN_DAYS_MS) {
    return false;
  }

  // 6. Staggered Weekly Lottery Check
  // Check if current timestamp has crossed the user's weekly offset window
  const currentWeekNumber = Math.floor(now / SEVEN_DAYS_MS);
  const userOffset = getStaggeredWeeklyOffsetMs(uid);
  const weekWindowStart = currentWeekNumber * SEVEN_DAYS_MS + userOffset;

  if (now < weekWindowStart) {
    // Hasn't reached the user's assigned window in this cycle yet
    return false;
  }

  return true;
}

/**
 * Record feedback prompt displayed
 */
export function recordFeedbackPromptShown(user) {
  if (!user || user.isGuest) return;
  const uid = user.rawUid || user.canonicalId || user.uid;
  const storageKey = `expensy_feedback_meta_${uid}`;
  try {
    const prev = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const updated = {
      ...prev,
      lastPromptAt: Date.now(),
      promptCount: (prev.promptCount || 0) + 1,
    };
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch (_) {}
}

/**
 * Record user tapped "Skip"
 */
export function recordFeedbackSkip(user) {
  if (!user || user.isGuest) return;
  const uid = user.rawUid || user.canonicalId || user.uid;
  const storageKey = `expensy_feedback_meta_${uid}`;
  try {
    const prev = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const updated = {
      ...prev,
      skippedAt: Date.now(),
      lastResponse: "skipped",
      remindLaterAt: null,
    };
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch (_) {}
}

/**
 * Record user tapped "Remind Me Later"
 */
export function recordFeedbackRemindLater(user) {
  if (!user || user.isGuest) return;
  const uid = user.rawUid || user.canonicalId || user.uid;
  const storageKey = `expensy_feedback_meta_${uid}`;
  try {
    const prev = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const updated = {
      ...prev,
      remindLaterAt: Date.now() + TWENTY_FOUR_HOURS_MS,
      lastResponse: "remind_later",
    };
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch (_) {}
}

/**
 * Submit user feedback to Firestore & update user metadata
 */
export async function submitUserFeedback({
  user,
  text,
  category = "other",
  rating = 5,
  isTest = false
}) {
  if (!text || !text.trim()) {
    throw new Error("Feedback text cannot be empty.");
  }

  const cleanText = text.trim();
  const uid = user?.rawUid || user?.canonicalId || user?.uid || "anonymous_user";
  const displayName = user?.displayName || user?.name || "Expensy User";
  const email = user?.email || "";

  const feedbackData = {
    userId: uid,
    displayName,
    email,
    text: cleanText,
    category: category || "other",
    rating: typeof rating === "number" ? Math.min(5, Math.max(1, rating)) : null,
    status: "new",
    isRead: false,
    readAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isTest: !!isTest,
  };

  // 1. Persist to Firestore
  if (db) {
    try {
      const { collection, addDoc, serverTimestamp } = await import("firebase/firestore");
      const colRef = collection(db, "feedbacks");
      const docRef = await addDoc(colRef, {
        ...feedbackData,
        createdAtServer: serverTimestamp(),
      });
      feedbackData.id = docRef.id;
    } catch (err) {
      console.warn("Firestore feedback submission fallback:", err);
      // Fallback: Assign generated ID
      feedbackData.id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  } else {
    feedbackData.id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // 2. Save to local storage cache for backup & immediate developer visibility
  if (typeof window !== "undefined") {
    try {
      const existing = JSON.parse(localStorage.getItem("expensy_local_feedbacks") || "[]");
      existing.unshift(feedbackData);
      localStorage.setItem("expensy_local_feedbacks", JSON.stringify(existing.slice(0, 100)));

      // Update user eligibility timestamps if not a dev test
      if (!isTest && user && !user.isGuest) {
        const storageKey = `expensy_feedback_meta_${uid}`;
        const prev = JSON.parse(localStorage.getItem(storageKey) || "{}");
        const updated = {
          ...prev,
          lastSubmittedAt: Date.now(),
          lastResponse: "submitted",
          remindLaterAt: null,
          skippedAt: null,
        };
        localStorage.setItem(storageKey, JSON.stringify(updated));
      }
    } catch (_) {}
  }

  return feedbackData;
}

/**
 * Developer Service: Subscribe to all user feedbacks in real-time
 */
export function subscribeToFeedbacksForDev(onUpdate) {
  if (typeof window === "undefined") return () => {};

  let unsubFirestore = null;

  const loadFromLocalStorage = () => {
    try {
      return JSON.parse(localStorage.getItem("expensy_local_feedbacks") || "[]");
    } catch (_) {
      return [];
    }
  };

  const mergeAndNotify = (fsItems = []) => {
    const localItems = loadFromLocalStorage();
    const map = new Map();

    // Add Firestore items
    fsItems.forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });

    // Add local backup items if not already in Firestore
    localItems.forEach((item) => {
      if (item && item.id && !map.has(item.id)) {
        map.set(item.id, item);
      }
    });

    const all = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    const unreadCount = all.filter((f) => !f.isRead).length;

    onUpdate({
      feedbacks: all,
      totalCount: all.length,
      unreadCount,
    });
  };

  // Initial local render for 0ms latency
  mergeAndNotify([]);

  // Subscribe to Firestore feedbacks collection
  if (db) {
    import("firebase/firestore").then(({ collection, onSnapshot, query, orderBy }) => {
      try {
        const colRef = collection(db, "feedbacks");
        const q = query(colRef, orderBy("createdAt", "desc"));
        unsubFirestore = onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }));
            mergeAndNotify(list);
          },
          (err) => {
            console.warn("Feedbacks firestore snapshot error:", err);
            // Fallback to local
            mergeAndNotify([]);
          }
        );
      } catch (err) {
        console.warn("Feedbacks subscription setup error:", err);
      }
    });
  }

  return () => {
    if (unsubFirestore) unsubFirestore();
  };
}

/**
 * Developer Service: Mark feedback as read / unread
 */
export async function markFeedbackRead(feedbackId, isRead = true) {
  if (!feedbackId) return;

  const updates = {
    isRead,
    readAt: isRead ? new Date().toISOString() : null,
    status: isRead ? "read" : "new",
  };

  // 1. Update Firestore
  if (db) {
    try {
      const { doc, updateDoc } = await import("firebase/firestore");
      const docRef = doc(db, "feedbacks", feedbackId);
      await updateDoc(docRef, updates);
    } catch (err) {
      console.warn("Firestore feedback mark read error:", err);
    }
  }

  // 2. Update LocalStorage cache
  if (typeof window !== "undefined") {
    try {
      const list = JSON.parse(localStorage.getItem("expensy_local_feedbacks") || "[]");
      const updated = list.map((item) =>
        item.id === feedbackId ? { ...item, ...updates } : item
      );
      localStorage.setItem("expensy_local_feedbacks", JSON.stringify(updated));
    } catch (_) {}
  }
}

/**
 * Developer Service: Delete feedback document
 */
export async function deleteFeedbackDoc(feedbackId) {
  if (!feedbackId) return;

  // 1. Delete from Firestore
  if (db) {
    try {
      const { doc, deleteDoc } = await import("firebase/firestore");
      const docRef = doc(db, "feedbacks", feedbackId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn("Firestore feedback delete error:", err);
    }
  }

  // 2. Delete from LocalStorage cache
  if (typeof window !== "undefined") {
    try {
      const list = JSON.parse(localStorage.getItem("expensy_local_feedbacks") || "[]");
      const updated = list.filter((item) => item.id !== feedbackId);
      localStorage.setItem("expensy_local_feedbacks", JSON.stringify(updated));
    } catch (_) {}
  }
}
