// frontend/app/theme-settings/app-theme/page.js
"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { useTheme } from "../../../context/ThemeContext";
import { useData } from "../../../context/DataContext";
import { ArrowLeft, Check, Plus, X, Lock, Image as ImageIcon, RotateCcw, Type, Upload, Sparkles, Crown } from "lucide-react";
import { safeBack } from "../../../utils/navigation";
import { HexColorPicker } from "react-colorful";
import { motion, AnimatePresence } from "framer-motion";
import { hapticLight, hapticMedium } from "../../../utils/haptics";
import AppHeader from "../../../components/AppHeader";

const defaultDarkHeadings = ["#ffffff", "#f8fafc", "#fef08a", "#bae6fd", "#fecdd3"];
const defaultLightHeadings = ["#0f172a", "#1e1b4b", "#312e81", "#064e3b", "#701a75"];

const defaultDarkSubtitles = ["#94a3b8", "#cbd5e1", "#e2e8f0", "#a7f3d0", "#fbcfe8"];
const defaultLightSubtitles = ["#334155", "#475569", "#4338ca", "#047857", "#6b21a8"];

export default function ThemeSettingsPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useData();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  const {
    themeMode,
    headingColor,
    subtitleColor,
    customWallpaper,
    wallpaperBlur,
    threeDWaterEnabled,
    isPremiumThemeAllowed,
    updateHeadingColor,
    updateSubtitleColor,
    uploadCustomWallpaper,
    toggleWallpaperBlur,
    removeCustomWallpaper,
    toggleThreeDWater,
    resetAllCustomizations,
  } = useTheme();

  const isDark = themeMode === "dark";
  const headingColorPresets = isDark ? defaultDarkHeadings : defaultLightHeadings;
  const subtitleColorPresets = isDark ? defaultDarkSubtitles : defaultLightSubtitles;

  // Premium Modal State
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  // Color Picker Popover States
  const [showHeadingPicker, setShowHeadingPicker] = useState(false);
  const [tempHeadingColor, setTempHeadingColor] = useState(headingColor || "#ffffff");

  const [showSubtitlePicker, setShowSubtitlePicker] = useState(false);
  const [tempSubtitleColor, setTempSubtitleColor] = useState(subtitleColor || "#94a3b8");

  // File Input Ref for Gallery Upload
  const fileInputRef = useRef(null);
  const headingPickerRef = useRef(null);
  const subtitlePickerRef = useRef(null);

  const requirePremium = (callback) => {
    if (!isPremiumThemeAllowed) {
      setShowPremiumModal(true);
      return;
    }
    callback();
  };

  // ── 1. Heading Color Selection ──────────────────────────────────────────────
  const handleSelectHeadingColor = (color) => {
    requirePremium(async () => {
      hapticLight();
      await updateHeadingColor(color);
      setShowHeadingPicker(false);
      showToast(t("success", "Success"), "Heading color updated");
    });
  };

  // ── 2. Subtitle Color Selection ─────────────────────────────────────────────
  const handleSelectSubtitleColor = (color) => {
    requirePremium(async () => {
      hapticLight();
      await updateSubtitleColor(color);
      setShowSubtitlePicker(false);
      showToast(t("success", "Success"), "Subtitle color updated");
    });
  };

  // ── 3. Gallery Photo Upload ─────────────────────────────────────────────────
  const handlePhotoUpload = (e) => {
    requirePremium(() => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target.result;
        try {
          hapticMedium();
          await uploadCustomWallpaper(base64Data);
          showToast(t("success", "Success"), "Custom wallpaper applied! ✨");
        } catch (err) {
          console.error("Failed to upload wallpaper:", err);
          showToast("Error", "Failed to upload image.");
        }
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // ── 4. Remove Wallpaper ─────────────────────────────────────────────────────
  const handleRemoveWallpaper = () => {
    requirePremium(async () => {
      hapticLight();
      await removeCustomWallpaper();
      showToast(t("success", "Success"), "Custom wallpaper removed");
    });
  };

  // ── 5. Toggle Blur ──────────────────────────────────────────────────────────
  const handleToggleBlur = (isBlurred) => {
    requirePremium(async () => {
      hapticLight();
      await toggleWallpaperBlur(isBlurred);
    });
  };

  // ── 6. Reset All Customizations ─────────────────────────────────────────────
  const handleResetAll = async () => {
    hapticMedium();
    await resetAllCustomizations();
    showToast(t("success", "Success"), "All customizations reset to defaults");
  };

  return (
    <div
      style={{
        padding: "20px",
        minHeight: "100vh",
        backgroundColor: "var(--bg-color)",
        color: "var(--text-main)",
        paddingBottom: "120px",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Global Rounded Top Header */}
      <AppHeader
        title="Customize App Theme"
        subtitle="Create a fully personalized, premium app theme"
        backHref="/theme-settings"
        badge={
          <span
            style={{
              fontSize: "10px",
              fontWeight: "800",
              color: "#d97706",
              padding: "3px 8px",
              background: "rgba(217, 119, 6, 0.15)",
              borderRadius: "12px",
              border: "1px solid rgba(217, 119, 6, 0.3)",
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

      {/* Main Container */}
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* ── SECTION 1: User Based Text Theme ──────────────────────────────── */}
        <section
          style={{
            background: "var(--card-bg)",
            borderRadius: "20px",
            padding: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div style={{ marginBottom: "18px" }}>
            <h4
              style={{
                fontSize: "15px",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "0 0 4px 0",
              }}
            >
              <Type size={18} color="#d97706" /> User Based Text Theme
            </h4>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
              Design custom typographic accents for app texts and headers.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            
            {/* App Main Headings Color */}
            <div>
              <label
                style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "var(--text-main)",
                  display: "block",
                  marginBottom: "10px",
                }}
              >
                App Main Headings Color
              </label>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                {headingColorPresets.map((c) => {
                  const isSelected = headingColor === c;
                  return (
                    <button
                      key={c}
                      onClick={() => handleSelectHeadingColor(c)}
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "10px",
                        backgroundColor: c,
                        border: isSelected
                          ? "3.5px solid var(--primary-blue)"
                          : "1.5px solid var(--border-color)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                      }}
                    >
                      {isSelected && <Check size={18} color="#4f46e5" />}
                    </button>
                  );
                })}

                {/* Custom Heading Color Picker Button */}
                <div style={{ position: "relative" }} ref={headingPickerRef}>
                  <button
                    onClick={() => {
                      requirePremium(() => {
                        setShowHeadingPicker(!showHeadingPicker);
                        setShowSubtitlePicker(false);
                      });
                    }}
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background:
                        headingColor && !headingColorPresets.includes(headingColor)
                          ? headingColor
                          : "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                      border:
                        headingColor && !headingColorPresets.includes(headingColor)
                          ? "3.5px solid var(--primary-blue)"
                          : "1.5px solid var(--border-color)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {headingColor && !headingColorPresets.includes(headingColor) ? (
                      <Check size={18} color="#ffffff" />
                    ) : (
                      <Plus size={18} color="#ffffff" />
                    )}
                  </button>

                  {/* Heading Color Picker Popover */}
                  {showHeadingPicker && (
                    <div
                      style={{
                        position: "absolute",
                        zIndex: 100,
                        bottom: "48px",
                        left: "0",
                        background: "var(--card-bg-solid, #131926)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "16px",
                        padding: "16px",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
                        width: "220px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "12px",
                          fontSize: "13px",
                        }}
                      >
                        <span style={{ fontWeight: "700" }}>Custom Heading Color</span>
                        <X
                          size={16}
                          style={{ cursor: "pointer", marginLeft: "auto" }}
                          onClick={() => setShowHeadingPicker(false)}
                        />
                      </div>
                      <HexColorPicker
                        color={tempHeadingColor}
                        onChange={(c) => {
                          setTempHeadingColor(c);
                          updateHeadingColor(c);
                        }}
                      />
                      <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
                        <div
                          style={{
                            width: "24px",
                            height: "24px",
                            borderRadius: "6px",
                            background: tempHeadingColor,
                            border: "1px solid var(--border-color)",
                          }}
                        />
                        <span style={{ fontSize: "12px", fontWeight: "700", alignSelf: "center" }}>
                          {tempHeadingColor}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Subtitles & Description Text Color */}
            <div>
              <label
                style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "var(--text-main)",
                  display: "block",
                  marginBottom: "10px",
                }}
              >
                Subtitles & Description Text Color
              </label>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                {subtitleColorPresets.map((c) => {
                  const isSelected = subtitleColor === c;
                  return (
                    <button
                      key={c}
                      onClick={() => handleSelectSubtitleColor(c)}
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "10px",
                        backgroundColor: c,
                        border: isSelected
                          ? "3.5px solid var(--primary-blue)"
                          : "1.5px solid var(--border-color)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                      }}
                    >
                      {isSelected && <Check size={18} color="#4f46e5" />}
                    </button>
                  );
                })}

                {/* Custom Subtitle Color Picker Button */}
                <div style={{ position: "relative" }} ref={subtitlePickerRef}>
                  <button
                    onClick={() => {
                      requirePremium(() => {
                        setShowSubtitlePicker(!showSubtitlePicker);
                        setShowHeadingPicker(false);
                      });
                    }}
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background:
                        subtitleColor && !subtitleColorPresets.includes(subtitleColor)
                          ? subtitleColor
                          : "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                      border:
                        subtitleColor && !subtitleColorPresets.includes(subtitleColor)
                          ? "3.5px solid var(--primary-blue)"
                          : "1.5px solid var(--border-color)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {subtitleColor && !subtitleColorPresets.includes(subtitleColor) ? (
                      <Check size={18} color="#ffffff" />
                    ) : (
                      <Plus size={18} color="#ffffff" />
                    )}
                  </button>

                  {/* Subtitle Color Picker Popover */}
                  {showSubtitlePicker && (
                    <div
                      style={{
                        position: "absolute",
                        zIndex: 100,
                        bottom: "48px",
                        left: "0",
                        background: "var(--card-bg-solid, #131926)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "16px",
                        padding: "16px",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
                        width: "220px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "12px",
                          fontSize: "13px",
                        }}
                      >
                        <span style={{ fontWeight: "700" }}>Custom Subtitle Color</span>
                        <X
                          size={16}
                          style={{ cursor: "pointer", marginLeft: "auto" }}
                          onClick={() => setShowSubtitlePicker(false)}
                        />
                      </div>
                      <HexColorPicker
                        color={tempSubtitleColor}
                        onChange={(c) => {
                          setTempSubtitleColor(c);
                          updateSubtitleColor(c);
                        }}
                      />
                      <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
                        <div
                          style={{
                            width: "24px",
                            height: "24px",
                            borderRadius: "6px",
                            background: tempSubtitleColor,
                            border: "1px solid var(--border-color)",
                          }}
                        />
                        <span style={{ fontSize: "12px", fontWeight: "700", alignSelf: "center" }}>
                          {tempSubtitleColor}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ── SECTION 2: Custom Background ──────────────────────────────────── */}
        <section
          style={{
            background: "var(--card-bg)",
            borderRadius: "20px",
            padding: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <h4
              style={{
                fontSize: "15px",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "0 0 4px 0",
              }}
            >
              <ImageIcon size={18} color="#d97706" /> Custom Background
            </h4>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
              Display custom photos from your device gallery as app backgrounds.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              style={{ display: "none" }}
            />

            <button
              onClick={() => {
                requirePremium(() => fileInputRef.current?.click());
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                width: "100%",
                padding: "14px",
                borderRadius: "14px",
                border: "2px dashed var(--border-color)",
                background: "rgba(255, 255, 255, 0.02)",
                color: "var(--text-main)",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <Upload size={18} /> Upload Photo from Gallery
            </button>

            {customWallpaper && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "4px" }}>
                {/* Active Wallpaper Preview Card */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px",
                    background: "var(--bg-secondary)",
                    borderRadius: "14px",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "10px",
                      backgroundImage: `url(${customWallpaper})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "13px", fontWeight: "700" }}>Active Custom Wallpaper</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Displaying gallery photo</span>
                  </div>
                  <button
                    onClick={handleRemoveWallpaper}
                    style={{
                      marginLeft: "auto",
                      background: "none",
                      border: "none",
                      color: "var(--primary-red, #ef4444)",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: "700",
                    }}
                  >
                    Remove
                  </button>
                </div>

                {/* Background Blur Effect: Normal | Blurred */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 16px",
                    background: "rgba(255,255,255,0.02)",
                    borderRadius: "14px",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: "700" }}>Background Blur Effect</span>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      background: "var(--bg-secondary)",
                      padding: "4px",
                      borderRadius: "10px",
                    }}
                  >
                    <button
                      onClick={() => handleToggleBlur(false)}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "8px",
                        border: "none",
                        background: !wallpaperBlur ? "var(--primary-blue)" : "transparent",
                        color: !wallpaperBlur ? "#ffffff" : "var(--text-muted)",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                    >
                      Normal
                    </button>
                    <button
                      onClick={() => handleToggleBlur(true)}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "8px",
                        border: "none",
                        background: wallpaperBlur ? "var(--primary-blue)" : "transparent",
                        color: wallpaperBlur ? "#ffffff" : "var(--text-muted)",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                    >
                      Blurred
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── SECTION 3: Reset All Customizations ────────────────────────────── */}
        <button
          onClick={handleResetAll}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "16px",
            borderRadius: "16px",
            border: "none",
            background: "var(--bg-secondary)",
            color: "var(--text-main)",
            fontWeight: "700",
            fontSize: "14px",
            cursor: "pointer",
            boxShadow: "var(--shadow-sm)",
            transition: "background 0.2s",
          }}
        >
          <RotateCcw size={18} /> Reset All Customizations
        </button>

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
                Theme customization is an exclusive Premium feature. Join membership to personalize text colors, custom gallery wallpapers, and interactive 3D backdrops!
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <button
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
                  Upgrade
                </button>
                <button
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
