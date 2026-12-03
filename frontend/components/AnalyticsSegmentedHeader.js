"use client";

import React from "react";
import { Brain, Trophy, BarChart2 } from "lucide-react";
import { hapticLight } from "../utils/haptics";

/**
 * Two-option segmented header navigation for Analytics:
 * [ 📊 AI Analytics ]   [ 🏆 Leaderboard ]
 *
 * Designed with Expensy's signature glass/neumorphic aesthetic,
 * high-contrast active states, and mobile-adaptive typography.
 */
export default function AnalyticsSegmentedHeader({ activeTab = "analytics", onTabChange }) {
  const handleTabClick = (tab) => {
    if (tab === activeTab) return;
    hapticLight();
    if (typeof onTabChange === "function") {
      onTabChange(tab);
    }
  };

  const isAnalytics = activeTab === "analytics";
  const isLeaderboard = activeTab === "leaderboard";

  return (
    <div
      role="tablist"
      aria-label="Analytics view options"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        background: "var(--bg-secondary, rgba(0, 0, 0, 0.05))",
        padding: "3px",
        borderRadius: "16px",
        border: "1px solid var(--border-color, rgba(0, 0, 0, 0.08))",
        boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.04)",
        maxWidth: "100%",
        boxSizing: "border-box"
      }}
    >
      {/* ── Tab 1: AI Analytics ── */}
      <button
        type="button"
        role="tab"
        aria-selected={isAnalytics}
        onClick={() => handleTabClick("analytics")}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px",
          padding: "6px clamp(8px, 2.2vw, 12px)",
          borderRadius: "12px",
          border: "none",
          cursor: "pointer",
          fontSize: "clamp(11px, 2.9vw, 12.5px)",
          fontWeight: isAnalytics ? "800" : "600",
          color: isAnalytics ? "#ffffff" : "var(--text-muted, #64748b)",
          background: isAnalytics
            ? "linear-gradient(135deg, var(--primary-blue, #6366f1) 0%, var(--primary-purple, #8b5cf6) 100%)"
            : "transparent",
          boxShadow: isAnalytics ? "0 2px 8px rgba(99, 102, 241, 0.35)" : "none",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          whiteSpace: "nowrap",
          minWidth: 0,
          userSelect: "none"
        }}
      >
        <span style={{ fontSize: "clamp(12px, 3vw, 14px)", lineHeight: 1 }}>📊</span>
        <span>AI Analytics</span>
      </button>

      {/* ── Tab 2: Leaderboard ── */}
      <button
        type="button"
        role="tab"
        aria-selected={isLeaderboard}
        onClick={() => handleTabClick("leaderboard")}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px",
          padding: "6px clamp(8px, 2.2vw, 12px)",
          borderRadius: "12px",
          border: "none",
          cursor: "pointer",
          fontSize: "clamp(11px, 2.9vw, 12.5px)",
          fontWeight: isLeaderboard ? "800" : "600",
          color: isLeaderboard ? "#ffffff" : "var(--text-muted, #64748b)",
          background: isLeaderboard
            ? "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
            : "transparent",
          boxShadow: isLeaderboard ? "0 2px 8px rgba(245, 158, 11, 0.35)" : "none",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          whiteSpace: "nowrap",
          minWidth: 0,
          userSelect: "none"
        }}
      >
        <span style={{ fontSize: "clamp(12px, 3vw, 14px)", lineHeight: 1 }}>🏆</span>
        <span>Leaderboard</span>
      </button>
    </div>
  );
}
