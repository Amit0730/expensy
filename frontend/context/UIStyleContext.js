// frontend/context/UIStyleContext.js
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "./AuthContext";
import { StorageService } from "../utils/storage";
import { DEFAULT_UI_STYLE, isValidUIStyle, applyUIStyleToDOM } from "../utils/uiStyles";
import { getUserMembershipTier } from "../utils/entitlements";

const UIStyleContext = createContext({
  activeStyle: DEFAULT_UI_STYLE,
  previewStyle: DEFAULT_UI_STYLE,
  isPremiumAllowed: false,
  setPreviewStyle: () => {},
  applyUIStyle: async () => {},
  resetUIStyle: async () => {},
});

export function UIStyleProvider({ children }) {
  const { user, loading, isDeveloper } = useAuth();

  const [activeStyle, setActiveStyle] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expensy_ui_style");
      if (saved && isValidUIStyle(saved)) return saved;
    }
    return DEFAULT_UI_STYLE;
  });
  const [previewStyle, setPreviewStyle] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expensy_ui_style");
      if (saved && isValidUIStyle(saved)) return saved;
    }
    return DEFAULT_UI_STYLE;
  });

  const activeUidRef = useRef(null);
  const lastLoadedUidRef = useRef(Symbol("initial"));

  // Check premium entitlement
  const isPremiumAllowed = Boolean(
    isDeveloper ||
    (user && !user.isGuest && (getUserMembershipTier(user) === "premium" || getUserMembershipTier(user) === "smart" || user.isPaidPremium))
  );

  /**
   * Load UI style for the authenticated user
   */
  const loadUIStyleForUser = useCallback(async (targetUid, force = false) => {
    if (!force && lastLoadedUidRef.current === targetUid) {
      return;
    }
    lastLoadedUidRef.current = targetUid;

    if (!targetUid || targetUid === "anon" || targetUid.startsWith("guest_")) {
      const guestStyle = localStorage.getItem("expensy_ui_style_guest") || localStorage.getItem("expensy_ui_style");
      const validGuestStyle = isValidUIStyle(guestStyle) ? guestStyle : DEFAULT_UI_STYLE;
      setActiveStyle(validGuestStyle);
      setPreviewStyle(validGuestStyle);
      applyUIStyleToDOM(validGuestStyle);
      return;
    }

    // 1. Try reading from UID-scoped localStorage synchronously
    let savedStyle = localStorage.getItem(`expensy_ui_style_${targetUid}`);
    if (!savedStyle) {
      savedStyle = localStorage.getItem("expensy_ui_style");
    }

    if (savedStyle && isValidUIStyle(savedStyle)) {
      setActiveStyle(savedStyle);
      setPreviewStyle(savedStyle);
      applyUIStyleToDOM(savedStyle);
      return;
    }

    // 2. If no local cache, check user profile in storage asynchronously
    try {
      const u = await StorageService.getUser();
      if (u && (u.uiStyle || u.settings?.uiStyle)) {
        savedStyle = u.uiStyle || u.settings?.uiStyle;
      }

      if (activeUidRef.current !== targetUid) return;

      const validStyle = isValidUIStyle(savedStyle) ? savedStyle : DEFAULT_UI_STYLE;
      setActiveStyle(validStyle);
      setPreviewStyle(validStyle);
      applyUIStyleToDOM(validStyle);
      localStorage.setItem(`expensy_ui_style_${targetUid}`, validStyle);
      localStorage.setItem("expensy_ui_style", validStyle);
    } catch (err) {
      console.warn("Failed to load user UI style:", err);
    }
  }, []);

  // Handle user authentication change or account switch
  useEffect(() => {
    if (loading) return; // Wait for Auth session resolution without wiping UI style

    const currentUid = user?.rawUid || user?.canonicalId || user?.uid || null;
    activeUidRef.current = currentUid;

    if (!currentUid || user?.isGuest) {
      loadUIStyleForUser(null);
      return;
    }

    loadUIStyleForUser(currentUid);

    const handleUserSwitched = (e) => {
      const newUid = e?.detail?.user?.rawUid || e?.detail?.user?.canonicalId || e?.detail?.user?.uid || e?.detail?.uid || null;
      activeUidRef.current = newUid;
      if (newUid && !newUid.startsWith("guest_") && newUid !== "anon") {
        loadUIStyleForUser(newUid, true);
      } else {
        loadUIStyleForUser(null, true);
      }
    };

    window.addEventListener("user-switched", handleUserSwitched);

    return () => {
      window.removeEventListener("user-switched", handleUserSwitched);
    };
  }, [user?.rawUid, user?.canonicalId, user?.uid, user?.isGuest, loading, loadUIStyleForUser]);

  /**
   * Apply and persist a selected UI style instantly
   */
  const applyUIStyle = useCallback(async (styleId) => {
    const validStyle = isValidUIStyle(styleId) ? styleId : DEFAULT_UI_STYLE;
    
    // 1. Instant synchronous DOM update and state update (< 1ms)
    applyUIStyleToDOM(validStyle);
    setActiveStyle(validStyle);
    setPreviewStyle(validStyle);

    // 2. Synchronous local storage update
    const currentUid = activeUidRef.current;
    if (currentUid && currentUid !== "anon" && !currentUid.startsWith("guest_")) {
      try {
        localStorage.setItem(`expensy_ui_style_${currentUid}`, validStyle);
      } catch (_) {}
    }
    try {
      localStorage.setItem("expensy_ui_style", validStyle);
    } catch (_) {}

    // 3. Asynchronous background persistence to Firestore (silent, non-disruptive)
    if (currentUid && currentUid !== "anon" && !currentUid.startsWith("guest_")) {
      setTimeout(() => {
        StorageService.updateUser({ uiStyle: validStyle }, { silent: true }).catch(() => {});
      }, 0);
    }
  }, []);

  /**
   * Reset UI style to default (Minimalism)
   */
  const resetUIStyle = useCallback(async () => {
    applyUIStyleToDOM(DEFAULT_UI_STYLE);
    setActiveStyle(DEFAULT_UI_STYLE);
    setPreviewStyle(DEFAULT_UI_STYLE);

    const currentUid = activeUidRef.current;
    if (currentUid && !currentUid.startsWith("guest_")) {
      try {
        localStorage.removeItem(`expensy_ui_style_${currentUid}`);
        localStorage.setItem("expensy_ui_style", DEFAULT_UI_STYLE);
      } catch (_) {}
      setTimeout(() => {
        StorageService.updateUser({ uiStyle: DEFAULT_UI_STYLE }, { silent: true }).catch(() => {});
      }, 0);
    }
  }, []);

  const contextValue = useMemo(() => ({
    activeStyle,
    previewStyle,
    isPremiumAllowed,
    setPreviewStyle,
    applyUIStyle,
    resetUIStyle,
  }), [
    activeStyle,
    previewStyle,
    isPremiumAllowed,
    setPreviewStyle,
    applyUIStyle,
    resetUIStyle,
  ]);

  return (
    <UIStyleContext.Provider value={contextValue}>
      {children}
    </UIStyleContext.Provider>
  );
}

export function useUIStyle() {
  return useContext(UIStyleContext);
}
