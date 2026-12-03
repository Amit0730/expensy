"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

import ThemeSelector from "../../components/ThemeSelector";
import QuickActions from "../../components/QuickActions";
import LegalActions from "../../components/LegalActions";
import Button from "../../components/Button";
import BudgetCard from "../../components/BudgetCard";
import AppHeader from "../../components/AppHeader";
import {
  ArrowLeft, Download, RefreshCw, Camera, Image as ImageIcon, X,
  Mail, Edit2, LogOut, HelpCircle, BarChart2, LogIn,
  Shield, Globe, Bell, Target, Calendar, Vibrate, Palette, ChevronRight, Crown, Lock,
  Smartphone, CheckCircle2
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { checkForUpdates } from "../../utils/updater";
import packageJson from "../../package.json";
import { StorageService } from "../../utils/storage";
import {
  Camera as CapacitorCamera,
  CameraResultType,
  CameraSource,
} from "@capacitor/camera";

import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";

import { useTranslation } from "react-i18next";
import { Capacitor } from "@capacitor/core";
import { PermissionService } from "../../utils/permissions";
import { hapticLight, hapticMedium, hapticHeavy, isHapticEligible, isHapticsEnabled, setHapticsEnabled as setHapticsEnabledService } from "../../utils/haptics";
import DeveloperAccessModal from "../../components/DeveloperAccessModal";
import { getSynchronousCachedPfp, cacheAndPreloadPfp } from "../../utils/pfpCache";
import { getZodiacSign, formatDisplayDate, parseCanonicalDate } from "../../utils/zodiac";
import { isDeveloperAccount, hasActiveSubscription } from "../../utils/entitlements";
import { startExpensyTour } from "../../utils/tour";
const FREE_PREMIUM_EMAILS = [
  "amitkuamrsingh24688@gmail.com",
  "amitkumarsingh24688@gmail.com"
];

export default function Profile() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user: authUser, logout, isPremium: isAuthPremium, isDeveloper: isAuthDev, logoSrc, updateUserProfile } = useAuth();
  const { budget: dataBudget, expenses, loading: dataLoading } = useData();

  const [isMounted, setIsMounted] = useState(false);
  const [cachedBudget, setCachedBudget] = useState(0);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== "undefined") {
      try {
        const uid = authUser?.rawUid || authUser?.canonicalId || authUser?.uid;
        if (uid) {
          const b = localStorage.getItem(`expensy_budget_${uid}`);
          if (b) {
            const p = parseFloat(b);
            if (!isNaN(p)) setCachedBudget(p);
          }
        }
      } catch (_) {}
    }
  }, [authUser?.rawUid, authUser?.canonicalId, authUser?.uid]);

  const user = authUser;
  const budget = dataBudget || cachedBudget;
  const isGuestUser = !!user?.isGuest;
  const userEmail = isGuestUser ? "" : (user?.email || "").toLowerCase().trim();
  
  const isDeveloper = isDeveloperAccount(user);
  const isPremium = hasActiveSubscription(user);
  const isHapticAllowed = isHapticEligible(user);

  const [showDevModal, setShowDevModal] = useState(false);

  const [hapticsEnabled, setHapticsEnabled] = useState(() => {
    if (typeof window === "undefined") return true;
    return isHapticsEnabled(user);
  });
  const [updateAvailable, setUpdateAvailable] = useState(null);

  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [notificationThreshold, setNotificationThreshold] = useState(90);
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    if (typeof window === "undefined") return "INR";
    return localStorage.getItem("expensy_currency") || "INR";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.openDevGrantModal = () => {
        hapticMedium();
        setShowDevModal(true);
      };
    }
  }, []);

  const handleToggleHaptics = (e) => {
    e?.stopPropagation?.();
    if (!isHapticAllowed) {
      hapticLight();
      router.push("/subscriptions");
      return;
    }
    const newValue = !hapticsEnabled;
    setHapticsEnabled(newValue);
    setHapticsEnabledService(newValue, user);
  };

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: "" });

  useEffect(() => {
    if (user) {
      setEditForm({ name: user.name || "" });
      if (user.notificationThreshold) {
        setNotificationThreshold(user.notificationThreshold);
      }
    }
  }, [user]);

  // Scroll to top cleanly on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSaveProfile = async () => {
    if (!editForm.name) {
      alert(t('name_required'));
      return;
    }
    await StorageService.updateUser({
      name: editForm.name,
    });
    setIsEditingProfile(false);
  };

  const getProfileImageSrc = () => {
    if (displayImage) return displayImage;
    if (user?.profileImage) return null; // Wait for displayImage to load
    return null;
  };

  // Instant synchronous cached PFP initialization (0ms zero-flicker)
  const [displayImage, setDisplayImage] = useState(() => getSynchronousCachedPfp(user) || user?.photoURL || null);

  useEffect(() => {
    let isSubscribed = true;

    // 1. Synchronously ensure we have the cached PFP if available
    const syncCached = getSynchronousCachedPfp(user) || user?.photoURL;
    if (syncCached && isSubscribed) {
      setDisplayImage(syncCached);
    }

    // 2. Asynchronously check if we need to load or refresh the cache
    const pfpSource = user?.profileImage || user?.photoURL;
    const uid = user?.rawUid || user?.canonicalId || user?.uid;
    const email = user?.email;

    if (pfpSource || uid) {
      cacheAndPreloadPfp(pfpSource || `user_pfp_${uid}`, uid, email).then((dataUrl) => {
        if (dataUrl && isSubscribed) {
          setDisplayImage(dataUrl);
        }
      });
    }

    // Listen for background PFP updates
    const handlePfpCached = (e) => {
      const { uid: eventUid, dataUrl } = e.detail || {};
      const currentUid = user?.rawUid || user?.canonicalId || user?.uid;
      if ((!eventUid || eventUid === currentUid) && dataUrl && isSubscribed) {
        setDisplayImage(dataUrl);
      }
    };

    window.addEventListener("expensy-pfp-cached", handlePfpCached);
    return () => {
      isSubscribed = false;
      window.removeEventListener("expensy-pfp-cached", handlePfpCached);
    };
  }, [user?.canonicalId, user?.uid, user?.photoURL, user?.profileImage]);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    hapticHeavy();
    try {
      await logout();
      if (typeof window !== "undefined") {
        sessionStorage.clear();
        window.location.replace("/");
      }
    } catch (error) {
      console.warn("[LOGOUT NOTICE]", error);
      setIsLoggingOut(false);
      // Fail-safe cleanup
      if (typeof window !== "undefined") {
        localStorage.removeItem("expensy_session_authenticated");
        localStorage.removeItem("expensy_cached_user");
        localStorage.removeItem("expensy_guest_session");
        sessionStorage.clear();
        window.location.replace("/");
      }
    }
  };

  const handleRestartTutorial = () => {
    hapticLight();
    localStorage.removeItem("hasSeenTutorial");
    if (user?.uid) {
      localStorage.removeItem(`hasCompletedTour_${user.uid}`);
      sessionStorage.removeItem(`tourShown_${user.uid}`);
    }
    startExpensyTour(0);
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    try {
      hapticHeavy();
      setIsDeleting(true);
      await StorageService.deleteAccount();
      alert(user?.isGuest ? "Local data deleted successfully!" : t('account_deleted'));
      window.location.replace("/");
    } catch (error) {
      if (error.code === "auth/requires-recent-login") {
        alert(t('requires_recent_login'));
      } else {
        console.error("Deletion error:", error);
        alert(t('error_deleting_account'));
      }
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };




  if (!isMounted) {
    return (
      <div className="container" style={{
        padding: "24px",
        paddingTop: "calc(env(safe-area-inset-top) + 24px)",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-color)"
      }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="container" style={{
      padding: "24px",
      paddingTop: "calc(env(safe-area-inset-top) + 24px)", // Add safe area padding for notches
      minHeight: "100vh",
      paddingBottom: "calc(env(safe-area-inset-bottom, 40px) + 80px)"
    }}>
      {/* Global Rounded Top Header */}
      <AppHeader
        title={t('profile')}
        backHref="/dashboard"
        rightAction={
          <button
            type="button"
            onClick={handleRestartTutorial}
            style={{
              background: "var(--bg-secondary)",
              border: "none",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--primary-blue)",
              boxShadow: "var(--shadow-sm)",
            }}
            title={t('app_tutorial')}
          >
            <HelpCircle size={20} />
          </button>
        }
      />

      {/* Profile Card */}
      <div
        className="glass"
        onClick={() => {
          hapticLight();
          router.push("/profile/details");
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            hapticLight();
            router.push("/profile/details");
          }
        }}
        style={{
          background: "var(--card-bg)",
          borderRadius: "var(--radius-lg, 24px)",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-md)",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          marginBottom: "24px",
          cursor: "pointer",
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
        }}
      >
        {/* Top Info Row: Avatar + Name + Email + Details */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            suppressHydrationWarning
            className="profile-avatar-glow"
            style={{
              width: "56px",
              height: "56px",
              minWidth: "56px",
              minHeight: "56px",
              maxWidth: "56px",
              maxHeight: "56px",
              flexShrink: 0,
              borderRadius: "50%",
              background: displayImage ? "transparent" : "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: "700",
              position: "relative",
              aspectRatio: "1 / 1",
              overflow: "hidden",
              border: "2px solid var(--border-color)",
              boxShadow: "var(--profile-avatar-glow)",
              pointerEvents: "none"
            }}
          >
            {isMounted && (displayImage || user?.photoURL) ? (
              <img
                src={displayImage || user?.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => {
                  const fallback = getSynchronousCachedPfp(user);
                  if (fallback && fallback !== displayImage) {
                    setDisplayImage(fallback);
                  }
                }}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "50%",
                  pointerEvents: "none"
                }}
              />
            ) : (
              <span suppressHydrationWarning style={{ userSelect: "none", pointerEvents: "none" }}>
                {((user?.name || user?.email || "A")[0] ?? "A").toUpperCase()}
              </span>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Name */}
            <h2
              suppressHydrationWarning
              style={{
                fontSize: "18px",
                fontWeight: "700",
                margin: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                color: "var(--user-data-color, var(--text-main))"
              }}
            >
              {isMounted ? (user?.name || user?.displayName || (user?.email ? user.email.split("@")[0] : "Guest User")) : "User"}
            </h2>

            {/* Email or Guest badge */}
            {isMounted && (user?.isGuest || !user?.email) ? (
              <div style={{ marginTop: "4px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#6366f1",
                    background: "rgba(99, 102, 241, 0.1)",
                    padding: "3px 10px",
                    borderRadius: "12px",
                    display: "inline-block",
                  }}
                >
                  Guest Account
                </span>
              </div>
            ) : isMounted && user?.email ? (
              <p
                suppressHydrationWarning
                style={{
                  fontSize: "13px",
                  color: "var(--user-data-color, var(--text-muted))",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  margin: "4px 0 0"
                }}
              >
                {user.email}
              </p>
            ) : null}
          </div>

          {/* Quick link to Details */}
          <div
            title="View Full Profile Details"
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "10px",
              padding: "6px 10px",
              fontSize: "11.5px",
              fontWeight: "600",
              color: "var(--text-muted)",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              flexShrink: 0
            }}
          >
            <span>Details</span>
            <ChevronRight size={13} />
          </div>
        </div>

        {/* Phone Number Row */}
        {isMounted && (() => {
          const uid = user?.canonicalId || user?.uid;
          const isVerified = !!(
            user?.phoneVerified ||
            (typeof window !== "undefined" && uid && localStorage.getItem(`expensy_phone_verified_${uid}`) === "true")
          );
          const rawPhone = user?.phoneNumber || user?.phone || (typeof window !== "undefined" && uid ? localStorage.getItem(`expensy_user_phone_${uid}`) : null);
          const digits = rawPhone ? String(rawPhone).replace(/\D/g, "") : null;
          const phone = digits ? (digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : (digits.length >= 10 ? digits.slice(-10) : digits)) : null;

          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                background: "var(--bg-secondary)",
                borderRadius: "12px",
                border: "1px solid var(--border-color)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Smartphone size={14} color="var(--primary-blue, #6366f1)" />
                <span suppressHydrationWarning style={{ fontSize: "12.5px", color: "var(--user-data-color, var(--text-main))", fontWeight: "600" }}>
                  {phone && phone.length === 10 ? `+91 ${phone.slice(0, 5)}-${phone.slice(5)}` : (user?.isGuest ? "No phone linked (Guest)" : "No phone number added")}
                </span>
                {isVerified && (
                  <CheckCircle2 size={13} color="var(--primary-green, #10b981)" title="Phone Verified" />
                )}
              </div>
              <span
                style={{
                  color: "var(--primary-blue, #6366f1)",
                  fontSize: "11px",
                  fontWeight: "700",
                  padding: "2px 4px"
                }}
              >
                {phone ? (isVerified ? "Manage" : "Verify") : "Add Phone"}
              </span>
            </div>
          );
        })()}
      </div>

      {/* App Version & Update */}
      <div style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "8px 0"
          }}
        >
          {updateAvailable && (
            <a
              href={updateAvailable.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => hapticLight()}
              style={{
                color: "var(--primary-red, #ef4444)",
                fontSize: "13px",
                fontWeight: "700",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                background: "rgba(239, 68, 68, 0.12)",
                padding: "5px 12px",
                borderRadius: "20px"
              }}
            >
              Newer version available 🚀
            </a>
          )}
        </div>
      </div>

      {/* ── Developer Controls (Developer Users) OR Monthly Budget (Normal Users) ── */}
      {isDeveloper ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
          {/* Developer Access & Free Premium Grants Card */}
          <div
            onClick={() => {
              hapticMedium();
              router.push("/developer-access");
            }}
            style={{
              background: "var(--card-bg)",
              borderRadius: "var(--radius-lg, 20px)",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              boxShadow: "var(--shadow-md)",
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              gap: "14px",
              cursor: "pointer"
            }}
          >
            <div style={{
              width: "44px",
              height: "44px",
              borderRadius: "14px",
              background: "rgba(139, 92, 246, 0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>
              <Shield size={22} color="#8b5cf6" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                  {t('dev_access_title')}
                </p>
              </div>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "3px 0 0" }}>
                {t('dev_access_desc')}
              </p>
            </div>
            <ChevronRight size={18} color="var(--text-muted)" />
          </div>
        </div>
      ) : (
        <BudgetCard
          variant="classic"
          budget={budget}
          expenses={expenses}
          isLoading={dataLoading}
          onClick={() => router.push("/expenses?backTo=/profile")}
        />
      )}

      {/* ── Settings Panel ─────────────────────────────── */}
      <div style={{ 
        background: "var(--card-bg)", 
        borderRadius: "var(--radius-lg, 20px)", 
        border: "1px solid var(--border-color)", 
        boxShadow: "var(--shadow-md)", 
        overflow: "hidden", 
        marginBottom: "16px" 
      }}>

        {/* Membership */}
        <Link href="/subscriptions" onClick={() => hapticLight()} style={{ textDecoration: "none" }}>
          <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer", background: isPremium ? "linear-gradient(135deg, rgba(217,119,6,0.08), rgba(245,158,11,0.04))" : undefined }}>
            <div style={{
              width: "40px",
              height: "40px",
              borderRadius: "12px",
              background: "rgba(217, 119, 6, 0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>
              <Crown size={20} color="#d97706" />
            </div>
            <div style={{ flex: 1 }}>
              <p suppressHydrationWarning style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                {isPremium ? `✨ ${t('premium_member')}` : t('upgrade_to_premium')}
              </p>
              <p suppressHydrationWarning style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
                {isPremium ? t('premium_member_desc') : t('upgrade_premium_desc')}
              </p>
            </div>
            <ChevronRight size={18} color="var(--text-muted)" />
          </div>
        </Link>

        {/* Divider */}
        <div style={{ height: "1px", background: "var(--border-color)", margin: "0 16px" }} />

        {/* App Theme & Branding */}
        <div
          style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
          onClick={() => {
            hapticLight();
            router.push("/theme-settings");
          }}
        >
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "rgba(99, 102, 241, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Palette size={20} color="var(--primary-blue)" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{t('customize_app_theme', 'Customize App Theme')}</p>
              {!isPremium && (
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "6px",
                    background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                    color: "white"
                  }}
                >
                  PRO
                </span>
              )}
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>{t('customize_app_theme_desc', 'Personalize text colors, gallery wallpapers, and 3D backdrops')}</p>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </div>
        <div style={{ height: "1px", background: "var(--border-color)", margin: "0 16px" }} />

        {/* Divider */}
        <div style={{ height: "1px", background: "var(--border-color)", margin: "0 16px" }} />

        {/* Haptic Feedback (Premium / AI Smart) */}
        <div
          style={{
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            cursor: isHapticAllowed ? "default" : "pointer",
            opacity: isHapticAllowed ? 1 : 0.75
          }}
          onClick={() => {
            if (!isHapticAllowed) {
              hapticLight();
              router.push("/subscriptions");
            }
          }}
        >
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "rgba(16, 185, 129, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Vibrate size={20} color="var(--primary-green)" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                {t('haptic_feedback', 'Haptic Feedback')}
              </p>
              {!isHapticAllowed && (
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "6px",
                    background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                    color: "white"
                  }}
                >
                  PRO
                </span>
              )}
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
              {t('haptic_feedback_desc', 'Tactile vibration feedback on button taps and actions')}
            </p>
          </div>
          <button
            onClick={handleToggleHaptics}
            aria-label="Toggle Haptic Feedback"
            style={{
              position: "relative",
              width: "44px",
              height: "24px",
              borderRadius: "12px",
              background: (hapticsEnabled && isHapticAllowed) ? "var(--primary-blue)" : "var(--border-color)",
              border: "none",
              cursor: "pointer",
              padding: "2px",
              display: "flex",
              alignItems: "center",
              transition: "background-color 0.2s"
            }}
          >
            <div
              style={{
                width: "20px",
                height: "20px",
                borderRadius: "50%",
                background: "white",
                transform: (hapticsEnabled && isHapticAllowed) ? "translateX(20px)" : "translateX(0px)",
                transition: "transform 0.2s",
                boxShadow: "0 2px 4px rgba(0,0,0,0.15)"
              }}
            />
          </button>
        </div>
      </div>

      {/* Split Groups */}
      <Link href="/family" onClick={() => hapticLight()} style={{ textDecoration: "none" }}>
        <div style={{
          background: "var(--card-bg)", 
          borderRadius: "var(--radius-lg, 20px)", 
          border: "1px solid var(--border-color)", 
          boxShadow: "var(--shadow-md)", 
          padding: "14px 16px", 
          marginBottom: "16px", 
          display: "flex", 
          alignItems: "center", 
          gap: "12px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "rgba(99, 102, 241, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <span style={{ fontSize: "18px" }}>👨‍👩‍👧</span>
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{t('split_groups')}</p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>{t('split_groups_desc')}</p>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </div>
      </Link>

      {/* Currency */}
      <div style={{
          background: "var(--card-bg)", 
          borderRadius: "var(--radius-lg, 20px)", 
          border: "1px solid var(--border-color)", 
          boxShadow: "var(--shadow-md)", 
          padding: "14px 16px", 
          marginBottom: "16px", 
          display: "flex", 
          alignItems: "center", 
          gap: "12px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "rgba(99, 102, 241, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Globe size={20} color="var(--primary-blue)" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{t('currency', 'Currency')}</p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>{t('currency_desc')}</p>
          </div>
          <select
            value={selectedCurrency}
            onChange={e => { hapticLight(); setSelectedCurrency(e.target.value); localStorage.setItem("expensy_currency", e.target.value); }}
            style={{ border: "1.5px solid var(--border-color)", borderRadius: "10px", padding: "6px 10px", fontSize: "13px", fontWeight: "600", background: "var(--bg-color)", color: "var(--text-main)", cursor: "pointer" }}
          >
            {["INR", "USD"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

      <QuickActions isDeveloper={isDeveloper} />

      {/* Privacy & Security Center (Separate Standalone Card below Our Other Apps) */}
      <Link href="/privacy-center" onClick={() => hapticLight()} style={{ textDecoration: "none" }}>
        <div style={{
          background: "var(--card-bg)", 
          borderRadius: "var(--radius-lg, 20px)", 
          border: "1px solid var(--border-color)", 
          boxShadow: "var(--shadow-md)", 
          padding: "14px 16px", 
          marginBottom: "16px", 
          display: "flex", 
          alignItems: "center", 
          gap: "12px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "rgba(16, 185, 129, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Shield size={20} color="#10b981" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>Privacy &amp; Data</p>
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>Personal data export, local backup &amp; device sync</p>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </div>
      </Link>

      <div style={{ marginTop: "24px" }}>
        <LegalActions />
      </div>



      <div style={{ marginTop: "24px" }}>
        <Button
          fullWidth
          variant="secondary"
          disabled={isLoggingOut}
          style={{ color: "var(--primary-red)", background: "var(--bg-secondary)", opacity: isLoggingOut ? 0.6 : 1 }}
          onClick={handleLogout}
        >
          <LogOut size={18} />
          {isLoggingOut ? "Logging out..." : t('logout')}
        </Button>
      </div>

      {
        user?.isGuest && (
          <div style={{ marginTop: "12px", marginBottom: "24px" }}>
            <Button
              fullWidth
              disabled={isLoggingOut}
              onClick={handleLogout}
              style={{ backgroundColor: "var(--primary-blue)", color: "white", opacity: isLoggingOut ? 0.6 : 1 }}
            >
              <LogIn size={18} />
              {isLoggingOut ? "Logging out..." : t('join_expensy_login')}
            </Button>
          </div>
        )
      }

      {/* Danger Zone */}
      <div style={{ marginTop: "12px", marginBottom: "24px" }}>
        <p style={{ fontSize: "12px", color: "var(--primary-red)", marginBottom: "8px", fontWeight: "600", textTransform: "uppercase" }}>{t('danger_zone')}</p>
        <Button
          fullWidth
          variant="secondary"
          style={{
            color: "var(--primary-red)",
            background: "rgba(255, 59, 48, 0.1)",
            border: "1px solid rgba(255, 59, 48, 0.2)"
          }}
          onClick={() => setShowDeleteConfirm(true)}
        >
          <X size={18} />
          {user?.isGuest ? "Delete Local Data" : t('delete_account_data')}
        </Button>
      </div>

      {/* Footer Logo */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "36px", marginBottom: "24px", opacity: 0.95 }}>
        <img 
          src={logoSrc} 
          alt="Expensy Logo" 
          style={{ height: "90px", objectFit: "contain" }} 
        />
        <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-muted)", marginTop: "8px" }}>Version {packageJson.version}</p>
      </div>

      {/* Delete Confirmation Modal */}
      {
        showDeleteConfirm && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1100,
              padding: "20px"
            }}
            onClick={() => setShowDeleteConfirm(false)}
          >
            <div
              style={{
                background: "var(--card-bg)",
                padding: "24px",
                borderRadius: "24px",
                width: "100%",
                maxWidth: "340px",
                textAlign: "center"
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{
                width: "60px",
                height: "60px",
                background: "rgba(255, 59, 48, 0.1)",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px"
              }}>
                <X size={30} color="var(--primary-red)" />
              </div>
              <h3 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "12px" }}>
                {user?.isGuest ? "Delete Local Data" : t('delete_account_title')}
              </h3>
              <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "24px", lineHeight: "1.5" }}>
                {user?.isGuest 
                  ? "This will permanently delete all your local financial records, expenses, loans, settings, and files from this device. This action cannot be undone." 
                  : t('delete_account_desc')
                }
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <Button
                  fullWidth
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                  style={{ backgroundColor: "var(--primary-red)", color: "white" }}
                >
                  {user?.isGuest 
                    ? (isDeleting ? "Deleting..." : "Delete Data") 
                    : (isDeleting ? t('processing') : t('delete_confirm'))
                  }
                </Button>
                <Button
                  fullWidth
                  variant="secondary"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  {t('cancel_btn')}
                </Button>
              </div>
            </div>
          </div>
        )
      }





      {/* Edit Profile Modal */}
      {
        isEditingProfile && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
            onClick={() => setIsEditingProfile(false)}
          >
            <div
              style={{
                background: "var(--card-bg)",
                padding: "24px",
                borderRadius: "24px",
                width: "80%",
                maxWidth: "320px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3
                style={{
                  fontSize: "18px",
                  fontWeight: "700",
                  marginBottom: "24px",
                }}
              >
                {t('edit_profile')}
              </h3>

              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "14px",
                    marginBottom: "8px",
                    color: "var(--text-muted)",
                  }}
                >
                  {t('name')}
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "12px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-secondary)",
                    color: "var(--text-main)",
                    fontSize: "16px",
                    outline: "none",
                  }}
                />
              </div>



              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  onClick={() => setIsEditingProfile(false)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "12px",
                    border: "none",
                    background: "var(--bg-secondary)",
                    color: "var(--text-color)",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "12px",
                    border: "none",
                    background: "var(--primary-blue)",
                    color: "white",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )
      }

      <AnimatePresence>
        {showDevModal && (
          <DeveloperAccessModal isOpen={showDevModal} onClose={() => setShowDevModal(false)} currentUser={user} />
        )}
      </AnimatePresence>

      <style jsx global>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
