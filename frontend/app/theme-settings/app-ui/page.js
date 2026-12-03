// frontend/app/theme-settings/app-ui/page.js
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { useUIStyle } from "../../../context/UIStyleContext";
import { useTheme } from "../../../context/ThemeContext";
import { useData } from "../../../context/DataContext";
import { UI_STYLES, getUIStyleConfig } from "../../../utils/uiStyles";
import AppHeader from "../../../components/AppHeader";
import {
  ArrowLeft,
  Check,
  RotateCcw,
  Crown,
  Sparkles,
  Layers,
  Box,
  Compass,
  LayoutGrid,
  Eye,
  CheckCircle2,
  Lock,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Coffee,
  Search
} from "lucide-react";
import { safeBack } from "../../../utils/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { hapticLight, hapticMedium, hapticSuccess } from "../../../utils/haptics";

export default function AppUICustomizationPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useData();
  const { themeMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  const isDark = mounted && themeMode === "dark";

  const {
    activeStyle,
    previewStyle,
    isPremiumAllowed,
    setPreviewStyle,
    applyUIStyle,
    resetUIStyle,
  } = useUIStyle();

  const effectiveActiveStyle = mounted ? activeStyle : "minimalism";
  const effectivePremiumAllowed = mounted ? isPremiumAllowed : false;

  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  // Selected style in picker (for live preview before applying)
  const [selectedStyle, setSelectedStyle] = useState("minimalism");

  useEffect(() => {
    setMounted(true);
    if (previewStyle || activeStyle) {
      setSelectedStyle(previewStyle || activeStyle);
    }
  }, [previewStyle, activeStyle]);

  const handleSelectStyle = (styleId) => {
    hapticLight();
    setSelectedStyle(styleId);
    setPreviewStyle(styleId);

    // If user is premium or selecting free default style, apply instantly with 0ms delay!
    if (isPremiumAllowed || styleId === "minimalism") {
      applyUIStyle(styleId);
    }
  };

  const handleApply = async () => {
    // Default style is always free to apply
    if (selectedStyle === "minimalism") {
      setIsApplying(true);
      hapticSuccess();
      await applyUIStyle(selectedStyle);
      setIsApplying(false);
      showToast(
        t("success", "Success"),
        `${getUIStyleConfig(selectedStyle).name} UI style applied! ✨`
      );
      return;
    }

    // Premium check for custom design styles
    if (!isPremiumAllowed) {
      hapticLight();
      setShowPremiumModal(true);
      return;
    }

    setIsApplying(true);
    hapticSuccess();
    await applyUIStyle(selectedStyle);
    setIsApplying(false);
    showToast(
      t("success", "Success"),
      `${getUIStyleConfig(selectedStyle).name} UI style applied! ✨`
    );
  };

  const handleReset = async () => {
    hapticMedium();
    setSelectedStyle("minimalism");
    setPreviewStyle("minimalism");
    await resetUIStyle();
    showToast(t("success", "Success"), "UI style reset to default Minimalism");
  };

  // Helper for style icons
  const getStyleIcon = (id) => {
    switch (id) {
      case "neomorphism": return <Box size={22} color="white" />;
      case "glassmorphism": return <Eye size={22} color="white" />;
      case "claymorphism": return <Sparkles size={22} color="white" />;
      case "minimalism": return <Layers size={22} color="white" />;
      case "maximalism": return <Compass size={22} color="white" />;
      case "liquid_glass": return <Eye size={22} color="white" />;
      case "bento_grid": return <LayoutGrid size={22} color="white" />;
      case "spatial_ui": return <Layers size={22} color="white" />;
      default: return <Layers size={22} color="white" />;
    }
  };

  // ── Authentic Live Design Language Simulation Styles ──────────────────────────
  const previewSimulation = useMemo(() => {
    switch (selectedStyle) {
      case "neomorphism":
        return {
          containerBg: isDark ? "#111722" : "#e6ecf5",
          containerBorder: "none",
          containerRadius: "24px",
          containerShadow: isDark
            ? "8px 8px 18px #080c13, -8px -8px 18px #1a2233"
            : "9px 9px 20px #b8c1ce, -9px -9px 20px #ffffff",
          cardBg: isDark ? "#111722" : "#e6ecf5",
          cardBorder: "none",
          cardRadius: "16px",
          cardShadow: isDark
            ? "5px 5px 12px #080c13, -5px -5px 12px #1a2233"
            : "5px 5px 12px #b8c1ce, -5px -5px 12px #ffffff",
          inputBg: isDark ? "#0d131c" : "#dde3ec",
          inputBorder: "none",
          inputShadow: isDark
            ? "inset 3px 3px 6px #080c13, inset -3px -3px 6px #1a2233"
            : "inset 3px 3px 6px #b8c1ce, inset -3px -3px 6px #ffffff",
          buttonBg: "linear-gradient(135deg, #6366f1, #4f46e5)",
          buttonRadius: "14px",
          buttonShadow: isDark
            ? "4px 4px 10px #080c13, -4px -4px 10px #1a2233"
            : "4px 4px 10px #b8c1ce, -4px -4px 10px #ffffff",
          textMain: isDark ? "#f8fafc" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#475569",
        };

      case "glassmorphism":
        return {
          containerBg: isDark ? "rgba(17, 24, 39, 0.65)" : "rgba(255, 255, 255, 0.7)",
          containerBorder: isDark ? "1.5px solid rgba(255, 255, 255, 0.15)" : "1.5px solid rgba(255, 255, 255, 0.85)",
          containerRadius: "24px",
          containerShadow: isDark
            ? "0 20px 40px rgba(0, 0, 0, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.2)"
            : "0 20px 40px rgba(31, 38, 135, 0.12), inset 0 1px 2px rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(20px) saturate(190%)",
          cardBg: isDark ? "rgba(30, 41, 59, 0.5)" : "rgba(255, 255, 255, 0.6)",
          cardBorder: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(255, 255, 255, 0.8)",
          cardRadius: "16px",
          cardShadow: "0 8px 20px rgba(0, 0, 0, 0.06)",
          inputBg: isDark ? "rgba(15, 23, 42, 0.45)" : "rgba(241, 245, 249, 0.6)",
          inputBorder: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : "1px solid rgba(255, 255, 255, 0.7)",
          inputShadow: "none",
          buttonBg: "linear-gradient(135deg, #06b6d4, #3b82f6)",
          buttonRadius: "14px",
          buttonShadow: "0 6px 16px rgba(6, 182, 212, 0.35)",
          textMain: isDark ? "#ffffff" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#334155",
        };

      case "claymorphism":
        return {
          containerBg: isDark ? "#1e293b" : "#ffffff",
          containerBorder: isDark ? "1.5px solid rgba(51, 65, 85, 0.6)" : "1.5px solid rgba(255, 255, 255, 0.95)",
          containerRadius: "30px",
          containerShadow: isDark
            ? "12px 12px 28px rgba(0, 0, 0, 0.6), inset -6px -6px 12px rgba(15, 23, 42, 0.7), inset 6px 6px 12px rgba(51, 65, 85, 0.4)"
            : "12px 12px 26px rgba(166, 180, 200, 0.35), inset -6px -6px 12px rgba(190, 205, 225, 0.5), inset 6px 6px 12px rgba(255, 255, 255, 0.98)",
          cardBg: isDark ? "#162032" : "#f4f7fc",
          cardBorder: isDark ? "1.5px solid rgba(51, 65, 85, 0.5)" : "2px solid rgba(255, 255, 255, 0.9)",
          cardRadius: "20px",
          cardShadow: isDark
            ? "6px 6px 14px rgba(0, 0, 0, 0.4), inset 3px 3px 6px rgba(51, 65, 85, 0.3)"
            : "6px 6px 14px rgba(166, 180, 200, 0.25), inset 3px 3px 6px rgba(255, 255, 255, 0.9)",
          inputBg: isDark ? "#0f172a" : "#e9edf5",
          inputBorder: isDark ? "2px solid rgba(51, 65, 85, 0.5)" : "2px solid rgba(255, 255, 255, 0.9)",
          inputShadow: isDark
            ? "inset 3px 3px 6px rgba(0, 0, 0, 0.5)"
            : "inset 3px 3px 6px rgba(166, 180, 200, 0.3), inset -3px -3px 6px rgba(255, 255, 255, 0.8)",
          buttonBg: "linear-gradient(135deg, #f59e0b, #d97706)",
          buttonRadius: "22px",
          buttonShadow: "6px 6px 16px rgba(245, 158, 11, 0.35), inset -3px -3px 6px rgba(0, 0, 0, 0.15), inset 3px 3px 6px rgba(255, 255, 255, 0.6)",
          textMain: isDark ? "#f8fafc" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#475569",
        };

      case "maximalism":
        return {
          containerBg: isDark ? "#18181b" : "#ffffff",
          containerBorder: isDark ? "2.5px solid #6366f1" : "2.5px solid #000000",
          containerRadius: "16px",
          containerShadow: isDark ? "5px 5px 0px #4f46e5" : "5px 5px 0px #000000",
          cardBg: isDark ? "#27272a" : "#fef08a",
          cardBorder: isDark ? "2px solid #818cf8" : "2px solid #000000",
          cardRadius: "12px",
          cardShadow: isDark ? "3px 3px 0px #6366f1" : "3px 3px 0px #000000",
          inputBg: isDark ? "#09090b" : "#ffffff",
          inputBorder: isDark ? "2px solid #6366f1" : "2px solid #000000",
          inputShadow: isDark ? "2px 2px 0px #4f46e5" : "2px 2px 0px #000000",
          buttonBg: isDark ? "#8b5cf6" : "#ec4899",
          buttonRadius: "10px",
          buttonShadow: isDark ? "3px 3px 0px #6366f1" : "3px 3px 0px #000000",
          textMain: isDark ? "#ffffff" : "#000000",
          textMuted: isDark ? "#e4e4e7" : "#000000",
        };

      case "liquid_glass":
        return {
          containerBg: isDark
            ? "linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.75) 50%, rgba(30, 41, 59, 0.88) 100%)"
            : "linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(224, 242, 254, 0.6) 45%, rgba(238, 242, 255, 0.78) 70%, rgba(255, 255, 255, 0.94) 100%)",
          containerBorder: isDark ? "1.5px solid rgba(148, 163, 184, 0.35)" : "1.5px solid rgba(255, 255, 255, 0.95)",
          containerRadius: "28px",
          containerShadow: isDark
            ? "0 20px 45px -10px rgba(0, 0, 0, 0.7), inset 0 2px 4px rgba(255, 255, 255, 0.25)"
            : "0 20px 45px -10px rgba(99, 102, 241, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(28px) saturate(220%)",
          cardBg: isDark ? "rgba(15, 23, 42, 0.6)" : "rgba(255, 255, 255, 0.75)",
          cardBorder: isDark ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid rgba(255, 255, 255, 0.8)",
          cardRadius: "18px",
          cardShadow: "0 10px 25px rgba(0, 0, 0, 0.08)",
          inputBg: isDark ? "rgba(15, 23, 42, 0.5)" : "rgba(241, 245, 249, 0.7)",
          inputBorder: isDark ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid rgba(255, 255, 255, 0.8)",
          inputShadow: "none",
          buttonBg: "linear-gradient(135deg, #8b5cf6, #3b82f6)",
          buttonRadius: "20px",
          buttonShadow: "0 8px 22px rgba(139, 92, 246, 0.35)",
          textMain: isDark ? "#ffffff" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#334155",
        };

      case "bento_grid":
        return {
          containerBg: isDark ? "#141b2b" : "#ffffff",
          containerBorder: isDark ? "1.5px solid rgba(51, 65, 85, 0.65)" : "1.5px solid #e2e8f0",
          containerRadius: "20px",
          containerShadow: isDark
            ? "0 6px 24px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.08)"
            : "0 4px 20px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.9)",
          cardBg: isDark ? "#0f1422" : "#f8fafc",
          cardBorder: isDark ? "1px solid rgba(51, 65, 85, 0.5)" : "1px solid #e2e8f0",
          cardRadius: "14px",
          cardShadow: "0 2px 8px rgba(0, 0, 0, 0.03)",
          inputBg: isDark ? "#182236" : "#f1f5f9",
          inputBorder: isDark ? "1px solid rgba(51, 65, 85, 0.6)" : "1px solid #cbd5e1",
          inputShadow: "none",
          buttonBg: "linear-gradient(135deg, #10b981, #059669)",
          buttonRadius: "12px",
          buttonShadow: "0 4px 12px rgba(16, 185, 129, 0.25)",
          textMain: isDark ? "#f8fafc" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#475569",
        };

      case "spatial_ui":
        return {
          containerBg: isDark ? "#141c2e" : "#ffffff",
          containerBorder: isDark ? "1px solid rgba(99, 102, 241, 0.35)" : "1px solid rgba(226, 232, 240, 0.95)",
          containerRadius: "26px",
          containerShadow: isDark
            ? "0 20px 40px -10px rgba(0, 0, 0, 0.7), 0 30px 60px -15px rgba(99, 102, 241, 0.28)"
            : "0 20px 40px -10px rgba(0, 0, 0, 0.08), 0 30px 60px -15px rgba(99, 102, 241, 0.18)",
          cardBg: isDark ? "#1e293b" : "#ffffff",
          cardBorder: isDark ? "1px solid rgba(99, 102, 241, 0.25)" : "1px solid #e2e8f0",
          cardRadius: "18px",
          cardShadow: isDark
            ? "0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(99, 102, 241, 0.15)"
            : "0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 0 15px rgba(99, 102, 241, 0.12)",
          inputBg: isDark ? "#0f172a" : "#f8fafc",
          inputBorder: isDark ? "1px solid rgba(99, 102, 241, 0.3)" : "1px solid #cbd5e1",
          inputShadow: "none",
          buttonBg: "linear-gradient(135deg, #a855f7, #6366f1)",
          buttonRadius: "18px",
          buttonShadow: "0 10px 24px -4px rgba(99, 102, 241, 0.4)",
          textMain: isDark ? "#ffffff" : "#0f172a",
          textMuted: isDark ? "#94a3b8" : "#475569",
        };

      case "minimalism":
      default:
        return {
          containerBg: isDark ? "#111827" : "#ffffff",
          containerBorder: isDark ? "1px solid #27272a" : "1px solid #e4e4e7",
          containerRadius: "16px",
          containerShadow: isDark ? "0 2px 8px rgba(0, 0, 0, 0.35)" : "0 2px 8px rgba(0, 0, 0, 0.04)",
          cardBg: isDark ? "#0f1422" : "#f4f4f5",
          cardBorder: isDark ? "1px solid #27272a" : "1px solid #e4e4e7",
          cardRadius: "12px",
          cardShadow: "none",
          inputBg: isDark ? "#1f2937" : "#ffffff",
          inputBorder: isDark ? "1px solid #374151" : "1px solid #d4d4d8",
          inputShadow: "none",
          buttonBg: isDark ? "#f3f4f6" : "#09090b",
          buttonColor: isDark ? "#111827" : "#ffffff",
          buttonRadius: "10px",
          buttonShadow: "none",
          textMain: isDark ? "#f9fafb" : "#000000",
          textMuted: isDark ? "#94a3b8" : "#52525b",
        };
    }
  }, [selectedStyle, isDark]);

  return (
    <div
      style={{
        padding: "20px 16px 140px 16px",
        minHeight: "100vh",
        backgroundColor: "var(--bg-color)",
        color: "var(--text-main)",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── Top Header ── */}
      <AppHeader
        title="App UI Customization"
        subtitle="Personalize the interactive visual language of your Expensy workspace"
        backHref="/theme-settings"
        badge={
          <span
            style={{
              fontSize: "10px",
              fontWeight: "800",
              color: "#d97706",
              padding: "3px 8px",
              background: "rgba(245, 158, 11, 0.12)",
              borderRadius: "12px",
              border: "1px solid rgba(245, 158, 11, 0.3)",
              letterSpacing: "0.2px",
              display: "inline-flex",
              alignItems: "center",
              gap: "3px"
            }}
          >
            👑 PREMIUM
          </span>
        }
        maxWidth="600px"
      />

      {/* ── Main Content Container ───────────────────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "600px", margin: "0 auto" }}>

        {/* ── 1. LIVE INTERACTIVE PREVIEW WIDGET ─────────────────────────────── */}
        <section
          style={{
            background: "var(--card-bg)",
            borderRadius: "24px",
            padding: "18px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-sm)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Sparkles size={16} color="#d97706" />
              <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>
                Live Design Language Preview
              </span>
            </div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "800",
                color: "var(--primary-blue, #6366f1)",
                padding: "3px 10px",
                background: "rgba(99, 102, 241, 0.1)",
                borderRadius: "10px",
                border: "1px solid rgba(99, 102, 241, 0.2)"
              }}
            >
              {getUIStyleConfig(selectedStyle).name} • {getUIStyleConfig(selectedStyle).badge}
            </span>
          </div>

          {/* Miniature Expensy UI Card in Selected Style */}
          <div
            style={{
              padding: "18px",
              borderRadius: previewSimulation.containerRadius,
              background: previewSimulation.containerBg,
              border: previewSimulation.containerBorder,
              boxShadow: previewSimulation.containerShadow,
              backdropFilter: previewSimulation.backdropFilter || "none",
              WebkitBackdropFilter: previewSimulation.backdropFilter || "none",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          >
            {/* Header row in preview */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span style={{ fontSize: "11px", color: previewSimulation.textMuted, fontWeight: "600" }}>
                  Monthly Budget
                </span>
                <h4 style={{ fontSize: "19px", fontWeight: "800", margin: "2px 0 0", color: previewSimulation.textMain, letterSpacing: "-0.5px" }}>
                  ₹45,280.00
                </h4>
              </div>
              <span
                style={{
                  fontSize: "10.5px",
                  fontWeight: "800",
                  padding: "4px 10px",
                  borderRadius: "20px",
                  background: "rgba(16, 185, 129, 0.15)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                <ShieldCheck size={12} /> Safe to Spend
              </span>
            </div>

            {/* Inner Mock Expense Row */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 14px",
                background: previewSimulation.cardBg,
                borderRadius: previewSimulation.cardRadius,
                border: previewSimulation.cardBorder,
                boxShadow: previewSimulation.cardShadow,
                transition: "all 0.3s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "10px",
                    background: "rgba(99, 102, 241, 0.14)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--primary-blue, #6366f1)",
                    fontSize: "15px",
                    flexShrink: 0
                  }}
                >
                  <Coffee size={18} />
                </div>
                <div>
                  <p style={{ fontSize: "13px", fontWeight: "700", margin: 0, color: previewSimulation.textMain }}>
                    Starbucks Coffee
                  </p>
                  <p style={{ fontSize: "10.5px", color: previewSimulation.textMuted, margin: "1px 0 0" }}>
                    Food &amp; Dining • Today, 4:30 PM
                  </p>
                </div>
              </div>
              <span style={{ fontSize: "14px", fontWeight: "800", color: "#ef4444", flexShrink: 0 }}>
                -₹350.00
              </span>
            </div>

            {/* Mock Action Button & Input */}
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <div
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: previewSimulation.cardRadius,
                  background: previewSimulation.inputBg,
                  border: previewSimulation.inputBorder,
                  boxShadow: previewSimulation.inputShadow,
                  fontSize: "11.5px",
                  color: previewSimulation.textMuted,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <Search size={13} style={{ opacity: 0.7 }} />
                <span>Search transactions...</span>
              </div>
              <button
                type="button"
                style={{
                  padding: "9px 16px",
                  borderRadius: previewSimulation.buttonRadius,
                  background: previewSimulation.buttonBg,
                  color: previewSimulation.buttonColor || "white",
                  border: selectedStyle === "maximalism" ? previewSimulation.cardBorder : "none",
                  boxShadow: previewSimulation.buttonShadow,
                  fontWeight: "800",
                  fontSize: "11.5px",
                  cursor: "default",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                + Add
              </button>
            </div>
          </div>
        </section>

        {/* ── 2. UI STYLE SELECTION GRID (8 STYLES) ─────────────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px" }}>
            <h2 style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
              Available Design Languages ({UI_STYLES.length})
            </h2>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>
              Tap to preview &amp; test
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
            {UI_STYLES.map((style) => {
              const isSelected = selectedStyle === style.id;
              const isCurrentlyActive = effectiveActiveStyle === style.id;

              return (
                <motion.div
                  key={style.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => handleSelectStyle(style.id)}
                  style={{
                    background: "var(--card-bg)",
                    borderRadius: "20px",
                    padding: "16px 18px",
                    border: isSelected
                      ? "2px solid var(--primary-blue, #6366f1)"
                      : "1px solid var(--border-color)",
                    boxShadow: isSelected
                      ? "0 8px 24px rgba(99, 102, 241, 0.16)"
                      : "var(--shadow-sm)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    position: "relative",
                    transition: "border 0.2s, box-shadow 0.2s, background 0.2s",
                  }}
                >
                  {/* Style Icon Container */}
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "14px",
                      background: style.accentGradient,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 14px rgba(0,0,0,0.14)",
                      flexShrink: 0,
                    }}
                  >
                    {getStyleIcon(style.id)}
                  </div>

                  {/* Info Column */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "3px" }}>
                      <h3 style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                        {style.name}
                      </h3>
                      <span
                        style={{
                          fontSize: "9.5px",
                          fontWeight: "800",
                          padding: "2px 7px",
                          borderRadius: "6px",
                          background: style.iconBg,
                          color: style.iconColor,
                        }}
                      >
                        {style.badge}
                      </span>
                      {!effectivePremiumAllowed && style.id !== "minimalism" && (
                        <span
                          style={{
                            fontSize: "9px",
                            fontWeight: "800",
                            padding: "2px 6px",
                            borderRadius: "6px",
                            background: "rgba(217, 119, 6, 0.15)",
                            color: "#d97706",
                            border: "1px solid rgba(217, 119, 6, 0.3)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "2px",
                          }}
                        >
                          <Lock size={9} /> PRO
                        </span>
                      )}
                      {isCurrentlyActive && (
                        <span
                          style={{
                            fontSize: "9px",
                            fontWeight: "800",
                            padding: "2px 6px",
                            borderRadius: "6px",
                            background: "rgba(16, 185, 129, 0.15)",
                            color: "#10b981",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                          }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        fontSize: "11.5px",
                        color: "var(--text-muted)",
                        margin: 0,
                        lineHeight: "1.45"
                      }}
                    >
                      {style.description}
                    </p>
                  </div>

                  {/* Radio Selection Checkmark */}
                  <div
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      border: isSelected ? "none" : "2px solid var(--border-color)",
                      background: isSelected ? "var(--primary-blue, #6366f1)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      transition: "all 0.2s ease"
                    }}
                  >
                    {isSelected && <Check size={14} color="white" />}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ── 3. STICKY CONFIRMATION / APPLY BAR ─────────────────────────── */}
        <div
          style={{
            position: "sticky",
            bottom: "calc(env(safe-area-inset-bottom, 16px) + 20px)",
            width: "100%",
            zIndex: 90,
            background: "var(--card-bg, #ffffff)",
            padding: "14px 16px",
            borderRadius: "22px",
            border: "1.5px solid var(--border-color)",
            boxShadow: "0 12px 36px rgba(0, 0, 0, 0.25), 0 2px 8px rgba(0, 0, 0, 0.1)",
            backdropFilter: "blur(16px)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            marginTop: "10px"
          }}
        >
          <button
            type="button"
            onClick={handleApply}
            disabled={isApplying}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "14px",
              borderRadius: "16px",
              border: "none",
              background: (!effectivePremiumAllowed && selectedStyle !== "minimalism")
                ? "linear-gradient(135deg, #d97706, #b45309)"
                : "linear-gradient(135deg, #6366f1, #8b5cf6)",
              color: "white",
              fontWeight: "800",
              fontSize: "14px",
              cursor: "pointer",
              boxShadow: (!effectivePremiumAllowed && selectedStyle !== "minimalism")
                ? "0 6px 20px rgba(217, 119, 6, 0.35)"
                : "0 6px 20px rgba(99, 102, 241, 0.35)",
              transition: "transform 0.15s ease",
            }}
          >
            {!effectivePremiumAllowed && selectedStyle !== "minimalism" ? (
              <>
                <Lock size={18} /> Unlock {getUIStyleConfig(selectedStyle).name} Style with Premium
              </>
            ) : effectiveActiveStyle === selectedStyle ? (
              <>
                <CheckCircle2 size={18} /> Confirm {getUIStyleConfig(selectedStyle).name} (Active)
              </>
            ) : (
              <>
                <CheckCircle2 size={18} /> Apply &amp; Confirm {getUIStyleConfig(selectedStyle).name} Style
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              padding: "9px",
              borderRadius: "12px",
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-muted)",
              fontWeight: "700",
              fontSize: "12px",
              cursor: "pointer",
              transition: "background 0.2s",
            }}
          >
            <RotateCcw size={14} /> Reset to Default (Minimalism)
          </button>
        </div>

      </div>

      {/* ── Premium Upgrade Modal ───────────────────────────────────────────── */}
      <AnimatePresence>
        {showPremiumModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 2000,
              padding: "20px",
            }}
            onClick={() => setShowPremiumModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              style={{
                background: "var(--card-bg, #1a202c)",
                border: "1px solid var(--border-color, #2d3748)",
                borderRadius: "24px",
                padding: "32px 24px",
                maxWidth: "320px",
                width: "100%",
                textAlign: "center",
                boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  background: "rgba(217, 119, 6, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 18px auto",
                }}
              >
                <Crown size={32} color="#d97706" />
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main)", marginBottom: "8px" }}>
                Upgrade to Premium Member
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5", marginBottom: "24px" }}>
                App UI Customization is an exclusive Premium feature. Join membership to unlock Neomorphism, Glassmorphism, Claymorphism, Liquid Glass, Bento Grid, Spatial UI and more!
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowPremiumModal(false);
                    router.push("/subscriptions");
                  }}
                  style={{
                    background: "linear-gradient(135deg, var(--primary-blue, #3b82f6), #8b5cf6)",
                    color: "white",
                    border: "none",
                    padding: "14px",
                    borderRadius: "14px",
                    fontWeight: "700",
                    fontSize: "14px",
                    cursor: "pointer",
                    boxShadow: "0 6px 20px rgba(59, 130, 246, 0.3)",
                  }}
                >
                  Upgrade to Premium
                </button>
                <button
                  type="button"
                  onClick={() => setShowPremiumModal(false)}
                  style={{
                    background: "transparent",
                    color: "var(--text-muted)",
                    border: "1px solid var(--border-color)",
                    padding: "14px",
                    borderRadius: "14px",
                    fontWeight: "600",
                    fontSize: "14px",
                    cursor: "pointer",
                  }}
                >
                  Maybe Later
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
