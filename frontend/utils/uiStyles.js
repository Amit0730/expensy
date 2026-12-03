// frontend/utils/uiStyles.js
"use client";

export const DEFAULT_UI_STYLE = "minimalism";

export const UI_STYLES = [
  {
    id: "minimalism",
    name: "Minimalism",
    tagline: "Clean & Restrained",
    description: "Ultra-clean aesthetics, generous whitespace, crisp micro-borders, and high readability.",
    badge: "Default",
    accentGradient: "linear-gradient(135deg, #64748b, #475569)",
    iconBg: "rgba(100, 116, 139, 0.12)",
    iconColor: "#64748b"
  },
  {
    id: "neomorphism",
    name: "Neomorphism",
    tagline: "Soft Extruded Surfaces",
    description: "Subtle directional light and dark shadows creating tactile extruded cards and inset buttons.",
    badge: "Tactile 3D",
    accentGradient: "linear-gradient(135deg, #6366f1, #4f46e5)",
    iconBg: "rgba(99, 102, 241, 0.12)",
    iconColor: "#6366f1"
  },
  {
    id: "glassmorphism",
    name: "Glassmorphism",
    tagline: "Frosted Glass & Depth",
    description: "Translucent frosted glass surfaces with high-performance backdrop blur and layered highlights.",
    badge: "Translucent",
    accentGradient: "linear-gradient(135deg, #06b6d4, #3b82f6)",
    iconBg: "rgba(6, 182, 212, 0.12)",
    iconColor: "#06b6d4"
  },
  {
    id: "claymorphism",
    name: "Claymorphism",
    tagline: "Chunky 3D Inflated Surfaces",
    description: "Rounded chunky cards, soft dimensional colorful shadows, and playful inflated controls.",
    badge: "Chunky 3D",
    accentGradient: "linear-gradient(135deg, #f59e0b, #d97706)",
    iconBg: "rgba(245, 158, 11, 0.12)",
    iconColor: "#f59e0b"
  },
  {
    id: "maximalism",
    name: "Maximalism",
    tagline: "Bold Shapes & High Contrast",
    description: "Deliberately expressive layout with strong geometric borders, bold shadows, and high-impact accents.",
    badge: "Expressive",
    accentGradient: "linear-gradient(135deg, #ec4899, #8b5cf6)",
    iconBg: "rgba(236, 72, 153, 0.12)",
    iconColor: "#ec4899"
  },
  {
    id: "liquid_glass",
    name: "Liquid Glass",
    tagline: "Fluid Glassy Sheen",
    description: "Fluid rounded glass containers with dynamic specular highlights and glossy sheen.",
    badge: "Fluid Glass",
    accentGradient: "linear-gradient(135deg, #8b5cf6, #3b82f6)",
    iconBg: "rgba(139, 92, 246, 0.12)",
    iconColor: "#8b5cf6"
  },
  {
    id: "bento_grid",
    name: "Bento Grid",
    tagline: "Modular Dashboard Modules",
    description: "Structured compartmentalized modules, intentional card framing, and organized dashboard layout.",
    badge: "Modular",
    accentGradient: "linear-gradient(135deg, #10b981, #059669)",
    iconBg: "rgba(16, 185, 129, 0.12)",
    iconColor: "#10b981"
  },
  {
    id: "spatial_ui",
    name: "Spatial UI",
    tagline: "Multi-Tiered Spatial Depth",
    description: "Floating elevated surfaces with ambient spatial shadows and deep visual z-depth separation.",
    badge: "Spatial 3D",
    accentGradient: "linear-gradient(135deg, #a855f7, #6366f1)",
    iconBg: "rgba(168, 85, 247, 0.12)",
    iconColor: "#a855f7"
  }
];

export function isValidUIStyle(styleId) {
  return UI_STYLES.some(s => s.id === styleId);
}

export function getUIStyleConfig(styleId) {
  return UI_STYLES.find(s => s.id === styleId) || UI_STYLES[0];
}

export function applyUIStyleToDOM(styleId) {
  if (typeof window === "undefined") return;
  const validId = isValidUIStyle(styleId) ? styleId : DEFAULT_UI_STYLE;
  document.documentElement.setAttribute("data-ui-style", validId);
  try {
    localStorage.setItem("expensy_ui_style", validId);
  } catch (_) {}
}
