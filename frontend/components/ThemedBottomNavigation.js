// frontend/components/ThemedBottomNavigation.js
"use client";

import { useTranslation } from "react-i18next";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Home, BarChart2, MessageSquare, Plus, Coins, X } from "lucide-react";
import { hapticLight, hapticMedium } from "../utils/haptics";
import dynamic from "next/dynamic";
import { useAuth } from "../context/AuthContext";
import { useUIStyle } from "../context/UIStyleContext";
import { useTheme } from "../context/ThemeContext";
import { getNavThemeTokens } from "../utils/navigationThemes";
import { normalizeAppPath } from "../utils/navigation";

const AddExpenseModal = dynamic(() => import("./AddExpenseModal"), { ssr: false });
const AddLoanModal = dynamic(() => import("./AddLoanModal"), { ssr: false });

export default function ThemedBottomNavigation() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { activeStyle } = useUIStyle();
  const { themeMode, customWallpaper } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddLoanOpen, setIsAddLoanOpen] = useState(false);
  const [hideForModal, setHideForModal] = useState(false);
  const [adBannerVisible, setAdBannerVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleHide = (e) => {
      setHideForModal(!!e.detail?.hide);
    };
    const handleAdVisibility = (e) => {
      setAdBannerVisible(Boolean(e.detail?.visible));
    };
    window.addEventListener("expensy-hide-bottom-nav", handleHide);
    window.addEventListener("expensy-ad-banner-visibility", handleAdVisibility);

    return () => {
      window.removeEventListener("expensy-hide-bottom-nav", handleHide);
      window.removeEventListener("expensy-ad-banner-visibility", handleAdVisibility);
    };
  }, []);

  // Compute theme design tokens synchronously for 0ms transition
  const tokens = useMemo(() => {
    return getNavThemeTokens(activeStyle, themeMode, Boolean(customWallpaper));
  }, [activeStyle, themeMode, customWallpaper]);

  const isDark = themeMode === "dark";

  // Hide on unmounted, during modals, or outside main hubs
  if (!mounted || hideForModal) {
    return null;
  }

  const normalizedPath = normalizeAppPath(pathname);

  // Explicitly do NOT render bottom navigation on AI Chat (/chat) per requirements
  if (normalizedPath === "/chat" || normalizedPath.startsWith("/chat/")) {
    return null;
  }

  // Show bottom navigation on primary hub pages (Home and Analytics)
  const isMainHub = ["/dashboard", "/analytics"].includes(normalizedPath);
  if (!isMainHub || (normalizedPath === "/" && !user)) {
    return null;
  }

  const navItems = [
    { label: t('home', 'Home'), icon: Home, path: "/dashboard" },
    { label: t('analytics', 'Analytics'), icon: BarChart2, path: "/analytics" },
    { label: t('ai_chat', 'AI Chat'), icon: MessageSquare, path: "/chat" },
  ];

  // Route matching: handles exact and child paths
  const hasDashboardAdOffset = adBannerVisible && normalizedPath === "/dashboard";
  const dockBottomOffset = hasDashboardAdOffset
    ? "calc(86px + env(safe-area-inset-bottom, 0px))"
    : "calc(16px + env(safe-area-inset-bottom, 0px))";
  const fabMenuBottomOffset = hasDashboardAdOffset
    ? "calc(212px + env(safe-area-inset-bottom, 0px))"
    : "calc(142px + env(safe-area-inset-bottom, 0px))";

  const getIsActive = (itemPath) => {
    if (itemPath === "/dashboard") {
      return normalizedPath === "/dashboard";
    }
    return normalizedPath === itemPath || normalizedPath.startsWith(`${itemPath}/`);
  };

  const handleTabClick = (path) => {
    hapticLight();
    setIsFabOpen(false);
    if (normalizedPath !== path) {
      router.push(path);
    }
  };

  return (
    <>
      {/* ── FAB Entry Popup Menu (Add Expense / Add Loan) ────────────────── */}
      <AnimatePresence>
        {isFabOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsFabOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 9980,
                background: "rgba(0, 0, 0, 0.42)",
                backdropFilter: "blur(6px)",
                WebkitBackdropFilter: "blur(6px)"
              }}
            />

            {/* Floating Action Menu Card */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              style={{
                position: "fixed",
                bottom: fabMenuBottomOffset,
                left: 0,
                right: 0,
                margin: "0 auto",
                width: "calc(100% - 40px)",
                maxWidth: "360px",
                background: tokens.navBackground,
                backdropFilter: tokens.navBackdropFilter,
                WebkitBackdropFilter: tokens.navBackdropFilter,
                border: tokens.navBorder,
                borderRadius: tokens.navRadius,
                boxShadow: tokens.navShadow,
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                zIndex: 9999
              }}
            >
              {/* Add Expense Entry Button */}
              <div
                onClick={() => {
                  hapticMedium();
                  setIsFabOpen(false);
                  setIsAddExpenseOpen(true);
                }}
                style={{
                  background: isDark ? "rgba(30, 41, 59, 0.7)" : "rgba(248, 250, 252, 0.85)",
                  borderRadius: "20px",
                  padding: "14px 16px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(226, 232, 240, 0.8)",
                  transition: "all 0.18s ease"
                }}
              >
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "15px",
                    background: isDark ? "#1e293b" : "#ffffff",
                    boxShadow: isDark ? "0 2px 8px rgba(0, 0, 0, 0.4)" : "0 2px 8px rgba(0, 0, 0, 0.06)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#10b981",
                    flexShrink: 0
                  }}
                >
                  <Plus size={22} strokeWidth={2.5} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: "14.5px", fontWeight: "700", color: isDark ? "#f8fafc" : "#0f172a", margin: "0 0 2px" }}>
                    {t('add_expense', 'Add Expense')}
                  </h4>
                  <p style={{ fontSize: "12px", color: isDark ? "#94a3b8" : "#64748b", margin: 0 }}>
                    {t('add_expense_sub', 'Log spent cash, bill, or receipt')}
                  </p>
                </div>
              </div>

              {/* Add Loan / Udhar Entry Button */}
              <div
                onClick={() => {
                  hapticMedium();
                  setIsFabOpen(false);
                  setIsAddLoanOpen(true);
                }}
                style={{
                  background: isDark ? "rgba(30, 41, 59, 0.7)" : "rgba(248, 250, 252, 0.85)",
                  borderRadius: "20px",
                  padding: "14px 16px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(226, 232, 240, 0.8)",
                  transition: "all 0.18s ease"
                }}
              >
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "15px",
                    background: isDark ? "#1e293b" : "#ffffff",
                    boxShadow: isDark ? "0 2px 8px rgba(0, 0, 0, 0.4)" : "0 2px 8px rgba(0, 0, 0, 0.06)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: tokens.accentColor,
                    flexShrink: 0
                  }}
                >
                  <Coins size={22} strokeWidth={2.2} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: "14.5px", fontWeight: "700", color: isDark ? "#f8fafc" : "#0f172a", margin: "0 0 2px" }}>
                    {t('add_loan_udhar', 'Add Loan / Udhar')}
                  </h4>
                  <p style={{ fontSize: "12px", color: isDark ? "#94a3b8" : "#64748b", margin: 0 }}>
                    {t('add_loan_sub', 'Record money given or borrowed')}
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Main Themed Bottom Navigation Bar & FAB Dock ─────────────────── */}
      {!isAddExpenseOpen && !isAddLoanOpen && (
        <div
          data-themed-navigation-wrapper="true"
          style={{
            position: "fixed",
            bottom: dockBottomOffset,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 10005,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            pointerEvents: "auto",
            maxWidth: "calc(100% - 32px)",
            width: "auto"
          }}
        >
          {/* ── Themed Action FAB (+) with Clear Breathing Space ───────────── */}
          <div
            data-tour="add-button"
            id="fab-add-button"
            style={{
              position: "absolute",
              top: "-52px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "52px",
              height: "52px",
              borderRadius: tokens.fabWrapperRadius,
              background: tokens.fabWrapperBg,
              border: tokens.fabWrapperBorder,
              boxShadow: tokens.fabWrapperShadow,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 12,
              pointerEvents: "auto",
              transition: "all 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)"
            }}
          >
            <button
              onClick={() => {
                hapticMedium();
                setIsFabOpen(!isFabOpen);
              }}
              aria-label={t('add_entry', 'Add Entry')}
              style={{
                width: "42px",
                height: "42px",
                borderRadius: tokens.fabWrapperRadius,
                background: isFabOpen
                  ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
                  : tokens.fabBg,
                color: "#ffffff",
                border: tokens.fabBorder,
                boxShadow: isFabOpen
                  ? "0 4px 14px rgba(239, 68, 68, 0.45)"
                  : tokens.fabShadow,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s, box-shadow 0.2s",
                transform: isFabOpen ? "rotate(135deg)" : "rotate(0deg)",
                WebkitTapHighlightColor: "transparent"
              }}
            >
              <Plus size={20} strokeWidth={activeStyle === "maximalism" ? 3 : 2.5} />
            </button>
          </div>

          {/* ── Themed Bottom Navigation Dock ────────────────────────────── */}
          <nav
            role="navigation"
            aria-label="Bottom Navigation"
            data-tour="bottom-navigation"
            id="bottom-navigation-bar"
            style={{
              background: tokens.navBackground,
              backdropFilter: tokens.navBackdropFilter,
              WebkitBackdropFilter: tokens.navBackdropFilter,
              borderRadius: tokens.navRadius,
              border: tokens.navBorder,
              boxShadow: tokens.navShadow,
              padding: tokens.navPadding,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: tokens.navGap,
              maxWidth: "360px",
              minWidth: "290px",
              position: "relative",
              zIndex: 1,
              transition: "all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)"
            }}
          >
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = getIsActive(item.path);

              return (
                <div
                  key={item.path}
                  onClick={() => handleTabClick(item.path)}
                  role="button"
                  tabIndex={0}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleTabClick(item.path);
                    }
                  }}
                  style={{
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    padding: "6px 14px",
                    borderRadius: "20px",
                    zIndex: 2,
                    minWidth: "72px",
                    minHeight: "44px",
                    outline: "none",
                    WebkitTapHighlightColor: "transparent",
                    transition: "transform 0.15s ease"
                  }}
                >
                  {/* Active Indicator (Framer Motion Spring) */}
                  {isActive && (
                    <motion.div
                      layoutId="activeThemeNavCapsule"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 32,
                        mass: 0.75
                      }}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "20px",
                        background: tokens.activeBg,
                        border: tokens.activeBorder,
                        boxShadow: tokens.activeShadow,
                        zIndex: -1
                      }}
                    />
                  )}

                  {/* Icon */}
                  <Icon
                    size={isActive ? 22 : 20}
                    color={isActive ? tokens.activeColor : tokens.inactiveColor}
                    strokeWidth={activeStyle === "maximalism" ? (isActive ? 3 : 2.5) : (isActive ? 2.5 : 2)}
                    style={{
                      transition: "transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1), color 0.2s ease",
                      transform: isActive
                        ? (activeStyle === "spatial_ui" ? "translateY(-2px) scale(1.08)" : "scale(1.06)")
                        : "scale(1)"
                    }}
                  />

                  {/* Label */}
                  <span
                    style={{
                      fontSize: isActive ? "11.5px" : "11px",
                      fontWeight: isActive ? "700" : "600",
                      color: isActive ? tokens.activeColor : tokens.inactiveColor,
                      marginTop: "2px",
                      whiteSpace: "nowrap",
                      letterSpacing: "-0.01em",
                      transition: "color 0.2s ease"
                    }}
                  >
                    {item.label}
                  </span>

                  {/* Active Floating Accent Dot / Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="activeThemeNavDot"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 35
                      }}
                      style={{
                        position: "absolute",
                        bottom: "-4px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: activeStyle === "bento_grid" ? "12px" : "5px",
                        height: activeStyle === "bento_grid" ? "2.5px" : "5px",
                        borderRadius: activeStyle === "bento_grid" ? "2px" : "50%",
                        background: tokens.activeDotColor,
                        boxShadow: tokens.activeDotGlow
                      }}
                    />
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      )}

      {/* ── Add Expense Modal ────────────────────────────────────────────── */}
      {isAddExpenseOpen && (
        <AddExpenseModal
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
        />
      )}

      {/* ── Add Loan Modal ───────────────────────────────────────────────── */}
      {isAddLoanOpen && (
        <AddLoanModal
          isOpen={isAddLoanOpen}
          onClose={() => setIsAddLoanOpen(false)}
        />
      )}
    </>
  );
}
