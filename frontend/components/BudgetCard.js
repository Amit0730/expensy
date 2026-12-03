"use client";

import { useState, useEffect, useMemo } from "react";
import Card from "./Card";
import Skeleton, { SkeletonRect } from "./Skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { PieChart, BarChart3, Shield, AlertTriangle, CheckCircle2 } from "lucide-react";
import { hapticLight } from "../utils/haptics";
import AnimatedAmount from "./AnimatedAmount";
import { getCurrentMonthExpenses } from "../utils/financialEngine";

export default function BudgetCard({ 
  budget = 0, 
  expenses = [], 
  isLoading = false, 
  onClick,
  variant = null // "classic" | "ring" | null
}) {
  const { t } = useTranslation();
  const router = useRouter();

  // Style mode: 'ring' (default interactive ring) | 'bar' (classic horizontal bar)
  const [styleMode, setStyleMode] = useState(() => {
    if (variant === "classic" || variant === "old" || variant === "bar") return "bar";
    if (variant === "ring" || variant === "new") return "ring";
    return "ring";
  });

  useEffect(() => {
    if (variant === "classic" || variant === "old" || variant === "bar") {
      setStyleMode("bar");
      return;
    }
    if (variant === "ring" || variant === "new") {
      setStyleMode("ring");
      return;
    }
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expensy_budget_view_style");
      if (saved === "bar" || saved === "ring") {
        setStyleMode(saved);
      }
    }
  }, [variant]);

  const toggleStyleMode = (e) => {
    e?.stopPropagation();
    hapticLight();
    const next = styleMode === "ring" ? "bar" : "ring";
    setStyleMode(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_budget_view_style", next);
    }
  };

  const currentMonthExpenses = useMemo(() => getCurrentMonthExpenses(expenses), [expenses]);

  const { totalSpent, remaining, progress, isOverBudget, effectiveBudget } = useMemo(() => {
    let spent = currentMonthExpenses.reduce((acc, curr) => {
      if (!curr) return acc;
      return acc + (isNaN(curr.amount) ? 0 : Number(curr.amount) || 0);
    }, 0);

    let effBudget = Number(budget) || 0;
    let rem = effBudget - spent;
    let prog = effBudget > 0 ? (spent / effBudget) * 100 : 0;
    return {
      totalSpent: spent,
      remaining: rem,
      progress: prog,
      isOverBudget: rem < 0 && effBudget > 0,
      effectiveBudget: effBudget
    };
  }, [currentMonthExpenses, budget]);

  const styleObj = useMemo(() => {
    if (budget <= 0) return {};
    if (progress >= 100 || isOverBudget) {
      return { 
        boxShadow: "0 4px 20px rgba(239, 68, 68, 0.18)", 
        border: "1.5px solid rgba(239, 68, 68, 0.4)", 
        transition: "all 0.3s ease" 
      };
    }
    if (progress >= 80) {
      return { 
        boxShadow: "0 4px 20px rgba(245, 158, 11, 0.18)", 
        border: "1.5px solid rgba(245, 158, 11, 0.4)", 
        transition: "all 0.3s ease" 
      };
    }
    return {};
  }, [progress, isOverBudget, budget]);

  const fmt = (val) => `₹${Math.round(Number(val || 0)).toLocaleString("en-IN")}`;

  const tr = (key, fallback) => {
    const val = t(key);
    return (!val || val === key) ? fallback : val;
  };

  // Category specific thresholds & overspend analysis
  const categoryAlerts = useMemo(() => {
    if (budget <= 0) return [];
    const catSpent = {};
    currentMonthExpenses.forEach(e => {
      if (!e || !e.category || !e.amount) return;
      const cat = e.category;
      catSpent[cat] = (catSpent[cat] || 0) + (parseFloat(e.amount) || 0);
    });
    const thresholds = {
      Food: budget * 0.35,
      Shopping: budget * 0.25,
      Bills: budget * 0.20,
      Travel: budget * 0.15,
      General: budget * 0.10
    };
    const warnings = [];
    Object.keys(catSpent).forEach(cat => {
      const cap = thresholds[cat] || (budget * 0.15);
      const ratio = catSpent[cat] / cap;
      if (ratio >= 1.0) {
        warnings.push({ category: cat, status: "exceeded", ratio: Math.round(ratio * 100) });
      } else if (ratio >= 0.8) {
        warnings.push({ category: cat, status: "warning", ratio: Math.round(ratio * 100) });
      }
    });
    return warnings;
  }, [currentMonthExpenses, budget]);

  if (isLoading) {
    return (
      <Card title={tr("monthly_budget", "Monthly Budget")}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "20px" }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column" }}>
              <SkeletonRect width="40px" height="12px" borderRadius="4px" />
              <div style={{ marginTop: "8px" }}>
                <SkeletonRect width="80px" height="18px" />
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "12px" }}>
          <SkeletonRect width="100%" height="8px" borderRadius="4px" />
        </div>
      </Card>
    );
  }

  // Ring Calculation Parameters
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.min(100, Math.max(0, progress));
  const strokeDashoffset = circumference - (clampedProgress / 100) * circumference;

  let ringColor = "#10b981"; // Emerald
  if (isOverBudget || progress >= 95) {
    ringColor = "#ef4444"; // Red
  } else if (progress >= 80) {
    ringColor = "#f59e0b"; // Amber
  }

  return (
    <div 
      onClick={onClick || (() => router.push("/expenses?backTo=/dashboard"))} 
      style={{ cursor: "pointer" }}
    >
      <Card
        title={tr("monthly_budget", "Monthly Budget")}
        action={
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {/* Style Toggle Button (Only when not explicitly locked to variant) */}
            {!variant && (
              <button
                onClick={toggleStyleMode}
                title={styleMode === "ring" ? "Switch to Bar Style" : "Switch to Ring Style"}
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color, #e2e8f0)",
                  background: "var(--bg-secondary, #f1f5f9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-main)",
                  cursor: "pointer",
                  padding: 0
                }}
              >
                {styleMode === "ring" ? <BarChart3 size={14} color="var(--primary-blue, #6366f1)" /> : <PieChart size={14} color="var(--primary-blue, #6366f1)" />}
              </button>
            )}

            {/* Status Badge */}
            <span style={{
              display: "inline-block",
              whiteSpace: "nowrap",
              fontSize: "11px",
              fontWeight: "700",
              padding: "4px 10px",
              borderRadius: "20px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color: isOverBudget && effectiveBudget > 0 ? "#ef4444" : progress >= 80 && effectiveBudget > 0 ? "#d97706" : "#10b981",
              background: isOverBudget && effectiveBudget > 0 ? "rgba(239,68,68,0.1)" : progress >= 80 && effectiveBudget > 0 ? "rgba(245,158,11,0.1)" : "rgba(16,185,129,0.1)",
              border: isOverBudget && effectiveBudget > 0 ? "1px solid rgba(239,68,68,0.25)" : progress >= 80 && effectiveBudget > 0 ? "1px solid rgba(245,158,11,0.25)" : "1px solid rgba(16,185,129,0.25)"
            }}>
              {isOverBudget && effectiveBudget > 0 ? tr("over_budget", "Over Budget") : progress >= 80 && effectiveBudget > 0 ? "Warning (80%+)" : tr("on_track", "On Track")}
            </span>
          </div>
        }
        style={styleObj}
      >
        {/* ── STYLE 1: INTERACTIVE BUDGET RING (DEFAULT) ── */}
        {styleMode === "ring" ? (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
              {/* Circular SVG Progress Ring */}
              <div style={{ position: "relative", width: "120px", height: "120px", flexShrink: 0 }}>
                <svg width="120" height="120" viewBox="0 0 120 120">
                  {/* Background Track */}
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    stroke="var(--border-color, rgba(226, 232, 240, 0.4))"
                    strokeWidth="9"
                    fill="transparent"
                  />
                  {/* Animated Progress Stroke */}
                  <motion.circle
                    cx="60"
                    cy="60"
                    r={radius}
                    stroke={ringColor}
                    strokeWidth="9"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    strokeLinecap="round"
                    fill="transparent"
                    style={{
                      transform: "rotate(-90deg)",
                      transformOrigin: "50% 50%"
                    }}
                  />
                </svg>

                {/* Center Percentage & Label */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center"
                  }}
                >
                  <span style={{ fontSize: "20px", fontWeight: "900", color: ringColor, lineHeight: "1" }}>
                    {Math.round(progress)}%
                  </span>
                  <span style={{ fontSize: "9px", fontWeight: "700", color: "var(--text-muted)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    {isOverBudget ? "OVER" : "USED"}
                  </span>
                </div>
              </div>

              {/* 3 Metrics (Spent, Remaining, Budget) */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: "600" }}>{tr("spent", "Spent")}</span>
                  <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)" }}>
                    <AnimatedAmount amount={totalSpent} />
                  </span>
                </div>

                <div style={{ height: "1px", background: "var(--border-color, #f1f5f9)" }} />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: "600" }}>{tr("remaining", "Remaining")}</span>
                  <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "800", color: isOverBudget ? "#ef4444" : "#10b981" }}>
                    <AnimatedAmount amount={remaining} />
                  </span>
                </div>

                <div style={{ height: "1px", background: "var(--border-color, #f1f5f9)" }} />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: "600" }}>{tr("total_budget", "Budget")}</span>
                  <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)" }}>
                    <AnimatedAmount amount={effectiveBudget} />
                  </span>
                </div>
              </div>
            </div>

            {/* Category Overspend Alerts */}
            {categoryAlerts.length > 0 && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "14px", paddingTop: "10px", borderTop: "1px solid var(--border-color, #f1f5f9)" }}>
                {categoryAlerts.slice(0, 3).map((w, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: "10.5px",
                      fontWeight: "700",
                      padding: "2px 8px",
                      borderRadius: "10px",
                      backgroundColor: w.status === "exceeded" ? "rgba(239, 68, 68, 0.12)" : "rgba(245, 158, 11, 0.12)",
                      color: w.status === "exceeded" ? "#ef4444" : "#f59e0b",
                      border: `1px solid ${w.status === "exceeded" ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`
                    }}
                  >
                    ⚠️ {w.category}: {w.ratio}% budget
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ── STYLE 2: CLASSIC HORIZONTAL BAR ── */
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", fontWeight: "500" }}>{tr("spent", "Spent")}</span>
                <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)" }}>
                  <AnimatedAmount amount={totalSpent} />
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", fontWeight: "500" }}>{tr("remaining", "Remaining")}</span>
                <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "700", color: isOverBudget ? "#ef4444" : "#10b981" }}>
                  <AnimatedAmount amount={remaining} />
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", fontWeight: "500" }}>{tr("total_budget", "Budget")}</span>
                <span suppressHydrationWarning style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)" }}>
                  <AnimatedAmount amount={effectiveBudget} />
                </span>
              </div>
            </div>

            <div style={{ height: "8px", background: "var(--input-bg, #f1f5f9)", borderRadius: "20px", overflow: "hidden", marginBottom: categoryAlerts.length > 0 ? "12px" : "0" }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, progress)}%` }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                style={{
                  height: "100%",
                  borderRadius: "20px",
                  background: isOverBudget ? "#ef4444" : progress >= 80 ? "#f59e0b" : "linear-gradient(90deg, var(--primary-blue, #6366f1) 0%, #8b5cf6 100%)"
                }}
              />
            </div>

            {categoryAlerts.length > 0 && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", paddingTop: "4px" }}>
                {categoryAlerts.slice(0, 3).map((w, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: "10.5px",
                      fontWeight: "700",
                      padding: "2px 8px",
                      borderRadius: "10px",
                      backgroundColor: w.status === "exceeded" ? "rgba(239, 68, 68, 0.12)" : "rgba(245, 158, 11, 0.12)",
                      color: w.status === "exceeded" ? "#ef4444" : "#f59e0b",
                      border: `1px solid ${w.status === "exceeded" ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`
                    }}
                  >
                    ⚠️ {w.category}: {w.ratio}% budget
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
