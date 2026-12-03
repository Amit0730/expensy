"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "../../../../context/AuthContext";
import { isDeveloperAccount } from "../../../../utils/entitlements";
import { getUserFullAppData, grantDeveloperPremiumInFirestore, revokeDeveloperPremiumInFirestore } from "../../../../utils/firebase";
import { hapticLight, hapticMedium, hapticSuccess } from "../../../../utils/haptics";
import AppHeader from "../../../../components/AppHeader";
import {
  Shield,
  Crown,
  Sparkles,
  Calendar,
  Phone,
  CheckCircle,
  XCircle,
  Copy,
  Check,
  TrendingDown,
  TrendingUp,
  Wallet,
  Bot,
  Mic,
  Receipt,
  PiggyBank,
  CreditCard,
  RefreshCw,
  X,
  Clock,
  UserCheck,
  Mail
} from "lucide-react";

function formatDateTime(isoStr) {
  if (!isoStr) return "N/A";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "N/A";
    const dateStr = d.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    const timeStr = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
    return `${dateStr} at ${timeStr}`;
  } catch (_) {
    return "N/A";
  }
}

function formatCurrency(num) {
  return "₹" + Number(num || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

const userDataCache = new Map();

function AccountInspectorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawId = searchParams.get("id") || searchParams.get("email") || searchParams.get("uid") || "";

  const { user, loading: authLoading } = useAuth();
  const isDeveloper = isDeveloperAccount(user);

  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState(() => (rawId ? userDataCache.get(rawId) || null : null));
  const [loading, setLoading] = useState(() => !userDataCache.has(rawId));
  const [copiedKey, setCopiedKey] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Grant Modal State
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantPlan, setGrantPlan] = useState("premium");
  const [grantDurationValue, setGrantDurationValue] = useState(7);
  const [grantDurationUnit, setGrantDurationUnit] = useState("days");
  const [isSubmittingGrant, setIsSubmittingGrant] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !isDeveloper) {
      router.replace("/profile");
    }
  }, [isDeveloper, authLoading, router]);

  // Load User App Data (Instant Cached + Fast Async Revalidate)
  const loadUserData = async (forceRefresh = false) => {
    if (!rawId) {
      setLoading(false);
      return;
    }

    if (!forceRefresh && userDataCache.has(rawId)) {
      setData(userDataCache.get(rawId));
      setLoading(false);
    } else if (!data) {
      setLoading(true);
    }

    try {
      const fullData = await getUserFullAppData(rawId);
      if (fullData) {
        userDataCache.set(rawId, fullData);
        if (fullData.email) userDataCache.set(fullData.email.toLowerCase(), fullData);
        if (fullData.uid) userDataCache.set(fullData.uid, fullData);
        setData(fullData);
      }
    } catch (err) {
      console.warn("Failed to load user app data:", err);
      if (!data) {
        showToast("❌ Failed to load user data");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isDeveloper && rawId) {
      loadUserData();
    }
  }, [isDeveloper, rawId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    hapticSuccess();
    showToast(`📋 Copied ${key} to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGrantSubmit = async (e) => {
    e.preventDefault();
    if (!data?.email) return;
    setIsSubmittingGrant(true);
    const planName = grantPlan === "smart" ? "AI & Smart" : "Full Premium";

    try {
      await grantDeveloperPremiumInFirestore({
        email: data.email,
        targetUid: data.uid,
        tier: grantPlan,
        planName,
        durationValue: grantDurationValue,
        durationUnit: grantDurationUnit,
        grantedBy: user?.email || "Developer"
      });

      hapticSuccess();
      showToast(`✅ Granted ${grantDurationValue} ${grantDurationUnit} (${planName})!`);
      setGrantModalOpen(false);
      await loadUserData();
    } catch (err) {
      console.error("Grant error:", err);
      showToast(`❌ Error: ${err?.message || "Failed"}`);
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  const handleRevoke = async () => {
    if (data?.isDeveloper) {
      alert("Cannot revoke permanent Master Developer membership.");
      return;
    }
    if (!confirm(`Are you sure you want to revoke membership for ${data?.email}?`)) {
      return;
    }

    try {
      await revokeDeveloperPremiumInFirestore({
        email: data?.email,
        targetUid: data?.uid,
        revokedBy: user?.email || "Developer"
      });
      hapticMedium();
      showToast(`🗑️ Revoked membership for ${data?.email}`);
      await loadUserData();
    } catch (err) {
      showToast(`❌ Revoke error: ${err?.message}`);
    }
  };

  if (!mounted || (!isDeveloper && authLoading)) {
    return (
      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px 16px 60px", minHeight: "100vh" }}>
        <AppHeader title="Account App Data" subtitle="Developer App Data & Biodata Inspector" backHref="/developer-access/registered-accounts" />
        <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
          Loading user app data...
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px 16px 60px", minHeight: "100vh", fontFamily: "'Poppins', sans-serif" }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: "fixed",
          top: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 9999,
          background: "var(--card-bg-solid, #1e1b4b)",
          color: "var(--text-main, #ffffff)",
          padding: "10px 20px",
          borderRadius: "30px",
          border: "1px solid rgba(139, 92, 246, 0.4)",
          boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
          fontSize: "13px",
          fontWeight: "600",
          display: "flex",
          alignItems: "center",
          gap: "8px"
        }}>
          {toastMessage}
        </div>
      )}

      {/* Global Header */}
      <AppHeader
        title="Account App Data"
        subtitle="App data, financials & live session biodata"
        badge={
          <span style={{
            fontSize: "10.5px",
            fontWeight: "800",
            padding: "2px 8px",
            borderRadius: "8px",
            background: "#8b5cf6",
            color: "#ffffff"
          }}>
            DEV INSPECTOR
          </span>
        }
        backHref="/developer-access/registered-accounts"
        maxWidth="640px"
        rightAction={
          <button
            type="button"
            onClick={() => {
              hapticLight();
              loadUserData();
            }}
            disabled={loading}
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "var(--bg-secondary, rgba(255,255,255,0.06))",
              border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-muted)",
              cursor: "pointer"
            }}
            title="Refresh User Data"
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
        }
      />

      {loading ? (
        <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
          <RefreshCw size={24} className="spin" style={{ margin: "0 auto 12px", color: "#8b5cf6" }} />
          <p>Fetching full app data & cloud documents...</p>
        </div>
      ) : !data ? (
        <div style={{
          background: "var(--card-bg)",
          borderRadius: "24px",
          border: "1px solid var(--border-color)",
          padding: "30px 20px",
          textAlign: "center",
          color: "var(--text-muted)"
        }}>
          <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
            Account Not Found
          </p>
          <p style={{ fontSize: "12px", margin: "6px 0 16px" }}>
            Could not locate account records for: <code>{rawId}</code>
          </p>
          <button
            onClick={() => router.push("/developer-access/registered-accounts")}
            style={{
              padding: "10px 18px",
              borderRadius: "12px",
              background: "var(--primary-blue, #6366f1)",
              color: "#ffffff",
              border: "none",
              fontWeight: "700",
              cursor: "pointer"
            }}
          >
            Back to Accounts
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Card 1: User Identity & Presence Banner */}
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
            padding: "22px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {data.photoURL ? (
                <img
                  src={data.photoURL}
                  alt={data.displayName}
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "2px solid #8b5cf6",
                    flexShrink: 0
                  }}
                />
              ) : (
                <div style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  background: data.isDeveloper ? "linear-gradient(135deg, #8b5cf6, #6366f1)" : "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "800",
                  fontSize: "22px",
                  flexShrink: 0
                }}>
                  {(data.displayName || data.email || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                    {data.displayName}
                  </h3>
                  {data.isDeveloper && (
                    <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "8px", background: "#8b5cf6", color: "#ffffff" }}>
                      👑 MASTER DEV
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                  <span style={{ fontSize: "13px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {data.email}
                  </span>
                  <button
                    onClick={() => handleCopy(data.email, "email")}
                    style={{ background: "none", border: "none", cursor: "pointer", color: copiedKey === "email" ? "#10b981" : "var(--text-muted)", padding: "2px" }}
                  >
                    {copiedKey === "email" ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                  </button>
                </div>

                {/* Presence indicator */}
                <div style={{ marginTop: "6px" }}>
                  {data.presence?.isOnline ? (
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "rgba(16, 185, 129, 0.15)",
                      color: "#10b981",
                      padding: "3px 10px",
                      borderRadius: "10px",
                      fontSize: "11.5px",
                      fontWeight: "800",
                      border: "1px solid rgba(16, 185, 129, 0.3)"
                    }}>
                      <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#10b981", boxShadow: "0 0 8px #10b981" }} />
                      🟢 Active now
                    </span>
                  ) : (
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "rgba(100, 116, 139, 0.12)",
                      color: "var(--text-muted)",
                      padding: "3px 10px",
                      borderRadius: "10px",
                      fontSize: "11.5px",
                      fontWeight: "600",
                      border: "1px solid rgba(100, 116, 139, 0.2)"
                    }}>
                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#64748b" }} />
                      Offline • Last seen: {data.presence?.lastSeen || "Never"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick UID Display & Mail Action */}
            <div style={{
              marginTop: "16px",
              padding: "10px 14px",
              borderRadius: "14px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px"
            }}>
              <div style={{ minWidth: 0 }}>
                <span style={{ fontSize: "10.5px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Firebase UID</span>
                <p style={{ fontSize: "12px", fontFamily: "monospace", color: "var(--text-main)", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {data.uid}
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  onClick={() => handleCopy(data.uid, "UID")}
                  style={{ background: "none", border: "none", cursor: "pointer", color: copiedKey === "UID" ? "#10b981" : "var(--text-muted)", padding: "4px" }}
                  title="Copy UID"
                >
                  {copiedKey === "UID" ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
                </button>
                <button
                  onClick={() => {
                    hapticMedium();
                    const subject = encodeURIComponent("Message from Expensy Developer");
                    const body = encodeURIComponent(`Hi ${data.displayName},\n\n`);
                    window.open(`mailto:${data.email}?subject=${subject}&body=${body}`, "_system");
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "10px",
                    background: "rgba(99, 102, 241, 0.15)",
                    color: "#6366f1",
                    border: "1px solid rgba(99, 102, 241, 0.3)",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px"
                  }}
                >
                  <Mail size={12} /> Email
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Membership & Entitlements */}
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
            padding: "20px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Shield size={18} color="#8b5cf6" />
                <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                  Membership & Entitlements
                </h4>
              </div>
              <span style={{
                fontSize: "10px",
                fontWeight: "800",
                padding: "3px 9px",
                borderRadius: "10px",
                background: data.membership?.plan === "Free" ? "rgba(100,116,139,0.15)" : "rgba(139,92,246,0.15)",
                color: data.membership?.plan === "Free" ? "var(--text-muted)" : "#8b5cf6",
                border: `1px solid ${data.membership?.plan === "Free" ? "rgba(100,116,139,0.3)" : "rgba(139,92,246,0.3)"}`
              }}>
                {data.membership?.plan || "Free"}
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px", marginBottom: "16px" }}>
              <div style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-secondary)" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "10.5px", display: "block" }}>Source</span>
                <strong style={{ color: "var(--text-main)" }}>{data.membership?.source || "Free Account"}</strong>
              </div>
              <div style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-secondary)" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "10.5px", display: "block" }}>Status</span>
                <strong style={{ color: data.membership?.status === "active" ? "#10b981" : "var(--text-muted)" }}>
                  {data.membership?.status === "active" ? "Active" : "Standard"}
                </strong>
              </div>
              <div style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-secondary)" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "10.5px", display: "block" }}>Granted / Subscribed</span>
                <strong style={{ color: "var(--text-main)" }}>
                  {data.membership?.grantedAt ? formatDateTime(data.membership.grantedAt) : "N/A"}
                </strong>
              </div>
              <div style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-secondary)" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "10.5px", display: "block" }}>Expiry Date</span>
                <strong style={{ color: "var(--text-main)" }}>
                  {data.membership?.expiresAt ? formatDateTime(data.membership.expiresAt) : (data.isDeveloper ? "Never (Permanent)" : "N/A")}
                </strong>
              </div>
            </div>

            {/* Actions */}
            {!data.isDeveloper && (
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setGrantModalOpen(true);
                  }}
                  style={{
                    flex: 1,
                    padding: "11px",
                    borderRadius: "14px",
                    background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                    color: "#ffffff",
                    border: "none",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px"
                  }}
                >
                  <Sparkles size={16} /> Grant / Extend Premium
                </button>

                {data.membership?.plan !== "Free" && data.membership?.source?.includes("Grant") && (
                  <button
                    type="button"
                    onClick={handleRevoke}
                    style={{
                      padding: "11px 16px",
                      borderRadius: "14px",
                      background: "rgba(239, 68, 68, 0.1)",
                      color: "#ef4444",
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      fontWeight: "700",
                      fontSize: "13px",
                      cursor: "pointer"
                    }}
                  >
                    Revoke
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Card 3: Account Lifecycle & Profile Biodata */}
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
            padding: "20px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <Calendar size={18} color="#8b5cf6" />
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                Account Activity & Lifecycle
              </h4>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12.5px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-color)" }}>
                <span style={{ color: "var(--text-muted)" }}>Registered / Created</span>
                <span style={{ fontWeight: "700", color: "var(--text-main)" }}>{formatDateTime(data.firstRegisteredAt)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-color)" }}>
                <span style={{ color: "var(--text-muted)" }}>Last Login Timestamp</span>
                <span style={{ fontWeight: "700", color: "var(--text-main)" }}>{formatDateTime(data.lastLoginAt)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-color)" }}>
                <span style={{ color: "var(--text-muted)" }}>Last Active Heartbeat</span>
                <span style={{ fontWeight: "700", color: "var(--text-main)" }}>{formatDateTime(data.lastActiveAt)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-color)" }}>
                <span style={{ color: "var(--text-muted)" }}>Birthday</span>
                <span style={{ fontWeight: "700", color: data.birthday ? "#ec4899" : "var(--text-muted)" }}>
                  {data.birthday || "Not set"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
                <span style={{ color: "var(--text-muted)" }}>Phone Number</span>
                <span style={{ fontWeight: "700", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "4px" }}>
                  {data.phoneNumber || "Not set"} {data.phoneVerified && <CheckCircle size={14} color="#10b981" />}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Financial App Data Summary */}
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
            padding: "20px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <Wallet size={18} color="#8b5cf6" />
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                Financial App Data
              </h4>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div style={{ padding: "12px", borderRadius: "16px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <TrendingDown size={14} color="#ef4444" /> Total Spent
                </div>
                <p style={{ fontSize: "16px", fontWeight: "800", color: "#ef4444", margin: "4px 0 0" }}>
                  {formatCurrency(data.financials?.totalSpent)}
                </p>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                  {data.financials?.expenseCount || 0} recorded expenses
                </span>
              </div>

              <div style={{ padding: "12px", borderRadius: "16px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <TrendingUp size={14} color="#10b981" /> Total Income
                </div>
                <p style={{ fontSize: "16px", fontWeight: "800", color: "#10b981", margin: "4px 0 0" }}>
                  {formatCurrency(data.financials?.totalIncome)}
                </p>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                  Inflow tracked
                </span>
              </div>

              <div style={{ padding: "12px", borderRadius: "16px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <PiggyBank size={14} color="#3b82f6" /> Monthly Budget
                </div>
                <p style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: "4px 0 0" }}>
                  {data.financials?.budget > 0 ? formatCurrency(data.financials.budget) : "Not Set"}
                </p>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                  Budget allowance
                </span>
              </div>

              <div style={{ padding: "12px", borderRadius: "16px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <CreditCard size={14} color="#f59e0b" /> Loans & Debts
                </div>
                <p style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: "4px 0 0" }}>
                  {formatCurrency(data.financials?.totalBorrowed)}
                </p>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                  {data.financials?.loanCount || 0} loan entries
                </span>
              </div>
            </div>
          </div>

          {/* Card 5: AI Quota & Scanner Usage */}
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
            padding: "20px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <Bot size={18} color="#8b5cf6" />
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                AI Features & Quota Usage
              </h4>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div style={{ padding: "12px", borderRadius: "14px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <Receipt size={14} color="#8b5cf6" /> Smart Bill Scans
                </div>
                <p style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main)", margin: "4px 0 0" }}>
                  {data.aiUsage?.billScansUsed || 0} <span style={{ fontSize: "11px", fontWeight: "400", color: "var(--text-muted)" }}>scans used</span>
                </p>
              </div>

              <div style={{ padding: "12px", borderRadius: "14px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "11px" }}>
                  <Mic size={14} color="#8b5cf6" /> Voice AI Extractions
                </div>
                <p style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main)", margin: "4px 0 0" }}>
                  {data.aiUsage?.voiceAiUsed || 0} <span style={{ fontSize: "11px", fontWeight: "400", color: "var(--text-muted)" }}>commands used</span>
                </p>
              </div>
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "10px 0 0" }}>
              Tracking month: <strong>{data.aiUsage?.monthKey || "Current"}</strong>
            </p>
          </div>

          {/* Card 6: Recent Expenses (Up to 10) */}
          {data.expenses && data.expenses.length > 0 && (
            <div style={{
              background: "var(--card-bg)",
              borderRadius: "24px",
              border: "1px solid var(--border-color)",
              boxShadow: "var(--shadow-md)",
              padding: "20px"
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Receipt size={18} color="#8b5cf6" />
                  <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                    Recent Expenses ({data.expenses.length})
                  </h4>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {data.expenses.slice(0, 8).map((exp, idx) => (
                  <div
                    key={exp.id || idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-color)",
                      fontSize: "12.5px"
                    }}
                  >
                    <div>
                      <p style={{ fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                        {exp.title || exp.category || "Expense"}
                      </p>
                      <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                        {exp.date || exp.createdAt ? new Date(exp.date || exp.createdAt).toLocaleDateString() : "Recent"} • {exp.category || "General"}
                      </span>
                    </div>
                    <span style={{ fontWeight: "800", color: "#ef4444" }}>
                      -{formatCurrency(exp.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grant Modal */}
      {grantModalOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(8px)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "420px",
            width: "100%",
            boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            border: "1px solid var(--border-color)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Shield size={20} color="#8b5cf6" />
                <h3 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                  Grant / Extend Membership
                </h3>
              </div>
              <button onClick={() => setGrantModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
              Granting privileges to <strong>{data?.displayName || data?.email}</strong>
            </p>

            <form onSubmit={handleGrantSubmit}>
              <div style={{ marginBottom: "14px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                  Membership Plan
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setGrantPlan("premium")}
                    style={{
                      padding: "10px",
                      borderRadius: "12px",
                      border: grantPlan === "premium" ? "2px solid #8b5cf6" : "1px solid var(--border-color)",
                      background: grantPlan === "premium" ? "rgba(139,92,246,0.1)" : "var(--bg-secondary)",
                      color: grantPlan === "premium" ? "#8b5cf6" : "var(--text-main)",
                      fontWeight: "700",
                      fontSize: "12px",
                      cursor: "pointer"
                    }}
                  >
                    👑 Full Premium
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantPlan("smart")}
                    style={{
                      padding: "10px",
                      borderRadius: "12px",
                      border: grantPlan === "smart" ? "2px solid #8b5cf6" : "1px solid var(--border-color)",
                      background: grantPlan === "smart" ? "rgba(139,92,246,0.1)" : "var(--bg-secondary)",
                      color: grantPlan === "smart" ? "#8b5cf6" : "var(--text-main)",
                      fontWeight: "700",
                      fontSize: "12px",
                      cursor: "pointer"
                    }}
                  >
                    🤖 AI & Smart
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>Duration</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={grantDurationValue}
                    onChange={(e) => setGrantDurationValue(Math.max(1, parseInt(e.target.value) || 1))}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color)",
                      background: "var(--bg-secondary)",
                      color: "var(--text-main)",
                      fontWeight: "700"
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>Unit</label>
                  <select
                    value={grantDurationUnit}
                    onChange={(e) => setGrantDurationUnit(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color)",
                      background: "var(--bg-secondary)",
                      color: "var(--text-main)",
                      fontWeight: "700"
                    }}
                  >
                    <option value="days">Days</option>
                    <option value="weeks">Weeks</option>
                    <option value="months">Months</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setGrantModalOpen(false)}
                  style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "1px solid var(--border-color)", background: "var(--bg-secondary)", color: "var(--text-main)", fontWeight: "700", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingGrant}
                  style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "none", background: "linear-gradient(135deg, #8b5cf6, #6366f1)", color: "#ffffff", fontWeight: "700", cursor: "pointer" }}
                >
                  {isSubmittingGrant ? "Saving..." : "Confirm Grant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx global>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default function AccountInspectorPage() {
  return (
    <Suspense fallback={
      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "40px 16px", textAlign: "center", color: "var(--text-muted)" }}>
        Loading account details...
      </div>
    }>
      <AccountInspectorContent />
    </Suspense>
  );
}
