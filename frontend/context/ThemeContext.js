// frontend/context/ThemeContext.js
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "./AuthContext";
import { StorageService } from "../utils/storage";
import { applyTextTheme, applyWallpaperVars, clearCustomThemeVars, DEFAULT_THEME_SETTINGS } from "../utils/theme";
import { getUserMembershipTier } from "../utils/entitlements";

const ThemeContext = createContext({
  themeMode: "light",
  setThemeMode: async () => {},
  toggleThemeMode: async () => {},
  headingColor: null,
  subtitleColor: null,
  customWallpaper: null,
  wallpaperBlur: false,
  threeDWaterEnabled: false,
  isPremiumThemeAllowed: false,
  updateHeadingColor: async () => {},
  updateSubtitleColor: async () => {},
  uploadCustomWallpaper: async () => {},
  toggleWallpaperBlur: async () => {},
  removeCustomWallpaper: async () => {},
  toggleThreeDWater: async () => {},
  resetAllCustomizations: async () => {},
});

export function ThemeProvider({ children }) {
  const { user, loading, isDeveloper } = useAuth();
  
  const [themeMode, setThemeModeState] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expensy_theme_mode") || localStorage.getItem("theme") || "light";
      return saved === "dark" ? "dark" : "light";
    }
    return "light";
  });
  const [headingColor, setHeadingColor] = useState(null);
  const [subtitleColor, setSubtitleColor] = useState(null);
  const [customWallpaper, setCustomWallpaper] = useState(null);
  const [wallpaperBlur, setWallpaperBlur] = useState(false);
  const [threeDWaterEnabled, setThreeDWaterEnabled] = useState(false);

  const activeUidRef = useRef(null);
  const lastLoadedUidRef = useRef(Symbol("initial"));
  const themeVersionRef = useRef(0);

  // Check premium entitlement
  const isPremiumThemeAllowed = Boolean(
    isDeveloper ||
    (user && !user.isGuest && (getUserMembershipTier(user) === "premium" || getUserMembershipTier(user) === "smart" || user.isPaidPremium))
  );

  /**
   * Reset local in-memory states and DOM variables
   */
  const resetLocalState = useCallback(() => {
    themeVersionRef.current++;
    setHeadingColor(null);
    setSubtitleColor(null);
    setCustomWallpaper(null);
    setWallpaperBlur(false);
    setThreeDWaterEnabled(false);
    clearCustomThemeVars();
  }, []);

  /**
   * Load theme settings and theme mode for the authenticated user
   */
  const loadThemeForUser = useCallback(async (targetUid, force = false) => {
    const currentVersion = themeVersionRef.current;
    if (!force && lastLoadedUidRef.current === targetUid) {
      return;
    }
    lastLoadedUidRef.current = targetUid;

    if (!targetUid || targetUid === "anon" || targetUid.startsWith("guest_")) {
      const guestMode = localStorage.getItem("expensy_theme_mode_guest") || localStorage.getItem("expensy_theme_mode") || localStorage.getItem("theme") || "light";
      const validGuestMode = guestMode === "dark" ? "dark" : "light";
      setThemeModeState(validGuestMode);
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", validGuestMode);
      }
      resetLocalState();
      return;
    }

    try {
      // 1. Resolve Theme Mode (Light / Dark)
      let resolvedThemeMode = null;
      const cachedMode = localStorage.getItem(`expensy_theme_mode_${targetUid}`);
      if (cachedMode === "dark" || cachedMode === "light") {
        resolvedThemeMode = cachedMode;
      }

      let u = null;
      try {
        u = await StorageService.getUser();
      } catch (_) {}

      if (!resolvedThemeMode && u && (u.themeMode === "dark" || u.themeMode === "light")) {
        resolvedThemeMode = u.themeMode;
      }

      if (!resolvedThemeMode) {
        const globalSaved = localStorage.getItem("expensy_theme_mode") || localStorage.getItem("theme") || "light";
        resolvedThemeMode = globalSaved === "dark" ? "dark" : "light";
      }

      if (themeVersionRef.current !== currentVersion || activeUidRef.current !== targetUid) return;

      setThemeModeState(resolvedThemeMode);
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", resolvedThemeMode);
      }
      localStorage.setItem(`expensy_theme_mode_${targetUid}`, resolvedThemeMode);
      localStorage.setItem("expensy_theme_mode", resolvedThemeMode);
      localStorage.setItem("theme", resolvedThemeMode);

      // 2. Resolve Custom Typography & Wallpaper Theme Data
      const cached = localStorage.getItem(`expensy_theme_${targetUid}`);
      let themeData = null;
      if (cached) {
        try {
          themeData = JSON.parse(cached);
        } catch (_) {}
      }

      if (!themeData && u && u.theme) {
        themeData = u.theme;
      }

      // Verify this is still the active user & current version
      if (themeVersionRef.current !== currentVersion || activeUidRef.current !== targetUid) return;

      if (themeData) {
        const hColor = themeData.headingColor || themeData.textColor || null;
        const sColor = themeData.subtitleColor || themeData.userColor || null;
        const blur = Boolean(themeData.wallpaperBlur ?? themeData.bgImageBlur ?? false);
        const water = Boolean(themeData.threeDWaterEnabled ?? themeData.isLiveBg ?? false);

        setHeadingColor(hColor);
        setSubtitleColor(sColor);
        setWallpaperBlur(blur);
        setThreeDWaterEnabled(water);

        applyTextTheme(hColor, sColor);

        // Load wallpaper if present
        const rawWallpaper = themeData.customWallpaper || themeData.bgImage || null;
        if (rawWallpaper && rawWallpaper !== "null" && rawWallpaper !== "undefined") {
          let resolvedSrc = rawWallpaper;
          if (!rawWallpaper.startsWith("data:") && !rawWallpaper.startsWith("http")) {
            resolvedSrc = (await StorageService.readImage(rawWallpaper)) || rawWallpaper;
          }
          if (themeVersionRef.current === currentVersion && activeUidRef.current === targetUid) {
            setCustomWallpaper(resolvedSrc);
            applyWallpaperVars(resolvedSrc, blur);
          }
        } else {
          setCustomWallpaper(null);
          applyWallpaperVars(null, false);
        }
      } else {
        resetLocalState();
      }
    } catch (err) {
      console.warn("Failed to load user theme settings:", err);
      resetLocalState();
    }
  }, [resetLocalState]);

  // Handle user authentication change or account switch
  useEffect(() => {
    if (loading) return; // Wait for Auth session resolution before altering theme state

    const currentUid = user?.rawUid || user?.canonicalId || user?.uid || null;
    activeUidRef.current = currentUid;

    if (!currentUid || user?.isGuest) {
      loadThemeForUser(null);
      return;
    }

    loadThemeForUser(currentUid);

    const handleUserSwitched = (e) => {
      resetLocalState();
      const newUid = e?.detail?.user?.rawUid || e?.detail?.user?.canonicalId || e?.detail?.user?.uid || e?.detail?.uid || user?.rawUid || user?.canonicalId || user?.uid || null;
      activeUidRef.current = newUid;
      loadThemeForUser(newUid, true);
    };

    window.addEventListener("user-switched", handleUserSwitched);

    return () => {
      window.removeEventListener("user-switched", handleUserSwitched);
    };
  }, [user?.rawUid, user?.canonicalId, user?.uid, user?.isGuest, loading, loadThemeForUser, resetLocalState]);

  /**
   * Set explicit theme mode (Light / Dark) - Instantaneous (0ms)
   */
  const setThemeMode = useCallback((mode) => {
    const validMode = mode === "dark" ? "dark" : "light";
    
    // 1. Instant synchronous DOM update (< 1ms)
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", validMode);
      applyTextTheme(headingColor, subtitleColor);
    }

    // 2. Instant React state update
    setThemeModeState(validMode);

    // 3. Instant local storage persistence
    try {
      localStorage.setItem("expensy_theme_mode", validMode);
      localStorage.setItem("theme", validMode);
    } catch (_) {}

    const currentUid = activeUidRef.current;
    if (currentUid && !currentUid.startsWith("guest_") && currentUid !== "anon") {
      try {
        localStorage.setItem(`expensy_theme_mode_${currentUid}`, validMode);
      } catch (_) {}

      // 4. Asynchronous decoupled background persistence (NON-BLOCKING)
      setTimeout(() => {
        StorageService.updateUser({ themeMode: validMode }, { silent: true }).catch((err) => {
          console.warn("Background theme sync notice:", err);
        });
      }, 0);
    } else {
      try {
        localStorage.setItem("expensy_theme_mode_guest", validMode);
      } catch (_) {}
    }
  }, [headingColor, subtitleColor]);

  /**
   * Toggle between Light and Dark mode explicitly - Instantaneous (0ms)
   * Uses functional state updater to eliminate race conditions during rapid taps
   */
  const toggleThemeMode = useCallback(() => {
    setThemeModeState((prev) => {
      const nextMode = prev === "light" ? "dark" : "light";

      // 1. Synchronous DOM paint update
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", nextMode);
        applyTextTheme(headingColor, subtitleColor);
      }

      // 2. Local storage write
      try {
        localStorage.setItem("expensy_theme_mode", nextMode);
        localStorage.setItem("theme", nextMode);
      } catch (_) {}

      const currentUid = activeUidRef.current;
      if (currentUid && !currentUid.startsWith("guest_") && currentUid !== "anon") {
        try {
          localStorage.setItem(`expensy_theme_mode_${currentUid}`, nextMode);
        } catch (_) {}

        // 3. Decoupled silent background persistence
        setTimeout(() => {
          StorageService.updateUser({ themeMode: nextMode }, { silent: true }).catch(() => {});
        }, 0);
      } else {
        try {
          localStorage.setItem("expensy_theme_mode_guest", nextMode);
        } catch (_) {}
      }

      return nextMode;
    });
  }, [headingColor, subtitleColor]);

  /**
   * Helper to persist theme updates to both UID-scoped localStorage and Firestore
   */
  const persistTheme = useCallback(async (partialTheme) => {
    const currentUid = activeUidRef.current;
    if (!currentUid || currentUid === "anon" || currentUid.startsWith("guest_")) return;

    try {
      const existingRaw = localStorage.getItem(`expensy_theme_${currentUid}`);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      const updated = { ...existing, ...partialTheme };

      // 1. Save to UID-scoped localStorage
      localStorage.setItem(`expensy_theme_${currentUid}`, JSON.stringify(updated));

      // 2. Save to User object & Firestore silently without global reload storm
      await StorageService.updateUser({ theme: updated }, { silent: true });
    } catch (err) {
      console.warn("Failed to persist theme settings:", err);
    }
  }, []);

  /**
   * Update Main Headings Color
   */
  const updateHeadingColor = useCallback(async (color) => {
    setHeadingColor(color);
    applyTextTheme(color, subtitleColor);
    await persistTheme({ headingColor: color, textColor: color });
  }, [subtitleColor, persistTheme]);

  /**
   * Update Subtitles & Description Color
   */
  const updateSubtitleColor = useCallback(async (color) => {
    setSubtitleColor(color);
    applyTextTheme(headingColor, color);
    await persistTheme({ subtitleColor: color, userColor: color });
  }, [headingColor, persistTheme]);

  /**
   * Upload and set custom gallery wallpaper
   */
  const uploadCustomWallpaper = useCallback(async (base64Image) => {
    if (!base64Image) return;

    try {
      const currentVersion = ++themeVersionRef.current;
      const currentUid = activeUidRef.current;
      const localFileKey = await StorageService.saveImage(base64Image);
      
      if (themeVersionRef.current !== currentVersion) return;

      setCustomWallpaper(base64Image);
      applyWallpaperVars(base64Image, wallpaperBlur);

      let cloudWallpaperUrl = base64Image;
      try {
        const { uploadWallpaperToStorage } = await import("../utils/firebase");
        if (uploadWallpaperToStorage && currentUid) {
          const uploadRes = await uploadWallpaperToStorage(currentUid, base64Image);
          if (uploadRes?.downloadURL) {
            cloudWallpaperUrl = uploadRes.downloadURL;
          }
        }
      } catch (uploadErr) {
        console.warn("Wallpaper upload note:", uploadErr);
      }

      if (themeVersionRef.current !== currentVersion) return;

      await persistTheme({
        customWallpaper: cloudWallpaperUrl || localFileKey || base64Image,
        bgImage: cloudWallpaperUrl || localFileKey || base64Image,
        wallpaperBlur
      });
    } catch (err) {
      console.error("Failed to upload custom wallpaper:", err);
      throw err;
    }
  }, [wallpaperBlur, persistTheme]);

  /**
   * Toggle Wallpaper Blur (Normal vs Blurred)
   */
  const toggleWallpaperBlur = useCallback(async (blurred) => {
    const isBlurred = Boolean(blurred);
    setWallpaperBlur(isBlurred);
    if (customWallpaper) {
      applyWallpaperVars(customWallpaper, isBlurred);
    }
    await persistTheme({ wallpaperBlur: isBlurred, bgImageBlur: isBlurred });
  }, [customWallpaper, persistTheme]);

  /**
   * Remove Custom Wallpaper
   */
  const removeCustomWallpaper = useCallback(async () => {
    themeVersionRef.current++;
    setCustomWallpaper(null);
    setWallpaperBlur(false);
    applyWallpaperVars(null, false);

    const currentUid = activeUidRef.current;
    if (currentUid) {
      StorageService.deleteImage(`expensy_wallpaper_${currentUid}`);
      try {
        const { deleteWallpaperFromStorage } = await import("../utils/firebase");
        if (deleteWallpaperFromStorage) {
          deleteWallpaperFromStorage(currentUid).catch(() => {});
        }
      } catch (_) {}
    }

    await persistTheme({
      customWallpaper: null,
      bgImage: null,
      wallpaperBlur: false,
      bgImageBlur: false
    });
  }, [persistTheme]);

  /**
   * Toggle 3D Live Water Background Effect
   */
  const toggleThreeDWater = useCallback(async (enabled) => {
    const isEnabled = Boolean(enabled);
    setThreeDWaterEnabled(isEnabled);
    await persistTheme({ threeDWaterEnabled: isEnabled, isLiveBg: isEnabled });
  }, [persistTheme]);

  /**
   * Reset All Customizations
   */
  const resetAllCustomizations = useCallback(async () => {
    themeVersionRef.current++;
    resetLocalState();

    const currentUid = activeUidRef.current;
    if (currentUid && !currentUid.startsWith("guest_")) {
      try {
        // 1. Explicitly set default theme in localStorage so it never falls back to stale cache
        localStorage.setItem(`expensy_theme_${currentUid}`, JSON.stringify(DEFAULT_THEME_SETTINGS));
        localStorage.removeItem(`expensy_wallpaper_${currentUid}`);

        // 2. Delete stored wallpaper from IndexedDB & localStorage
        StorageService.deleteImage(`expensy_wallpaper_${currentUid}`);
        StorageService.deleteImage(`wallpaper_${currentUid}`);

        // 3. Delete cloud wallpaper from Firebase Storage if applicable
        try {
          const { deleteWallpaperFromStorage } = await import("../utils/firebase");
          if (deleteWallpaperFromStorage) {
            deleteWallpaperFromStorage(currentUid).catch(() => {});
          }
        } catch (_) {}

        // 4. Update user profile and Firestore
        const u = (await StorageService.getUser()) || {};
        await StorageService.updateUser({ theme: { ...DEFAULT_THEME_SETTINGS } }, { silent: true });
      } catch (err) {
        console.warn("Failed to reset theme in storage:", err);
      }
    }
  }, [resetLocalState]);

  const contextValue = useMemo(() => ({
    themeMode,
    setThemeMode,
    toggleThemeMode,
    headingColor,
    subtitleColor,
    customWallpaper,
    wallpaperBlur,
    threeDWaterEnabled,
    isPremiumThemeAllowed,
    updateHeadingColor,
    updateSubtitleColor,
    uploadCustomWallpaper,
    toggleWallpaperBlur,
    removeCustomWallpaper,
    toggleThreeDWater,
    resetAllCustomizations,
  }), [
    themeMode,
    setThemeMode,
    toggleThemeMode,
    headingColor,
    subtitleColor,
    customWallpaper,
    wallpaperBlur,
    threeDWaterEnabled,
    isPremiumThemeAllowed,
    updateHeadingColor,
    updateSubtitleColor,
    uploadCustomWallpaper,
    toggleWallpaperBlur,
    removeCustomWallpaper,
    toggleThreeDWater,
    resetAllCustomizations,
  ]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
