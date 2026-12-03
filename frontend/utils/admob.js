"use client";

import { Capacitor } from "@capacitor/core";

// ── AdMob App ID ────────────────────────────────────────────────────────────
export const ADMOB_APP_ID = "ca-app-pub-8831212759936845~6432429408";

// ── Ad Unit IDs ──────────────────────────────────────────────────────────────
// IMPORTANT: Replace PRODUCTION_BANNER_ID with your real Banner Ad Unit ID
// from admob.google.com → Apps → Expensy → Ad Units → Create Ad Unit (Banner)
// It looks like: ca-app-pub-8831212759936845/XXXXXXXXXX
const PRODUCTION_BANNER_ID     = "ca-app-pub-8831212759936845/5846203091";
const PRODUCTION_INTERSTITIAL_ID = "ca-app-pub-8831212759936845/5846203091";

// Google's official test IDs — used until real IDs are set
const TEST_BANNER_ID      = "ca-app-pub-3940256099942544/6300978111";
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";

// Automatically use test IDs if real ones aren't set yet
const IS_PRODUCTION = !PRODUCTION_BANNER_ID.includes("XXXXXXXXXX");

export const ADMOB_UNITS = {
  banner:       IS_PRODUCTION ? PRODUCTION_BANNER_ID      : TEST_BANNER_ID,
  interstitial: IS_PRODUCTION ? PRODUCTION_INTERSTITIAL_ID : TEST_INTERSTITIAL_ID,
};

import { FreeTierGuard } from "./freeTierGuard";
import { shouldShowAds } from "./entitlements";

let _admobInitialized = false;

function isAdFreeSession() {
  if (typeof window === "undefined") return false;
  try {
    const cached = localStorage.getItem("expensy_cached_user");
    if (cached) {
      const user = JSON.parse(cached);
      return !shouldShowAds(user);
    }
  } catch (_) {}
  return false;
}

export const AdMobService = {

  async initialize() {
    if (!Capacitor.isNativePlatform()) {
      console.log("[AdMob] Web platform — native ads disabled.");
      return false;
    }
    if (_admobInitialized) return true;

    try {
      const { AdMob } = await import("@capacitor-community/admob");

      await AdMob.initialize({
        initializeForTesting: !IS_PRODUCTION,
        testingDevices: [], // Add your device IDFA/GAID here for testing if needed
      });

      _admobInitialized = true;
      console.log("[AdMob] Initialized. Production mode:", IS_PRODUCTION);
      return true;
    } catch (e) {
      console.warn("[AdMob] Initialization warning:", e?.message || e);
      return false;
    }
  },

  async showBanner() {
    if (!Capacitor.isNativePlatform() || isAdFreeSession()) return;

    if (!FreeTierGuard.canShowAd()) {
      console.log("[AdMob] Rate limit active. Suppressed.");
      return;
    }

    const initialized = await this.initialize();
    if (!initialized) return;

    try {
      const { AdMob, BannerAdSize, BannerAdPosition } = await import("@capacitor-community/admob");

      const options = {
        adId: ADMOB_UNITS.banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,  // Smart adaptive banner — best practice
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: !IS_PRODUCTION,
      };

      await AdMob.showBanner(options);
      FreeTierGuard.recordAdImpression();
      console.log("[AdMob] Banner shown. Unit:", ADMOB_UNITS.banner);
    } catch (e) {
      console.warn("[AdMob] Show banner error:", e?.message || e);
    }
  },

  async hideBanner() {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.hideBanner();
      console.log("[AdMob] Banner hidden.");
    } catch (e) {
      console.warn("[AdMob] Hide banner error:", e?.message || e);
    }
  },

  async removeBanner() {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const { AdMob } = await import("@capacitor-community/admob");
      await AdMob.removeBanner();
    } catch (e) {
      console.warn("[AdMob] Remove banner error:", e?.message || e);
    }
  },

  async showInterstitial() {
    if (!Capacitor.isNativePlatform() || isAdFreeSession()) return;

    if (!FreeTierGuard.canShowAd()) {
      console.log("[AdMob] Rate limit active. Interstitial suppressed.");
      return;
    }

    const initialized = await this.initialize();
    if (!initialized) return;

    try {
      const { AdMob } = await import("@capacitor-community/admob");

      // Prepare the ad first (loads it in background)
      await AdMob.prepareInterstitial({
        adId: ADMOB_UNITS.interstitial,
        isTesting: !IS_PRODUCTION,
      });

      // Then show it
      await AdMob.showInterstitial();
      FreeTierGuard.recordAdImpression();
      console.log("[AdMob] Interstitial shown.");
    } catch (e) {
      console.warn("[AdMob] Show interstitial error:", e?.message || e);
    }
  },
};
