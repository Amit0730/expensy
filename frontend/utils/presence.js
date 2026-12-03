"use client";

import { db } from "./firebase.js";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// Presence Timeout Threshold: 60 seconds (1 minute)
export const PRESENCE_TIMEOUT_MS = 60 * 1000;
// Heartbeat Interval: 30 seconds
export const HEARTBEAT_INTERVAL_MS = 30 * 1000;

let heartbeatTimer = null;
let currentPresenceUid = null;

/**
 * Initializes and starts real-time presence heartbeat for the authenticated user.
 */
export function startPresenceHeartbeat(user) {
  if (typeof window === "undefined" || !user || user.isGuest) return;
  const uid = user.rawUid || user.canonicalId || user.uid;
  if (!uid || uid === "anon" || uid.startsWith("guest_")) return;

  // Stop any existing timer for different UID
  if (heartbeatTimer && currentPresenceUid && currentPresenceUid !== uid) {
    stopPresenceHeartbeat(currentPresenceUid);
  }

  currentPresenceUid = uid;

  const sendHeartbeat = async (isOnline = true) => {
    if (!db || !currentPresenceUid) return;
    try {
      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const presenceDocRef = doc(db, "presence", currentPresenceUid);

      await setDoc(
        presenceDocRef,
        {
          uid: currentPresenceUid,
          email: (user.email || "").toLowerCase().trim(),
          isOnline: isOnline,
          lastHeartbeat: now,
          lastSeen: nowIso,
          lastActiveAt: nowIso,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("[PRESENCE] Heartbeat ping notice:", err?.message);
    }
  };

  // 1. Initial Heartbeat Ping
  sendHeartbeat(true);

  // 2. Set Recurring Heartbeat Interval (every 25 seconds)
  if (!heartbeatTimer) {
    heartbeatTimer = setInterval(() => {
      sendHeartbeat(true);
    }, 25000);
  }

  // 3. Attach Window / Lifecycle Event Listeners
  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      sendHeartbeat(true);
    }
  };

  const handleFocus = () => {
    sendHeartbeat(true);
  };

  window.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("focus", handleFocus);
}

/**
 * Stops the presence heartbeat and marks user offline immediately (e.g. on Logout / Account Switch).
 */
export async function stopPresenceHeartbeat(explicitUid = null) {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  const targetUid = explicitUid || currentPresenceUid;
  currentPresenceUid = null;

  if (targetUid && db) {
    try {
      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const presenceDocRef = doc(db, "presence", targetUid);
      await setDoc(
        presenceDocRef,
        {
          isOnline: false,
          lastSeen: nowIso,
          lastActiveAt: nowIso,
          lastHeartbeat: now,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (_) {}
  }
}

/**
 * Evaluates whether a user is genuinely "Active now" or relative "Last seen..." based on their presence record
 * and historical session data fallback.
 */
export function evaluatePresenceStatus(presenceRecord, userFallbackData = null) {
  const now = Date.now();

  const lastHeartbeat = presenceRecord && typeof presenceRecord.lastHeartbeat === "number"
    ? presenceRecord.lastHeartbeat
    : (presenceRecord?.lastHeartbeat ? new Date(presenceRecord.lastHeartbeat).getTime() : 0);

  const diffMs = now - lastHeartbeat;
  const isWithinThreshold = diffMs >= 0 && diffMs <= PRESENCE_TIMEOUT_MS;

  // Genuine Active Now: must have isOnline === true AND heartbeat within 60s
  if (presenceRecord?.isOnline === true && isWithinThreshold) {
    return {
      isOnline: true,
      statusLabel: "Active now",
      lastSeenLabel: "Just now",
      badgeColor: "#10b981"
    };
  }

  // Calculate Last Seen formatted text from presence or fallback session history
  let lastSeenLabel = "Never";
  const rawLastSeen = presenceRecord?.lastSeen ||
    presenceRecord?.lastActiveAt ||
    (lastHeartbeat > 0 ? new Date(lastHeartbeat).toISOString() : null) ||
    userFallbackData?.lastActiveAt ||
    userFallbackData?.lastLoginAt ||
    userFallbackData?.updatedAt ||
    null;

  if (rawLastSeen) {
    try {
      const d = typeof rawLastSeen === "object" && rawLastSeen.toDate ? rawLastSeen.toDate() : new Date(rawLastSeen);
      if (!isNaN(d.getTime())) {
        const timeDiffMs = now - d.getTime();
        const minsAgo = Math.floor(timeDiffMs / (60 * 1000));
        const hoursAgo = Math.floor(minsAgo / 60);
        const daysAgo = Math.floor(hoursAgo / 24);

        if (minsAgo < 1) {
          lastSeenLabel = "Just now";
        } else if (minsAgo < 2) {
          lastSeenLabel = "1 min ago";
        } else if (minsAgo < 60) {
          lastSeenLabel = `${minsAgo} mins ago`;
        } else if (hoursAgo < 24) {
          const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
          lastSeenLabel = `Today at ${timeStr}`;
        } else if (daysAgo === 1) {
          const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
          lastSeenLabel = `Yesterday at ${timeStr}`;
        } else {
          const dateStr = d.toLocaleDateString([], { month: "short", day: "numeric" });
          const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
          lastSeenLabel = `${dateStr} at ${timeStr}`;
        }
      }
    } catch (_) {}
  }

  return {
    isOnline: false,
    statusLabel: "Offline",
    lastSeenLabel: lastSeenLabel,
    badgeColor: "#64748b"
  };
}
