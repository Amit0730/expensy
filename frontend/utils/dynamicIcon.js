// frontend/utils/dynamicIcon.js
import { Capacitor, registerPlugin } from "@capacitor/core";
import { getUserMembershipTier } from "./entitlements.js";

// Lazy-register AppIconPlugin with Capacitor bridge
let _appIconPlugin = null;
function getAppIconPlugin() {
  if (!_appIconPlugin && typeof window !== "undefined") {
    try {
      _appIconPlugin = registerPlugin("AppIconPlugin");
    } catch (e) {
      console.warn("AppIconPlugin registration notice:", e);
    }
  }
  return _appIconPlugin;
}

let _lastSyncedIcon = null;

/**
 * Returns the currently active launcher icon ('standard' | 'premium').
 */
export async function getActiveAppIcon() {
  if (typeof window === "undefined") return "standard";

  if (Capacitor.isNativePlatform()) {
    try {
      const plugin = getAppIconPlugin();
      if (plugin?.getIcon) {
        const res = await plugin.getIcon();
        if (res?.icon) {
          return res.icon;
        }
      }
    } catch (_) {}
  }

  return _lastSyncedIcon || "standard";
}

/**
 * Synchronizes the native launcher app icon with the user's verified membership tier.
 * 
 * - Active Paid Member (Full Premium / AI & Smart) -> Expensy Premium Logo
 * - Free / Non-Member / Guest / Logged Out / Expired -> Standard Expensy Logo
 * 
 * Single source of truth: getUserMembershipTier(user)
 */
export async function syncAppIcon(user) {
  if (typeof window === "undefined") return "standard";

  try {
    const tier = getUserMembershipTier(user);
    const isPaidActive = (tier === "premium" || tier === "smart");
    const targetIcon = isPaidActive ? "premium" : "standard";

    if (_lastSyncedIcon === targetIcon) {
      return targetIcon; // Already in desired state
    }
    _lastSyncedIcon = targetIcon;

    // If on native Android / iOS, trigger dynamic icon switch
    if (Capacitor.isNativePlatform()) {
      const plugin = getAppIconPlugin();
      if (plugin?.setIcon) {
        try {
          const res = await plugin.setIcon({ name: targetIcon });
          window.dispatchEvent(
            new CustomEvent("expensy-app-icon-changed", {
              detail: { icon: targetIcon, tier, changed: res?.changed }
            })
          );
          return targetIcon;
        } catch (err) {
          console.warn("Native app icon switch notice:", err);
        }
      }
    }

    window.dispatchEvent(
      new CustomEvent("expensy-app-icon-changed", {
        detail: { icon: targetIcon, tier, changed: true }
      })
    );

    return targetIcon;
  } catch (e) {
    console.warn("syncAppIcon error:", e);
    return "standard";
  }
}

