"use client";

import { useEffect } from "react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "var(--bg-color, #f8fafc)",
        color: "var(--text-main, #0f172a)",
        textAlign: "center",
        fontFamily: "'Poppins', sans-serif"
      }}
    >
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          padding: "32px 24px",
          borderRadius: "24px",
          boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
          maxWidth: "400px",
          width: "100%",
          border: "1px solid var(--border-color, #e2e8f0)"
        }}
      >
        <div style={{ fontSize: "40px", marginBottom: "16px" }}>⚡</div>
        <h2 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "8px" }}>
          Something went wrong
        </h2>
        <p style={{ fontSize: "14px", color: "var(--text-muted, #64748b)", marginBottom: "20px" }}>
          {error?.message || "An unexpected error occurred."}
        </p>
        <button
          onClick={() => reset()}
          style={{
            backgroundColor: "var(--primary-blue, #4f46e5)",
            color: "#ffffff",
            border: "none",
            padding: "12px 24px",
            borderRadius: "14px",
            fontSize: "14px",
            fontWeight: "600",
            cursor: "pointer",
            width: "100%"
          }}
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
