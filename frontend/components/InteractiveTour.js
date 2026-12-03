"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronRight, ChevronLeft, Check, X, Sparkles, CheckCircle2, 
  HelpCircle, ArrowRight
} from "lucide-react";
import { TOUR_STEPS, markTourCompleted } from "../utils/tour";
import { hapticLight, hapticMedium, hapticSuccess } from "../utils/haptics";
import { useAuth } from "../context/AuthContext";

export default function InteractiveTour() {
  const { user } = useAuth();
  const [isActive, setIsActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0, placement: "bottom" });
  const [isCompleted, setIsCompleted] = useState(false);
  const [mounted, setMounted] = useState(false);

  const retryTimerRef = useRef(null);

  // ── 1. Listen for global tour triggers & URL params ──────────────────────
  useEffect(() => {
    setMounted(true);

    const checkAndStartTour = (initialStep = 0) => {
      setIsCompleted(false);
      setStepIndex(Number(initialStep) || 0);
      setIsActive(true);
    };

    // Listen for custom trigger event
    const handleStartEvent = (e) => {
      const step = e.detail?.stepIndex ?? 0;
      checkAndStartTour(step);
    };
    window.addEventListener("expensy-start-tour", handleStartEvent);

    // Global launcher accessible via window
    window.startExpensyTour = (step = 0) => {
      checkAndStartTour(step);
    };

    // Auto-check on mount
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hasUrlFlag = urlParams.get("startTutorial") === "true" || urlParams.get("tutorial") === "true";
      const hasSessionFlag = sessionStorage.getItem("forceRunTour") === "true";
      const initialStep = urlParams.get("step") || sessionStorage.getItem("tourInitialStep") || 0;

      if (hasUrlFlag || hasSessionFlag) {
        sessionStorage.removeItem("forceRunTour");
        sessionStorage.removeItem("tourInitialStep");
        if (hasUrlFlag) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        setTimeout(() => {
          checkAndStartTour(initialStep);
        }, 350);
      }
    } catch (_) {}

    return () => {
      window.removeEventListener("expensy-start-tour", handleStartEvent);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  // ── 2. Resolve Target Element & Compute Geometry ─────────────────────────
  const updateTargetGeometry = useCallback((targetEl) => {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom,
      right: rect.right
    });

    // Compute optimal tooltip placement
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const tooltipWidth = Math.min(380, viewportWidth - 32);
    const estimatedTooltipHeight = 240;

    // Center horizontally relative to target
    let left = rect.left + (rect.width / 2) - (tooltipWidth / 2);
    left = Math.max(16, Math.min(viewportWidth - tooltipWidth - 16, left));

    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    let top = 0;
    let placement = "bottom";

    if (spaceBelow >= estimatedTooltipHeight + 20) {
      top = rect.bottom + 14;
      placement = "bottom";
    } else if (spaceAbove >= estimatedTooltipHeight + 20) {
      top = Math.max(16, rect.top - estimatedTooltipHeight - 14);
      placement = "top";
    } else {
      // Centered fallback on small mobile screens
      top = Math.max(20, Math.min(viewportHeight - estimatedTooltipHeight - 80, (viewportHeight - estimatedTooltipHeight) / 2));
      placement = "center";
    }

    setTooltipPos({ top, left, placement });
  }, []);

  // ── 3. Step Navigation & Auto-Scroll Lifecycle ───────────────────────────
  const locateAndHighlightStep = useCallback((index, retries = 0) => {
    if (index < 0 || index >= TOUR_STEPS.length) return;
    const stepConfig = TOUR_STEPS[index];
    if (!stepConfig) return;

    const selectors = stepConfig.target.split(",").map(s => s.trim());
    let targetEl = null;

    for (const sel of selectors) {
      try {
        const found = document.querySelector(sel);
        if (found && found.offsetParent !== null) { // verify element is visible in layout
          targetEl = found;
          break;
        }
      } catch (_) {}
    }

    if (targetEl) {
      // Check if element is comfortably within view
      const rect = targetEl.getBoundingClientRect();
      const inView = rect.top >= 70 && rect.bottom <= (window.innerHeight - 80);

      if (!inView) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        setTimeout(() => {
          updateTargetGeometry(targetEl);
        }, 320);
      } else {
        updateTargetGeometry(targetEl);
      }
    } else if (retries < 4) {
      // Retry for async components to mount
      retryTimerRef.current = setTimeout(() => {
        locateAndHighlightStep(index, retries + 1);
      }, 180);
    } else {
      // Element not present (e.g. net worth for non-subscribers); safe fallback position
      const fallbackTop = Math.min(window.innerHeight / 2 - 120, 200);
      setTargetRect(null);
      setTooltipPos({
        top: fallbackTop,
        left: Math.max(16, (window.innerWidth - Math.min(380, window.innerWidth - 32)) / 2),
        placement: "center"
      });
    }
  }, [updateTargetGeometry]);

  // Trigger highlight whenever active step changes
  useEffect(() => {
    if (!isActive || isCompleted) return;

    locateAndHighlightStep(stepIndex);

    const handleScrollOrResize = () => {
      locateAndHighlightStep(stepIndex);
    };

    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [isActive, stepIndex, isCompleted, locateAndHighlightStep]);

  // ── 4. Control Handlers ──────────────────────────────────────────────────
  const handleNext = () => {
    hapticLight();
    if (stepIndex >= TOUR_STEPS.length - 1) {
      hapticSuccess();
      setIsCompleted(true);
      setTargetRect(null);
    } else {
      setStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    hapticLight();
    if (stepIndex > 0) {
      setStepIndex(prev => prev - 1);
    }
  };

  const handleDismiss = () => {
    hapticMedium();
    setIsActive(false);
    setIsCompleted(false);
    setTargetRect(null);
    markTourCompleted(user?.rawUid || user?.uid);
  };

  if (!mounted || !isActive) return null;

  const currentStep = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const stagePadding = 8;
  const stageRadius = 20;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10009,
        overflow: "hidden",
        pointerEvents: "auto"
      }}
    >
      {/* ── Spotlight SVG Mask Overlay ────────────────────────────────────── */}
      <svg
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 10010,
          pointerEvents: "none"
        }}
      >
        <defs>
          <mask id="tour-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - stagePadding}
                y={targetRect.top - stagePadding}
                width={targetRect.width + stagePadding * 2}
                height={targetRect.height + stagePadding * 2}
                rx={stageRadius}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(2, 6, 23, 0.72)"
          mask="url(#tour-spotlight-mask)"
          style={{ pointerEvents: "auto" }}
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
        />
      </svg>

      {/* ── Luminous Pulsing Spotlight Ring around Active Element ─────────── */}
      {targetRect && (
        <motion.div
          layoutId="tourSpotlightRing"
          transition={{ type: "spring", stiffness: 450, damping: 35 }}
          style={{
            position: "fixed",
            top: targetRect.top - stagePadding,
            left: targetRect.left - stagePadding,
            width: targetRect.width + stagePadding * 2,
            height: targetRect.height + stagePadding * 2,
            borderRadius: `${stageRadius}px`,
            border: "2px solid #8b5cf6",
            boxShadow: "0 0 0 3px rgba(139, 92, 246, 0.3), 0 0 28px rgba(99, 102, 241, 0.65)",
            zIndex: 10011,
            pointerEvents: "none",
          }}
        />
      )}

      {/* ── Floating Glassmorphic Tour Tooltip ─────────────────────────────── */}
      <AnimatePresence mode="wait">
        {!isCompleted ? (
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0, y: tooltipPos.placement === "top" ? 10 : -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              position: "fixed",
              top: `${tooltipPos.top}px`,
              left: `${tooltipPos.left}px`,
              width: "calc(100vw - 32px)",
              maxWidth: "380px",
              zIndex: 10012,
              background: "var(--card-bg-solid, #0f172a)",
              borderRadius: "24px",
              border: "1.5px solid rgba(99, 102, 241, 0.4)",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.5), 0 0 20px rgba(99, 102, 241, 0.25)",
              padding: "18px 20px",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              color: "var(--text-main, #ffffff)"
            }}
          >
            {/* Header: Badge, Step Counter, and Close Button */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    fontSize: "10.5px",
                    fontWeight: "800",
                    color: currentStep.badgeColor,
                    background: `${currentStep.badgeColor}22`,
                    padding: "3px 10px",
                    borderRadius: "8px",
                    letterSpacing: "0.5px",
                    border: `1px solid ${currentStep.badgeColor}44`
                  }}
                >
                  {currentStep.badge}
                </span>
                <span style={{ fontSize: "11.5px", color: "var(--text-muted, #94a3b8)", fontWeight: "600" }}>
                  {stepIndex + 1} / {TOUR_STEPS.length}
                </span>
              </div>

              <button
                onClick={handleDismiss}
                title="Skip Tour"
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "none",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--text-muted, #94a3b8)"
                }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Title */}
            <h3 style={{ fontSize: "16px", fontWeight: "800", margin: "0 0 6px 0", color: "var(--text-main, #ffffff)", letterSpacing: "-0.2px" }}>
              {currentStep.title}
            </h3>

            {/* Description */}
            <p style={{ fontSize: "12.5px", color: "var(--text-muted, #cbd5e1)", lineHeight: "1.55", margin: "0 0 12px 0" }}>
              {currentStep.description}
            </p>

            {/* Highlights Bullets */}
            {currentStep.highlights && currentStep.highlights.length > 0 && (
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.25)",
                  borderRadius: "14px",
                  padding: "10px 12px",
                  marginBottom: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  border: "1px solid rgba(255, 255, 255, 0.06)"
                }}
              >
                {currentStep.highlights.map((h, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
                    <span style={{ color: currentStep.badgeColor, fontSize: "12px", lineHeight: "1.2" }}>✓</span>
                    <span style={{ fontSize: "11.5px", color: "var(--text-main, #e2e8f0)", lineHeight: "1.35", fontWeight: "500" }}>
                      {h}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Progress Dots */}
            <div style={{ display: "flex", justifyContent: "center", gap: "5px", marginBottom: "16px" }}>
              {TOUR_STEPS.map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => { hapticLight(); setStepIndex(idx); }}
                  style={{
                    width: stepIndex === idx ? "20px" : "5px",
                    height: "5px",
                    borderRadius: "3px",
                    background: stepIndex === idx ? "#8b5cf6" : "rgba(255, 255, 255, 0.18)",
                    cursor: "pointer",
                    transition: "all 0.25s ease"
                  }}
                />
              ))}
            </div>

            {/* Bottom Actions: Back, Skip, Next */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <button
                onClick={handleDismiss}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted, #94a3b8)",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: "8px 4px"
                }}
              >
                Skip Tour
              </button>

              <div style={{ display: "flex", gap: "8px" }}>
                {!isFirst && (
                  <button
                    onClick={handlePrev}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "12px",
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      color: "var(--text-main, #ffffff)",
                      fontWeight: "700",
                      fontSize: "12.5px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px"
                    }}
                  >
                    <ChevronLeft size={15} />
                    Back
                  </button>
                )}

                <button
                  onClick={handleNext}
                  style={{
                    padding: "9px 18px",
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    border: "none",
                    color: "#ffffff",
                    fontWeight: "800",
                    fontSize: "12.5px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    boxShadow: "0 4px 14px rgba(99, 102, 241, 0.45)"
                  }}
                >
                  {isLast ? "Done 🎉" : "Next"}
                  {!isLast && <ChevronRight size={15} />}
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          /* ── Tour Completion Celebration Modal ──────────────────────────── */
          <motion.div
            key="completion"
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "calc(100vw - 32px)",
              maxWidth: "400px",
              zIndex: 10015,
              background: "var(--card-bg-solid, #0f172a)",
              borderRadius: "28px",
              border: "1.5px solid rgba(16, 185, 129, 0.4)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6), 0 0 30px rgba(16, 185, 129, 0.25)",
              padding: "26px",
              textAlign: "center",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              color: "var(--text-main, #ffffff)"
            }}
          >
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "22px",
                background: "rgba(16, 185, 129, 0.15)",
                color: "#10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px auto",
                boxShadow: "0 8px 24px rgba(16, 185, 129, 0.25)"
              }}
            >
              <CheckCircle2 size={38} />
            </div>

            <h2 style={{ fontSize: "20px", fontWeight: "800", margin: "0 0 6px 0", color: "var(--text-main, #ffffff)" }}>
              You're All Set! 🎉
            </h2>
            <p style={{ fontSize: "13px", color: "var(--text-muted, #94a3b8)", lineHeight: "1.6", margin: "0 0 20px 0" }}>
              You've mastered the core features of Expensy! Track your daily expenses, check your Safe-to-Spend pacing, and scan receipts with AI.
            </p>

            <button
              onClick={handleDismiss}
              style={{
                width: "100%",
                padding: "13px 20px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #10b981, #059669)",
                border: "none",
                color: "#ffffff",
                fontWeight: "800",
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxShadow: "0 6px 20px rgba(16, 185, 129, 0.4)"
              }}
            >
              Start Tracking 🚀
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
