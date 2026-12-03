"use client";

import { useEffect } from "react";
import "../utils/i18n";
import { ErrorBoundary } from "./ErrorBoundary";
import { AuthProvider } from "../context/AuthContext";
import { DataProvider } from "../context/DataContext";
import { ThemeProvider } from "../context/ThemeContext";
import { UIStyleProvider } from "../context/UIStyleContext";
import AppBackgroundLayer from "./AppBackgroundLayer";
import BottomNavigation from "./BottomNavigation";
import GlobalHaptics from "./GlobalHaptics";
import BackButtonHandler from "./BackButtonHandler";
import AdMobBanner from "./AdMobBanner";
import AdMobInterstitialModal from "./AdMobInterstitialModal";
import UpdateBanner from "./UpdateBanner";
import UserFeedbackModal from "./UserFeedbackModal";
import { initSecurityGuards } from "../utils/security";
import { initGlobalKeyboardDismissOnScroll } from "../utils/keyboard";

import AppStartupGate from "./AppStartupGate";

export default function Providers({ children }) {
  useEffect(() => {
    initSecurityGuards();
    const cleanup = initGlobalKeyboardDismissOnScroll();
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <ThemeProvider>
            <UIStyleProvider>
              <AppBackgroundLayer />
              <AppStartupGate>
                <GlobalHaptics />
                <BackButtonHandler />
                {children}
                <UpdateBanner />
                <BottomNavigation />
                <AdMobBanner />
                <AdMobInterstitialModal />
                <UserFeedbackModal />
              </AppStartupGate>
            </UIStyleProvider>
          </ThemeProvider>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
