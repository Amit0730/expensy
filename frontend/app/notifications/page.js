"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Bell, Sparkles, AlertTriangle, CheckCircle2, MessageSquare, Trash2, CheckCheck, Settings, X, HelpCircle, Sunrise, Crown, Zap, ArrowRight, Moon, Clock, ShieldCheck, Terminal, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { NotificationService } from "../../utils/notifications";
import { StorageService } from "../../utils/storage";
import { PersonalAiNotificationService } from "../../utils/personalAiNotifications";
import { hasEntitlement, ENTITLEMENTS } from "../../utils/entitlements";
import { hapticLight, hapticSuccess, hapticMedium } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";

export default function NotificationCenter() {
  const router = useRouter();
  const { user, isPremium, loading } = useAuth();
  const { expenses, budget } = useData();

  const is5amEntitled = hasEntitlement(user, ENTITLEMENTS.MORNING_5AM_PLAN) || !!user?.isDeveloper;
  const is930pmEntitled = hasEntitlement(user, ENTITLEMENTS.EVENING_REVIEW) || !!user?.isDeveloper || true; // Night review available to all users
  const isPersonalAiEntitled = hasEntitlement(user, ENTITLEMENTS.PERSONAL_AI_NOTIFICATIONS);

  const [history, setHistory] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showConfirmClearModal, setShowConfirmClearModal] = useState(false);
  const [notificationThreshold, setNotificationThreshold] = useState(90);
  const [testSent, setTestSent] = useState(false);

  const [mounted, setMounted] = useState(false);
  const [daily5amPlanEnabled, setDaily5amPlanEnabled] = useState(true);
  const [daily930pmReviewEnabled, setDaily930pmReviewEnabled] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const stored5am = localStorage.getItem("expensy_daily_5am_plan_enabled");
      setDaily5amPlanEnabled(stored5am !== "false");
      const stored930pm = localStorage.getItem("expensy_daily_930pm_review_enabled");
      setDaily930pmReviewEnabled(stored930pm !== "false");
    }
  }, []);

  const [diagnostics, setDiagnostics] = useState(null);
  const [isTestingNotif, setIsTestingNotif] = useState(false);
  const [testCountdown, setTestCountdown] = useState(null);

  const loadDiagnostics = useCallback(async () => {
    try {
      const { PushNotificationService } = await import("../../utils/push-notifications");
      const diag = await PushNotificationService.getDiagnostics();
      setDiagnostics(diag);
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  const [aiNotifSettings, setAiNotifSettings] = useState(() => {
    return PersonalAiNotificationService.getSettings(user);
  });

  useEffect(() => {
    if (user) {
      setAiNotifSettings(PersonalAiNotificationService.getSettings(user));
    }
  }, [user]);

  const handleToggle5amPlan = async () => {
    if (!is5amEntitled) {
      hapticMedium();
      router.push("/subscriptions");
      return;
    }
    hapticLight();
    const nextState = !daily5amPlanEnabled;
    setDaily5amPlanEnabled(nextState);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_daily_5am_plan_enabled", nextState ? "true" : "false");
    }
    try {
      const { PushNotificationService } = await import("../../utils/push-notifications");
      if (nextState) {
        await PushNotificationService.scheduleMorning5AMBudgetNotification({ expenses, budget, isPremium, user, force: true });
      } else {
        await PushNotificationService.cancelSchedule(5001);
      }
      loadDiagnostics();
    } catch (_) {}
    StorageService.updateUser({ daily5amPlanEnabled: nextState }, { silent: true }).catch(() => {});
  };

  const handleToggle930pmReview = async () => {
    hapticLight();
    const nextState = !daily930pmReviewEnabled;
    setDaily930pmReviewEnabled(nextState);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_daily_930pm_review_enabled", nextState ? "true" : "false");
    }
    try {
      const { PushNotificationService } = await import("../../utils/push-notifications");
      if (nextState) {
        await PushNotificationService.scheduleNight930PMReviewNotification({ expenses, budget, isPremium, user, force: true });
      } else {
        await PushNotificationService.cancelSchedule(9030);
      }
      loadDiagnostics();
    } catch (_) {}
    StorageService.updateUser({ daily930pmReviewEnabled: nextState }, { silent: true }).catch(() => {});
  };

  const handleTestNotification10s = async () => {
    hapticMedium();
    setIsTestingNotif(true);
    setTestCountdown(10);

    try {
      const { PushNotificationService } = await import("../../utils/push-notifications");
      await PushNotificationService.requestPermissions();
      await PushNotificationService.scheduleTestNotification({
        delaySeconds: 10,
        title: "🧪 Expensy Test Alert (10s)",
        body: "Notification pipeline verified! Lock device or background app to test."
      });

      const interval = setInterval(() => {
        setTestCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsTestingNotif(false);
            loadDiagnostics();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      console.warn("Test notification error:", err);
      setIsTestingNotif(false);
      setTestCountdown(null);
    }
  };

  const handleToggleAiNotifs = async () => {
    if (!isPersonalAiEntitled) {
      hapticMedium();
      router.push("/subscriptions");
      return;
    }
    hapticLight();
    const nextEnabled = !aiNotifSettings.enabled;
    const updated = await PersonalAiNotificationService.updateSettings(user, { enabled: nextEnabled });
    setAiNotifSettings(updated);
  };

  const handleAiFrequencyChange = async (freq) => {
    if (!isPersonalAiEntitled) {
      hapticMedium();
      router.push("/subscriptions");
      return;
    }
    hapticLight();
    const updated = await PersonalAiNotificationService.updateSettings(user, { frequency: freq });
    setAiNotifSettings(updated);
  };

  const handleBack = useCallback(() => {
    hapticLight();
    router.push("/dashboard");
  }, [router]);

  // Handle hardware Android back button
  useEffect(() => {
    let backListener = null;
    const setupBackButton = async () => {
      try {
        const { App } = await import("@capacitor/app");
        backListener = await App.addListener("backButton", () => {
          if (showConfirmClearModal) {
            setShowConfirmClearModal(false);
          } else if (showSettingsModal) {
            setShowSettingsModal(false);
          } else {
            handleBack();
          }
        });
      } catch (_) {}
    };
    setupBackButton();
    return () => {
      if (backListener && backListener.remove) backListener.remove();
    };
  }, [showConfirmClearModal, showSettingsModal, handleBack]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      if (user.notificationThreshold) {
        setNotificationThreshold(user.notificationThreshold);
      }
    }
    loadNotifications();
  }, [user]);

  const loadNotifications = async () => {
    let list = await NotificationService.getNotifications();
    const isCleared = typeof window !== "undefined" && localStorage.getItem("expensy_notifications_cleared") === "true";
    
    // Calculate total spent safely
    const totalSpent = (expenses || []).reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

    // Only generate initial demo notifications for brand-new users who have never cleared notifications
    if ((!list || list.length === 0) && !isCleared) {
      const now = new Date();
      const hasBudget = Number(budget) > 0;
      const remaining = hasBudget ? Math.max(0, Number(budget) - totalSpent) : 0;
      const pctUsed = hasBudget ? Math.round((totalSpent / Number(budget)) * 100) : 0;

      list = [
        {
          id: "notif_welcome",
          title: "Welcome to Expensy! 🚀",
          body: "Your smart expense tracker & AI financial advisor is ready.",
          category: "system",
          read: false,
          timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 2).toISOString()
        },
        {
          id: "notif_weekly_wrap",
          title: `Weekly Wrap: ₹${totalSpent.toLocaleString('en-IN')} Spent`,
          body: hasBudget
            ? `Spent: ₹${totalSpent.toLocaleString('en-IN')} | Remaining: ₹${remaining.toLocaleString('en-IN')} (${pctUsed}% used) • Status: ${pctUsed > 90 ? '⚠️ Budget Alert' : 'On Track'}`
            : `Spent: ₹${totalSpent.toLocaleString('en-IN')} this week. Set a monthly budget in Expensy to get weekly goals!`,
          category: "alert",
          read: false,
          timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 12).toISOString()
        },
        {
          id: "notif_ai_guide",
          title: "AI Spending Guide 💡",
          body: isPremium 
            ? "✨ Excellent budget discipline! Keep tracking daily expenses to maximize your monthly savings." 
            : "Tip: Lock in your unspent weekly balance for future investments. Upgrade to Premium for 1-on-1 AI advice!",
          category: "tip",
          read: true,
          timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString()
        }
      ];
      if (typeof window !== "undefined") {
        localStorage.setItem("expensy_notifications_history", JSON.stringify(list));
      }
    }
    setHistory(list || []);
  };

  const handleMarkAllRead = () => {
    hapticLight();
    const updated = history.map(n => ({ ...n, read: true }));
    setHistory(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
      localStorage.setItem("expensy_notifications", JSON.stringify(updated));
    }
  };

  const handleClearAllPrompt = () => {
    hapticMedium();
    setShowConfirmClearModal(true);
  };

  const confirmClearAll = async () => {
    hapticLight();
    setHistory([]);
    await NotificationService.clearNotifications();
    if (typeof window !== "undefined") {
      localStorage.removeItem("expensy_notifications");
      localStorage.setItem("expensy_notifications_history", JSON.stringify([]));
      localStorage.setItem("expensy_notifications_cleared", "true");
    }
    setShowConfirmClearModal(false);
    hapticSuccess();
  };

  const handleDeleteSingle = (id) => {
    hapticLight();
    const updated = history.filter(n => n.id !== id);
    setHistory(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_notifications_history", JSON.stringify(updated));
      localStorage.setItem("expensy_notifications", JSON.stringify(updated));
      if (updated.length === 0) {
        localStorage.setItem("expensy_notifications_cleared", "true");
      }
    }
  };

  const handleTestWeeklyNotification = async () => {
    hapticLight();
    await NotificationService.requestPermissions();
    await NotificationService.triggerWeeklyNotification({
      expenses: expenses || [],
      budget: budget || 50000,
      isPremium: !!isPremium
    });
    hapticSuccess();
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
    await loadNotifications();
  };

  const handleThresholdChange = async (e) => {
    const newValue = parseInt(e.target.value);
    setNotificationThreshold(newValue);
    await StorageService.updateUser({ notificationThreshold: newValue });
  };

  // Filtered notifications
  const filteredNotifications = history.filter(n => {
    if (activeFilter === "unread") return !n.read;
    if (activeFilter === "alerts") return n.category === "alert" || (n.title || "").toLowerCase().includes("wrap") || (n.title || "").toLowerCase().includes("alert");
    if (activeFilter === "tips") return n.category === "tip" || (n.title || "").toLowerCase().includes("ai") || (n.title || "").toLowerCase().includes("tip");
    return true;
  });

  const unreadCount = history.filter(n => !n.read).length;

  if (!mounted || loading || !user) {
    return <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)" }} />;
  }

  return (
    <div style={{ maxWidth: "540px", margin: "0 auto", padding: "20px 16px 80px", minHeight: "100vh", background: "var(--bg-color)" }}>
      
      {/* ── Global Rounded Top Header ── */}
      <AppHeader
        title="Notifications"
        subtitle="Recent app updates, budget warnings & AI tips"
        backHref="/dashboard"
        badge={
          unreadCount > 0 ? (
            <span style={{ fontSize: "10px", fontWeight: "800", background: "#ef4444", color: "#fff", padding: "2px 8px", borderRadius: "12px" }}>
              {unreadCount} NEW
            </span>
          ) : null
        }
        maxWidth="540px"
        rightAction={
          <button
            type="button"
            onClick={() => { hapticLight(); setShowSettingsModal(true); }}
            aria-label="Notification Settings"
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-muted)",
              cursor: "pointer"
            }}
          >
            <Settings size={18} />
          </button>
        }
      />

      {/* ── 🌅 Daily 5 AM Plan Toggle Card (Smart & Premium) ── */}
      <div
        style={{
          background: is5amEntitled
            ? "linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(99, 102, 241, 0.04) 100%)"
            : "linear-gradient(135deg, var(--card-bg) 0%, rgba(99, 102, 241, 0.05) 100%)",
          border: is5amEntitled ? "1.5px solid rgba(99, 102, 241, 0.35)" : "1px solid var(--border-color)",
          borderRadius: "20px",
          padding: "16px 18px",
          marginBottom: "12px",
          boxShadow: "var(--shadow-sm)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "12px",
              background: is5amEntitled ? "rgba(99, 102, 241, 0.2)" : "var(--bg-secondary)",
              color: is5amEntitled ? "var(--primary-blue)" : "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Sunrise size={20} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                Have my daily plan ready from 5 AM.
              </h3>
              {!is5amEntitled && (
                <span
                  style={{
                    fontSize: "9px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "6px",
                    background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                    color: "#ffffff",
                    letterSpacing: "0.3px"
                  }}
                >
                  AI & SMART ⚡
                </span>
              )}
            </div>
            <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "3px 0 0", lineHeight: "1.35" }}>
              {is5amEntitled
                ? "Morning 5:00 AM push notification with your Safe-to-Spend limit & daily cap."
                : "Unlock automated 5:00 AM daily financial plans with AI & Smart or Full Premium."}
            </p>
          </div>
        </div>

        {/* Toggle / Unlock Action */}
        {is5amEntitled ? (
          <button
            onClick={handleToggle5amPlan}
            role="switch"
            aria-checked={daily5amPlanEnabled}
            style={{
              width: "48px",
              height: "28px",
              borderRadius: "14px",
              background: daily5amPlanEnabled ? "var(--primary-blue)" : "var(--border-color)",
              border: "none",
              padding: "3px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: daily5amPlanEnabled ? "flex-end" : "flex-start",
              transition: "all 0.2s ease",
              flexShrink: 0
            }}
          >
            <div
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "50%",
                background: "#ffffff",
                boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
              }}
            />
          </button>
        ) : (
          <button
            onClick={() => { hapticMedium(); router.push("/subscriptions"); }}
            style={{
              padding: "8px 14px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #6366f1, #4f46e5)",
              color: "#ffffff",
              border: "none",
              fontSize: "12px",
              fontWeight: "800",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(99, 102, 241, 0.3)",
              whiteSpace: "nowrap",
              flexShrink: 0
            }}
          >
            Unlock 👑
          </button>
        )}
      </div>

      {/* ── 🌙 Night 9:30 PM Review & Daily Rating Card ──────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.03) 100%)",
          border: "1.5px solid rgba(99, 102, 241, 0.28)",
          borderRadius: "20px",
          padding: "16px 18px",
          marginBottom: "16px",
          boxShadow: "var(--shadow-sm)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "14px",
              background: "rgba(99, 102, 241, 0.18)",
              color: "#818cf8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Moon size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                Night Financial Review (9:30 PM)
              </h3>
              <span
                style={{
                  fontSize: "9px",
                  fontWeight: "800",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  background: "rgba(99, 102, 241, 0.15)",
                  color: "#818cf8"
                }}
              >
                DAILY 🌙
              </span>
            </div>
            <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "3px 0 0", lineHeight: "1.35" }}>
              Evening 9:30 PM recap of today's expenses, remaining monthly cushion, and discipline score.
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <button
          onClick={handleToggle930pmReview}
          role="switch"
          aria-checked={daily930pmReviewEnabled}
          style={{
            width: "48px",
            height: "28px",
            borderRadius: "14px",
            background: daily930pmReviewEnabled ? "var(--primary-blue)" : "var(--border-color)",
            border: "none",
            padding: "3px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: daily930pmReviewEnabled ? "flex-end" : "flex-start",
            transition: "all 0.2s ease",
            flexShrink: 0
          }}
        >
          <div
            style={{
              width: "22px",
              height: "22px",
              borderRadius: "50%",
              background: "#ffffff",
              boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
            }}
          />
        </button>
      </div>

      {/* ── 🧠 Personal AI Expense Notifications & Advice Card (Full Premium Exclusive) ── */}
      <div
        style={{
          background: isPersonalAiEntitled
            ? "linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(217, 119, 6, 0.04) 100%)"
            : "linear-gradient(135deg, var(--card-bg) 0%, rgba(245, 158, 11, 0.05) 100%)",
          border: isPersonalAiEntitled ? "1.5px solid rgba(245, 158, 11, 0.35)" : "1px solid var(--border-color)",
          borderRadius: "20px",
          padding: "16px 18px",
          marginBottom: "20px",
          boxShadow: "var(--shadow-sm)",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "12px",
                background: isPersonalAiEntitled ? "rgba(245, 158, 11, 0.2)" : "var(--bg-secondary)",
                color: isPersonalAiEntitled ? "#f59e0b" : "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                  Personal AI Spending Advice & Alerts
                </h3>
                {!isPersonalAiEntitled && (
                  <span
                    style={{
                      fontSize: "9px",
                      fontWeight: "800",
                      padding: "2px 6px",
                      borderRadius: "6px",
                      background: "linear-gradient(135deg, #d97706, #f59e0b)",
                      color: "#ffffff",
                      letterSpacing: "0.3px"
                    }}
                  >
                    FULL PREMIUM 👑
                  </span>
                )}
              </div>
              <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "3px 0 0", lineHeight: "1.35" }}>
                {isPersonalAiEntitled
                  ? "Non-spam intelligent spending analysis: category spikes, pacing alerts & budget warnings."
                  : "Unlock personalized AI spending advice & anomaly alerts with Full Premium."}
              </p>
            </div>
          </div>

          {/* Toggle / Unlock Action */}
          {isPersonalAiEntitled ? (
            <button
              onClick={handleToggleAiNotifs}
              role="switch"
              aria-checked={aiNotifSettings.enabled}
              style={{
                width: "48px",
                height: "28px",
                borderRadius: "14px",
                background: aiNotifSettings.enabled ? "#f59e0b" : "var(--border-color)",
                border: "none",
                padding: "3px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: aiNotifSettings.enabled ? "flex-end" : "flex-start",
                transition: "all 0.2s ease",
                flexShrink: 0
              }}
            >
              <div
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  background: "#ffffff",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                }}
              />
            </button>
          ) : (
            <button
              onClick={() => { hapticMedium(); router.push("/subscriptions"); }}
              style={{
                padding: "8px 14px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #f59e0b, #d97706)",
                color: "#ffffff",
                border: "none",
                fontSize: "12px",
                fontWeight: "800",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(245, 158, 11, 0.3)",
                whiteSpace: "nowrap",
                flexShrink: 0
              }}
            >
              Unlock 👑
            </button>
          )}
        </div>

        {/* Frequency Segmented Control for Full Premium */}
        {isPersonalAiEntitled && aiNotifSettings.enabled && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            background: "var(--bg-secondary)",
            padding: "4px",
            borderRadius: "12px",
            border: "1px solid var(--border-color)"
          }}>
            {[
              { id: "smart", label: "Smart ⚡" },
              { id: "weekly", label: "Weekly 📅" },
              { id: "important_only", label: "Important Only ⚠️" }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleAiFrequencyChange(f.id)}
                style={{
                  flex: 1,
                  padding: "6px 8px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  fontWeight: "700",
                  border: "none",
                  cursor: "pointer",
                  background: aiNotifSettings.frequency === f.id ? "#f59e0b" : "transparent",
                  color: aiNotifSettings.frequency === f.id ? "#ffffff" : "var(--text-muted)",
                  transition: "all 0.15s ease"
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── 🛡️ Device Notification Diagnostics & Background Test Engine ── */}
      <div
        style={{
          background: "var(--card-bg)",
          border: "1px solid var(--border-color)",
          borderRadius: "20px",
          padding: "16px 18px",
          marginBottom: "20px",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "30px",
                height: "30px",
                borderRadius: "10px",
                background: "rgba(16, 185, 129, 0.12)",
                color: "#10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <ShieldCheck size={18} />
            </div>
            <div>
              <h4 style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                Delivery Engine & Diagnostics
              </h4>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                Platform: <strong style={{ color: "var(--text-main)" }}>{diagnostics?.platform || "Detecting..."}</strong> • Status: <span style={{ color: diagnostics?.permission === "GRANTED" ? "#10b981" : "#ef4444", fontWeight: "700" }}>{diagnostics?.permission || "CHECKING"}</span>
              </p>
            </div>
          </div>

          {/* Test in 10s Button */}
          <button
            type="button"
            onClick={handleTestNotification10s}
            disabled={isTestingNotif}
            style={{
              padding: "7px 14px",
              borderRadius: "12px",
              background: isTestingNotif ? "rgba(16, 185, 129, 0.2)" : "linear-gradient(135deg, #10b981, #059669)",
              color: isTestingNotif ? "#10b981" : "#ffffff",
              border: "none",
              fontSize: "12px",
              fontWeight: "800",
              cursor: isTestingNotif ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: isTestingNotif ? "none" : "0 2px 8px rgba(16, 185, 129, 0.3)",
              transition: "all 0.15s ease"
            }}
          >
            {isTestingNotif ? <Clock size={14} className="animate-spin" /> : <Zap size={14} />}
            {isTestingNotif ? `Firing in ${testCountdown}s (Lock Device)` : "Test in 10s 🧪"}
          </button>
        </div>

        {/* Schedule Timing Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", background: "var(--bg-secondary)", padding: "10px", borderRadius: "14px" }}>
          <div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>🌅 Morning 5:00 AM</div>
            <div style={{ fontSize: "12px", fontWeight: "800", color: daily5amPlanEnabled ? "var(--text-main)" : "#ef4444" }}>
              {daily5amPlanEnabled ? `Scheduled (${diagnostics?.next5amFormatted || "05:00 AM"})` : "Disabled"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>🌙 Night 9:30 PM</div>
            <div style={{ fontSize: "12px", fontWeight: "800", color: daily930pmReviewEnabled ? "var(--text-main)" : "#ef4444" }}>
              {daily930pmReviewEnabled ? `Scheduled (${diagnostics?.next930pmFormatted || "09:30 PM"})` : "Disabled"}
            </div>
          </div>
        </div>

        {diagnostics?.permission !== "GRANTED" && (
          <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "10px", background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
            <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: "600" }}>
              ⚠️ Notification permission required to deliver alarms when closed.
            </span>
            <button
              onClick={async () => {
                const { PushNotificationService } = await import("../../utils/push-notifications");
                await PushNotificationService.requestPermissions();
                loadDiagnostics();
              }}
              style={{
                background: "#ef4444",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "4px 10px",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              Grant
            </button>
          </div>
        )}
      </div>

      {/* ── Action Bar & Filters ─────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
        {/* Filter Pills */}
        <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "2px", scrollbarWidth: "none" }}>
          {[
            { id: "all", label: "All" },
            { id: "unread", label: unreadCount > 0 ? `Unread (${unreadCount})` : "Unread" },
            { id: "alerts", label: "Alerts ⚠️" },
            { id: "tips", label: "AI Tips 💡" },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => { hapticLight(); setActiveFilter(f.id); }}
              style={{
                padding: "6px 14px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "700",
                border: activeFilter === f.id ? "1.5px solid var(--primary-blue)" : "1px solid var(--border-color)",
                background: activeFilter === f.id ? "rgba(59, 130, 246, 0.12)" : "var(--card-bg)",
                color: activeFilter === f.id ? "var(--primary-blue)" : "var(--text-muted)",
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Mark All Read & Clear Buttons */}
        {history.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginLeft: "auto" }}>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-blue)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
              >
                <CheckCheck size={14} /> Mark Read
              </button>
            )}
            <button
              onClick={handleClearAllPrompt}
              style={{ fontSize: "11px", fontWeight: "700", color: "#ef4444", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
            >
              <Trash2 size={14} /> Clear All
            </button>
          </div>
        )}
      </div>

      {/* ── Notification List ────────────────────────── */}
      {filteredNotifications.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredNotifications.map((n, idx) => {
            const isUnread = !n.read;
            const is5AM = n.type === "DAILY_5AM_BUDGET" || (n.title || "").includes("5:00 AM") || (n.title || "").includes("Limit:");
            const is930PM = n.type === "DAILY_930PM_REVIEW" || (n.title || "").includes("9:30 PM") || (n.title || "").includes("Review:");
            const isAlert = n.category === "alert" || (n.title || "").toLowerCase().includes("wrap") || (n.title || "").toLowerCase().includes("alert");
            const isTip = n.category === "tip" || (n.title || "").toLowerCase().includes("ai") || (n.title || "").toLowerCase().includes("tip") || is5AM;

            return (
              <div
                key={n.id || idx}
                style={{
                  background: "var(--card-bg)",
                  borderRadius: "20px",
                  border: isUnread ? "1.5px solid rgba(99, 102, 241, 0.4)" : "1px solid var(--border-color)",
                  padding: "16px 18px",
                  boxShadow: isUnread ? "0 4px 14px rgba(99, 102, 241, 0.08)" : "var(--shadow-sm)",
                  position: "relative",
                  transition: "all 0.2s"
                }}
              >
                {/* Unread indicator dot */}
                {isUnread && (
                  <div style={{ position: "absolute", top: "18px", right: "36px", width: "8px", height: "8px", borderRadius: "50%", background: "#6366f1" }} />
                )}

                {/* Quick Delete Single Notification Button */}
                <button
                  onClick={() => handleDeleteSingle(n.id)}
                  aria-label="Delete Notification"
                  style={{
                    position: "absolute",
                    top: "14px",
                    right: "12px",
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    padding: "4px",
                    opacity: 0.6
                  }}
                >
                  <X size={14} />
                </button>

                <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                  {/* Category Icon */}
                  <div style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "14px",
                    background: is5AM 
                      ? "rgba(245, 158, 11, 0.15)" 
                      : is930PM 
                      ? "rgba(99, 102, 241, 0.15)" 
                      : isTip 
                      ? "rgba(139, 92, 246, 0.14)" 
                      : isAlert 
                      ? "rgba(239, 68, 68, 0.14)" 
                      : "rgba(59, 130, 246, 0.14)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    fontSize: "20px"
                  }}>
                    {is5AM ? "🌅" : is930PM ? "🌙" : isTip ? <Sparkles size={20} color="#8b5cf6" /> : isAlert ? <AlertTriangle size={20} color="#ef4444" /> : <Bell size={20} color="var(--primary-blue)" />}
                  </div>

                  <div style={{ flex: 1, paddingRight: "24px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px", flexWrap: "wrap", gap: "6px" }}>
                      <h3 style={{ fontSize: "14.5px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                        {n.title}
                      </h3>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>
                        {is5AM
                          ? "05:00 AM"
                          : is930PM
                          ? "09:30 PM"
                          : (n.timestamp ? new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now")}
                      </span>
                    </div>

                    <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5", whiteSpace: "pre-line" }}>
                      {n.largeBody || n.body}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div style={{
          padding: "60px 20px",
          textAlign: "center",
          background: "var(--card-bg)",
          borderRadius: "24px",
          border: "1px dashed var(--border-color)",
          marginTop: "20px"
        }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "rgba(59, 130, 246, 0.12)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Bell size={26} color="var(--primary-blue)" />
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 6px" }}>
            No Notifications Found
          </h3>
          <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: 0 }}>
            {activeFilter !== "all" ? "No notifications match this filter." : "You're all caught up! New budget alerts will appear here."}
          </p>
        </div>
      )}

      {/* ── 🗑️ Confirm Delete All Modal ──────────────────── */}
      {showConfirmClearModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(6px)",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "380px",
            width: "100%",
            boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            border: "1px solid var(--border-color)",
            textAlign: "center"
          }}>
            <div style={{
              width: "52px",
              height: "52px",
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              color: "#ef4444"
            }}>
              <Trash2 size={26} />
            </div>

            <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 8px" }}>
              Clear All Notifications?
            </h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "0 0 20px", lineHeight: "1.4" }}>
              Are you sure you want to delete all messages from notification history? This action cannot be undone.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => { hapticLight(); setShowConfirmClearModal(false); }}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "14px",
                  background: "var(--card-bg)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-main)",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmClearAll}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "14px",
                  background: "#ef4444",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Yes, Delete All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ⚙️ Settings Modal Popup ─────────────────────────── */}
      {showSettingsModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(6px)",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "420px",
            width: "100%",
            boxShadow: "0 20px 45px rgba(0,0,0,0.2)",
            border: "1px solid var(--border-color)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                Notification Settings
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                style={{ background: "none", border: "none", fontSize: "18px", fontWeight: "700", cursor: "pointer", color: "var(--text-muted)" }}
              >
                ✕
              </button>
            </div>

            {/* Budget Alert Slider */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", display: "block", marginBottom: "8px" }}>
                Budget Alert Threshold: {notificationThreshold}%
              </label>
              <input
                type="range"
                min="50"
                max="100"
                step="5"
                value={notificationThreshold}
                onChange={handleThresholdChange}
                style={{ width: "100%", accentColor: "var(--primary-blue)", cursor: "pointer" }}
              />
              <p style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "4px" }}>
                Notify when total spending hits {notificationThreshold}% of monthly budget.
              </p>
            </div>

            {/* Personal AI Expense Advice Frequency */}
            <div style={{ marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Sparkles size={14} color="#f59e0b" /> AI Spending Insights
                </label>
                {!isPersonalAiEntitled && (
                  <span style={{ fontSize: "9px", fontWeight: "800", padding: "2px 6px", borderRadius: "4px", background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}>
                    FULL PREMIUM
                  </span>
                )}
              </div>

              {isPersonalAiEntitled ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
                  {[
                    { id: "smart", label: "Smart ⚡" },
                    { id: "weekly", label: "Weekly 📅" },
                    { id: "important_only", label: "Important ⚠️" }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleAiFrequencyChange(f.id)}
                      style={{
                        padding: "8px 6px",
                        borderRadius: "10px",
                        fontSize: "11px",
                        fontWeight: "700",
                        border: "1px solid var(--border-color)",
                        cursor: "pointer",
                        background: aiNotifSettings.frequency === f.id ? "#f59e0b" : "var(--bg-secondary)",
                        color: aiNotifSettings.frequency === f.id ? "#ffffff" : "var(--text-main)",
                        textAlign: "center"
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: 0 }}>
                  Personalized AI spending alerts & category spike detection require Full Premium.
                </p>
              )}
            </div>


            {/* Test Notification Button */}
            <button
              onClick={handleTestWeeklyNotification}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, var(--primary-blue), #3b82f6)",
                color: "#ffffff",
                fontWeight: "700",
                fontSize: "13px",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px"
              }}
            >
              {testSent ? <CheckCircle2 size={16} /> : <Bell size={16} />}
              {testSent ? "Test Notification Triggered!" : "Send Test Notification"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
