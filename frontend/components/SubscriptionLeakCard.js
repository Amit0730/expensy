"use client";

import { useMemo } from "react";
import { Sparkles, AlertTriangle, ShieldCheck, ChevronRight, Zap } from "lucide-react";
import Link from "next/link";
import { detectSubscriptionLeaks } from "../utils/subscriptionDetector";
import { hapticMedium } from "../utils/haptics";

export default function SubscriptionLeakCard({ expenses = [], subscriptions = [] }) {
  const leaks = useMemo(() => detectSubscriptionLeaks(expenses, subscriptions), [expenses, subscriptions]);

  if (!leaks.hasLeaks || !leaks.leakWarning) return null;

  return (
    <div
      style={{
        background: "linear-gradient(135deg, rgba(239, 68, 68, 0.08), rgba(245, 158, 11, 0.05))",
        borderRadius: "var(--radius-card, 24px)",
        border: "1px solid rgba(239, 68, 68, 0.25)",
        padding: "16px 18px",
        marginBottom: "20px",
        boxShadow: "0 4px 16px rgba(239, 68, 68, 0.08)",
        overflow: "hidden"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Zap size={18} color="#ef4444" />
          </div>
          <div>
            <h4 style={{ fontSize: "14px", fontWeight: "800", color: "#ef4444", margin: 0 }}>
              {leaks.leakWarning.title}
            </h4>
            <span style={{ fontSize: "10px", fontWeight: "700", color: "var(--text-muted)", letterSpacing: "0.3px" }}>
              AI RECURRING DEBIT AUDIT
            </span>
          </div>
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: "800",
            padding: "3px 8px",
            borderRadius: "8px",
            background: "#ef4444",
            color: "#ffffff"
          }}
        >
          -₹{leaks.totalMonthlyCost.toLocaleString("en-IN")}/mo
        </span>
      </div>

      <p style={{ fontSize: "12.5px", color: "var(--text-main)", lineHeight: "1.5", margin: "0 0 12px" }}>
        {leaks.leakWarning.description}
      </p>

      {/* Detected List Snippets */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "14px" }}>
        {leaks.detectedSubscriptions.slice(0, 4).map(sub => (
          <span
            key={sub.id}
            style={{
              fontSize: "11px",
              fontWeight: "700",
              padding: "4px 10px",
              borderRadius: "8px",
              background: "var(--card-bg-solid, #ffffff)",
              border: "1px solid var(--border-color)",
              color: "var(--text-main)"
            }}
          >
            {sub.name} • ₹{sub.avgAmount}
          </span>
        ))}
        {leaks.detectedSubscriptions.length > 4 && (
          <span style={{ fontSize: "11px", color: "var(--text-muted)", alignSelf: "center", fontWeight: "600" }}>
            +{leaks.detectedSubscriptions.length - 4} more
          </span>
        )}
      </div>

      <Link
        href="/subscriptions"
        onClick={() => hapticMedium()}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          textDecoration: "none",
          color: "#ef4444",
          fontWeight: "800",
          fontSize: "12.5px"
        }}
      >
        <span>Review Active Subscriptions</span>
        <ChevronRight size={16} />
      </Link>
    </div>
  );
}
