"use client";

import { hapticLight, hapticMedium } from "../utils/haptics";

export default function Button({ children, variant = "primary", fullWidth = false, style, onClick, disabled = false, type = "button", className = "" }) {
  const handleClick = (e) => {
    if (disabled) return;
    if (variant === "primary") {
      hapticMedium();
    } else {
      hapticLight();
    }
    if (onClick) {
      onClick(e);
    }
  };
  const getBackground = () => {
    if (variant === "secondary") return "var(--primary-blue-light, rgba(79,70,229,0.1))";
    if (variant === "text") return "transparent";
    if (variant === "google") return "#ffffff";
    return "linear-gradient(135deg, var(--primary-blue) 0%, var(--primary-purple) 100%)";
  };

  const getColor = () => {
    if (variant === "secondary") return "var(--primary-blue)";
    if (variant === "text") return "var(--text-muted)";
    if (variant === "google") return "#374151";
    return "#ffffff";
  };

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={disabled}
      className={className}
      style={{
        padding: "14px 22px",
        borderRadius: "var(--radius-full, 9999px)",
        fontWeight: "600",
        fontSize: "15px",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        border: variant === "google" ? "1px solid #d1d5db" : "none",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        width: fullWidth ? "100%" : "auto",
        background: getBackground(),
        color: getColor(),
        boxShadow: variant === "primary" ? "0 4px 16px rgba(var(--primary-blue-rgb), 0.3)" : "none",
        transition: "all 0.2s ease",
        ...style
      }}
    >
      {children}
    </button>
  );
}
