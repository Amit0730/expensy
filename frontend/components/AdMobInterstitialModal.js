"use client";

import { useEffect, useState, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { AdMobService } from "../utils/admob";
import { useAuth } from "../context/AuthContext";
import { shouldShowAds } from "../utils/entitlements";
import { hapticMedium, hapticSuccess, hapticLight } from "../utils/haptics";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, ShieldCheck, X } from "lucide-react";

/**
 * AdMob Interstitial Integration
 * Triggers real Google AdMob full-screen skippable interstitial ad on Theme Toggle & key user triggers.
 */
export default function AdMobInterstitialModal() {
  const { user, loading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);
  const timerRef = useRef(null);

  const showAds = !loading && shouldShowAds(user);

  const startAdTimer = () => {
    setCountdown(5);
    setCanSkip(false);
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCloseAd = () => {
    hapticLight();
    if (timerRef.current) clearInterval(timerRef.current);
    setIsOpen(false);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.showAdMobInterstitial = (force = false) => {
        if (!showAds) {
          console.log("[AdMob Interstitial] Suppressed for Ad-Free / Premium / Developer Account.");
          setIsOpen(false);
          return;
        }

        if (Capacitor.isNativePlatform()) {
          // Trigger real Google AdMob native interstitial full-screen ad on Android/iOS
          AdMobService.showInterstitial().catch((err) => {
            console.warn("[AdMob Interstitial] Native show error:", err);
          });
        }

        // Open skippable interstitial ad modal overlay
        hapticMedium();
        setIsOpen(true);
        startAdTimer();
      };
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [showAds, user]);

  if (!showAds) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(10, 15, 30, 0.95)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px",
            boxSizing: "border-box",
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            color: "#ffffff"
          }}
        >
          {/* Header Bar: Google AdMob Branding & Countdown/Skip Button */}
          <div
            style={{
              width: "100%",
              maxWidth: "500px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 0"
            }}
          >
            {/* Google AdMob Sponsored Badge */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{ width: "24px", height: "24px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="#4285f4"/>
                  <path d="M12 6c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" fill="#ea4335"/>
                  <circle cx="12" cy="12" r="3" fill="#fbbc05"/>
                  <circle cx="15.5" cy="8.5" r="1.5" fill="#34a853"/>
                </svg>
              </div>
              <div>
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#e2e8f0", letterSpacing: "0.3px" }}>
                  Google AdMob • Sponsored
                </span>
              </div>
            </div>

            {/* Skip Ad Button or Countdown Timer */}
            {canSkip ? (
              <button
                onClick={handleCloseAd}
                style={{
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  color: "#ffffff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "20px",
                  fontSize: "13px",
                  fontWeight: "800",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 4px 15px rgba(99, 102, 241, 0.4)"
                }}
              >
                Skip Ad <X size={15} />
              </button>
            ) : (
              <div
                onClick={handleCloseAd}
                style={{
                  background: "rgba(255, 255, 255, 0.12)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  padding: "6px 14px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: "700",
                  color: "#cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer"
                }}
              >
                <span>Skip in {countdown}s</span>
                <X size={14} style={{ opacity: 0.6 }} />
              </div>
            )}
          </div>

          {/* Main Content: Official Interstitial Ad Showcase Card */}
          <div
            style={{
              width: "100%",
              maxWidth: "400px",
              background: "linear-gradient(145deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95))",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: "24px",
              padding: "24px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: "16px",
              position: "relative",
              overflow: "hidden"
            }}
          >
            {/* Top Right "Test Ad" Tag */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                right: "16px",
                background: "rgba(234, 179, 8, 0.2)",
                border: "1px solid rgba(234, 179, 8, 0.4)",
                color: "#facc15",
                fontSize: "10px",
                fontWeight: "800",
                padding: "2px 8px",
                borderRadius: "6px",
                letterSpacing: "0.5px"
              }}
            >
              TEST AD
            </div>

            {/* Ad Banner Image Header */}
            <div
              style={{
                width: "100%",
                height: "140px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
                boxSizing: "border-box",
                boxShadow: "0 8px 20px rgba(0, 0, 0, 0.2)"
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "14px",
                  background: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                  marginBottom: "8px"
                }}
              >
                <ShieldCheck size={30} color="#3b82f6" />
              </div>
              <h3 style={{ fontSize: "16px", fontWeight: "800", color: "#ffffff", margin: 0 }}>
                Google Cloud & AI Platform
              </h3>
            </div>

            {/* Title & Rating */}
            <div>
              <h4 style={{ fontSize: "18px", fontWeight: "800", margin: "0 0 4px", color: "#f8fafc" }}>
                Accelerate Smart Finance Analytics
              </h4>
              <p style={{ fontSize: "12px", color: "#facc15", margin: 0, fontWeight: "700" }}>
                ⭐⭐⭐⭐⭐ 4.9/5 • 250,000+ Downloads
              </p>
            </div>

            {/* Description */}
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: 0, lineHeight: "1.5" }}>
              Experience high-speed financial tracking with AI bill scanning, automatic budget alerts, and offline storage.
            </p>

            {/* CTA Install Button */}
            <button
              onClick={() => {
                hapticSuccess();
                window.open("https://play.google.com", "_blank");
                handleCloseAd();
              }}
              style={{
                width: "100%",
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: "16px",
                padding: "14px",
                fontSize: "15px",
                fontWeight: "800",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 8px 20px rgba(16, 185, 129, 0.35)",
                transition: "transform 0.2s"
              }}
            >
              <span>Install Now</span>
              <ExternalLink size={16} />
            </button>
          </div>

          {/* Footer Bar: Official Unit Reference */}
          <div
            style={{
              paddingBottom: "10px",
              textAlign: "center"
            }}
          >
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>
              Google AdMob Interstitial • Unit: <code style={{ color: "#94a3b8" }}>ca-app-pub-3940256099942544/1033173712</code>
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
