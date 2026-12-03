// frontend/components/AppHeader.js
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { safeBack, getInAppHistory, getLogicalParentRoute } from "../utils/navigation";
import { hapticLight } from "../utils/haptics";

/**
 * Universal Global Top Header / Banner for Expensy.
 * Matches the Profile screen's floating rounded card treatment.
 */
export default function AppHeader({
  title,
  subtitle,
  badge,
  icon,
  showBack = true,
  backHref = "/dashboard",
  onBack,
  leftAction,
  rightAction,
  maxWidth = "600px",
  centerTitle = true,
  sticky = false,
  style = {},
  className = ""
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [targetHref, setTargetHref] = useState(backHref || "/dashboard");

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const currentPath = window.location.pathname.split("?")[0].replace(/\/+$/, "") || "/";
      const stack = getInAppHistory();
      let prevRoute = null;
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i] && stack[i] !== currentPath) {
          prevRoute = stack[i];
          break;
        }
      }
      setTargetHref(prevRoute || backHref || getLogicalParentRoute(currentPath));
    }
  }, [backHref]);

  const handleBack = (e) => {
    hapticLight();
    if (typeof onBack === "function") {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      onBack(e);
    } else {
      safeBack(router, backHref);
    }
  };

  const hasLeft = Boolean(leftAction || showBack);
  const hasRight = Boolean(rightAction);

  return (
    <header
      className={`expensy-app-header ${className}`}
      style={{
        width: "100%",
        maxWidth,
        margin: "0 auto 20px auto",
        background: "var(--card-bg)",
        borderRadius: "var(--radius-lg, 22px)",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        padding: "10px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        boxSizing: "border-box",
        position: sticky ? "sticky" : "relative",
        top: sticky ? "calc(env(safe-area-inset-top, 0px) + 10px)" : "auto",
        zIndex: sticky ? 50 : 1,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        transition: "background 0.2s, border-color 0.2s, box-shadow 0.2s",
        ...style
      }}
    >
      {/* ── Left Slot (Back Button or Custom Left) ── */}
      {leftAction ? (
        <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
          {leftAction}
        </div>
      ) : showBack ? (
        <Link
          href={targetHref}
          onClick={handleBack}
          aria-label="Go back"
          style={{
            background: "var(--bg-secondary, rgba(0, 0, 0, 0.05))",
            border: "1px solid var(--border-color, transparent)",
            color: "var(--text-main)",
            cursor: "pointer",
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            boxShadow: "var(--shadow-sm)",
            transition: "transform 0.15s ease",
            padding: 0,
            textDecoration: "none",
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <ArrowLeft size={18} />
        </Link>
      ) : (
        centerTitle && hasRight ? <div style={{ width: "36px", height: "36px", flexShrink: 0 }} aria-hidden="true" /> : null
      )}

      {/* ── Center Slot (Title, Badge, Subtitle) ── */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: centerTitle ? "center" : "flex-start",
          textAlign: centerTitle ? "center" : "left",
          justifyContent: "center"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
            justifyContent: centerTitle ? "center" : "flex-start",
            maxWidth: "100%"
          }}
        >
          {icon && (
            <span style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
              {icon}
            </span>
          )}
          {typeof title === "string" ? (
            <h1
              style={{
                fontSize: "17px",
                fontWeight: "800",
                margin: 0,
                color: "var(--heading-color, var(--text-main))",
                letterSpacing: "-0.4px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%"
              }}
            >
              {title}
            </h1>
          ) : (
            title
          )}
          {badge && (
            <span style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
              {badge}
            </span>
          )}
        </div>

        {subtitle && (
          <p
            style={{
              fontSize: "11px",
              color: "var(--text-muted)",
              margin: "2px 0 0 0",
              lineHeight: "1.25",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: "100%"
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {/* ── Right Slot (Action or Symmetric Placeholder) ── */}
      {rightAction ? (
        <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
          {rightAction}
        </div>
      ) : (
        centerTitle && hasLeft ? (
          <div style={{ width: "36px", height: "36px", flexShrink: 0 }} aria-hidden="true" />
        ) : null
      )}
    </header>
  );
}
