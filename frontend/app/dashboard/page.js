"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import BudgetCard from "../../components/BudgetCard";
import Link from "next/link";
import { StorageService } from "../../utils/storage";
import { NotificationService } from "../../utils/notifications";
import { PushNotificationService } from "../../utils/push-notifications";
import ThemeToggle from "../../components/ThemeToggle";
import NotificationBell from "../../components/NotificationBell";
import TotalLoanCard from "../../components/TotalLoanCard";
import dynamic from 'next/dynamic';

const SpendingGraphs = dynamic(() => import('../../components/SpendingGraphs'), { ssr: false });
const WeeklyReportModal = dynamic(() => import('../../components/WeeklyReportModal'), { ssr: false });
const DeveloperAccessModal = dynamic(() => import('../../components/DeveloperAccessModal'), { ssr: false });
const DevSecretChatModal = dynamic(() => import('../../components/DevSecretChatModal'), { ssr: false });
const AddExpenseModal = dynamic(() => import('../../components/AddExpenseModal'), { ssr: false });
const AddLoanModal = dynamic(() => import('../../components/AddLoanModal'), { ssr: false });
const NaturalLanguageInputModal = dynamic(() => import('../../components/NaturalLanguageInputModal'), { ssr: false });
import InteractiveTour from "../../components/InteractiveTour";
import { getSynchronousCachedPfp } from "../../utils/pfpCache";

import { useAuth } from "../../context/AuthContext";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { hapticMedium } from "../../utils/haptics";
import { Briefcase, User, Bell, Shield, ChevronRight, Sparkles, Download, Plus } from "lucide-react";
import { db } from "../../utils/firebase";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";

import { useData } from "../../context/DataContext";
import { checkForUpdates } from "../../utils/updater";
import { getSmartNotifications } from "../../utils/smartNotifications";
import { useCurrency } from "../../utils/useCurrency";
import { calculateTotalNetWorth } from "../../utils/financialEngine";

import Skeleton, { SkeletonRect } from "../../components/Skeleton";
import PullToRefresh from "../../components/PullToRefresh";
import DevBudgetProgressRing from "../../components/DevBudgetProgressRing";
import SubscriptionLeakCard from "../../components/SubscriptionLeakCard";
import AdBanner from "../../components/AdBanner";
import SafeToSpendCard from "../../components/SafeToSpendCard";
import FinancialHealthCard from "../../components/FinancialHealthCard";
import { generateActionableInsights } from "../../utils/financialEngine";
import CloudSyncStatus from "../../components/CloudSyncStatus";
import { hasActiveSubscription, isDeveloperAccount, hasFeatureAccess, FEATURES } from "../../utils/entitlements";
import AnimatedAmount from "../../components/AnimatedAmount";
import { useTranslation } from "react-i18next";

export default function Dashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user: authUser, isDeveloper: isAuthDev, loading: authLoading } = useAuth();
  const { expenses, budget: dataBudget, loans, investments, income, subscriptions, loading: dataLoading, calculateStats, isOffline } = useData();

  const [mounted, setMounted] = useState(false);
  const [cachedUser, setCachedUser] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const guest = localStorage.getItem("expensy_guest_session");
        if (guest) return JSON.parse(guest);
        const isAuth = localStorage.getItem("expensy_session_authenticated") === "true";
        if (isAuth) {
          const cached = localStorage.getItem("expensy_cached_user");
          if (cached) return JSON.parse(cached);
        }
      } catch (_) {}
    }
    return null;
  });
  const [cachedBudget, setCachedBudget] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("expensy_cached_user");
        if (cached) {
          const parsed = JSON.parse(cached);
          const uid = parsed?.rawUid || parsed?.canonicalId || parsed?.uid;
          const scopedKey = uid ? `expensy_budget_${uid}` : null;
          const b = scopedKey ? localStorage.getItem(scopedKey) : null;
          if (b) return parseFloat(b) || 0;
        }
      } catch (_) {}
    }
    return 0;
  });
  const [showVoiceInputModal, setShowVoiceInputModal] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const user = authUser || cachedUser;
  const budget = dataBudget || cachedBudget;
  const isGuestUser = !!user?.isGuest || (typeof window !== "undefined" && !!localStorage.getItem("expensy_guest_session") && !authUser?.email);
  const userEmail = isGuestUser ? "" : (user?.email || "").toLowerCase().trim();
  const isDeveloper = isDeveloperAccount(user);

  const [showDevModal, setShowDevModal] = useState(false);

  // ── Notification and Smart Triggers in Background ─────────────────────────
  useEffect(() => {
    if (!dataLoading && expenses && user) {
      const isPrem = isDeveloper || !!user?.isPaidPremium;

      const timer = setTimeout(() => {
        NotificationService.checkAndAutoTriggerWeeklyWrap({
          expenses: expenses || [],
          budget: budget || 50000,
          isPremium: isPrem
        }).catch(e => console.warn(e));

        NotificationService.checkAndAutoTriggerDaily5AMBudget({
          expenses: expenses || [],
          budget: budget || 0,
          isPremium: isPrem,
          user
        }).catch(e => console.warn(e));

        NotificationService.checkAndAutoTriggerDaily930PMReview({
          expenses: expenses || [],
          budget: budget || 0,
          isPremium: isPrem,
          user
        }).catch(e => console.warn(e));

        NotificationService.checkAndAutoTriggerAppUpdateNotification().catch(e => console.warn(e));
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [expenses?.length, budget, dataLoading, isDeveloper, user?.isPaidPremium, user?.uid]);



  const greetingKey = useMemo(() => {
    const hour = new Date().getHours();
    // Morning: 5:00 AM – 11:59 AM
    if (hour >= 5 && hour < 12) return "good_morning";
    // Afternoon: 12:00 PM – 4:59 PM
    if (hour >= 12 && hour < 17) return "good_afternoon";
    // Evening: 5:00 PM – 11:59 PM
    if (hour >= 17 && hour < 24) return "good_evening";
    // Late night: 12:00 AM – 4:59 AM
    return "good_night";
  }, []);

  const handleRefresh = async () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage-updated"));
      window.dispatchEvent(new Event("data-updated"));
      window.dispatchEvent(new Event("user-updated"));
    }
    if (user?.uid && !user.isGuest) {
      try {
        const { db } = await import("../../utils/firebase");
        const { doc, getDoc } = await import("firebase/firestore");
        if (db && user.uid) {
          const userSnap = await getDoc(doc(db, "users", user.uid));
          if (userSnap.exists()) {
            const data = userSnap.data();
            if (data.budget != null) {
              // Store under user-scoped key
              localStorage.setItem(`expensy_budget_${user.uid}`, String(data.budget));
              window.dispatchEvent(new Event("data-updated"));
            }
          }
        }
      } catch (err) {
        console.warn("Pull to refresh cloud fetch error:", err);
      }
    }
    if (Capacitor.isNativePlatform()) {
      try {
        const { SmsService } = await import("../../utils/sms");
        await SmsService.initialize();
      } catch (err) {
        console.error("SMS Rescan failed during refresh:", err);
      }
    }
  };


  const [profileImageSrc, setProfileImageSrc] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("expensy_cached_user");
        if (raw) {
          const parsed = JSON.parse(raw);
          return getSynchronousCachedPfp(parsed) || parsed?.photoURL || null;
        }
      } catch (_) {}
    }
    return null;
  });
  const [avatarError, setAvatarError] = useState(false);
  const [showWeeklyReport, setShowWeeklyReport] = useState(false);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [updateAvailable, setUpdateAvailable] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [smartAlerts, setSmartAlerts] = useState([]);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [balances, setBalances] = useState({});
  const [showDevSecretModal, setShowDevSecretModal] = useState(false);
  const { format: fmtCurrency } = useCurrency();

  useEffect(() => {
    const handlePfpCached = (e) => {
      const { dataUrl } = e.detail || {};
      if (dataUrl) setProfileImageSrc(dataUrl);
    };
    if (typeof window !== "undefined") {
      window.addEventListener("expensy-pfp-cached", handlePfpCached);
      return () => window.removeEventListener("expensy-pfp-cached", handlePfpCached);
    }
  }, []);

  const currentEmoji = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "☀️";
    if (hour >= 12 && hour < 17) return "🌤️";
    if (hour >= 17 && hour < 24) return "🌆";
    return "🌙";
  }, []);

  useEffect(() => {
    if (authLoading || !user?.uid) return;
    if (typeof window !== "undefined") {
      try {
        const storageKey = `expensy_balances_${user.uid}`;
        const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
        setBalances(saved);
      } catch (e) {
        console.error(e);
      }
    }

    if (Capacitor.isNativePlatform()) {
      try {
        const TransactionTrackerPlugin = registerPlugin("TransactionTracker");
        TransactionTrackerPlugin.getBalances().then(res => {
          if (res && res.balances) {
            const nativeBalances = {};
            res.balances.forEach(b => {
              nativeBalances[b.account] = parseFloat(b.balance);
            });
            setBalances(prev => {
              const merged = { ...prev, ...nativeBalances };
              const storageKey = `expensy_balances_${user.uid}`;
              localStorage.setItem(storageKey, JSON.stringify(merged));
              return merged;
            });
          }
        }).catch(err => console.error("Error fetching native balances:", err));
      } catch (e) {
        console.error("Error fetching native balances:", e);
      }
    }
  }, [user?.uid, authLoading]);

  const netWorthUid = user?.rawUid || user?.canonicalId || user?.uid || "guest";
  const [netWorthCustomData, setNetWorthCustomData] = useState({
    customAssets: [],
    customLiabilities: [],
    categoryOverrides: {}
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const readNetWorthCustom = () => {
      try {
        const assets = JSON.parse(localStorage.getItem(`expensy_custom_networth_assets_${netWorthUid}`) || "[]");
        const liabilities = JSON.parse(localStorage.getItem(`expensy_custom_networth_liabilities_${netWorthUid}`) || "[]");
        const overrides = JSON.parse(localStorage.getItem(`expensy_category_overrides_${netWorthUid}`) || "{}");
        setNetWorthCustomData({
          customAssets: Array.isArray(assets) ? assets : [],
          customLiabilities: Array.isArray(liabilities) ? liabilities : [],
          categoryOverrides: overrides && typeof overrides === "object" ? overrides : {}
        });
      } catch (_) {}
    };
    readNetWorthCustom();
    window.addEventListener("storage", readNetWorthCustom);
    window.addEventListener("data-updated", readNetWorthCustom);
    return () => {
      window.removeEventListener("storage", readNetWorthCustom);
      window.removeEventListener("data-updated", readNetWorthCustom);
    };
  }, [netWorthUid]);

  const { totalInvestmentsValue, netWorth } = useMemo(() => {
    return calculateTotalNetWorth({
      investments,
      income,
      expenses,
      loans,
      customAssets: netWorthCustomData.customAssets,
      customLiabilities: netWorthCustomData.customLiabilities,
      categoryOverrides: netWorthCustomData.categoryOverrides
    });
  }, [investments, income, expenses, loans, netWorthCustomData]);

  const totalExpenses = useMemo(() => expenses?.reduce((sum, exp) => sum + (Number(exp?.amount) || 0), 0) || 0, [expenses]);
  const isNetWorthNegative = netWorth < 0;
  
  const totalIncome = useMemo(() => { 
    if (income && Array.isArray(income) && income.length > 0) {
      return income.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    }
    return 0;
  }, [income]);

  const savedAmount = useMemo(() => Math.max(0, totalIncome - totalExpenses), [totalIncome, totalExpenses]);
  const savingsRate = useMemo(() => totalIncome > 0 ? Math.round((savedAmount / totalIncome) * 100) : null, [savedAmount, totalIncome]);


  // Initial Data Fetch & Version Check (Replaced original initial useEffect)
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/");
      return;
    }

    const init = async () => {
      // Touch user active session in Firebase so developer sees live Active Now status
      if (user && !user.isGuest) {
        try {
          const { touchUserActiveSession } = await import("../../utils/firebase");
          touchUserActiveSession(user);
        } catch (_) {}
      }

      // Check for updates
      const update = await checkForUpdates();
      if (update && update.available) {
        setUpdateAvailable(update);
      }
    };
    init();
  }, [user, authLoading, router]);

  // Smart Notifications
  useEffect(() => {
    if (expenses && budget != null) {
      const salaryDay = user?.salaryDay || null;
      const alerts = getSmartNotifications(expenses, budget, salaryDay);
      setSmartAlerts(alerts);
    }
  }, [expenses, budget, user]);

  const [dbNotifications, setDbNotifications] = useState([]);

  // Subscribe to user's database notifications subcollection
  useEffect(() => {
    if (!user?.uid || user.isGuest || !db) {
      setDbNotifications([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, "users", user.uid, "notifications"), where("read", "==", false)),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setDbNotifications(list);
      },
      (error) => {
        console.error("Dashboard: Failed to load database notifications:", error);
      }
    );
    return () => unsub();
  }, [user?.uid, user?.isGuest]);

  // Combine database notifications and smart alerts
  const combinedAlerts = useMemo(() => {
    const dbAlerts = dbNotifications.map(n => ({
      id: n.id,
      title: n.title || "Split Expense Alert",
      body: n.body || "",
      icon: "💸",
      urgency: "medium",
      isDb: true
    }));
    return [...dbAlerts, ...smartAlerts];
  }, [dbNotifications, smartAlerts]);

  // Trigger system notification for new alerts
  useEffect(() => {
    if (combinedAlerts && combinedAlerts.length > 0) {
      const notifiedKeys = JSON.parse(localStorage.getItem("expensy_notified_alerts") || "[]");
      let updatedKeys = [...notifiedKeys];
      let needsUpdate = false;

      combinedAlerts.forEach((alert, index) => {
        const key = alert.isDb ? `db_${alert.id}` : `smart_${alert.title}_${alert.body}`;
        if (!notifiedKeys.includes(key)) {
          // Send real OS local notification with a slight delay per item for smoothness
          setTimeout(() => {
            NotificationService.sendNotification(alert.title, alert.body);
          }, index * 1000);
          updatedKeys.push(key);
          needsUpdate = true;
        }
      });

      if (needsUpdate) {
        localStorage.setItem("expensy_notified_alerts", JSON.stringify(updatedKeys));
      }
    }
  }, [combinedAlerts]);


  const getHighResPhotoUrl = (url) => {
    if (!url || typeof url !== "string") return url;
    if (url.includes("googleusercontent.com")) {
      return url.replace(/=s\d+(-c)?/i, "=s1200-c");
    }
    return url;
  };

  useEffect(() => {
    const loadProfileImage = async () => {
      setAvatarError(false);
      let activeUser = user;

      // 1. Check local storage
      if (!activeUser?.profileImage && !activeUser?.photoURL) {
        try {
          const stored = await StorageService.getUser();
          if (stored) activeUser = stored;
        } catch (_) {}
      }

      // 2. Check live Firebase Auth photoURL
      if (!activeUser?.photoURL) {
        try {
          const { auth } = await import("../../utils/firebase");
          if (auth?.currentUser?.photoURL) {
            activeUser = { ...activeUser, photoURL: auth.currentUser.photoURL };
          }
        } catch (_) {}
      }

      // 3. Check Firestore registered_gmail_accounts / users collection
      const userEmail = activeUser?.email || user?.email;
      if (!activeUser?.profileImage && (!activeUser?.photoURL || activeUser?.photoURL?.includes("undefined")) && userEmail) {
        try {
          const { db } = await import("../../utils/firebase");
          const { doc, getDoc } = await import("firebase/firestore");
          if (db) {
            const canonicalId = userEmail.toLowerCase().trim().replace(/[^a-zA-Z0-9]/g, "_");
            const snap = await getDoc(doc(db, "registered_gmail_accounts", canonicalId));
            if (snap.exists() && snap.data()?.photoURL) {
              setProfileImageSrc(getHighResPhotoUrl(snap.data().photoURL));
              return;
            }
            const uid = activeUser?.uid || user?.uid;
            if (uid) {
              const uSnap = await getDoc(doc(db, "users", uid));
              if (uSnap.exists() && uSnap.data()?.photoURL) {
                setProfileImageSrc(getHighResPhotoUrl(uSnap.data().photoURL));
                return;
              }
            }
          }
        } catch (_) {}
      }

      if (activeUser?.profileImage) {
        try {
          const src = await StorageService.readImage(activeUser.profileImage);
          if (src) {
            setProfileImageSrc(src);
            return;
          }
        } catch (_) {}
      }

      if (activeUser?.photoURL && !activeUser.photoURL.includes("undefined")) {
        setProfileImageSrc(getHighResPhotoUrl(activeUser.photoURL));
      } else {
        setProfileImageSrc(null);
      }
    };

    const setupNotifications = async () => {
      // Initialize channels and listeners without triggering native permission prompt
      await PushNotificationService.initialize();

      const isPrem = isDeveloper || !!user?.isPaidPremium;

      // Register OS 5:00 AM Morning AI Budget Plan background alarm
      await NotificationService.checkAndAutoTriggerDaily5AMBudget({
        expenses: expenses || [],
        budget: budget || 0,
        isPremium: isPrem,
        user
      }).catch(e => console.warn("5AM budget check failed:", e));

      // Register OS 9:30 PM Night Daily Review & Financial Rating alarm
      await NotificationService.checkAndAutoTriggerDaily930PMReview({
        expenses: expenses || [],
        budget: budget || 0,
        isPremium: isPrem,
        user
      }).catch(e => console.warn("9:30PM review check failed:", e));

      // Schedule weekly wrap (only triggers once per week)
      await NotificationService.checkAndAutoTriggerWeeklyWrap({
        expenses: expenses || [],
        budget: budget || 50000,
        isPremium: isPrem
      }).catch(e => console.warn("Weekly wrap check failed:", e));

      if (Capacitor.getPlatform() !== 'web') {
        // Listen for notification clicks
        await LocalNotifications.addListener('localNotificationActionPerformed', async (notification) => {
          if (notification.notification.extra?.type === 'WEEKLY_REPORT') {
            const stats = await StorageService.getWeeklyStats();
            setWeeklyStats(stats);
            setShowWeeklyReport(true);
          } else {
            router.push("/notifications");
          }
        });
      }
    };

    if (user) {
      loadProfileImage();
      setupNotifications();
    }

    return () => {
      if (Capacitor.getPlatform() !== 'web') {
        LocalNotifications.removeAllListeners();
      }
    };
  }, [user, t]);

  useEffect(() => {
    if (mounted && !authLoading && !user) {
      router.replace("/");
    }
  }, [mounted, authLoading, user, router]);

  if (!mounted || !user) {
    return (
      <div className="container" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--text-muted)", fontSize: "14px", fontWeight: "600" }}>Opening Expensy...</div>
      </div>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={handleRefresh}>
      <div
        className="container"
        style={{
          padding: "24px",
          paddingBottom: "180px", // spacing for mobile bottom navigation bar + FAB + ad banner
          display: "flex",
          flexDirection: "column",
        }}
      >
      {/* Offline Alert */}
      {isOffline && (
        <div
          style={{
            marginBottom: "20px",
            padding: "14px 16px",
            borderRadius: "var(--radius-md, 18px)",
            background: "rgba(245, 158, 11, 0.1)",
            border: "1px solid rgba(245, 158, 11, 0.3)",
            color: "var(--text-main)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            boxShadow: "var(--shadow-sm)",
            overflow: "hidden"
          }}
        >
          <span style={{ fontSize: "18px" }}>🔌</span>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: "14px", fontWeight: "700", margin: "0 0 2px", color: "#d97706" }}>
              Offline Mode
            </h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
              Changes will save locally and sync automatically when connection is restored.
            </p>
          </div>
        </div>
      )}

      {/* Update Alert */}
      {updateAvailable && (
        <div
          style={{
            marginBottom: "20px",
            padding: "16px",
            borderRadius: "var(--radius-md, 18px)",
            background: "linear-gradient(135deg, var(--primary-blue-hover) 0%, #1e40af 100%)",
            color: "white",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            overflow: "hidden"
          }}
        >
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>
              {t('update_available')}
            </h3>
            <p style={{ fontSize: "13px", opacity: 0.9 }}>
              {t('update_desc', { version: updateAvailable.version })}
            </p>
          </div>
          <a
            href={updateAvailable.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: "white",
              color: "var(--primary-blue-hover)",
              padding: "8px 16px",
              borderRadius: "8px",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            <Download size={16} />
            {t('update_btn')}
          </a>
        </div>
      )}

      {/* Smart Notification Alerts moved to NotificationBell */}

      {/* Header */}
      <header
        data-tour="header"
        id="dashboard-header-section"
        style={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          gap: "12px",
          flexWrap: "nowrap",
          width: "100%",
          background: "var(--card-bg)",
          borderRadius: "var(--radius-header, 24px)",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-sm)",
          padding: "14px 18px",
          boxSizing: "border-box",
          overflow: "hidden"
        }}
      >
        <div
          onClick={() => {
            hapticMedium();
            setShowDevSecretModal(true);
          }}
          style={{ flex: "1", minWidth: "0", cursor: "pointer", userSelect: "none" }}
          title="Developer Support Channel"
        >
          <h1
            style={{ 
              fontSize: "clamp(14px, 3.8vw, 20px)", 
              fontWeight: "800", 
              lineHeight: "1.25",
              marginBottom: "4px",
              color: "var(--text-main)",
              wordBreak: "break-word"
            }}
          >
            {t(greetingKey)}{" "}
            {greetingKey === "good_morning" ? "☀️" :
              greetingKey === "good_afternoon" ? "🌤️" :
              greetingKey === "good_evening" ? "🌆" : "🌙"},{" "}
            <span suppressHydrationWarning style={{ color: "var(--user-data-color, var(--text-main))" }}>
              {(() => {
                const rawName = (user.name || user.displayName || t('user_label')).trim();
                const parts = rawName.split(/\s+/);
                if (parts.length > 1 && parts[0].toLowerCase() === "guest") {
                  return rawName;
                }
                const n = parts[0];
                return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
              })()}
            </span>!
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", margin: 0 }}>
            {(!t('ready_to_track') || t('ready_to_track') === 'ready_to_track') ? 'Ready to track your expenses' : t('ready_to_track')}
          </p>
        </div>
        <div
          id="theme-toggle-section"
          onClick={(e) => e.stopPropagation()}
          style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}
        >
          <ThemeToggle />
          <NotificationBell
            alerts={combinedAlerts}
            onDismiss={(id) => StorageService.markNotificationRead(id).catch(e => console.error(e))}
          />
          {/* Groww-style profile avatar with matching theme glow */}
          <Link
            href="/profile"
            prefetch={true}
            onClick={() => hapticMedium()}
            title={user?.name || "Profile"}
            style={{
              textDecoration: "none",
              display: "block",
              flexShrink: 0
            }}
          >
            <div
              className="profile-avatar-glow"
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                overflow: "hidden",
                border: "2px solid var(--border-color)",
                boxShadow: "var(--profile-avatar-glow)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                color: "#ffffff",
                transition: "all 0.2s ease",
                zIndex: 10,
                position: "relative",
              }}
            >
              <span suppressHydrationWarning style={{ color: "#ffffff", fontSize: "14px", fontWeight: "700", pointerEvents: "none", userSelect: "none" }}>
                {((user?.name || user?.displayName || user?.email || "A")[0] ?? "A").toUpperCase()}
              </span>
              {(profileImageSrc || user?.photoURL) && (
                <img
                  src={profileImageSrc || getHighResPhotoUrl(user?.photoURL)}
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                  alt="Profile"
                  referrerPolicy="no-referrer"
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
              )}
            </div>
          </Link>
        </div>
      </header>

      {/* Net Worth Summary Card (Subscriber Feature) */}
      {(hasActiveSubscription(user) || isDeveloper) && (
        <Link href="/networth" prefetch={true} style={{ textDecoration: 'none' }}>
          <motion.div
            data-tour="net-worth"
            id="networth-card-section"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            style={{
              background: isNetWorthNegative
                ? "linear-gradient(135deg, rgba(239,68,68,0.08) 0%, rgba(239,68,68,0.03) 100%)"
                : "linear-gradient(135deg, var(--card-bg) 0%, rgba(var(--primary-blue-rgb), 0.05) 100%)",
              borderRadius: "var(--radius-card, 24px)",
              padding: "20px",
              marginBottom: "20px",
              border: `1px solid ${isNetWorthNegative ? "rgba(239,68,68,0.2)" : "var(--border-color)"}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              boxShadow: "var(--shadow-sm)",
              position: "relative",
              overflow: "hidden",
              cursor: "pointer"
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                  <Briefcase size={14} /> Total Net Worth
                </p>
                <span
                  style={{
                    fontSize: "9px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "6px",
                    background: "linear-gradient(90deg, #6366f1, #a855f7)",
                    color: "#ffffff"
                  }}
                >
                  SUBSCRIBER 👑
                </span>
              </div>
              <h2 style={{ fontSize: "24px", fontWeight: "700", color: isNetWorthNegative ? "var(--user-data-color, var(--primary-red))" : "var(--user-data-color, var(--text-main))", margin: 0 }}>
                <AnimatedAmount amount={netWorth} decimals={0} />
              </h2>
              {isNetWorthNegative && (
                <p style={{ fontSize: "11px", color: "#ef4444", margin: "2px 0 0", opacity: 0.8 }}>⚠️ Liabilities exceed total assets</p>
              )}
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>Investments</p>
              <p style={{ fontSize: "16px", fontWeight: "600", color: "var(--user-data-color, var(--primary-green))", margin: 0 }}>
                <AnimatedAmount amount={totalInvestmentsValue} decimals={0} />
              </p>
            </div>
          </motion.div>
        </Link>
      )}

      {/* Bank Account Balances */}
      {Object.keys(balances).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          style={{
            marginBottom: "24px",
          }}
        >
          <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
            💳 Bank Balances (via SMS)
          </p>
          <div style={{
            display: "flex",
            gap: "12px",
            overflowX: "auto",
            paddingBottom: "8px",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}>
            <style dangerouslySetInnerHTML={{__html: `
              ::-webkit-scrollbar { display: none; }
            `}} />
            {Object.entries(balances).map(([accountName, balanceVal]) => (
              <div
                key={accountName}
                style={{
                  flex: "0 0 160px",
                  background: "var(--card-bg)",
                  borderRadius: "var(--radius-md, 18px)",
                  padding: "14px 16px",
                  border: "1px solid var(--border-color)",
                  boxShadow: "var(--shadow-sm)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  overflow: "hidden"
                }}
              >
                <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {accountName}
                </span>
                <span style={{ fontSize: "18px", fontWeight: "700", color: "var(--text-main)", marginTop: "4px" }}>
                  <AnimatedAmount amount={balanceVal} decimals={0} />
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Savings Rate Card */}
      {savingsRate !== null && (
        <Link href="/income" prefetch={false} style={{ textDecoration: "none" }}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            style={{ 
              background: savingsRate >= 20 ? "linear-gradient(135deg,#10b981,#059669)" : savingsRate >= 10 ? "linear-gradient(135deg,#f59e0b,#d97706)" : "linear-gradient(135deg,#ef4444,#dc2626)", 
              borderRadius: "var(--radius-card, 24px)", 
              padding: "18px 20px", 
              marginBottom: "20px", 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center",
              boxShadow: "var(--shadow-sm)",
              overflow: "hidden"
            }}
          >
            <div>
              <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px", margin: "0 0 2px" }}>💰 Savings Rate</p>
              <h3 style={{ color: "white", fontSize: "22px", fontWeight: "800", margin: 0 }}>{savingsRate}%</h3>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px", margin: "2px 0 0" }}>Saved {fmtCurrency(savedAmount)} of {fmtCurrency(totalIncome)} income</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px", margin: "0 0 4px" }}>Spent</p>
              <p style={{ color: "white", fontSize: "16px", fontWeight: "700", margin: 0 }}>{fmtCurrency(totalExpenses)}</p>
            </div>
          </motion.div>
        </Link>
      )}


      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <div id="budget-card-section" style={{ marginBottom: "20px" }}>
          {/* 🎯 SAFE TO SPEND HERO CARD */}
          <div data-tour="safe-to-spend" id="safe-to-spend-section">
            <SafeToSpendCard
              budget={budget}
              expenses={expenses}
              subscriptions={subscriptions || []}
              income={income || []}
            />
          </div>

          {/* Monthly Budget Card with Interactive Budget Ring (New Style) */}
          <div data-tour="monthly-budget" id="monthly-budget-section" style={{ marginTop: "16px" }}>
            <BudgetCard variant="ring" budget={budget} expenses={expenses} isLoading={dataLoading} onClick={() => router.push("/expenses?backTo=/dashboard")} />
          </div>

          {/* AI Subscription Leak Detector Card */}
          <SubscriptionLeakCard expenses={expenses} />
        </div>


        <div data-tour="loans" id="loans-card-section" style={{ marginBottom: "20px" }}>
          <TotalLoanCard loans={loans} isLoading={dataLoading} />
        </div>

        <div data-tour="spending-analysis" id="spending-graphs-section" style={{ marginBottom: "20px" }}>
          <SpendingGraphs expenses={expenses} isLoading={dataLoading} />
        </div>



      </motion.div>

      <AnimatePresence>
        {showDevModal && (
          <DeveloperAccessModal isOpen={showDevModal} onClose={() => setShowDevModal(false)} currentUser={user} />
        )}
      </AnimatePresence>

      <WeeklyReportModal
        isOpen={showWeeklyReport}
        onClose={() => setShowWeeklyReport(false)}
        stats={weeklyStats}
      />

      <NaturalLanguageInputModal
        isOpen={showVoiceInputModal}
        onClose={() => setShowVoiceInputModal(false)}
      />

      </div>
    </PullToRefresh>

    <DevSecretChatModal
      isOpen={showDevSecretModal}
      onClose={() => setShowDevSecretModal(false)}
      timeEmoji={currentEmoji}
    />

    {/* Real Interactive Home Tour Engine */}
    <InteractiveTour />
    </>
  );
}
