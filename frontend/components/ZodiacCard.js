"use client";

import React from "react";
import ZodiacIcon from "./ZodiacIcon";
import { hapticLight } from "../utils/haptics";

/**
 * ZodiacCard Component
 * Displays the real-time calculated star sign with icon and a profile display toggle.
 */
export default function ZodiacCard({
  sign = "Gemini",
  dates = "May 21 – June 20",
  showZodiac = true,
  onToggle
}) {
  const handleToggle = () => {
    hapticLight();
    onToggle?.(!showZodiac);
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "380px",
        margin: "18px auto 0 auto",
        background: "var(--card-bg, #ffffff)",
        borderRadius: "24px",
        padding: "16px 18px",
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.04)",
        border: "1px solid var(--border-color, rgba(226, 232, 240, 0.8))",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "14px",
        transition: "all 0.25s ease"
      }}
    >
      {/* ── Zodiac Icon with badge ── */}
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "16px",
          background: "rgba(99, 102, 241, 0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: "0 4px 12px rgba(0,0,0,0.04)"
        }}
      >
        <ZodiacIcon sign={sign} size={42} />
      </div>

      {/* ── Zodiac Description Text ── */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            margin: "0 0 2px 0",
            fontSize: "14px",
            color: "var(--text-main, #0f172a)",
            fontWeight: "500",
            lineHeight: "1.35"
          }}
        >
          Your star sign is:{" "}
          <strong style={{ fontWeight: "800", color: "var(--text-main, #0f172a)" }}>
            {sign}.
          </strong>
        </p>
        <p
          style={{
            margin: 0,
            fontSize: "12px",
            color: "var(--text-muted, #64748b)",
            lineHeight: "1.35"
          }}
        >
          Display on your profile?
          <br />
          <span style={{ opacity: 0.85 }}>You can update it later.</span>
        </p>
      </div>

      {/* ── iOS-Style Toggle Switch ── */}
      <button
        type="button"
        role="switch"
        aria-checked={showZodiac}
        onClick={handleToggle}
        style={{
          width: "50px",
          height: "30px",
          borderRadius: "999px",
          background: showZodiac
            ? "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)"
            : "var(--border-color, #cbd5e1)",
          border: "none",
          padding: "2px",
          cursor: "pointer",
          position: "relative",
          display: "flex",
          alignItems: "center",
          flexShrink: 0,
          boxShadow: showZodiac ? "0 4px 12px rgba(99, 102, 241, 0.3)" : "none",
          transition: "background 0.25s ease, box-shadow 0.25s ease"
        }}
      >
        <div
          style={{
            width: "26px",
            height: "26px",
            borderRadius: "50%",
            background: "#ffffff",
            boxShadow: "0 2px 6px rgba(0, 0, 0, 0.2)",
            transform: showZodiac ? "translateX(20px)" : "translateX(0px)",
            transition: "transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)"
          }}
        />
      </button>
    </div>
  );
}
