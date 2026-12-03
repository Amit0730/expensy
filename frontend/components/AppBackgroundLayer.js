// frontend/components/AppBackgroundLayer.js
"use client";

import { memo, useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";

function AppBackgroundLayer() {
  const { customWallpaper, wallpaperBlur, themeMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && themeMode === "dark";

  return (
    <div
      className="expensy-global-bg-container"
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* ── 1. Default Ambient Base Background ─────────────────────────── */}
      <div
        className="expensy-base-theme-bg"
        style={{
          position: "absolute",
          inset: 0,
          background: isDark ? "#0b0f19" : "#f4f6fb",
          zIndex: 0,
        }}
      />

      {/* ── 2. Custom User Gallery Wallpaper Layer ─────────────────────── */}
      {mounted && customWallpaper && (
        <>
          <div
            className="expensy-custom-wallpaper"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: "100%",
              height: "100%",
              backgroundImage: `url(${customWallpaper})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              filter: wallpaperBlur ? "blur(20px)" : "none",
              transform: wallpaperBlur ? "scale(1.08) translateZ(0)" : "scale(1) translateZ(0)",
              willChange: "transform, filter",
              transition: "filter 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
              zIndex: 1,
            }}
          />

          {/* Readability Glass Overlay (Ensures UI contrast over vibrant user photos) */}
          <div
            className="expensy-wallpaper-readability-overlay"
            style={{
              position: "absolute",
              inset: 0,
              background: isDark
                ? "linear-gradient(180deg, rgba(11, 15, 25, 0.52) 0%, rgba(11, 15, 25, 0.70) 100%)"
                : "linear-gradient(180deg, rgba(248, 250, 252, 0.35) 0%, rgba(241, 245, 249, 0.52) 100%)",
              zIndex: 2,
              transition: "background 0.3s ease",
            }}
          />
        </>
      )}
    </div>
  );
}

export default memo(AppBackgroundLayer);
