"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { shouldShowAds } from "../utils/entitlements";

/**
 * Official Google AdMob 320x50 Test Ad Banner
 * Anchored at the bottom of the screen.
 */
export default function AdBanner() {
  const { user, loading } = useAuth();
  const [hideUntil, setHideUntil] = useState(null);

  const showAds = !loading && shouldShowAds(user);
  const isTemporarilyHidden = Boolean(hideUntil && Date.now() < hideUntil);
  const isBannerVisible = showAds && !isTemporarilyHidden;

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("expensy-ad-banner-visibility", { detail: { visible: isBannerVisible } }));
    return () => {
      window.dispatchEvent(new CustomEvent("expensy-ad-banner-visibility", { detail: { visible: false } }));
    };
  }, [isBannerVisible]);

  if (!isBannerVisible) {
    return null;
  }

  const handleHideAd15m = (e) => {
    e.stopPropagation();
    // Hide ad for 15 minutes
    const expiry = Date.now() + 15 * 60 * 1000;
    setHideUntil(expiry);
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "0",
        left: "0",
        right: "0",
        zIndex: 900, // Positioned behind the floating bottom navigation bar (zIndex 10005)
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        paddingBottom: "env(safe-area-inset-bottom, 0px)"
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          position: "relative",
          pointerEvents: "auto",
          display: "flex",
          flexDirection: "column",
          alignItems: "center"
        }}
      >
        {/* Floating "Hide Ad (15m)" Pill Button (Top Right above banner) */}
        <button
          onClick={handleHideAd15m}
          style={{
            position: "absolute",
            top: "-26px",
            right: "10px",
            background: "#1f2937",
            color: "#ef4444",
            border: "1px solid rgba(239,68,68,0.3)",
            fontSize: "11px",
            fontWeight: "700",
            padding: "4px 12px",
            borderRadius: "20px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            zIndex: 10006
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: "900" }}>✕</span> Hide Ad (15m)
        </button>

        {/* 320x50 Official Google AdMob Test Ad Banner Container */}
        <div
          style={{
            width: "100%",
            height: "56px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            boxShadow: "0 -2px 12px rgba(0, 0, 0, 0.08)",
            borderRadius: "4px 4px 0 0",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 16px",
            boxSizing: "border-box"
          }}
        >
          {/* Top Center Floating "Test Ad" Badge Sticking Out */}
          <div
            style={{
              position: "absolute",
              top: "-10px",
              left: "50%",
              transform: "translateX(-50%)",
              background: "#3c4043",
              color: "#ffffff",
              fontSize: "9.5px",
              fontWeight: "700",
              padding: "1px 8px",
              borderRadius: "2px",
              letterSpacing: "0.4px",
              boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
              whiteSpace: "nowrap"
            }}
          >
            Test Ad
          </div>

          {/* Left: Blue "Nice job!" */}
          <span
            style={{
              color: "#1a73e8",
              fontSize: "13.5px",
              fontWeight: "700",
              whiteSpace: "nowrap"
            }}
          >
            Nice job!
          </span>

          {/* Center: "This is a 320x50 test ad." */}
          <span
            style={{
              color: "#202124",
              fontSize: "11.5px",
              fontWeight: "500",
              whiteSpace: "nowrap",
              textAlign: "center"
            }}
          >
            This is a 320x50 test ad.
          </span>

          {/* Right: Official Google AdMob Multi-Colored Arch Logo Icon */}
          <div style={{ width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="#4285f4"/>
              <path d="M12 6c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" fill="#ea4335"/>
              <circle cx="12" cy="12" r="3" fill="#fbbc05"/>
              <circle cx="15.5" cy="8.5" r="1.5" fill="#34a853"/>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
