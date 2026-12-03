"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";
import { 
  ArrowLeft, 
  Shield, 
  Sparkles, 
  Plus, 
  Trash2, 
  Edit2, 
  CheckCircle, 
  Calendar, 
  UserCheck, 
  AlertCircle,
  Crown,
  Clock,
  RefreshCw,
  X,
  ChevronRight,
  Search,
  Mail,
  CreditCard
} from "lucide-react";
import { hapticLight, hapticMedium, hapticSuccess } from "../../utils/haptics";
import { isDeveloperAccount } from "../../utils/entitlements";
import AppHeader from "../../components/AppHeader";

export default function DeveloperAccessPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isDeveloper = isDeveloperAccount(user);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [toastMessage, setToastMessage] = useState(null);

  // Active Grants & Memberships List
  const [memberships, setMemberships] = useState([]);
  const [loadingMemberships, setLoadingMemberships] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [editDurationValue, setEditDurationValue] = useState(7);
  const [editDurationUnit, setEditDurationUnit] = useState("days");

  // Registered Gmail Accounts from Firestore
  const [gmailAccounts, setGmailAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Real-time Firestore Active Memberships Listener Setup
  useEffect(() => {
    if (!isDeveloper) return;

    let unsubMembers = () => {};

    const setupListeners = async () => {
      try {
        const { listenToActiveMembershipsRealtime } = await import("../../utils/firebase");
        
        unsubMembers = listenToActiveMembershipsRealtime((list) => {
          setMemberships(list || []);
          setLoadingMemberships(false);
        }, (err) => {
          console.warn("Active memberships real-time listener error:", err);
          setLoadingMemberships(false);
        });
      } catch (err) {
        console.warn("Failed to initialize Developer Access real-time listener:", err);
        setLoadingMemberships(false);
      }
    };

    setupListeners();

    if (router) {
      router.prefetch("/developer-access/registered-accounts");
    }

    return () => {
      unsubMembers();
    };
  }, [isDeveloper, router]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    hapticLight();
    try {
      const { getRegisteredGmailAccounts } = await import("../../utils/firebase");
      const list = await getRegisteredGmailAccounts();
      setGmailAccounts(list || []);
      showToast("🔄 Revalidated live data with Firebase!");
    } catch (e) {
      console.warn("Refresh error:", e);
      showToast("❌ Failed to refresh live data.");
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDeleteMembership = async (id, targetEmail) => {
    if (targetEmail.toLowerCase() === "amitkumarsingh24688@gmail.com") {
      alert("Cannot revoke permanent Master Developer membership.");
      return;
    }
    if (!confirm(`Are you sure you want to revoke Premium membership for ${targetEmail}?`)) {
      return;
    }

    try {
      const { revokeDeveloperPremiumInFirestore } = await import("../../utils/firebase");
      await revokeDeveloperPremiumInFirestore({
        email: targetEmail,
        targetUid: id,
        revokedBy: user?.email || "Developer"
      });

      hapticMedium();
      showToast(`🗑️ Revoked membership for ${targetEmail}`);
    } catch (err) {
      console.error("Failed to revoke membership:", err);
      showToast(`❌ Error revoking membership: ${err?.message || "Failed to update Firebase"}`);
    }
  };

  const handleUpdateMembership = async (m) => {
    try {
      const { grantDeveloperPremiumInFirestore } = await import("../../utils/firebase");
      await grantDeveloperPremiumInFirestore({
        email: m.email,
        targetUid: m.uid || m.id,
        durationValue: editDurationValue,
        durationUnit: editDurationUnit,
        grantedBy: user?.email || "Developer"
      });

      hapticSuccess();
      showToast(`✏️ Updated ${m.email} membership to ${editDurationValue} ${editDurationUnit}!`);
      setEditingMember(null);
    } catch (err) {
      console.error("Failed to update membership:", err);
      showToast(`❌ Failed to update membership: ${err?.message || "Error"}`);
    }
  };

  if (!mounted || (!isDeveloper && authLoading)) {
    return (
      <div style={{ maxWidth: "540px", margin: "0 auto", padding: "20px 16px 40px", minHeight: "100vh", fontFamily: "'Poppins', sans-serif" }}>
        <AppHeader
          title="Developer Access"
          subtitle="Grant, manage & revoke premium subscriptions"
          backHref="/profile"
          maxWidth="640px"
        />
        <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
          Loading developer access...
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "540px", margin: "0 auto", padding: "20px 16px 40px", minHeight: "100vh", fontFamily: "'Poppins', sans-serif" }}>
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
        title="Developer Access"
        subtitle="Grant, manage & revoke premium subscriptions"
        badge={
          <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "8px", background: "#8b5cf6", color: "#ffffff" }}>
            DEV ONLY
          </span>
        }
        backHref="/profile"
        maxWidth="640px"
      />

      {/* Section 1: Active Memberships List (Real-Time Firebase) */}
      <section style={{
        background: "var(--card-bg)",
        borderRadius: "24px",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-md)",
        padding: "20px"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
              Active Memberships ({memberships.length})
            </h2>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
              Live real-time subscribers & developer grants
            </p>
          </div>
          <button
            onClick={handleRefresh}
            title="Revalidate with Firebase"
            style={{
              background: "var(--bg-secondary, rgba(255,255,255,0.06))",
              border: "1px solid var(--border-color)",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <RefreshCw size={16} className={isRefreshing ? "spin" : ""} />
          </button>
        </div>

        {loadingMemberships ? (
          <div style={{ padding: "30px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
            <RefreshCw size={20} className="spin" style={{ marginBottom: "8px" }} />
            <p style={{ margin: 0 }}>Connecting to Firebase real-time stream...</p>
          </div>
        ) : memberships.length === 0 ? (
          <div style={{ padding: "30px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
            No active memberships found.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {memberships.map((m) => {
              const isDev = m.isMaster || m.email?.toLowerCase() === "amitkumarsingh24688@gmail.com";
              const isPaid = m.type === "paid" || m.source === "Paid Subscription";

              return (
                <div
                  key={m.id || m.email}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "16px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-secondary, rgba(0,0,0,0.02))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px"
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <h4 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {m.name || m.displayName || (isDev ? "Amit Kumar (Dev)" : m.email?.split("@")[0])}
                      </h4>
                      <span style={{
                        fontSize: "9.5px",
                        fontWeight: "800",
                        padding: "2px 8px",
                        borderRadius: "10px",
                        background: isDev ? "rgba(139,92,246,0.15)" : isPaid ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)",
                        color: isDev ? "#8b5cf6" : isPaid ? "#10b981" : "#d97706",
                        border: `1px solid ${isDev ? "rgba(139,92,246,0.3)" : isPaid ? "rgba(16,185,129,0.3)" : "rgba(245,158,11,0.3)"}`
                      }}>
                        {isDev ? "👑 Given (Developer)" : isPaid ? `🏷️ Paid (${m.plan || "Premium"})` : "🎁 Given (Membership)"}
                      </span>
                    </div>

                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {m.email}
                    </p>

                    <p style={{ fontSize: "11px", color: isDev ? "#8b5cf6" : "var(--text-muted)", margin: "4px 0 0", fontWeight: isDev ? "600" : "400" }}>
                      {isDev ? "✨ Permanent Master Developer Access" : isPaid ? `Paid Plan (${m.plan || "Full Premium"}) • ${m.expiresAt ? `Renews: ${new Date(m.expiresAt).toLocaleDateString()}` : "Active"}` : m.expiresAt ? `Expires: ${new Date(m.expiresAt).toLocaleDateString()} (${m.statusText || "Active"})` : "Active Developer Grant"}
                    </p>
                  </div>

                  {/* Actions */}
                  {!isDev && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                      {!isPaid && (
                        <button
                          onClick={() => { setEditingMember(m); setEditDurationValue(m.durationValue || 7); setEditDurationUnit(m.durationUnit || "days"); }}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "10px",
                            background: "rgba(99,102,241,0.1)",
                            color: "var(--primary-blue)",
                            border: "none",
                            fontWeight: "700",
                            fontSize: "11px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px"
                          }}
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteMembership(m.id, m.email)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "10px",
                          background: "rgba(239,68,68,0.1)",
                          color: "#ef4444",
                          border: "none",
                          fontWeight: "700",
                          fontSize: "11px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                      >
                        <Trash2 size={13} /> Revoke
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Registered Gmail Accounts Card (Standalone Navigation) */}
      <div
        onClick={() => {
          hapticMedium();
          router.push("/developer-access/registered-accounts");
        }}
        style={{
          background: "var(--card-bg)",
          borderRadius: "24px",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-md)",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          gap: "14px",
          cursor: "pointer",
          marginTop: "24px",
          transition: "transform 0.15s, box-shadow 0.15s"
        }}
      >
        <div style={{
          width: "44px",
          height: "44px",
          borderRadius: "14px",
          background: "rgba(99, 102, 241, 0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0
        }}>
          <Mail size={22} color="#6366f1" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
              Registered Gmail Accounts
            </p>
            <span style={{ fontSize: "9.5px", fontWeight: "800", padding: "2px 8px", borderRadius: "6px", background: "rgba(99, 102, 241, 0.15)", color: "#6366f1" }}>
              USERS
            </span>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "3px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            Search, view & inspect all live registered Google users and timestamps
          </p>
        </div>
        <ChevronRight size={18} color="var(--text-muted)" />
      </div>


      {/* Edit Modal */}
      {editingMember && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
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
            maxWidth: "400px",
            width: "100%",
            boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
            border: "1px solid var(--border-color)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                Edit Membership Expiry
              </h3>
              <button onClick={() => setEditingMember(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
              Extending or reducing duration for <strong>{editingMember.email}</strong>
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>Duration</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={editDurationValue}
                  onChange={(e) => setEditDurationValue(Math.max(1, parseInt(e.target.value) || 1))}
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
                  value={editDurationUnit}
                  onChange={(e) => setEditDurationUnit(e.target.value)}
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
                </select>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setEditingMember(null)}
                style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "1px solid var(--border-color)", background: "var(--bg-secondary)", color: "var(--text-main)", fontWeight: "700", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleUpdateMembership(editingMember)}
                style={{ flex: 1, padding: "12px", borderRadius: "14px", border: "none", background: "#8b5cf6", color: "#ffffff", fontWeight: "700", cursor: "pointer" }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
