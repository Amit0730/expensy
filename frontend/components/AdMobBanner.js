"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { AdMobService } from "../utils/admob";
import { useAuth } from "../context/AuthContext";
import { shouldShowAds } from "../utils/entitlements";
import AdBanner from "./AdBanner";

/**
 * AdMob Banner Integration
 * Strictly visible ONLY on the Dashboard (/dashboard).
 * Hidden on Login page (/), Profile, AI Chat, Analytics, and all sub-pages.
 */
export default function AdMobBanner() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [isWeb, setIsWeb] = useState(false);
  const isDashboardPage = pathname === "/dashboard";

  const showAds = !loading && shouldShowAds(user);

  useEffect(() => {
    setIsWeb(!Capacitor.isNativePlatform());

    // Do NOT show ads for Premium/Membership users or Developers
    if (!showAds || !isDashboardPage) {
      AdMobService.hideBanner().catch(() => {});
      return;
    }

    if (Capacitor.isNativePlatform()) {
      // Trigger real Google AdMob native banner at bottom of device screen on Dashboard page
      AdMobService.showBanner().catch((err) => {
        console.warn("[AdMobBanner] Native show error:", err);
      });
    }

    return () => {
      if (!isDashboardPage) {
        AdMobService.hideBanner().catch(() => {});
      }
    };
  }, [pathname, isDashboardPage, showAds, user]);

  // Strictly hidden for Premium/Membership users, Developers, Login page, Profile, AI Chat, etc.
  if (!showAds || !isDashboardPage) {
    return null;
  }

  // Render AdBanner behind the bottom navigation dock on web preview (Dashboard page only)
  if (isWeb) {
    return <AdBanner />;
  }

  return null;
}
