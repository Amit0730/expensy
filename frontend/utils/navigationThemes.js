// frontend/utils/navigationThemes.js
/**
 * Expensy Dynamic Themed Bottom Navigation System
 * Master theme definitions covering all 8 visual design systems:
 * 1. Minimalism (Clean, Flat, Restrained)
 * 2. Neomorphism (Soft Tactile Extruded 3D)
 * 3. Glassmorphism (Frosted Glass & Diffuse Specular Glow)
 * 4. Claymorphism (Chunky 3D Inflated Colorful Surfaces)
 * 5. Maximalism (Neo-Brutalist Bold Borders & Solid Block Shadows)
 * 6. Liquid Glass (Fluid Glassy Sheen & Refraction Gradient)
 * 7. Bento Grid (Structured Modular Compartments & Inset Highlights)
 * 8. Spatial UI (VisionOS Floating Aerial Depth & Cosmic Aura)
 */

export const NAVIGATION_THEMES = {
  // ── 1. MINIMALISM ────────────────────────────────────────────────────────
  minimalism: {
    id: "minimalism",
    name: "Minimalism",
    light: {
      navBackground: "rgba(255, 255, 255, 0.96)",
      navBorder: "1px solid rgba(228, 231, 236, 0.95)",
      navShadow: "0 4px 20px rgba(0, 0, 0, 0.05), 0 1px 3px rgba(0, 0, 0, 0.03)",
      navBackdropFilter: "blur(12px)",
      navRadius: "26px",
      navPadding: "8px 18px",
      navGap: "24px",
      activeBg: "rgba(99, 102, 241, 0.09)",
      activeBorder: "1px solid rgba(99, 102, 241, 0.2)",
      activeShadow: "none",
      activeColor: "#4f46e5",
      activeDotColor: "#4f46e5",
      activeDotGlow: "none",
      inactiveColor: "#64748b",
      fabBg: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
      fabBorder: "1px solid rgba(255, 255, 255, 0.25)",
      fabShadow: "0 6px 16px rgba(99, 102, 241, 0.35)",
      fabWrapperBg: "#ffffff",
      fabWrapperBorder: "1px solid rgba(228, 231, 236, 0.95)",
      fabWrapperShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
      fabWrapperRadius: "50%",
      accentColor: "#6366f1"
    },
    dark: {
      navBackground: "rgba(17, 24, 39, 0.95)",
      navBorder: "1px solid rgba(39, 39, 42, 0.95)",
      navShadow: "0 6px 24px rgba(0, 0, 0, 0.45)",
      navBackdropFilter: "blur(12px)",
      navRadius: "26px",
      navPadding: "8px 18px",
      navGap: "24px",
      activeBg: "rgba(129, 140, 248, 0.16)",
      activeBorder: "1px solid rgba(129, 140, 248, 0.3)",
      activeShadow: "none",
      activeColor: "#818cf8",
      activeDotColor: "#818cf8",
      activeDotGlow: "none",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
      fabBorder: "1px solid rgba(255, 255, 255, 0.18)",
      fabShadow: "0 6px 18px rgba(99, 102, 241, 0.4)",
      fabWrapperBg: "#111827",
      fabWrapperBorder: "1px solid rgba(39, 39, 42, 0.95)",
      fabWrapperShadow: "0 6px 20px rgba(0, 0, 0, 0.5)",
      fabWrapperRadius: "50%",
      accentColor: "#818cf8"
    }
  },

  // ── 2. NEOMORPHISM ───────────────────────────────────────────────────────
  neomorphism: {
    id: "neomorphism",
    name: "Neomorphism",
    light: {
      navBackground: "#e0e5ec",
      navBorder: "1px solid rgba(255, 255, 255, 0.65)",
      navShadow: "8px 8px 20px #b8c1ce, -8px -8px 20px #ffffff",
      navBackdropFilter: "none",
      navRadius: "32px",
      navPadding: "8px 20px",
      navGap: "22px",
      activeBg: "#e0e5ec",
      activeBorder: "1px solid rgba(255, 255, 255, 0.4)",
      activeShadow: "inset 3px 3px 6px #b8c1ce, inset -3px -3px 6px #ffffff",
      activeColor: "#4f46e5",
      activeDotColor: "#6366f1",
      activeDotGlow: "0 0 8px rgba(99, 102, 241, 0.6)",
      inactiveColor: "#64748b",
      fabBg: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
      fabBorder: "1px solid rgba(255, 255, 255, 0.4)",
      fabShadow: "6px 6px 14px #b8c1ce, -6px -6px 14px #ffffff",
      fabWrapperBg: "#e0e5ec",
      fabWrapperBorder: "1px solid rgba(255, 255, 255, 0.6)",
      fabWrapperShadow: "6px 6px 14px #b8c1ce, -6px -6px 14px #ffffff",
      fabWrapperRadius: "50%",
      accentColor: "#6366f1"
    },
    dark: {
      navBackground: "#141a24",
      navBorder: "1px solid rgba(255, 255, 255, 0.05)",
      navShadow: "8px 8px 20px #090d13, -8px -8px 20px #1f2735",
      navBackdropFilter: "none",
      navRadius: "32px",
      navPadding: "8px 20px",
      navGap: "22px",
      activeBg: "#141a24",
      activeBorder: "1px solid rgba(255, 255, 255, 0.08)",
      activeShadow: "inset 3px 3px 6px #090d13, inset -3px -3px 6px #1f2735",
      activeColor: "#818cf8",
      activeDotColor: "#818cf8",
      activeDotGlow: "0 0 10px rgba(129, 140, 248, 0.8)",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
      fabBorder: "1px solid rgba(255, 255, 255, 0.12)",
      fabShadow: "5px 5px 12px #090d13, -5px -5px 12px #1f2735",
      fabWrapperBg: "#141a24",
      fabWrapperBorder: "1px solid rgba(255, 255, 255, 0.05)",
      fabWrapperShadow: "6px 6px 14px #090d13, -6px -6px 14px #1f2735",
      fabWrapperRadius: "50%",
      accentColor: "#818cf8"
    }
  },

  // ── 3. GLASSMORPHISM ─────────────────────────────────────────────────────
  glassmorphism: {
    id: "glassmorphism",
    name: "Glassmorphism",
    light: {
      navBackground: "rgba(255, 255, 255, 0.68)",
      navBorder: "1.5px solid rgba(255, 255, 255, 0.85)",
      navShadow: "0 14px 35px 0 rgba(31, 38, 135, 0.14), inset 0 1px 1px rgba(255, 255, 255, 0.95)",
      navBackdropFilter: "blur(24px) saturate(190%)",
      navRadius: "28px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "rgba(6, 182, 212, 0.15)",
      activeBorder: "1px solid rgba(6, 182, 212, 0.4)",
      activeShadow: "0 4px 14px rgba(6, 182, 212, 0.2), inset 0 1px 2px rgba(255, 255, 255, 0.9)",
      activeColor: "#0284c7",
      activeDotColor: "#06b6d4",
      activeDotGlow: "0 0 10px #06b6d4",
      inactiveColor: "rgba(71, 85, 105, 0.85)",
      fabBg: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.85)",
      fabShadow: "0 8px 24px rgba(6, 182, 212, 0.38), inset 0 1px 2px rgba(255, 255, 255, 0.6)",
      fabWrapperBg: "rgba(255, 255, 255, 0.7)",
      fabWrapperBorder: "1.5px solid rgba(255, 255, 255, 0.85)",
      fabWrapperShadow: "0 8px 24px rgba(31, 38, 135, 0.12)",
      fabWrapperRadius: "50%",
      accentColor: "#06b6d4"
    },
    dark: {
      navBackground: "rgba(15, 23, 42, 0.72)",
      navBorder: "1.5px solid rgba(255, 255, 255, 0.18)",
      navShadow: "0 14px 35px 0 rgba(0, 0, 0, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.18)",
      navBackdropFilter: "blur(24px) saturate(190%)",
      navRadius: "28px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "rgba(6, 182, 212, 0.22)",
      activeBorder: "1px solid rgba(56, 189, 248, 0.45)",
      activeShadow: "0 4px 16px rgba(6, 182, 212, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.25)",
      activeColor: "#38bdf8",
      activeDotColor: "#38bdf8",
      activeDotGlow: "0 0 12px #38bdf8",
      inactiveColor: "rgba(148, 163, 184, 0.85)",
      fabBg: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.3)",
      fabShadow: "0 8px 24px rgba(6, 182, 212, 0.45), inset 0 1px 2px rgba(255, 255, 255, 0.3)",
      fabWrapperBg: "rgba(15, 23, 42, 0.75)",
      fabWrapperBorder: "1.5px solid rgba(255, 255, 255, 0.18)",
      fabWrapperShadow: "0 10px 30px rgba(0, 0, 0, 0.55)",
      fabWrapperRadius: "50%",
      accentColor: "#38bdf8"
    }
  },

  // ── 4. CLAYMORPHISM ──────────────────────────────────────────────────────
  claymorphism: {
    id: "claymorphism",
    name: "Claymorphism",
    light: {
      navBackground: "#f0f4fa",
      navBorder: "2px solid rgba(255, 255, 255, 0.95)",
      navShadow: "10px 10px 22px rgba(166, 180, 200, 0.38), inset -5px -5px 10px rgba(190, 205, 225, 0.5), inset 5px 5px 10px #ffffff",
      navBackdropFilter: "none",
      navRadius: "34px",
      navPadding: "8px 22px",
      navGap: "22px",
      activeBg: "rgba(245, 158, 11, 0.16)",
      activeBorder: "1.5px solid rgba(245, 158, 11, 0.35)",
      activeShadow: "inset -2px -2px 5px rgba(217, 119, 6, 0.2), inset 2px 2px 5px #ffffff",
      activeColor: "#d97706",
      activeDotColor: "#f59e0b",
      activeDotGlow: "0 0 10px rgba(245, 158, 11, 0.6)",
      inactiveColor: "#64748b",
      fabBg: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
      fabBorder: "2px solid rgba(255, 255, 255, 0.8)",
      fabShadow: "6px 6px 16px rgba(245, 158, 11, 0.4), inset -3px -3px 6px rgba(0, 0, 0, 0.2), inset 3px 3px 6px rgba(255, 255, 255, 0.6)",
      fabWrapperBg: "#f0f4fa",
      fabWrapperBorder: "2px solid rgba(255, 255, 255, 0.95)",
      fabWrapperShadow: "8px 8px 18px rgba(166, 180, 200, 0.4), inset -4px -4px 8px rgba(190, 205, 225, 0.5), inset 4px 4px 8px #ffffff",
      fabWrapperRadius: "50%",
      accentColor: "#f59e0b"
    },
    dark: {
      navBackground: "#1e293b",
      navBorder: "2px solid rgba(51, 65, 85, 0.65)",
      navShadow: "10px 10px 22px rgba(0, 0, 0, 0.55), inset -5px -5px 10px rgba(15, 23, 42, 0.7), inset 5px 5px 10px rgba(51, 65, 85, 0.4)",
      navBackdropFilter: "none",
      navRadius: "34px",
      navPadding: "8px 22px",
      navGap: "22px",
      activeBg: "rgba(245, 158, 11, 0.25)",
      activeBorder: "1.5px solid rgba(245, 158, 11, 0.45)",
      activeShadow: "inset -2px -2px 5px rgba(0, 0, 0, 0.5), inset 2px 2px 5px rgba(245, 158, 11, 0.3)",
      activeColor: "#fbbf24",
      activeDotColor: "#fbbf24",
      activeDotGlow: "0 0 12px rgba(251, 191, 36, 0.8)",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
      fabBorder: "2px solid rgba(255, 255, 255, 0.3)",
      fabShadow: "6px 6px 16px rgba(0, 0, 0, 0.6), inset -3px -3px 6px rgba(0, 0, 0, 0.4), inset 3px 3px 6px rgba(245, 158, 11, 0.5)",
      fabWrapperBg: "#1e293b",
      fabWrapperBorder: "2px solid rgba(51, 65, 85, 0.65)",
      fabWrapperShadow: "8px 8px 18px rgba(0, 0, 0, 0.6), inset -4px -4px 8px rgba(15, 23, 42, 0.7), inset 4px 4px 8px rgba(51, 65, 85, 0.4)",
      fabWrapperRadius: "50%",
      accentColor: "#fbbf24"
    }
  },

  // ── 5. MAXIMALISM ────────────────────────────────────────────────────────
  maximalism: {
    id: "maximalism",
    name: "Maximalism",
    light: {
      navBackground: "#ffffff",
      navBorder: "2.5px solid #000000",
      navShadow: "5px 5px 0px #000000",
      navBackdropFilter: "none",
      navRadius: "16px",
      navPadding: "8px 16px",
      navGap: "18px",
      activeBg: "#000000",
      activeBorder: "2px solid #000000",
      activeShadow: "2px 2px 0px #ec4899",
      activeColor: "#ffffff",
      activeDotColor: "#ec4899",
      activeDotGlow: "none",
      inactiveColor: "#000000",
      fabBg: "#ec4899",
      fabBorder: "2.5px solid #000000",
      fabShadow: "4px 4px 0px #000000",
      fabWrapperBg: "#ffffff",
      fabWrapperBorder: "2.5px solid #000000",
      fabWrapperShadow: "4px 4px 0px #000000",
      fabWrapperRadius: "16px",
      accentColor: "#ec4899"
    },
    dark: {
      navBackground: "#121212",
      navBorder: "2.5px solid #6366f1",
      navShadow: "5px 5px 0px #4f46e5",
      navBackdropFilter: "none",
      navRadius: "16px",
      navPadding: "8px 16px",
      navGap: "18px",
      activeBg: "#6366f1",
      activeBorder: "2px solid #ffffff",
      activeShadow: "2px 2px 0px #a855f7",
      activeColor: "#ffffff",
      activeDotColor: "#ffffff",
      activeDotGlow: "none",
      inactiveColor: "#cbd5e1",
      fabBg: "#ec4899",
      fabBorder: "2.5px solid #ffffff",
      fabShadow: "4px 4px 0px #a855f7",
      fabWrapperBg: "#121212",
      fabWrapperBorder: "2.5px solid #6366f1",
      fabWrapperShadow: "4px 4px 0px #4f46e5",
      fabWrapperRadius: "16px",
      accentColor: "#ec4899"
    }
  },

  // ── 6. LIQUID GLASS ──────────────────────────────────────────────────────
  liquid_glass: {
    id: "liquid_glass",
    name: "Liquid Glass",
    light: {
      navBackground: "linear-gradient(135deg, rgba(255, 255, 255, 0.88) 0%, rgba(224, 242, 254, 0.65) 45%, rgba(238, 242, 255, 0.8) 70%, rgba(255, 255, 255, 0.88) 100%)",
      navBorder: "1.5px solid rgba(255, 255, 255, 0.95)",
      navShadow: "0 16px 36px -8px rgba(139, 92, 246, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.95)",
      navBackdropFilter: "blur(24px) saturate(210%)",
      navRadius: "32px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "linear-gradient(135deg, rgba(139, 92, 246, 0.22) 0%, rgba(59, 130, 246, 0.18) 100%)",
      activeBorder: "1px solid rgba(139, 92, 246, 0.4)",
      activeShadow: "0 4px 16px rgba(139, 92, 246, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.9)",
      activeColor: "#7c3aed",
      activeDotColor: "#8b5cf6",
      activeDotGlow: "0 0 10px #8b5cf6",
      inactiveColor: "#475569",
      fabBg: "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.85)",
      fabShadow: "0 8px 24px rgba(139, 92, 246, 0.45), inset 0 2px 3px rgba(255, 255, 255, 0.5)",
      fabWrapperBg: "rgba(255, 255, 255, 0.8)",
      fabWrapperBorder: "1.5px solid rgba(255, 255, 255, 0.95)",
      fabWrapperShadow: "0 10px 25px rgba(139, 92, 246, 0.2)",
      fabWrapperRadius: "50%",
      accentColor: "#8b5cf6"
    },
    dark: {
      navBackground: "linear-gradient(135deg, rgba(30, 41, 59, 0.85) 0%, rgba(15, 23, 42, 0.65) 50%, rgba(30, 41, 59, 0.8) 100%)",
      navBorder: "1.5px solid rgba(148, 163, 184, 0.35)",
      navShadow: "0 16px 36px -8px rgba(0, 0, 0, 0.6), inset 0 2px 4px rgba(255, 255, 255, 0.25)",
      navBackdropFilter: "blur(24px) saturate(210%)",
      navRadius: "32px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(59, 130, 246, 0.25) 100%)",
      activeBorder: "1px solid rgba(167, 139, 250, 0.5)",
      activeShadow: "0 4px 18px rgba(139, 92, 246, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.3)",
      activeColor: "#a78bfa",
      activeDotColor: "#c084fc",
      activeDotGlow: "0 0 12px #c084fc",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.35)",
      fabShadow: "0 8px 24px rgba(139, 92, 246, 0.55), inset 0 2px 3px rgba(255, 255, 255, 0.35)",
      fabWrapperBg: "rgba(30, 41, 59, 0.85)",
      fabWrapperBorder: "1.5px solid rgba(148, 163, 184, 0.35)",
      fabWrapperShadow: "0 10px 30px rgba(0, 0, 0, 0.65)",
      fabWrapperRadius: "50%",
      accentColor: "#a78bfa"
    }
  },

  // ── 7. BENTO GRID ────────────────────────────────────────────────────────
  bento_grid: {
    id: "bento_grid",
    name: "Bento Grid",
    light: {
      navBackground: "#ffffff",
      navBorder: "1.5px solid #e2e8f0",
      navShadow: "0 4px 18px rgba(0, 0, 0, 0.06), inset 0 0 0 1px rgba(255, 255, 255, 0.9)",
      navBackdropFilter: "none",
      navRadius: "22px",
      navPadding: "7px 16px",
      navGap: "16px",
      activeBg: "rgba(16, 185, 129, 0.12)",
      activeBorder: "1.5px solid rgba(16, 185, 129, 0.35)",
      activeShadow: "0 2px 8px rgba(16, 185, 129, 0.15)",
      activeColor: "#059669",
      activeDotColor: "#10b981",
      activeDotGlow: "0 0 8px rgba(16, 185, 129, 0.6)",
      inactiveColor: "#475569",
      fabBg: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.35)",
      fabShadow: "0 6px 18px rgba(16, 185, 129, 0.35)",
      fabWrapperBg: "#ffffff",
      fabWrapperBorder: "1.5px solid #e2e8f0",
      fabWrapperShadow: "0 4px 14px rgba(0, 0, 0, 0.08)",
      fabWrapperRadius: "18px",
      accentColor: "#10b981"
    },
    dark: {
      navBackground: "#141b2b",
      navBorder: "1.5px solid rgba(51, 65, 85, 0.65)",
      navShadow: "0 6px 22px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.08)",
      navBackdropFilter: "none",
      navRadius: "22px",
      navPadding: "7px 16px",
      navGap: "16px",
      activeBg: "rgba(16, 185, 129, 0.2)",
      activeBorder: "1.5px solid rgba(16, 185, 129, 0.5)",
      activeShadow: "0 2px 10px rgba(16, 185, 129, 0.25)",
      activeColor: "#34d399",
      activeDotColor: "#34d399",
      activeDotGlow: "0 0 10px rgba(52, 211, 153, 0.8)",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.2)",
      fabShadow: "0 6px 20px rgba(16, 185, 129, 0.45)",
      fabWrapperBg: "#141b2b",
      fabWrapperBorder: "1.5px solid rgba(51, 65, 85, 0.65)",
      fabWrapperShadow: "0 6px 20px rgba(0, 0, 0, 0.5)",
      fabWrapperRadius: "18px",
      accentColor: "#34d399"
    }
  },

  // ── 8. SPATIAL UI ────────────────────────────────────────────────────────
  spatial_ui: {
    id: "spatial_ui",
    name: "Spatial UI",
    light: {
      navBackground: "rgba(255, 255, 255, 0.84)",
      navBorder: "1.5px solid rgba(168, 85, 247, 0.35)",
      navShadow: "0 16px 32px -8px rgba(0, 0, 0, 0.1), 0 28px 56px -12px rgba(168, 85, 247, 0.22), 0 0 20px rgba(168, 85, 247, 0.15)",
      navBackdropFilter: "blur(28px) saturate(200%)",
      navRadius: "30px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "rgba(168, 85, 247, 0.16)",
      activeBorder: "1px solid rgba(168, 85, 247, 0.4)",
      activeShadow: "0 4px 16px rgba(168, 85, 247, 0.28)",
      activeColor: "#9333ea",
      activeDotColor: "#a855f7",
      activeDotGlow: "0 0 12px #a855f7",
      inactiveColor: "#475569",
      fabBg: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.4)",
      fabShadow: "0 12px 28px rgba(168, 85, 247, 0.45), 0 0 20px rgba(99, 102, 241, 0.3)",
      fabWrapperBg: "rgba(255, 255, 255, 0.85)",
      fabWrapperBorder: "1.5px solid rgba(168, 85, 247, 0.35)",
      fabWrapperShadow: "0 16px 36px rgba(168, 85, 247, 0.25)",
      fabWrapperRadius: "50%",
      accentColor: "#a855f7"
    },
    dark: {
      navBackground: "rgba(20, 28, 46, 0.86)",
      navBorder: "1.5px solid rgba(168, 85, 247, 0.45)",
      navShadow: "0 16px 32px -8px rgba(0, 0, 0, 0.7), 0 28px 56px -12px rgba(168, 85, 247, 0.35), 0 0 24px rgba(168, 85, 247, 0.25)",
      navBackdropFilter: "blur(28px) saturate(200%)",
      navRadius: "30px",
      navPadding: "8px 20px",
      navGap: "24px",
      activeBg: "rgba(168, 85, 247, 0.25)",
      activeBorder: "1px solid rgba(192, 132, 252, 0.5)",
      activeShadow: "0 4px 20px rgba(168, 85, 247, 0.4)",
      activeColor: "#c084fc",
      activeDotColor: "#c084fc",
      activeDotGlow: "0 0 16px #c084fc",
      inactiveColor: "#94a3b8",
      fabBg: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
      fabBorder: "1.5px solid rgba(255, 255, 255, 0.25)",
      fabShadow: "0 12px 30px rgba(168, 85, 247, 0.55), 0 0 24px rgba(99, 102, 241, 0.4)",
      fabWrapperBg: "rgba(20, 28, 46, 0.88)",
      fabWrapperBorder: "1.5px solid rgba(168, 85, 247, 0.45)",
      fabWrapperShadow: "0 16px 36px rgba(0, 0, 0, 0.7)",
      fabWrapperRadius: "50%",
      accentColor: "#c084fc"
    }
  }
};

/**
 * Helper to retrieve navigation theme tokens for an active style and theme mode.
 * Falls back gracefully to minimalism if style is unrecognized.
 */
export function getNavThemeTokens(styleId, themeMode = "light", hasCustomWallpaper = false) {
  const normalizedStyle = NAVIGATION_THEMES[styleId] ? styleId : "minimalism";
  const themeGroup = NAVIGATION_THEMES[normalizedStyle];
  const isDark = themeMode === "dark";
  const baseTokens = isDark ? themeGroup.dark : themeGroup.light;

  // If user has an active custom wallpaper, increase translucency and blur for non-glass themes
  if (hasCustomWallpaper && !["glassmorphism", "liquid_glass", "spatial_ui"].includes(normalizedStyle)) {
    return {
      ...baseTokens,
      navBackground: isDark ? "rgba(19, 25, 38, 0.88)" : "rgba(255, 255, 255, 0.88)",
      navBackdropFilter: "blur(18px) saturate(180%)",
      fabWrapperBg: isDark ? "rgba(19, 25, 38, 0.9)" : "rgba(255, 255, 255, 0.9)"
    };
  }

  return baseTokens;
}
