"use client";

import React from "react";
import { Sparkles, Trophy, ShieldCheck, Info, Gift, Award, Crown, CheckCircle2, Flame, Medal, TrendingUp } from "lucide-react";
import { hapticLight, hapticSuccess } from "../utils/haptics";

/**
 * Deterministic Gamified Saver Tiers for Ranks 4+
 */
function getSaverTier(savedPct = 0) {
  if (savedPct >= 95) return { label: "Diamond Saver", icon: "💎", color: "#6366f1" };
  if (savedPct >= 80) return { label: "Elite Saver", icon: "⚡", color: "#10b981" };
  if (savedPct >= 60) return { label: "Pro Saver", icon: "⭐", color: "#f59e0b" };
  if (savedPct >= 40) return { label: "Rising Saver", icon: "🎯", color: "#06b6d4" };
  return { label: "Smart Saver", icon: "🌱", color: "#8b5cf6" };
}

/**
 * Dedicated Leaderboard View for Expensy.
 * Provides community savings rankings, privacy controls, user ranking,
 * Top 3 reward claiming, and ranking rules explanation.
 */
export default function LeaderboardView({
  user,
  leaderboard = [],
  leaderboardLoading = false,
  optedIn = true,
  onToggleOptIn,
  userEntry,
  isTop3 = false,
  showAcceptPremium = false,
  acceptingPremium = false,
  onAcceptPremium,
  period = "month",
  onPeriodChange,
  periods = [
    { id: "month", label: "This Month" },
    { id: "year", label: "This Year" }
  ]
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        width: "100%",
        paddingBottom: "24px"
      }}
    >
      {/* ── 1. Hero Introduction Card ── */}
      <div
        style={{
          background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
          borderRadius: "22px",
          padding: "20px 22px",
          color: "#ffffff",
          boxShadow: "0 8px 24px rgba(245, 158, 11, 0.28)",
          position: "relative",
          overflow: "hidden"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Trophy size={20} color="#ffffff" />
          </div>
          <div>
            <h2 style={{ color: "#ffffff", fontSize: "18px", fontWeight: "900", margin: 0, letterSpacing: "-0.3px" }}>
              Smart Savings Leaderboard
            </h2>
            <span style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.9)", fontWeight: "600" }}>
              Expensy Community Challenge
            </span>
          </div>
        </div>

        <p style={{ color: "rgba(255, 255, 255, 0.95)", fontSize: "12.5px", margin: "0 0 14px", lineHeight: "1.45" }}>
          See how your saving rate compares with the Expensy community. Spend less than your budget to climb to the top!
        </p>

        <div
          style={{
            background: "rgba(255, 255, 255, 0.18)",
            backdropFilter: "blur(8px)",
            padding: "10px 14px",
            borderRadius: "14px",
            fontSize: "12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            border: "1px solid rgba(255, 255, 255, 0.25)"
          }}
        >
          <Gift size={16} color="#ffffff" style={{ flexShrink: 0 }} />
          <span>
            <strong>Monthly Reward:</strong> Top 3 savers receive <strong>30 Days Full Premium</strong> (Themes, AI features &amp; ad-free)!
          </span>
        </div>
      </div>

      {/* ── 2. Period Filter Pills ── */}
      {Array.isArray(periods) && periods.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: "6px",
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "16px",
            padding: "5px",
            border: "1px solid var(--border-color, #e2e8f0)",
            boxShadow: "var(--shadow-sm)"
          }}
        >
          {periods.map((p) => {
            const isAct = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  if (typeof onPeriodChange === "function") onPeriodChange(p.id);
                }}
                style={{
                  flex: 1,
                  padding: "8px 4px",
                  fontSize: "12px",
                  fontWeight: isAct ? "800" : "600",
                  color: isAct ? "#ffffff" : "var(--text-muted, #64748b)",
                  background: isAct
                    ? "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
                    : "transparent",
                  border: "none",
                  borderRadius: "12px",
                  cursor: "pointer",
                  boxShadow: isAct ? "0 2px 8px rgba(245, 158, 11, 0.3)" : "none",
                  transition: "all 0.2s ease"
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}

      {/* ── 3. Privacy Opt-In Toggle Card ── */}
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "18px",
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <p style={{ fontSize: "13.5px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: 0 }}>
              Show me on Leaderboard
            </p>
            <ShieldCheck size={14} color={optedIn ? "#10b981" : "var(--text-muted)"} />
          </div>
          <p style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", margin: "2px 0 0", lineHeight: "1.35" }}>
            {optedIn
              ? "Your savings rank is visible to the community."
              : "You are currently hidden from the public community leaderboard."}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={optedIn}
          onClick={onToggleOptIn}
          style={{
            width: "48px",
            height: "28px",
            borderRadius: "14px",
            background: optedIn ? "#f59e0b" : "var(--border-color, #cbd5e1)",
            border: "none",
            position: "relative",
            cursor: "pointer",
            transition: "background 0.2s",
            flexShrink: 0
          }}
        >
          <div
            style={{
              width: "22px",
              height: "22px",
              borderRadius: "50%",
              background: "#ffffff",
              position: "absolute",
              top: "3px",
              left: optedIn ? "23px" : "3px",
              transition: "left 0.2s",
              boxShadow: "0 2px 4px rgba(0, 0, 0, 0.2)"
            }}
          />
        </button>
      </div>

      {/* ── 4. Hero Claim Card for Eligible Top-3 Savers ── */}
      {showAcceptPremium && (
        <div
          style={{
            background: "linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #2563eb 100%)",
            borderRadius: "22px",
            padding: "22px 20px",
            position: "relative",
            overflow: "hidden",
            boxShadow: "0 12px 40px rgba(79, 70, 229, 0.35)",
            color: "#ffffff"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <div
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                borderRadius: "12px",
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <span style={{ fontSize: "16px" }}>
                {userEntry?.rank === 1 ? "🥇" : userEntry?.rank === 2 ? "🥈" : "🥉"}
              </span>
              <span style={{ fontSize: "12px", fontWeight: "800", color: "#ffffff" }}>
                Rank #{userEntry?.rank} — Top 3!
              </span>
            </div>
            <span style={{ fontSize: "20px" }}>✨</span>
          </div>

          <h3 style={{ color: "#ffffff", fontSize: "20px", fontWeight: "900", margin: "0 0 6px" }}>
            🎁 You've Earned Free Premium!
          </h3>
          <p style={{ color: "rgba(255, 255, 255, 0.9)", fontSize: "12.5px", margin: "0 0 16px", lineHeight: "1.5" }}>
            Congratulations! Being in the Top 3 Savers entitles you to{" "}
            <strong style={{ color: "#ffffff" }}>30 days of Expensy Full Premium</strong> — completely free, no payment required.
          </p>

          <button
            type="button"
            onClick={onAcceptPremium}
            disabled={acceptingPremium}
            style={{
              width: "100%",
              background: acceptingPremium ? "rgba(255, 255, 255, 0.2)" : "#ffffff",
              color: acceptingPremium ? "rgba(255, 255, 255, 0.7)" : "#4f46e5",
              border: "none",
              borderRadius: "14px",
              padding: "14px",
              fontSize: "15px",
              fontWeight: "800",
              cursor: acceptingPremium ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)"
            }}
          >
            {acceptingPremium ? "Activating Membership..." : "Claim Free Membership — 30 Days 🎉"}
          </button>
        </div>
      )}

      {/* ── 5. User's Own Ranking Card (Highlighted) ── */}
      {userEntry && (
        <div
          style={{
            background: "var(--card-bg, #ffffff)",
            borderRadius: "18px",
            padding: "16px",
            border: "1.5px solid #f59e0b",
            boxShadow: "0 4px 16px rgba(245, 158, 11, 0.15)",
            display: "flex",
            flexDirection: "column",
            gap: "10px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#f59e0b", letterSpacing: "0.5px", textTransform: "uppercase" }}>
              Your Ranking
            </span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {optedIn ? "Publicly Visible" : "Hidden (Private)"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* Rank Badge */}
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background:
                  userEntry.rank === 1
                    ? "#fbbf24"
                    : userEntry.rank === 2
                    ? "#94a3b8"
                    : userEntry.rank === 3
                    ? "#b45309"
                    : "var(--primary-blue, #6366f1)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
                fontWeight: "900",
                flexShrink: 0
              }}
            >
              {userEntry.rank}
            </div>

            {/* Avatar */}
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                background: "var(--bg-color, #e0e5ec)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "15px",
                fontWeight: "800",
                color: "var(--primary-blue, #6366f1)",
                flexShrink: 0,
                border: "1.5px solid var(--border-color, #cbd5e1)"
              }}
            >
              {userEntry.photoURL ? (
                <img
                  src={userEntry.photoURL}
                  alt={userEntry.name || "User"}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              ) : (
                <span>{(userEntry.name || "U").charAt(0).toUpperCase()}</span>
              )}
            </div>

            {/* Name and Stats */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {userEntry.name || user?.displayName || user?.name || "You"}
                </span>
                <span style={{ background: "var(--primary-blue, #6366f1)", color: "#ffffff", fontSize: "9px", fontWeight: "800", padding: "1px 6px", borderRadius: "10px" }}>
                  YOU
                </span>
              </div>
              <div style={{ display: "flex", gap: "12px", marginTop: "3px", fontSize: "11.5px", color: "var(--text-muted)" }}>
                <span>Used: <strong style={{ color: (userEntry.usedPct || 0) > 100 ? "#ef4444" : "var(--text-main)" }}>{Math.round(userEntry.usedPct || 0)}%</strong></span>
                <span>Saved: <strong style={{ color: "#10b981" }}>{Math.round(userEntry.savedPct || 0)}%</strong></span>
              </div>
            </div>

            {/* Spent Amount */}
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <span style={{ fontSize: "10px", color: "var(--text-muted)", display: "block" }}>Spent</span>
              <strong style={{ fontSize: "14px", color: "var(--text-main)" }}>
                ₹{Number(userEntry.spent || 0).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Community Rankings List ── */}
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          borderRadius: "20px",
          padding: "18px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          border: "1px solid var(--border-color, #e2e8f0)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
          <h3 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
            Community Rankings
          </h3>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>
            {leaderboard.length} Participants
          </span>
        </div>

        {leaderboardLoading ? (
          <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-muted)" }}>
            <p style={{ fontSize: "13px", fontWeight: "600", margin: 0 }}>Loading real-time rankings...</p>
          </div>
        ) : leaderboard.length === 0 ? (
          <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-muted)", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
            <Sparkles size={28} color="#f59e0b" />
            <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
              No participants yet for this {period}
            </p>
            <p style={{ fontSize: "12px", margin: 0, maxWidth: "280px", lineHeight: "1.4" }}>
              Set a monthly budget and log your expenses to claim the #1 spot on the leaderboard!
            </p>
            <a
              href="/budget-settings"
              style={{
                marginTop: "8px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 16px",
                borderRadius: "12px",
                background: "var(--primary-blue, #6366f1)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: "700",
                textDecoration: "none",
                boxShadow: "0 2px 8px rgba(99, 102, 241, 0.3)"
              }}
            >
              Set Monthly Budget
            </a>
          </div>
        ) : (
          (() => {
            const hasPodium = leaderboard.length >= 3;
            const rank1 = leaderboard[0];
            const rank2 = leaderboard[1];
            const rank3 = leaderboard[2];
            const challengers = hasPodium ? leaderboard.slice(3) : leaderboard;

            return (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}>
                {/* ── A. Championship Podium (Top 3 Savers) ── */}
                {hasPodium && (
                  <div
                    style={{
                      background: "linear-gradient(180deg, rgba(245, 158, 11, 0.09) 0%, rgba(99, 102, 241, 0.03) 100%)",
                      borderRadius: "20px",
                      padding: "18px 10px 0 10px",
                      border: "1.5px solid rgba(245, 158, 11, 0.25)",
                      position: "relative",
                      overflow: "hidden"
                    }}
                  >
                    {/* Podium Header Badge */}
                    <div style={{ textAlign: "center", marginBottom: "16px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "11px",
                          fontWeight: "800",
                          color: "#d97706",
                          background: "rgba(245, 158, 11, 0.16)",
                          padding: "3px 10px",
                          borderRadius: "20px",
                          letterSpacing: "0.4px",
                          textTransform: "uppercase"
                        }}
                      >
                        <Crown size={13} color="#d97706" />
                        Top 3 Champions Podium
                      </span>
                    </div>

                    {/* 3-Column Pedestal Grid (2 - 1 - 3 Order) */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1.16fr 1fr",
                        alignItems: "flex-end",
                        gap: "8px",
                        width: "100%",
                        maxWidth: "440px",
                        margin: "0 auto"
                      }}
                    >
                      {/* ── 2nd Place (Silver) ── */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center"
                        }}
                      >
                        <div style={{ fontSize: "18px", marginBottom: "2px", filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.12))" }}>
                          🥈
                        </div>
                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "50%",
                            border: "2.5px solid #94a3b8",
                            boxShadow: "0 0 12px rgba(148, 163, 184, 0.35)",
                            overflow: "hidden",
                            background: "var(--bg-color, #e2e8f0)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "800",
                            fontSize: "16px",
                            color: "#64748b",
                            marginBottom: "5px"
                          }}
                        >
                          {rank2.photoURL ? (
                            <img src={rank2.photoURL} alt={rank2.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          ) : (
                            (rank2.name || "U").charAt(0).toUpperCase()
                          )}
                        </div>
                        <div style={{ width: "100%", padding: "0 2px", marginBottom: "3px" }}>
                          <div style={{ fontSize: "11.5px", fontWeight: "800", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {rank2.name}
                          </div>
                          {rank2.isCurrentUser && (
                            <span style={{ background: "var(--primary-blue, #6366f1)", color: "#fff", fontSize: "8px", fontWeight: "800", padding: "1px 5px", borderRadius: "6px" }}>
                              YOU
                            </span>
                          )}
                        </div>
                        <div style={{ background: "rgba(16, 185, 129, 0.14)", color: "#059669", fontSize: "9.5px", fontWeight: "800", padding: "2px 5px", borderRadius: "6px", marginBottom: "6px" }}>
                          {Math.round(rank2.savedPct || 0)}% Saved
                        </div>
                        {/* Pedestal */}
                        <div
                          style={{
                            width: "100%",
                            height: "72px",
                            background: "linear-gradient(180deg, #94a3b8 0%, #64748b 100%)",
                            borderRadius: "14px 14px 0 0",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#ffffff",
                            boxShadow: "0 4px 12px rgba(100, 116, 139, 0.25)",
                            padding: "4px"
                          }}
                        >
                          <span style={{ fontSize: "22px", fontWeight: "900", lineHeight: 1 }}>2</span>
                          <span style={{ fontSize: "8.5px", fontWeight: "800", letterSpacing: "0.5px", opacity: 0.9 }}>2ND</span>
                          <span style={{ fontSize: "9px", opacity: 0.9, marginTop: "2px" }}>₹{Number(rank2.spent || 0).toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {/* ── 1st Place (Gold Champion) ── */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center"
                        }}
                      >
                        <div style={{ marginBottom: "2px" }}>
                          <Crown size={22} color="#f59e0b" fill="#f59e0b" style={{ filter: "drop-shadow(0 2px 6px rgba(245, 158, 11, 0.5))" }} />
                        </div>
                        <div
                          style={{
                            width: "58px",
                            height: "58px",
                            borderRadius: "50%",
                            border: "3px solid #f59e0b",
                            boxShadow: "0 0 16px rgba(245, 158, 11, 0.45)",
                            overflow: "hidden",
                            background: "var(--bg-color, #e2e8f0)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "900",
                            fontSize: "20px",
                            color: "#d97706",
                            marginBottom: "5px"
                          }}
                        >
                          {rank1.photoURL ? (
                            <img src={rank1.photoURL} alt={rank1.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          ) : (
                            (rank1.name || "U").charAt(0).toUpperCase()
                          )}
                        </div>
                        <div style={{ width: "100%", padding: "0 2px", marginBottom: "3px" }}>
                          <div style={{ fontSize: "12.5px", fontWeight: "900", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {rank1.name}
                          </div>
                          {rank1.isCurrentUser && (
                            <span style={{ background: "var(--primary-blue, #6366f1)", color: "#fff", fontSize: "8px", fontWeight: "800", padding: "1px 5px", borderRadius: "6px" }}>
                              YOU
                            </span>
                          )}
                        </div>
                        <div style={{ background: "rgba(16, 185, 129, 0.16)", color: "#059669", fontSize: "10px", fontWeight: "800", padding: "2px 7px", borderRadius: "6px", marginBottom: "6px" }}>
                          {Math.round(rank1.savedPct || 0)}% Saved
                        </div>
                        {/* Pedestal */}
                        <div
                          style={{
                            width: "100%",
                            height: "96px",
                            background: "linear-gradient(180deg, #f59e0b 0%, #d97706 100%)",
                            borderRadius: "16px 16px 0 0",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#ffffff",
                            boxShadow: "0 6px 16px rgba(245, 158, 11, 0.35)",
                            padding: "4px"
                          }}
                        >
                          <span style={{ fontSize: "28px", fontWeight: "900", lineHeight: 1 }}>1</span>
                          <span style={{ fontSize: "9px", fontWeight: "800", letterSpacing: "0.8px" }}>CHAMPION</span>
                          <span style={{ fontSize: "9.5px", opacity: 0.95, marginTop: "2px" }}>₹{Number(rank1.spent || 0).toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {/* ── 3rd Place (Bronze) ── */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center"
                        }}
                      >
                        <div style={{ fontSize: "18px", marginBottom: "2px", filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.12))" }}>
                          🥉
                        </div>
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "50%",
                            border: "2.5px solid #d97706",
                            boxShadow: "0 0 10px rgba(217, 119, 6, 0.3)",
                            overflow: "hidden",
                            background: "var(--bg-color, #e2e8f0)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "800",
                            fontSize: "15px",
                            color: "#b45309",
                            marginBottom: "5px"
                          }}
                        >
                          {rank3.photoURL ? (
                            <img src={rank3.photoURL} alt={rank3.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          ) : (
                            (rank3.name || "U").charAt(0).toUpperCase()
                          )}
                        </div>
                        <div style={{ width: "100%", padding: "0 2px", marginBottom: "3px" }}>
                          <div style={{ fontSize: "11px", fontWeight: "800", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {rank3.name}
                          </div>
                          {rank3.isCurrentUser && (
                            <span style={{ background: "var(--primary-blue, #6366f1)", color: "#fff", fontSize: "8px", fontWeight: "800", padding: "1px 5px", borderRadius: "6px" }}>
                              YOU
                            </span>
                          )}
                        </div>
                        <div style={{ background: "rgba(16, 185, 129, 0.14)", color: "#059669", fontSize: "9.5px", fontWeight: "800", padding: "2px 5px", borderRadius: "6px", marginBottom: "6px" }}>
                          {Math.round(rank3.savedPct || 0)}% Saved
                        </div>
                        {/* Pedestal */}
                        <div
                          style={{
                            width: "100%",
                            height: "56px",
                            background: "linear-gradient(180deg, #d97706 0%, #b45309 100%)",
                            borderRadius: "14px 14px 0 0",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#ffffff",
                            boxShadow: "0 4px 12px rgba(180, 83, 9, 0.25)",
                            padding: "4px"
                          }}
                        >
                          <span style={{ fontSize: "20px", fontWeight: "900", lineHeight: 1 }}>3</span>
                          <span style={{ fontSize: "8.5px", fontWeight: "800", letterSpacing: "0.5px", opacity: 0.9 }}>3RD</span>
                          <span style={{ fontSize: "8.5px", opacity: 0.9, marginTop: "2px" }}>₹{Number(rank3.spent || 0).toLocaleString("en-IN")}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── B. Community Standings (Ranks 4+) ── */}
                {challengers.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "9px", marginTop: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2px 2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <Flame size={15} color="#f59e0b" />
                        <span style={{ fontSize: "12.5px", fontWeight: "800", color: "var(--text-main)", letterSpacing: "0.2px" }}>
                          Community Standings
                        </span>
                      </div>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>
                        {hasPodium ? `Ranks 4 – ${leaderboard.length}` : `${challengers.length} Savers`}
                      </span>
                    </div>

                    {challengers.map((u, i) => {
                      const displayUsed = Math.round(u.usedPct || 0);
                      const displaySaved = Math.round(u.savedPct || 0);
                      const tier = getSaverTier(displaySaved);

                      return (
                        <div
                          key={u.uid || i}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px 14px",
                            borderRadius: "16px",
                            background: u.isCurrentUser
                              ? "rgba(99, 102, 241, 0.08)"
                              : "var(--bg-secondary, #f8fafc)",
                            border: u.isCurrentUser
                              ? "1.5px solid var(--primary-blue, #6366f1)"
                              : "1px solid var(--border-color, #e2e8f0)",
                            boxShadow: u.isCurrentUser
                              ? "0 4px 14px rgba(99, 102, 241, 0.14)"
                              : "var(--shadow-xs, 0 1px 2px rgba(0,0,0,0.02))",
                            transition: "all 0.18s ease"
                          }}
                        >
                          {/* Rank Badge */}
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "10px",
                              background: u.isCurrentUser
                                ? "linear-gradient(135deg, var(--primary-blue, #6366f1) 0%, var(--primary-purple, #8b5cf6) 100%)"
                                : "var(--card-bg, #ffffff)",
                              color: u.isCurrentUser ? "#ffffff" : "var(--text-muted, #64748b)",
                              border: u.isCurrentUser
                                ? "none"
                                : "1px solid var(--border-color, #e2e8f0)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "12px",
                              fontWeight: "800",
                              flexShrink: 0
                            }}
                          >
                            #{u.rank}
                          </div>

                          {/* Avatar */}
                          <div
                            style={{
                              width: "38px",
                              height: "38px",
                              borderRadius: "50%",
                              background: "var(--bg-color, #e0e5ec)",
                              overflow: "hidden",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "14px",
                              fontWeight: "800",
                              color: "var(--primary-blue, #6366f1)",
                              flexShrink: 0,
                              border: u.isCurrentUser
                                ? "1.5px solid var(--primary-blue, #6366f1)"
                                : "1px solid var(--border-color, #cbd5e1)"
                            }}
                          >
                            {u.photoURL ? (
                              <img
                                src={u.photoURL}
                                alt={u.name || "User"}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                onError={(e) => { e.currentTarget.style.display = "none"; }}
                              />
                            ) : (
                              <span>{(u.name || "U").charAt(0).toUpperCase()}</span>
                            )}
                          </div>

                          {/* Info Column with Progress Bar */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                              <span
                                style={{
                                  fontSize: "13px",
                                  fontWeight: "800",
                                  color: "var(--text-main, #0f172a)",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap"
                                }}
                              >
                                {u.name}
                              </span>
                              {u.isCurrentUser && (
                                <span
                                  style={{
                                    background: "linear-gradient(135deg, var(--primary-blue, #6366f1) 0%, var(--primary-purple, #8b5cf6) 100%)",
                                    color: "#ffffff",
                                    fontSize: "8.5px",
                                    fontWeight: "800",
                                    padding: "1px 6px",
                                    borderRadius: "8px",
                                    letterSpacing: "0.3px"
                                  }}
                                >
                                  YOU
                                </span>
                              )}
                              <span
                                style={{
                                  fontSize: "9.5px",
                                  fontWeight: "700",
                                  color: tier.color,
                                  background: `${tier.color}15`,
                                  padding: "1px 5px",
                                  borderRadius: "6px",
                                  marginLeft: "auto"
                                }}
                              >
                                {tier.icon} {tier.label}
                              </span>
                            </div>

                            {/* Visual Savings Progress Bar */}
                            <div
                              style={{
                                width: "100%",
                                height: "5px",
                                background: "var(--border-color, rgba(0, 0, 0, 0.08))",
                                borderRadius: "3px",
                                overflow: "hidden",
                                margin: "4px 0"
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.min(100, Math.max(0, displaySaved))}%`,
                                  height: "100%",
                                  background: displaySaved >= 70
                                    ? "linear-gradient(90deg, #10b981 0%, #059669 100%)"
                                    : displaySaved >= 40
                                    ? "linear-gradient(90deg, #f59e0b 0%, #d97706 100%)"
                                    : "linear-gradient(90deg, #ef4444 0%, #dc2626 100%)",
                                  borderRadius: "3px",
                                  transition: "width 0.4s ease"
                                }}
                              />
                            </div>

                            {/* Secondary Details */}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                fontSize: "11px",
                                color: "var(--text-muted, #64748b)"
                              }}
                            >
                              <span>Spent: <strong style={{ color: "var(--text-main)" }}>₹{Number(u.spent || 0).toLocaleString("en-IN")}</strong></span>
                              <span style={{ fontSize: "10.5px" }}>Used: {displayUsed}%</span>
                            </div>
                          </div>

                          {/* Savings % Callout */}
                          <div style={{ textAlign: "right", flexShrink: 0, paddingLeft: "4px" }}>
                            <div style={{ fontSize: "14px", fontWeight: "900", color: "#10b981", lineHeight: 1.1 }}>
                              {displaySaved}%
                            </div>
                            <span style={{ fontSize: "8.5px", fontWeight: "700", color: "var(--text-muted)", letterSpacing: "0.4px", textTransform: "uppercase" }}>
                              Saved
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()
        )}
      </div>

      {/* ── 7. How Ranking Works Card ── */}
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          borderRadius: "18px",
          padding: "16px 18px",
          border: "1px solid var(--border-color, #e2e8f0)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <Info size={16} color="#f59e0b" />
          <h4 style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
            How Ranking Works
          </h4>
        </div>
        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 10px", lineHeight: "1.5" }}>
          Ranking is based strictly on the <strong>percentage of your budget saved</strong> during the current {period}:
        </p>
        <div
          style={{
            background: "var(--bg-secondary, #f8fafc)",
            padding: "10px 14px",
            borderRadius: "12px",
            fontFamily: "monospace",
            fontSize: "11.5px",
            color: "var(--text-main)",
            border: "1px solid var(--border-color)"
          }}
        >
          Savings % = ((Budget - Spending) / Budget) × 100
        </div>
        <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "8px 0 0", lineHeight: "1.4" }}>
          Users who save the highest proportion of their budget rank at the top. Ties are settled by total amount preserved.
        </p>
      </div>

      {/* ── 8. Rewards Information Card ── */}
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          borderRadius: "18px",
          padding: "16px 18px",
          border: "1px solid var(--border-color, #e2e8f0)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <Award size={16} color="#6366f1" />
          <h4 style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
            Monthly Full Premium Rewards
          </h4>
        </div>
        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>
          At the conclusion of every monthly cycle, the <strong>Top 3 Savers</strong> earn a free 30-day upgrade to <strong>Expensy Full Premium</strong>. Eligible savers can claim their membership directly from the hero card above.
        </p>
      </div>
    </div>
  );
}
