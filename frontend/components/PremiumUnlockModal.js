"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Sparkles, Check, ArrowRight, Shield } from "lucide-react";
import { hapticSuccess } from "../utils/haptics";
import { SPRING } from "../utils/motion";

export default function PremiumUnlockModal({
  isOpen = false,
  onClose,
  planName = "Full Premium",
  isDeveloperGrant = false
}) {
  useEffect(() => {
    if (isOpen) {
      hapticSuccess();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const features = [
    "Unlimited AI Bill & Receipt Scans",
    "Voice AI Expense Entry",
    "AI Financial Coach & 5 AM Morning Plan",
    "Ad-Free Lifetime Experience",
    "Real-Time Multi-Device Cloud Sync"
  ];

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0, 0, 0, 0.75)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          zIndex: 99999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={SPRING.SNAPPY}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: "420px",
            background: "var(--card-bg-solid, #0f172a)",
            borderRadius: "28px",
            border: "1.5px solid rgba(139, 92, 246, 0.4)",
            padding: "28px 24px",
            boxShadow: "0 25px 60px rgba(0,0,0,0.5), 0 0 40px rgba(139, 92, 246, 0.25)",
            textAlign: "center",
            position: "relative",
            overflow: "hidden"
          }}
        >
          {/* Shimmering Aura Background */}
          <div
            style={{
              position: "absolute",
              top: "-50%",
              left: "-50%",
              width: "200%",
              height: "200%",
              background: "radial-gradient(circle at center, rgba(139, 92, 246, 0.15) 0%, transparent 60%)",
              pointerEvents: "none"
            }}
          />

          {/* Animated Crown Badge */}
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.15, ...SPRING.SNAPPY }}
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "22px",
              background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
              boxShadow: "0 10px 30px rgba(139, 92, 246, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 18px",
              color: "#ffffff"
            }}
          >
            <Crown size={36} strokeWidth={2.2} />
          </motion.div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: "800",
              textTransform: "uppercase",
              letterSpacing: "1px",
              color: "#a78bfa",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px"
            }}
          >
            <Sparkles size={13} /> {isDeveloperGrant ? "DEVELOPER ACCESS UNLOCKED" : "MEMBERSHIP ACTIVATED"}
          </span>

          <h2
            style={{
              fontSize: "22px",
              fontWeight: "800",
              color: "var(--text-main, #ffffff)",
              margin: "6px 0 10px",
              letterSpacing: "-0.02em"
            }}
          >
            Welcome to {planName}
          </h2>

          <p
            style={{
              fontSize: "13px",
              color: "var(--text-muted, #94a3b8)",
              margin: "0 0 20px",
              lineHeight: "1.45"
            }}
          >
            Your account is now upgraded. All intelligence and automation features are ready.
          </p>

          {/* Staggered Features List */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              textAlign: "left",
              marginBottom: "24px"
            }}
          >
            {features.map((feat, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + idx * 0.08, ...SPRING.SNAPPY }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "12.5px",
                  fontWeight: "600",
                  color: "var(--text-main, #f8fafc)",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  background: "var(--bg-secondary, rgba(255,255,255,0.04))"
                }}
              >
                <div
                  style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    background: "rgba(16, 185, 129, 0.2)",
                    color: "#34d399",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0
                  }}
                >
                  <Check size={12} strokeWidth={3} />
                </div>
                <span>{feat}</span>
              </motion.div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
              color: "#ffffff",
              fontWeight: "800",
              fontSize: "14px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 6px 20px rgba(139, 92, 246, 0.4)"
            }}
          >
            Explore Expensy Premium <ArrowRight size={16} />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
