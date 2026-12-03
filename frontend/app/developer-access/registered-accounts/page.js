"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../../context/AuthContext";
import { 
  ArrowLeft, 
  Search, 
  RefreshCw, 
  Crown, 
  Copy, 
  Check, 
  Sparkles, 
  UserCheck, 
  X, 
  Shield, 
  Mail, 
  Calendar,
  ExternalLink,
  Users,
  ChevronRight
} from "lucide-react";
import { hapticLight, hapticMedium, hapticSuccess } from "../../../utils/haptics";
import { isDeveloperAccount } from "../../../utils/entitlements";
import { startPresenceHeartbeat } from "../../../utils/presence";
import AppHeader from "../../../components/AppHeader";

function formatDateTime(isoStr) {
  if (!isoStr) return "N/A";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "N/A";
    const dateStr = d.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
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

function formatActiveStatus(isoStr) {
  if (!isoStr) return { text: "N/A", isOnline: false };
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return { text: "N/A", isOnline: false };
    const now = Date.now();
    const diffMs = now - d.getTime();
    
    // Within 5 minutes -> Active now
    if (diffMs >= 0 && diffMs < 5 * 60 * 1000) {
      return { text: "Active now", isOnline: true };
    }
    
    const dateStr = d.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const timeStr = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
    return { text: `${dateStr} at ${timeStr}`, isOnline: false };
  } catch (_) {
    return { text: "N/A", isOnline: false };
  }
}

export default function RegisteredAccountsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isDeveloper = isDeveloperAccount(user);

  // Search query & accounts list
  const [searchQuery, setSearchQuery] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Quick Grant Modal state
  const [grantTarget, setGrantTarget] = useState(null);
  const [grantPlan, setGrantPlan] = useState("premium"); // "premium" | "smart"
  const [grantDurationValue, setGrantDurationValue] = useState(7);
  const [grantDurationUnit, setGrantDurationUnit] = useState("days");

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !isDeveloper) {
      router.replace("/profile");
    }
  }, [isDeveloper, authLoading, router]);

  // Load Accounts from Firebase (Real-Time Listener)
  useEffect(() => {
    if (!isDeveloper) return;

    if (user) {
      startPresenceHeartbeat(user);
    }

    let unsub = () => {};

    const setupListener = async () => {
      try {
        const { listenToRegisteredAccountsRealtime } = await import("../../../utils/firebase");
        unsub = listenToRegisteredAccountsRealtime((list) => {
          setAccounts(list || []);
          setLoading(false);
        }, (err) => {
          console.warn("Registered accounts listener error:", err);
          setLoading(false);
        });
      } catch (err) {
        console.warn("Failed to set up registered accounts listener:", err);
        setLoading(false);
      }
    };

    setupListener();

    return () => {
      unsub();
    };
  }, [isDeveloper, user]);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const { getRegisteredGmailAccounts } = await import("../../../utils/firebase");
      const list = await getRegisteredGmailAccounts();
      setAccounts(list || []);
      showToast("🔄 Revalidated accounts with Firebase!");
    } catch (e) {
      console.warn("Failed to reload accounts:", e);
      showToast("❌ Failed to reload accounts.");
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopy = (email) => {
    if (!email) return;
    navigator.clipboard?.writeText(email);
    setCopiedEmail(email);
    hapticSuccess();
    showToast(`📋 Copied ${email} to clipboard!`);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleGrantSubmit = async (e) => {
    e.preventDefault();
    if (!grantTarget?.email) return;

    const cleanEmail = grantTarget.email.trim().toLowerCase();
    const planName = grantPlan === "smart" ? "AI & Smart" : "Full Premium";

    try {
      const { grantDeveloperPremiumInFirestore } = await import("../../../utils/firebase");
      await grantDeveloperPremiumInFirestore({
        email: cleanEmail,
        targetUid: grantTarget.uid || grantTarget.id || grantTarget.canonicalId,
        tier: grantPlan,
        planName,
        durationValue: grantDurationValue,
        durationUnit: grantDurationUnit,
        grantedBy: user?.email || "Developer"
      });

      hapticSuccess();
      showToast(`✅ Granted ${grantDurationValue} ${grantDurationUnit} (${planName}) to ${cleanEmail}!`);
      setGrantTarget(null);
    } catch (err) {
      console.error("Failed to grant premium from modal:", err);
      showToast(`❌ Error granting membership: ${err?.message || "Firebase write error"}`);
    }
  };

  // Filter accounts by name or email
  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((acc) => {
      const name = (acc.displayName || "").toLowerCase();
      const email = (acc.email || "").toLowerCase();
      const uid = (acc.uid || acc.id || "").toLowerCase();
      return name.includes(q) || email.includes(q) || uid.includes(q);
    });
  }, [accounts, searchQuery]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || (!isDeveloper && authLoading)) {
    return (
      <div style={{ maxWidth: "560px", margin: "0 auto", padding: "20px 16px 60px", minHeight: "100vh", fontFamily: "'Poppins', sans-serif" }}>
        <AppHeader
          title="Registered Accounts"
          subtitle="Live Gmail users registered in Firebase"
          backHref="/developer-access"
          maxWidth="640px"
        />
        <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
          Loading registered accounts...
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "560px", margin: "0 auto", padding: "20px 16px 60px", minHeight: "100vh", fontFamily: "'Poppins', sans-serif" }}>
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

      {/* Global Rounded Top Header */}
      <AppHeader
        title="Registered Accounts"
        subtitle="Live Gmail users registered in Firebase"
        badge={
          <span style={{
            fontSize: "11px",
            fontWeight: "800",
            padding: "2px 8px",
            borderRadius: "10px",
            background: "rgba(139, 92, 246, 0.15)",
            color: "#8b5cf6",
            border: "1px solid rgba(139, 92, 246, 0.3)"
          }}>
            {accounts.length} Total
          </span>
        }
        backHref="/developer-access"
        maxWidth="640px"
        rightAction={
          <button
            type="button"
            onClick={() => {
              hapticLight();
              loadAccounts();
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
            title="Refresh Accounts"
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
        }
      />

      {/* Search Bar */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, rgba(255,255,255,0.15))",
          borderRadius: "18px",
          padding: "0 16px",
          boxShadow: "var(--shadow-sm)"
        }}>
          <Search size={18} color="var(--text-muted, #94a3b8)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search by name or email address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "14px 12px",
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "14px",
              color: "var(--text-main)",
              fontFamily: "inherit"
            }}
          />
          {searchQuery && (
            <button
              onClick={() => {
                hapticLight();
                setSearchQuery("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {searchQuery && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px", padding: "0 4px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Found <strong>{filteredAccounts.length}</strong> matching "{searchQuery}"
            </span>
            <button
              onClick={() => setSearchQuery("")}
              style={{ background: "none", border: "none", color: "var(--primary-blue, #6366f1)", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
            >
              Clear filter
            </button>
          </div>
        )}
      </div>

      {/* Accounts List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-muted)" }}>
            <RefreshCw size={28} className="spin" style={{ margin: "0 auto 12px", color: "#8b5cf6" }} />
            <p style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>Loading Gmail accounts from Firebase...</p>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            border: "1px solid var(--border-color)",
            padding: "48px 24px",
            textAlign: "center",
            color: "var(--text-muted)"
          }}>
            <Users size={36} color="var(--text-muted)" style={{ margin: "0 auto 12px", opacity: 0.5 }} />
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 6px" }}>
              {searchQuery ? "No matching accounts found" : "No registered accounts yet"}
            </h3>
            <p style={{ fontSize: "12px", margin: 0, maxWidth: "280px", marginLeft: "auto", marginRight: "auto" }}>
              {searchQuery ? `Try searching with a different name or email.` : "When users sign in with Google, their accounts will automatically appear here."}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                style={{
                  marginTop: "16px",
                  padding: "8px 18px",
                  borderRadius: "12px",
                  background: "rgba(139, 92, 246, 0.15)",
                  color: "#8b5cf6",
                  border: "none",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer"
                }}
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          filteredAccounts.map((acc, index) => {
            const isDev = isDeveloperAccount(acc);
            const displayName = acc.displayName || acc.name || acc.email?.split("@")[0] || "Google User";
            const initial = displayName.charAt(0).toUpperCase();
            const loginDate = acc.lastLoginAt ? new Date(acc.lastLoginAt) : null;
            const isCopied = copiedEmail === acc.email;

            return (
              <div
                key={acc.uid || acc.id || index}
                onClick={() => {
                  hapticLight();
                  const targetKey = acc.uid || acc.id || acc.canonicalId || acc.email;
                  router.push(`/developer-access/registered-accounts/details?id=${encodeURIComponent(targetKey)}`);
                }}
                style={{
                  background: "var(--card-bg)",
                  borderRadius: "20px",
                  border: isDev ? "1.5px solid rgba(139, 92, 246, 0.4)" : "1px solid var(--border-color)",
                  boxShadow: "var(--shadow-sm)",
                  padding: "16px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                  cursor: "pointer",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
                }}
                title="Click to view full biodata & app data"
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0, flex: 1 }}>
                  {/* Avatar */}
                  {acc.photoURL ? (
                    <img
                      src={acc.photoURL}
                      alt={displayName}
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "2px solid rgba(139, 92, 246, 0.25)",
                        flexShrink: 0
                      }}
                    />
                  ) : (
                    <div style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "50%",
                      background: isDev ? "linear-gradient(135deg, #8b5cf6, #6366f1)" : "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "800",
                      fontSize: "18px",
                      flexShrink: 0,
                      boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
                    }}>
                      {initial}
                    </div>
                  )}

                  {/* Info: Name, Email & Last Seen */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {displayName}
                      </h4>
                      {isDev && (
                        <span style={{
                          fontSize: "9.5px",
                          fontWeight: "800",
                          padding: "2px 7px",
                          borderRadius: "8px",
                          background: "#8b5cf6",
                          color: "#ffffff"
                        }}>
                          👑 MASTER DEV
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px" }}>
                      <p style={{
                        fontSize: "12.5px",
                        color: "var(--text-muted)",
                        margin: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}>
                        {acc.email}
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(acc.email);
                        }}
                        title="Copy email"
                        style={{
                          background: "none",
                          border: "none",
                          color: isCopied ? "var(--primary-green, #10b981)" : "var(--text-muted)",
                          cursor: "pointer",
                          padding: "2px 4px",
                          display: "flex",
                          alignItems: "center",
                          gap: "2px"
                        }}
                      >
                        {isCopied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                      </button>
                    </div>

                    {/* Online / Last Seen Badge */}
                    <div style={{ marginTop: "6px" }}>
                      {acc.isOnline ? (
                        <span style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          background: "rgba(16, 185, 129, 0.15)",
                          color: "#10b981",
                          padding: "2px 8px",
                          borderRadius: "8px",
                          fontSize: "11px",
                          fontWeight: "800",
                          border: "1px solid rgba(16, 185, 129, 0.35)"
                        }}>
                          <span style={{
                            width: "7px",
                            height: "7px",
                            borderRadius: "50%",
                            backgroundColor: "#10b981",
                            boxShadow: "0 0 8px #10b981"
                          }} />
                          Active now
                        </span>
                      ) : (
                        <span style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          background: "rgba(100, 116, 139, 0.12)",
                          color: "var(--text-muted, #94a3b8)",
                          padding: "2px 8px",
                          borderRadius: "8px",
                          fontSize: "11px",
                          fontWeight: "600",
                          border: "1px solid rgba(100, 116, 139, 0.2)"
                        }}>
                          <span style={{
                            width: "6px",
                            height: "6px",
                            borderRadius: "50%",
                            backgroundColor: "#64748b"
                          }} />
                          Offline • Last seen: {acc.lastSeen || "Never"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Chevron Arrow */}
                <div style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  background: "var(--bg-secondary, rgba(255,255,255,0.06))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-muted)",
                  flexShrink: 0
                }}>
                  <ChevronRight size={18} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Grant Modal for specific user */}
      {grantTarget && (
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
                  Grant Free Premium
                </h3>
              </div>
              <button onClick={() => setGrantTarget(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
              Granting instant premium privileges to <strong>{grantTarget.displayName || grantTarget.email}</strong> ({grantTarget.email})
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
                  onClick={() => setGrantTarget(null)}
                  style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "1px solid var(--border-color)", background: "var(--bg-secondary)", color: "var(--text-main)", fontWeight: "700", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "none", background: "linear-gradient(135deg, #8b5cf6, #6366f1)", color: "#ffffff", fontWeight: "700", cursor: "pointer" }}
                >
                  Confirm Grant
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
