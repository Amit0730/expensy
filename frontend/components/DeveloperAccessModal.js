"use client";
import { useState } from "react";
import { X, Shield, Check } from "lucide-react";
import Button from "./Button";
import Input from "./Input";

export default function DeveloperAccessModal({ isOpen = true, onClose, currentUser }) {
  const [targetEmail, setTargetEmail] = useState("");
  const [durationWeeks, setDurationWeeks] = useState("1");
  const [statusMsg, setStatusMsg] = useState("");

  if (isOpen === false) return null;

  const handleGrant = async (e) => {
    e.preventDefault();
    if (!targetEmail.trim()) return;
    const cleanEmail = targetEmail.trim().toLowerCase();
    const durationNum = parseInt(durationWeeks, 10) || 1;

    try {
      const { grantDeveloperPremiumInFirestore } = await import("../utils/firebase");
      await grantDeveloperPremiumInFirestore({
        email: cleanEmail,
        durationValue: durationNum,
        durationUnit: "weeks",
        grantedBy: currentUser?.email || "Developer"
      });

      setStatusMsg(`Granted ${durationWeeks} week(s) free premium access to ${targetEmail}!`);
    } catch (err) {
      console.error("Developer modal grant error:", err);
      setStatusMsg(`Error: ${err?.message || "Failed to grant"}`);
    }

    setTimeout(() => {
      setStatusMsg("");
      onClose();
    }, 1500);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(12px)",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card-bg-solid, #0f172a)",
          border: "1px solid rgba(139, 92, 246, 0.3)",
          borderRadius: "28px",
          width: "100%",
          maxWidth: "440px",
          padding: "24px",
          color: "var(--text-main, #f8fafc)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.4)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Shield size={22} color="#8b5cf6" />
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800" }}>Developer Panel</h3>
              <span style={{ fontSize: "9px", fontWeight: "800", color: "#8b5cf6" }}>FREE PREMIUM GRANTS</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <X size={20} />
          </button>
        </div>

        {statusMsg && (
          <div style={{ padding: "10px 14px", borderRadius: "12px", background: "rgba(16, 185, 129, 0.15)", color: "#34d399", fontSize: "12px", fontWeight: "600", marginBottom: "16px", display: "flex", alignItems: "center", gap: "6px" }}>
            <Check size={16} /> {statusMsg}
          </div>
        )}

        <form onSubmit={handleGrant} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: "6px", fontWeight: "600" }}>Target User Email</label>
            <Input
              type="email"
              placeholder="e.g. user@gmail.com"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: "6px", fontWeight: "600" }}>Grant Duration</label>
            <select
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(e.target.value)}
              style={{ width: "100%", padding: "12px", borderRadius: "12px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)", color: "var(--text-main)", fontSize: "13px", outline: "none" }}
            >
              <option value="1">1 Week</option>
              <option value="4">4 Weeks (1 Month)</option>
              <option value="52">52 Weeks (1 Year)</option>
            </select>
          </div>

          <Button type="submit" fullWidth style={{ marginTop: "10px", background: "linear-gradient(135deg, #8b5cf6, #6366f1)" }}>
            Grant Premium Access
          </Button>
        </form>
      </div>
    </div>
  );
}
