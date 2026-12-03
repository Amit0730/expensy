"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Shield, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";

export default function DevBudgetProgressRing({ budget = 0, expenses = [], isDeveloper = false }) {
  // ITEM 1 RULE: Only show if user is developer!
  if (!isDeveloper) return null;

  const totalSpent = useMemo(() => {
    return (expenses || []).reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  }, [expenses]);

  const rawBudget = budget || 50000;
  const percentage = Math.min(100, Math.round((totalSpent / (rawBudget || 1)) * 100));
  const remaining = Math.max(0, rawBudget - totalSpent);
  const isOver = totalSpent > rawBudget;

  // Dynamic HSL Gradient Colors:
  // Green (<70%) -> Amber (70-90%) -> Crimson (>90%)
  let strokeColor = "#10b981"; // Emerald
  let strokeGradient = "linear-gradient(135deg, #10b981, #059669)";
  if (percentage >= 90 || isOver) {
    strokeColor = "#ef4444"; // Crimson
    strokeGradient = "linear-gradient(135deg, #ef4444, #dc2626)";
  } else if (percentage >= 70) {
    strokeColor = "#f59e0b"; // Amber
    strokeGradient = "linear-gradient(135deg, #f59e0b, #d97706)";
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div
      style={{
        background: "var(--card-bg)",
        borderRadius: "24px",
        border: "1.5px solid rgba(139, 92, 246, 0.3)",
        padding: "20px",
        marginBottom: "20px",
        boxShadow: "0 8px 30px rgba(139, 92, 246, 0.08)",
        position: "relative",
        overflow: "hidden"
      }}
    >
      {/* Dev Badge */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "rgba(139, 92, 246, 0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Shield size={16} color="#8b5cf6" />
          </div>
          <div>
            <h3 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
              Interactive Budget Ring
            </h3>
            <span style={{ fontSize: "9px", fontWeight: "800", color: "#8b5cf6", letterSpacing: "0.5px" }}>
              DEVELOPER AUDIT MODE
            </span>
          </div>
        </div>
        <span
          style={{
            fontSize: "10px",
            fontWeight: "800",
            padding: "2px 8px",
            borderRadius: "6px",
            background: "#8b5cf6",
            color: "#ffffff"
          }}
        >
          DEV ONLY
        </span>
      </div>

      {/* Circular Progress Ring & Stats Grid */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        {/* SVG Ring */}
        <div style={{ position: "relative", width: "130px", height: "130px", flexShrink: 0 }}>
          <svg width="130" height="130" viewBox="0 0 130 130">
            {/* Background Circle */}
            <circle
              cx="65"
              cy="65"
              r={radius}
              stroke="var(--border-color, rgba(226, 232, 240, 0.5))"
              strokeWidth="10"
              fill="transparent"
            />
            {/* Animated Progress Circle */}
            <motion.circle
              cx="65"
              cy="65"
              r={radius}
              stroke={strokeColor}
              strokeWidth="10"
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

          {/* Center Text */}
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
            <span style={{ fontSize: "22px", fontWeight: "900", color: strokeColor, lineHeight: "1" }}>
              {percentage}%
            </span>
            <span style={{ fontSize: "9px", fontWeight: "700", color: "var(--text-muted)", marginTop: "4px", textTransform: "uppercase" }}>
              {isOver ? "EXCEEDED" : "USED"}
            </span>
          </div>
        </div>

        {/* Stats Summary */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block" }}>
              Total Spent
            </span>
            <span style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main)" }}>
              ₹{Math.round(totalSpent).toLocaleString("en-IN")}
            </span>
          </div>

          <div style={{ height: "1px", background: "var(--border-color)" }} />

          <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
            <div>
              <span style={{ fontSize: "10px", color: "var(--text-muted)", fontWeight: "600", display: "block" }}>
                Monthly Budget
              </span>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>
                ₹{Math.round(rawBudget).toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span style={{ fontSize: "10px", color: "var(--text-muted)", fontWeight: "600", display: "block" }}>
                Remaining
              </span>
              <span style={{ fontSize: "13px", fontWeight: "700", color: isOver ? "#ef4444" : "#10b981" }}>
                ₹{Math.round(remaining).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
