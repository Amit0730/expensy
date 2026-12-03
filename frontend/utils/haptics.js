"use client";

import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { getUserMembershipTier, isDeveloperAccount, hasActiveSubscription } from "./entitlements.js";

// ── Standard Haptic Types ───────────────────────────────────────────────────
export const HapticType = {
  LIGHT: "LIGHT",         // Normal button taps, chips, toggles, back button, nav tabs
  MEDIUM: "MEDIUM",       // Primary buttons, FAB, save expense, confirm action
  HEAVY: "HEAVY",         // Critical actions, deletions, irreversible changes
  SUCCESS: "SUCCESS",     // Success notification: Transaction saved, goal met, payment complete
  WARNING: "WARNING",     // Warning notification: Budget threshold alert
  ERROR: "ERROR",         // Error notification: Validation error, scan failure, payment fail
  SELECTION: "SELECTION", // Date/birthday wheel snap, slider increments
};

// ── Anti-Duplicate Throttling & Debounce State ──────────────────────────────
let lastHapticTimestamp = 0;
let lastHapticType = null;
const THROTTLE_IMPACT_MS = 25;
const THROTTLE_NOTIFICATION_MS = 60;

// High performance in-memory cache for haptics entitlement & settings
let _cachedAllowed = null;
let _lastAllowedCheckTime = 0;
let _cachedActiveUid = null;
let _lastUidCheckTime = 0;

if (typeof window !== "undefined") {
  window.addEventListener("user-switched", () => {
    _cachedAllowed = null;
    _cachedActiveUid = null;
  });
  window.addEventListener("storage", () => {
    _cachedAllowed = null;
    _cachedActiveUid = null;
  });
}

/**
 * Invalidate cached haptics state
 */
export function invalidateHapticsCache() {
  _cachedAllowed = null;
  _cachedActiveUid = null;
  _lastAllowedCheckTime = 0;
}

/**
 * Get active UID safely from memory or storage
 */
function getActiveUid(user = null) {
  if (user?.rawUid || user?.canonicalId || user?.uid) {
    return user.rawUid || user.canonicalId || user.uid;
  }
  const now = Date.now();
  if (_cachedActiveUid && now - _lastUidCheckTime < 2000) {
    return _cachedActiveUid;
  }
  if (typeof window === "undefined") return null;
  try {
    const cached = localStorage.getItem("expensy_cached_user");
    if (cached) {
      const parsed = JSON.parse(cached);
      _cachedActiveUid = parsed?.rawUid || parsed?.canonicalId || parsed?.uid || null;
      _lastUidCheckTime = now;
      return _cachedActiveUid;
    }
  } catch (_) {}
  return null;
}

/**
 * Checks if current user is entitled to Premium Haptics (AI & Smart, Full Premium, or Developer)
 */
export function isHapticEligible(user = null) {
  if (typeof window === "undefined") return false;
  try {
    let activeUser = user;
    if (!activeUser) {
      const cached = localStorage.getItem("expensy_cached_user");
      if (cached) {
        try { activeUser = JSON.parse(cached); } catch (_) {}
      }
    }

    if (activeUser) {
      if (activeUser.isGuest) return false;
      if (isDeveloperAccount(activeUser)) return true;
      return hasActiveSubscription(activeUser);
    }

    const uid = getActiveUid(user);

    // Check UID-scoped tier in localStorage
    if (uid && uid !== "anon" && !uid.startsWith("guest_")) {
      const localTier = localStorage.getItem(`expensy_user_tier_${uid}`);
      const localExpiry = localStorage.getItem(`expensy_tier_expires_at_${uid}`);
      if (localTier === "smart" || localTier === "premium") {
        if (localExpiry) {
          const expDate = new Date(localExpiry);
          if (!isNaN(expDate.getTime()) && expDate.getTime() < Date.now()) {
            return false;
          }
        }
        return true;
      }
    }
  } catch (_) {}
  return false;
}

/**
 * Checks whether haptic feedback is allowed:
 * 1. System accessibility: respects prefers-reduced-motion
 * 2. User setting: 'expensy_haptics_enabled_${uid}' !== 'false'
 * 3. Premium entitlement check (Smart / Premium / Developer)
 */
export function checkIsHapticsAllowed(user = null) {
  if (typeof window === "undefined") return false;

  const now = Date.now();
  if (!user && _cachedAllowed !== null && now - _lastAllowedCheckTime < 1500) {
    return _cachedAllowed;
  }

  // 1. System accessibility: Respect user's reduced motion setting
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (!user) { _cachedAllowed = false; _lastAllowedCheckTime = now; }
      return false;
    }
  } catch (_) {}

  const uid = getActiveUid(user);

  // 2. User toggle preference in Settings (UID-scoped, defaults to true)
  try {
    if (uid) {
      const userSetting = localStorage.getItem(`expensy_haptics_enabled_${uid}`);
      if (userSetting === "false") {
        if (!user) { _cachedAllowed = false; _lastAllowedCheckTime = now; }
        return false;
      }
    }
    if (localStorage.getItem("expensy_haptics_enabled") === "false") {
      if (!user) { _cachedAllowed = false; _lastAllowedCheckTime = now; }
      return false;
    }
  } catch (_) {}

  // 3. Premium tier gating (Only for Smart / Premium / Dev users)
  const eligible = isHapticEligible(user);
  if (!user) {
    _cachedAllowed = eligible;
    _lastAllowedCheckTime = now;
  }
  return eligible;
}

/**
 * Check if haptics is enabled in user settings
 */
export function isHapticsEnabled(user = null) {
  if (typeof window === "undefined") return true;
  const uid = getActiveUid(user);
  try {
    if (uid) {
      const userVal = localStorage.getItem(`expensy_haptics_enabled_${uid}`);
      if (userVal !== null) return userVal !== "false";
    }
    return localStorage.getItem("expensy_haptics_enabled") !== "false";
  } catch (_) {
    return true;
  }
}

/**
 * Set haptics enabled/disabled in settings and sync to Firestore
 */
export async function setHapticsEnabled(enabled, user = null) {
  if (typeof window === "undefined") return;
  const boolVal = Boolean(enabled);
  invalidateHapticsCache();
  const uid = getActiveUid(user);

  try {
    localStorage.setItem("expensy_haptics_enabled", String(boolVal));
    if (uid) {
      localStorage.setItem(`expensy_haptics_enabled_${uid}`, String(boolVal));
    }

    if (boolVal && isHapticEligible(user)) {
      hapticLight();
    }

    // Sync to Firestore under user settings
    if (uid && uid !== "anon" && !uid.startsWith("guest_")) {
      try {
        const { db } = await import("./firebase.js");
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        if (db) {
          await setDoc(doc(db, "users", uid), {
            settings: { hapticFeedbackEnabled: boolVal },
            hapticFeedbackEnabled: boolVal,
            updatedAt: serverTimestamp()
          }, { merge: true });
        }
      } catch (_) {}
    }
  } catch (_) {}
}

/**
 * Core Native Tactile Execution Engine
 * Supports Android Native LRA Actuator Plugin, iOS Taptic Engine, @capacitor/haptics, and Web Vibration.
 */
async function executeHaptic(type) {
  if (!checkIsHapticsAllowed()) {
    return;
  }

  const now = Date.now();
  const throttleLimit = (type === HapticType.SUCCESS || type === HapticType.WARNING || type === HapticType.ERROR)
    ? THROTTLE_NOTIFICATION_MS
    : THROTTLE_IMPACT_MS;

  if (now - lastHapticTimestamp < throttleLimit && lastHapticType === type) {
    return;
  }

  lastHapticTimestamp = now;
  lastHapticType = type;

  const isNative = Capacitor.isNativePlatform();

  // ── 1. Android Native LRA & Hardware Vibrator ──────────────────────────────
  if (isNative && Capacitor.getPlatform() === "android") {
    try {
      const NativeHaptics = registerPlugin("NativeHapticsPlugin");
      if (NativeHaptics && typeof NativeHaptics.performHaptic === "function") {
        await NativeHaptics.performHaptic({ type });
        return;
      }
    } catch (_) {}

    // Fallback to standard @capacitor/haptics
    try {
      if (type === HapticType.SUCCESS || type === HapticType.WARNING || type === HapticType.ERROR) {
        const notifMap = {
          [HapticType.SUCCESS]: NotificationType.Success,
          [HapticType.WARNING]: NotificationType.Warning,
          [HapticType.ERROR]: NotificationType.Error
        };
        await Haptics.notification({ type: notifMap[type] || NotificationType.Success });
      } else {
        const styleMap = {
          [HapticType.LIGHT]: ImpactStyle.Light,
          [HapticType.MEDIUM]: ImpactStyle.Medium,
          [HapticType.HEAVY]: ImpactStyle.Heavy,
          [HapticType.SELECTION]: ImpactStyle.Light
        };
        await Haptics.impact({ style: styleMap[type] || ImpactStyle.Light });
      }
      return;
    } catch (_) {
      try {
        const dur = type === HapticType.HEAVY ? 35 : (type === HapticType.MEDIUM ? 20 : 12);
        await Haptics.vibrate({ duration: dur });
        return;
      } catch (_) {}
    }
  }

  // ── 2. iOS Native Implementation (Apple Taptic Engine) ──────────────────────
  if (isNative && Capacitor.getPlatform() === "ios") {
    try {
      switch (type) {
        case HapticType.LIGHT:
          await Haptics.impact({ style: ImpactStyle.Light });
          return;
        case HapticType.MEDIUM:
          await Haptics.impact({ style: ImpactStyle.Medium });
          return;
        case HapticType.HEAVY:
          await Haptics.impact({ style: ImpactStyle.Heavy });
          return;
        case HapticType.SUCCESS:
          await Haptics.notification({ type: NotificationType.Success });
          return;
        case HapticType.WARNING:
          await Haptics.notification({ type: NotificationType.Warning });
          return;
        case HapticType.ERROR:
          await Haptics.notification({ type: NotificationType.Error });
          return;
        case HapticType.SELECTION:
          await Haptics.selectionChanged();
          return;
        default:
          await Haptics.impact({ style: ImpactStyle.Light });
          return;
      }
    } catch (_) {}
  }

  // ── 3. Web & PWA Mobile Fallback (navigator.vibrate) ────────────────────────
  if (typeof window !== "undefined" && window.navigator && typeof window.navigator.vibrate === "function") {
    try {
      switch (type) {
        case HapticType.LIGHT:
          window.navigator.vibrate(10);
          break;
        case HapticType.MEDIUM:
          window.navigator.vibrate(20);
          break;
        case HapticType.HEAVY:
          window.navigator.vibrate(35);
          break;
        case HapticType.SUCCESS:
          window.navigator.vibrate([15, 35, 15]);
          break;
        case HapticType.WARNING:
          window.navigator.vibrate([18, 40, 18]);
          break;
        case HapticType.ERROR:
          window.navigator.vibrate([25, 35, 25]);
          break;
        case HapticType.SELECTION:
          window.navigator.vibrate(8);
          break;
        default:
          window.navigator.vibrate(12);
      }
    } catch (_) {}
  }
}

// ── Centralized HapticService Object ─────────────────────────────────────────
export const HapticService = {
  trigger: (type) => executeHaptic(type),
  light: () => executeHaptic(HapticType.LIGHT),
  medium: () => executeHaptic(HapticType.MEDIUM),
  heavy: () => executeHaptic(HapticType.HEAVY),
  success: () => executeHaptic(HapticType.SUCCESS),
  warning: () => executeHaptic(HapticType.WARNING),
  error: () => executeHaptic(HapticType.ERROR),
  selection: () => executeHaptic(HapticType.SELECTION),
  isEligible: (user) => isHapticEligible(user),
  isEnabled: (user) => isHapticsEnabled(user),
  setEnabled: (enabled, user) => setHapticsEnabled(enabled, user),
  isAllowed: (user) => checkIsHapticsAllowed(user)
};

// ── Named Shorthand Exports (Universal Compatibility) ───────────────────────
export function hapticLight() {
  HapticService.light();
}

export function hapticMedium() {
  HapticService.medium();
}

export function hapticHeavy() {
  HapticService.heavy();
}

export function hapticSuccess() {
  HapticService.success();
}

export function hapticWarning() {
  HapticService.warning();
}

export function hapticError() {
  HapticService.error();
}

export function hapticSelection() {
  HapticService.selection();
}

export function hapticVibrate(durationMs = 12) {
  if (durationMs <= 10) {
    hapticLight();
  } else if (durationMs <= 20) {
    hapticMedium();
  } else if (durationMs <= 25) {
    hapticSuccess();
  } else if (durationMs <= 30) {
    hapticWarning();
  } else {
    hapticHeavy();
  }
}

export default HapticService;
