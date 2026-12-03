"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Info, Sparkles, TrendingUp, Calendar, AlertCircle, ChevronRight, X, ArrowRight } from "lucide-react";
import { calculateSafeToSpend } from "../utils/financialEngine";
import { hapticLight, hapticMedium } from "../utils/haptics";
import AnimatedAmount from "./AnimatedAmount";
import Link from "next/link";

export default function SafeToSpendCard({
  budget = 0,
  expenses = [],
  subscriptions = [],
  savingsGoals = [],
  income = []
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll while modal is active
  useEffect(() => {
    if (showBreakdown) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = orig || "unset";
      };
    }
  }, [showBreakdown]);

  const safe = useMemo(() => {
    return calculateSafeToSpend({ budget, expenses, subscriptions, savingsGoals, income });
  }, [budget, expenses, subscriptions, savingsGoals, income]);

  if (budget <= 0 && (!expenses || expenses.length === 0)) return null;

  const statusBg = safe.status === "safe"
    ? "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.04) 100%)"
    : safe.status === "caution"
    ? "linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(217, 119, 6, 0.04) 100%)"
    : "linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(220, 38, 38, 0.04) 100%)";

  const statusBorder = safe.status === "safe"
    ? "rgba(16, 185, 129, 0.3)"
    : safe.status === "caution"
    ? "rgba(245, 158, 11, 0.3)"
    : "rgba(239, 68, 68, 0.3)";

  const statusColor = safe.status === "safe"
    ? "#10b981"
    : safe.status === "caution"
    ? "#f59e0b"
    : "#ef4444";

  const safeFillPercent = Math.max(12, Math.min(88, 100 - (safe.pctBudgetUsed || 0)));

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => {
          hapticLight();
          setShowBreakdown(true);
        }}
        style={{
          background: statusBg,
          borderRadius: "var(--radius-card, 24px)",
          border: `1.5px solid ${statusBorder}`,
          padding: "18px 20px",
          marginBottom: "20px",
          boxShadow: "var(--shadow-sm)",
          cursor: "pointer",
          position: "relative",
          overflow: "hidden"
        }}
      >
        {/* Subtle Liquid Level Wave Background (Proportional to Real Safe-to-Spend %) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${safeFillPercent}%`,
            maxHeight: "85%",
            minHeight: "15%",
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: 0,
            transition: "height 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)",
            opacity: 0.14
          }}
        >
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "200%",
              height: "22px",
              fill: statusColor,
              transform: "translate3d(0, -50%, 0)",
              animation: "wave-ripple 9s linear infinite"
            }}
          >
            <path d="M0,0 C150,90 350,-40 500,20 C650,80 900,-20 1000,40 C1100,100 1150,20 1200,0 L1200,120 L0,120 Z" />
          </svg>
          <div style={{ position: "absolute", inset: "10px 0 0", background: statusColor }} />
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  background: statusColor,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <ShieldCheck size={16} />
              </div>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)" }}>
                  SAFE TO SPEND
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  padding: "3px 8px",
                  borderRadius: "12px",
                  background: "var(--card-bg-solid, #ffffff)",
                  border: `1px solid ${statusBorder}`,
                  color: statusColor
                }}
              >
                {safe.daysRemaining} days left
              </span>
              <Info size={16} style={{ color: "var(--text-muted)", opacity: 0.7 }} />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <h2 style={{ fontSize: "28px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 2px" }}>
                <AnimatedAmount amount={safe.effectiveAvailable} />
              </h2>
              <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: 0, fontWeight: "600" }}>
                Recommended: <strong style={{ color: statusColor }}><AnimatedAmount amount={safe.safeDailySpendLimit} suffix="/day" /></strong>
              </p>
            </div>

            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block" }}>
                Spent {safe.pctBudgetUsed}%
              </span>
              <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)" }}>
                <AnimatedAmount amount={safe.totalSpent} /> / <AnimatedAmount amount={safe.totalBudget} />
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Arithmetic Breakdown Modal (Rendered to Body Portal at Exact Screen Center) ──────────────────────── */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {showBreakdown && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100vw",
                height: "100vh",
                minHeight: "100dvh",
                background: "rgba(0, 0, 0, 0.7)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                zIndex: 999999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                boxSizing: "border-box",
                touchAction: "none"
              }}
              onClick={() => setShowBreakdown(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: "var(--card-bg-solid, var(--card-bg, #ffffff))",
                  borderRadius: "28px",
                  padding: "24px",
                  maxWidth: "400px",
                  width: "100%",
                  maxHeight: "85vh",
                  overflowY: "auto",
                  boxShadow: "0 25px 60px rgba(0, 0, 0, 0.45)",
                  border: "1px solid var(--border-color)",
                  position: "relative",
                  margin: "auto",
                  zIndex: 1000000,
                  flexShrink: 0
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <ShieldCheck size={22} color="var(--primary-blue)" />
                    <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                      Safe to Spend Math
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowBreakdown(false)}
                    style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "16px", lineHeight: "1.4" }}>
                  Expensy uses a deterministic calculation based on your budget, logged spending, upcoming subscriptions, and active goals.
                </p>

                {/* Math List */}
                <div style={{ background: "var(--bg-secondary)", borderRadius: "18px", padding: "14px 16px", marginBottom: "18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" }}>
                    <span style={{ color: "var(--text-muted)" }}>Monthly Budget</span>
                    <span style={{ fontWeight: "700", color: "var(--text-main)" }}>+ ₹{safe.totalBudget.toLocaleString("en-IN")}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" }}>
                    <span style={{ color: "var(--text-muted)" }}>Spent So Far</span>
                    <span style={{ fontWeight: "700", color: "#ef4444" }}>- ₹{safe.totalSpent.toLocaleString("en-IN")}</span>
                  </div>
                  {safe.upcomingRecurringCost > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" }}>
                      <span style={{ color: "var(--text-muted)" }}>Upcoming Subscriptions</span>
                      <span style={{ fontWeight: "700", color: "#f59e0b" }}>- ₹{safe.upcomingRecurringCost.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {safe.monthlySavingsObligation > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "13px" }}>
                      <span style={{ color: "var(--text-muted)" }}>Savings Goals Allocation</span>
                      <span style={{ fontWeight: "700", color: "#8b5cf6" }}>- ₹{safe.monthlySavingsObligation.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div style={{ height: "1px", background: "var(--border-color)", margin: "10px 0" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", fontWeight: "800" }}>
                    <span style={{ color: "var(--text-main)" }}>Effective Safe Balance</span>
                    <span style={{ color: statusColor }}>= ₹{safe.effectiveAvailable.toLocaleString("en-IN")}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px", fontSize: "12px", color: "var(--text-muted)" }}>
                    <span>Divided by {safe.daysRemaining} days left</span>
                    <strong style={{ color: statusColor }}>₹{safe.safeDailySpendLimit.toLocaleString("en-IN")}/day</strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <Link href="/budget-settings" style={{ flex: 1, textDecoration: "none" }}>
                    <button
                      onClick={() => { hapticMedium(); setShowBreakdown(false); }}
                      style={{
                        width: "100%",
                        padding: "12px",
                        borderRadius: "14px",
                        background: "var(--primary-blue)",
                        color: "#ffffff",
                        border: "none",
                        fontWeight: "700",
                        fontSize: "13px",
                        cursor: "pointer"
                      }}
                    >
                      Adjust Budget
                    </button>
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
