"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Star, Heart, Send, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usePathname } from "next/navigation";
import {
  FEEDBACK_CATEGORIES,
  checkFeedbackEligibility,
  recordFeedbackPromptShown,
  recordFeedbackSkip,
  recordFeedbackRemindLater,
  submitUserFeedback
} from "../utils/feedback";
import { hapticLight, hapticMedium, hapticSuccess } from "../utils/haptics";

export default function UserFeedbackModal() {
  const { user } = useAuth();
  const pathname = usePathname();

  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState("PROMPT"); // "PROMPT" | "FORM" | "SUCCESS"
  const [isDevTest, setIsDevTest] = useState(false);

  // Form states
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState("feature");
  const [feedbackText, setFeedbackText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const sessionStartMs = useRef(Date.now());

  // ── 1. Listen for developer test trigger ────────────────────────────────────
  useEffect(() => {
    const handleDevTest = () => {
      setIsDevTest(true);
      setPhase("PROMPT");
      setIsOpen(true);
      hapticMedium();
    };

    window.addEventListener("expensy_open_feedback_prompt", handleDevTest);
    return () => {
      window.removeEventListener("expensy_open_feedback_prompt", handleDevTest);
    };
  }, []);

  // ── 2. Automatic weekly eligibility check in background ────────────────────
  useEffect(() => {
    if (!user || user.isGuest) return;

    // Check after an initial delay, then periodic check every 30 seconds
    const interval = setInterval(() => {
      if (isOpen) return;

      const isEligible = checkFeedbackEligibility({
        user,
        currentRoute: pathname || "/dashboard",
        sessionStartMs: sessionStartMs.current,
        isDevTest: false
      });

      if (isEligible) {
        recordFeedbackPromptShown(user);
        setIsDevTest(false);
        setPhase("PROMPT");
        setIsOpen(true);
        hapticLight();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [user, pathname, isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(() => {
      setPhase("PROMPT");
      setErrorMsg("");
    }, 300);
  };

  const handleSkip = () => {
    hapticLight();
    if (!isDevTest && user) {
      recordFeedbackSkip(user);
    }
    handleClose();
  };

  const handleRemindLater = () => {
    hapticLight();
    if (!isDevTest && user) {
      recordFeedbackRemindLater(user);
    }
    handleClose();
  };

  const handleOpenForm = () => {
    hapticMedium();
    setPhase("FORM");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackText.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg("");

    try {
      await submitUserFeedback({
        user,
        text: feedbackText,
        category,
        rating,
        isTest: isDevTest
      });

      hapticSuccess();
      setPhase("SUCCESS");
      setFeedbackText("");

      setTimeout(() => {
        handleClose();
      }, 2200);
    } catch (err) {
      console.error("Feedback submission error:", err);
      setErrorMsg("Couldn't send feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          onClick={handleClose}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            style={{
              background: "var(--card-bg-solid, #ffffff)",
              border: "1px solid var(--border-color, rgba(255, 255, 255, 0.1))",
              borderRadius: "28px",
              width: "100%",
              maxWidth: phase === "FORM" ? "520px" : "420px",
              padding: "24px",
              color: "var(--text-main, #0f172a)",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.3)",
              boxSizing: "border-box",
              position: "relative",
              overflow: "hidden"
            }}
          >
            {/* Top Close Button */}
            <button
              onClick={handleClose}
              aria-label="Close"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "rgba(148, 163, 184, 0.15)",
                border: "none",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted, #94a3b8)",
                cursor: "pointer"
              }}
            >
              <X size={16} />
            </button>

            {/* ── PHASE 1: INITIAL PROMPT ─────────────────────────────────── */}
            {phase === "PROMPT" && (
              <div style={{ textAlign: "center", padding: "12px 6px" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "20px",
                    background: "linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(99, 102, 241, 0.3))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px"
                  }}
                >
                  <Heart size={28} color="#8b5cf6" fill="#8b5cf6" />
                </div>

                <h3
                  style={{
                    fontSize: "19px",
                    fontWeight: "800",
                    margin: "0 0 6px",
                    letterSpacing: "-0.02em"
                  }}
                >
                  Help us make Expensy better 💜
                </h3>
                <p
                  style={{
                    fontSize: "13.5px",
                    color: "var(--text-muted, #64748b)",
                    margin: "0 0 24px",
                    lineHeight: "1.5"
                  }}
                >
                  What could we improve for you? Your thoughts go directly to our developer team to shape upcoming updates.
                </p>

                {isDevTest && (
                  <div
                    style={{
                      background: "rgba(139, 92, 246, 0.12)",
                      border: "1px dashed #8b5cf6",
                      borderRadius: "12px",
                      padding: "6px 12px",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#8b5cf6",
                      marginBottom: "18px"
                    }}
                  >
                    🧪 DEVELOPER TEST MODE (Timestamps not touched)
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <button
                    onClick={handleOpenForm}
                    style={{
                      width: "100%",
                      padding: "13px 20px",
                      borderRadius: "16px",
                      border: "none",
                      background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: "700",
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(99, 102, 241, 0.35)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px"
                    }}
                  >
                    Write Feedback
                  </button>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      onClick={handleRemindLater}
                      style={{
                        flex: 1,
                        padding: "10px 14px",
                        borderRadius: "14px",
                        border: "1px solid var(--border-color, rgba(0, 0, 0, 0.1))",
                        background: "var(--bg-secondary, rgba(255, 255, 255, 0.05))",
                        color: "var(--text-main)",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      Remind Me Later
                    </button>

                    <button
                      onClick={handleSkip}
                      style={{
                        flex: 1,
                        padding: "10px 14px",
                        borderRadius: "14px",
                        border: "none",
                        background: "transparent",
                        color: "var(--text-muted, #94a3b8)",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      Skip
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── PHASE 2: FEEDBACK FORM ──────────────────────────────────── */}
            {phase === "FORM" && (
              <div>
                <div style={{ marginBottom: "16px", paddingRight: "30px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: "800", margin: "0 0 4px" }}>
                    Share Your Feedback
                  </h3>
                  <p style={{ fontSize: "12.5px", color: "var(--text-muted, #64748b)", margin: 0 }}>
                    We read every submission directly. Help us build the finest financial experience.
                  </p>
                </div>

                {/* Rating Selector */}
                <div style={{ marginBottom: "16px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                    Overall Experience
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          hapticLight();
                          setRating(star);
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          padding: "4px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transition: "transform 0.15s ease"
                        }}
                      >
                        <Star
                          size={24}
                          color={star <= rating ? "#f59e0b" : "var(--text-muted, #cbd5e1)"}
                          fill={star <= rating ? "#f59e0b" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category Chips */}
                <div style={{ marginBottom: "16px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "8px" }}>
                    Category
                  </label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {FEEDBACK_CATEGORIES.map((cat) => {
                      const isSelected = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            hapticLight();
                            setCategory(cat.id);
                          }}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "12px",
                            border: isSelected
                              ? `1.5px solid ${cat.color}`
                              : "1px solid var(--border-color, rgba(0, 0, 0, 0.1))",
                            background: isSelected
                              ? `${cat.color}1a`
                              : "var(--bg-secondary, rgba(255, 255, 255, 0.04))",
                            color: isSelected ? cat.color : "var(--text-main)",
                            fontSize: "12px",
                            fontWeight: isSelected ? "700" : "500",
                            cursor: "pointer",
                            transition: "all 0.15s ease"
                          }}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Text Area */}
                <form onSubmit={handleSubmit}>
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                      Your Message
                    </label>
                    <textarea
                      rows={4}
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Tell us what's working well, what's missing, or what could be improved..."
                      required
                      style={{
                        width: "100%",
                        padding: "12px 14px",
                        borderRadius: "16px",
                        border: "1.5px solid var(--border-color, rgba(0, 0, 0, 0.1))",
                        background: "var(--bg-secondary, #f8fafc)",
                        color: "var(--text-main)",
                        fontSize: "13.5px",
                        fontFamily: "inherit",
                        lineHeight: "1.5",
                        outline: "none",
                        boxSizing: "border-box",
                        resize: "none"
                      }}
                    />
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 14px",
                        borderRadius: "12px",
                        background: "rgba(239, 68, 68, 0.12)",
                        color: "#ef4444",
                        fontSize: "12.5px",
                        fontWeight: "600",
                        marginBottom: "14px"
                      }}
                    >
                      <AlertCircle size={16} />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => setPhase("PROMPT")}
                      disabled={submitting}
                      style={{
                        padding: "10px 16px",
                        borderRadius: "14px",
                        border: "1px solid var(--border-color, rgba(0, 0, 0, 0.1))",
                        background: "transparent",
                        color: "var(--text-muted)",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      Back
                    </button>

                    <button
                      type="submit"
                      disabled={!feedbackText.trim() || submitting}
                      style={{
                        padding: "10px 20px",
                        borderRadius: "14px",
                        border: "none",
                        background: feedbackText.trim() && !submitting
                          ? "linear-gradient(135deg, #8b5cf6, #6366f1)"
                          : "var(--border-color, #cbd5e1)",
                        color: "#ffffff",
                        fontSize: "13.5px",
                        fontWeight: "700",
                        cursor: feedbackText.trim() && !submitting ? "pointer" : "not-allowed",
                        boxShadow: feedbackText.trim() && !submitting
                          ? "0 4px 14px rgba(99, 102, 241, 0.3)"
                          : "none",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        transition: "all 0.2s ease"
                      }}
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          <span>Send Feedback</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── PHASE 3: SUCCESS STATE ──────────────────────────────────── */}
            {phase === "SUCCESS" && (
              <div style={{ textAlign: "center", padding: "24px 8px" }}>
                <div
                  style={{
                    width: "60px",
                    height: "60px",
                    borderRadius: "50%",
                    background: "rgba(16, 185, 129, 0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                    color: "#10b981"
                  }}
                >
                  <CheckCircle size={32} />
                </div>
                <h3 style={{ fontSize: "19px", fontWeight: "800", margin: "0 0 6px" }}>
                  Thank you! 💜
                </h3>
                <p style={{ fontSize: "13.5px", color: "var(--text-muted)", margin: 0 }}>
                  Your feedback helps us improve Expensy.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
