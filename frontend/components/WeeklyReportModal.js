"use client";

import { useEffect } from "react";
import { X, Sparkles } from "lucide-react";
import Button from "./Button";

export default function WeeklyReportModal({ isOpen = false, onClose, expenses = [] }) {
  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: true } }));
      return () => {
        window.dispatchEvent(new CustomEvent("expensy-hide-bottom-nav", { detail: { hide: false } }));
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(8px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card-bg-solid, var(--card-bg))",
          borderRadius: "24px",
          padding: "24px",
          width: "100%",
          maxWidth: "360px",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-lg)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Sparkles size={20} color="var(--primary-blue)" />
            <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "800" }}>Weekly Financial Summary</h3>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5", marginBottom: "20px" }}>
          You spent <strong style={{ color: "var(--text-main)" }}>₹{expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0).toLocaleString("en-IN")}</strong> this week across {expenses.length} transaction(s). You are on track with your monthly budget!
        </p>

        <Button fullWidth onClick={onClose}>
          Got it
        </Button>
      </div>
    </div>
  );
}
