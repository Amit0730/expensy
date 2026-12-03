"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { HeartPulse, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, ChevronRight, X, Sparkles } from "lucide-react";
import { calculateFinancialHealthScore } from "../utils/financialHealth";
import { hapticLight, hapticMedium } from "../utils/haptics";
import Link from "next/link";

export default function FinancialHealthCard({
  budget = 0,
  expenses = [],
  income = [],
  subscriptions = [],
  savingsGoals = [],
  loans = []
}) {
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll & hide bottom navigation while modal is open
  useEffect(() => {
    if (showDetailModal) {
      window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: true } }));
      const orig = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: false } }));
        document.body.style.overflow = orig || "unset";
      };
    }
  }, [showDetailModal]);

  const health = useMemo(() => {
    return calculateFinancialHealthScore({ budget, expenses, income, subscriptions, savingsGoals, loans });
  }, [budget, expenses, income, subscriptions, savingsGoals, loans]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => {
          hapticLight();
          setShowDetailModal(true);
        }}
        style={{
          background: "var(--card-bg)",
          borderRadius: "var(--radius-card, 24px)",
          border: "1px solid var(--border-color)",
          padding: "18px 20px",
          marginBottom: "20px",
          boxShadow: "var(--shadow-sm)",
          cursor: "pointer",
          position: "relative",
          overflow: "hidden"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "rgba(99, 102, 241, 0.15)",
                color: "var(--primary-blue)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <HeartPulse size={16} />
            </div>
            <span style={{ fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)" }}>
              FINANCIAL HEALTH SCORE
            </span>
          </div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: "800",
              padding: "3px 8px",
              borderRadius: "10px",
              background: `${health.gradeColor}18`,
              border: `1px solid ${health.gradeColor}40`,
              color: health.gradeColor
            }}
          >
            {health.grade} • {health.gradeLabel}
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
            <span style={{ fontSize: "32px", fontWeight: "900", color: "var(--text-main)", lineHeight: "1" }}>
              {health.score}
            </span>
            <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-muted)" }}>
              / 100
            </span>
          </div>

          {/* Mini progress bar */}
          <div style={{ width: "120px", height: "8px", background: "var(--input-bg)", borderRadius: "10px", overflow: "hidden" }}>
            <div
              style={{
                width: `${health.score}%`,
                height: "100%",
                background: health.gradeColor,
                borderRadius: "10px",
                transition: "width 0.5s ease"
              }}
            />
          </div>
        </div>

        {/* Dynamic Positive & Negative Reason Tags */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {health.positiveReasons.slice(0, 2).map((r, i) => (
            <span
              key={`pos_${i}`}
              style={{
                fontSize: "11px",
                fontWeight: "700",
                padding: "3px 8px",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.1)",
                color: "#10b981",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              <ArrowUpRight size={12} /> {r.points} {r.text}
            </span>
          ))}

          {health.negativeReasons.slice(0, 1).map((r, i) => (
            <span
              key={`neg_${i}`}
              style={{
                fontSize: "11px",
                fontWeight: "700",
                padding: "3px 8px",
                borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.1)",
                color: "#ef4444",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              <ArrowDownRight size={12} /> {r.points} {r.text}
            </span>
          ))}
        </div>
      </motion.div>

      {/* ── Detailed Financial Health Breakdown Modal ───────── */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {showDetailModal && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.65)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                zIndex: 20000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                touchAction: "none"
              }}
              onClick={() => setShowDetailModal(false)}
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 12 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: "var(--card-bg-solid, var(--card-bg, #ffffff))",
                  borderRadius: "26px",
                  padding: "24px",
                  maxWidth: "420px",
                  width: "100%",
                  maxHeight: "85vh",
                  overflowY: "auto",
                  boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
                  border: "1px solid var(--border-color)",
                  position: "relative",
                  zIndex: 20001
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <HeartPulse size={22} color="var(--primary-blue)" />
                    <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                      Financial Health Report
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Score Header */}
                <div style={{ textAlign: "center", padding: "16px", background: "var(--bg-secondary)", borderRadius: "18px", marginBottom: "18px" }}>
                  <div style={{ fontSize: "36px", fontWeight: "900", color: health.gradeColor }}>
                    {health.score} <span style={{ fontSize: "16px", color: "var(--text-muted)", fontWeight: "600" }}>/ 100</span>
                  </div>
                  <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: "4px 0 0" }}>
                    Grade {health.grade} • {health.gradeLabel}
                  </p>
                </div>

                {/* 6 Measurable Factors */}
                <h4 style={{ fontSize: "12px", fontWeight: "800", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
                  Scoring Breakdown (6 Factors)
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "18px" }}>
                  {health.factors.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        borderRadius: "12px",
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-color)"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span>{f.icon}</span>
                        <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-main)" }}>{f.name}</span>
                      </div>
                      <span style={{ fontSize: "13px", fontWeight: "800", color: f.score >= (f.max * 0.7) ? "#10b981" : "#f59e0b" }}>
                        {f.score} / {f.max}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Actionable Recommendations */}
                {health.improvementTips.length > 0 && (
                  <>
                    <h4 style={{ fontSize: "12px", fontWeight: "800", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px" }}>
                      Action Plan to Boost Score
                    </h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "20px" }}>
                      {health.improvementTips.map((tip, idx) => (
                        <div key={idx} style={{ display: "flex", gap: "8px", fontSize: "12px", color: "var(--text-muted)", lineHeight: "1.4" }}>
                          <span style={{ color: "var(--primary-blue)", fontWeight: "700" }}>•</span>
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <button
                  onClick={() => setShowDetailModal(false)}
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
                  Close Report
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
