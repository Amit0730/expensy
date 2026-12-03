"use client";

import { Capacitor } from "@capacitor/core";

export const CURRENT_APP_VERSION = "1.2.9";

/**
 * Compare two semver strings (e.g. "1.2.1" vs "1.3.0")
 * Returns true if latest > current
 */
export function isVersionNewer(current, latest) {
  if (!current || !latest) return false;
  const parse = (v) => v.split(".").map((n) => parseInt(n, 10) || 0);
  const c = parse(current);
  const l = parse(latest);

  for (let i = 0; i < Math.max(c.length, l.length); i++) {
    const currNum = c[i] || 0;
    const latestNum = l[i] || 0;
    if (latestNum > currNum) return true;
    if (latestNum < currNum) return false;
  }
  return false;
}

/**
 * Check if a new version is available from remote config / Firestore / version.json
 */
export async function checkAppUpdate() {
  try {
    // 1. Try fetching from Firestore config doc if available
    try {
      const { db } = await import("./firebase");
      const { doc, getDoc } = await import("firebase/firestore");
      if (db) {
        const snap = await getDoc(doc(db, "config", "app_version"));
        if (snap.exists()) {
          const remoteData = snap.data();
          const latestVersion = remoteData.latestVersion || CURRENT_APP_VERSION;
          const updateUrl = remoteData.updateUrl || "https://play.google.com/store/apps/details?id=com.expensy.app";
          const releaseNotes = remoteData.releaseNotes || "New features and performance improvements!";
          return {
            hasUpdate: isVersionNewer(CURRENT_APP_VERSION, latestVersion),
            currentVersion: CURRENT_APP_VERSION,
            latestVersion,
            updateUrl,
            releaseNotes
          };
        }
      }
    } catch (_) {}

    // 2. Try fetching from local static public/version.json
    if (typeof window !== "undefined") {
      const res = await fetch("/version.json").catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        return {
          hasUpdate: isVersionNewer(CURRENT_APP_VERSION, data.latestVersion),
          currentVersion: CURRENT_APP_VERSION,
          latestVersion: data.latestVersion,
          updateUrl: data.updateUrl || "https://play.google.com/store/apps/details?id=com.expensy.app",
          releaseNotes: data.releaseNotes || "Performance enhancements & new AI features."
        };
      }
    }

    return {
      hasUpdate: false,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION,
      updateUrl: "https://play.google.com/store/apps/details?id=com.expensy.app",
      releaseNotes: ""
    };
  } catch (e) {
    console.warn("Version check notice:", e);
    return {
      hasUpdate: false,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION
    };
  }
}

/**
 * Trigger update action (Redirects to Play Store / App Store / Download link)
 */
export function openAppUpdateStore(updateUrl) {
  if (typeof window === "undefined") return;
  const defaultUrl = Capacitor.getPlatform() === "ios"
    ? "https://apps.apple.com/app/expensy/id123456789"
    : "https://play.google.com/store/apps/details?id=com.expensy.app";

  const targetUrl = updateUrl || defaultUrl;
  window.open(targetUrl, "_blank");
}
