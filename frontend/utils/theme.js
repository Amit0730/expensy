// frontend/utils/theme.js
"use client";

export const DEFAULT_THEME_SETTINGS = {
  headingColor: null,      // Inherits var(--text-main)
  subtitleColor: null,     // Inherits var(--text-muted)
  customWallpaper: null,   // Base64 or image URL
  wallpaperBlur: false,    // false = Normal, true = Blurred
  threeDWaterEnabled: false // Independent 3D liquid effect
};

/**
 * Calculates relative luminance of a color string or hex (WCAG 2.1 algorithm)
 */
export function getLuminance(hex) {
  if (!hex || typeof hex !== "string") return 0.5;
  let cleanHex = hex.replace("#", "").trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split("").map(c => c + c).join("");
  }
  if (cleanHex.length !== 6) return 0.5;

  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  if (isNaN(r) || isNaN(g) || isNaN(b)) return 0.5;

  const a = [r, g, b].map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

/**
 * Calculates WCAG contrast ratio between two colors (range: 1.0 to 21.0)
 */
export function getContrastRatio(fgHex, bgHex) {
  const l1 = getLuminance(fgHex);
  const l2 = getLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Applies typography accent variables directly to document root with strict WCAG contrast guards.
 * Prevents light text on light backgrounds or dark text on dark backgrounds.
 */
export function applyTextTheme(headingColor, subtitleColor, element = null) {
  if (typeof window === "undefined") return;
  const root = element || document.documentElement;
  if (!root) return;

  const currentTheme = root.getAttribute("data-theme") || "light";
  const isDark = currentTheme === "dark";
  const bgLuminance = isDark ? 0.08 : 0.95;

  if (headingColor) {
    const fgLum = getLuminance(headingColor);
    const contrast = (Math.max(fgLum, bgLuminance) + 0.05) / (Math.min(fgLum, bgLuminance) + 0.05);

    // If contrast is insufficient (< 3.0:1) because a light color was applied to light mode, or dark color to dark mode:
    if (contrast < 3.0) {
      // In light mode, if color is too light, remove property so high-contrast semantic token takes over
      if (!isDark && fgLum > 0.55) {
        root.style.removeProperty("--heading-color");
      } else if (isDark && fgLum < 0.25) {
        root.style.removeProperty("--heading-color");
      } else {
        root.style.setProperty("--heading-color", headingColor);
      }
    } else {
      root.style.setProperty("--heading-color", headingColor);
    }
  } else {
    root.style.removeProperty("--heading-color");
  }

  if (subtitleColor) {
    const fgLum = getLuminance(subtitleColor);
    const contrast = (Math.max(fgLum, bgLuminance) + 0.05) / (Math.min(fgLum, bgLuminance) + 0.05);

    if (contrast < 2.5) {
      if (!isDark && fgLum > 0.55) {
        root.style.removeProperty("--subtitle-color");
        root.style.removeProperty("--user-data-color");
      } else if (isDark && fgLum < 0.25) {
        root.style.removeProperty("--subtitle-color");
        root.style.removeProperty("--user-data-color");
      } else {
        root.style.setProperty("--subtitle-color", subtitleColor);
        root.style.setProperty("--user-data-color", subtitleColor);
      }
    } else {
      root.style.setProperty("--subtitle-color", subtitleColor);
      root.style.setProperty("--user-data-color", subtitleColor);
    }
  } else {
    root.style.removeProperty("--subtitle-color");
    root.style.removeProperty("--user-data-color");
  }
}

/**
 * Applies custom wallpaper and blur classes to document root
 */
export function applyWallpaperVars(wallpaperUrl, isBlurred = false, element = null) {
  if (typeof window === "undefined") return;
  const root = element || document.documentElement;
  if (!root) return;

  if (wallpaperUrl) {
    root.style.setProperty("--custom-bg-image", `url(${wallpaperUrl})`);
    root.setAttribute("data-has-bg-image", "true");
    if (isBlurred) {
      root.setAttribute("data-bg-image-blur", "true");
    } else {
      root.removeAttribute("data-bg-image-blur");
    }
  } else {
    root.style.removeProperty("--custom-bg-image");
    root.removeAttribute("data-has-bg-image");
    root.removeAttribute("data-bg-image-blur");
  }
}

/**
 * Clears all custom theme variables from document root
 */
export function clearCustomThemeVars(element = null) {
  if (typeof window === "undefined") return;
  const root = element || document.documentElement;
  if (!root) return;

  root.style.removeProperty("--heading-color");
  root.style.removeProperty("--subtitle-color");
  root.style.removeProperty("--user-data-color");
  root.style.removeProperty("--custom-bg-image");
  root.removeAttribute("data-has-bg-image");
  root.removeAttribute("data-bg-image-blur");
}

/**
 * Backward compatibility helper for primary blue accent
 */
export function applyThemeVars(color, element = null) {
  if (!color || typeof window === "undefined") return;
  const root = element || document.documentElement;
  if (!root) return;
  root.style.setProperty("--primary-blue", color);
  root.style.setProperty("--primary-blue-hover", color + "dd");
  root.style.setProperty("--primary-blue-light", color + "20");
}
