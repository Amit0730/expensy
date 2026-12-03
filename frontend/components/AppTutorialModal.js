"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, ChevronRight, ChevronLeft, Sparkles, Shield, Wallet, 
  Camera, BarChart2, MessageSquare, Users, Landmark, Bell, 
  CheckCircle2, Flame, HeartHandshake
} from "lucide-react";
import { hapticMedium, hapticLight } from "../utils/haptics";
import { useTranslation } from "react-i18next";
import { startExpensyTour } from "../utils/tour";

export default function AppTutorialModal({ isOpen, onClose }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const tutorialSteps = [
    {
      id: "safe-to-spend",
      title: "Safe-to-Spend™ Daily Pacing",
      subtitle: "Never overspend your monthly budget again",
      badge: "CORE FEATURE",
      badgeColor: "#10b981",
      icon: <Shield size={36} color="#10b981" />,
      color: "rgba(16, 185, 129, 0.15)",
      description: "Expensy uses deterministic mathematical pacing to calculate your exact daily spending allowance: (Remaining Budget - Subscriptions - Savings) ÷ Days Left in Month.",
      highlights: [
        "Dynamic recalculation whenever an expense is logged",
        "Accounts for upcoming recurring bills & subscriptions",
        "Exact calendar math for 28, 29, 30, and 31 day months"
      ]
    },
    {
      id: "scanner-fab",
      title: "AI Bill Scanner & Elevated '+' Button",
      subtitle: "Instant auto-fill from paper & digital receipts",
      badge: "AI POWERED",
      badgeColor: "#6366f1",
      icon: <Camera size={36} color="#6366f1" />,
      color: "rgba(99, 102, 241, 0.15)",
      description: "Tap the floating '+' button to log expenses or loans in seconds. Snap a physical receipt to let our on-device Google ML Kit OCR and Gemini Vision extract items, amounts, and dates automatically.",
      highlights: [
        "100% On-device ML Kit OCR for zero-latency local scans",
        "Multimodal Gemini Vision cloud fallback for complex bills",
        "Manual entry mode with customizable categories"
      ]
    },
    {
      id: "analytics-calendar",
      title: "Visual Analytics & Festival Heatmap",
      subtitle: "Understand your spending trends and habits",
      badge: "ANALYTICS",
      badgeColor: "#3b82f6",
      icon: <BarChart2 size={36} color="#3b82f6" />,
      color: "rgba(59, 130, 246, 0.15)",
      description: "Explore category breakdowns, monthly comparisons, spending velocity, and our dynamic heatmap calendar with Indian National (Tiranga) and Hindu festival badges.",
      highlights: [
        "Category distribution rings & monthly pace comparisons",
        "Interactive daily spend calendar tiles & highlights",
        "Month-end projected surplus and deficit forecasts"
      ]
    },
    {
      id: "ai-advisor",
      title: "AI Financial Coach & Chat",
      subtitle: "24/7 personalized financial guidance",
      badge: "GEMINI AI",
      badgeColor: "#8b5cf6",
      icon: <MessageSquare size={36} color="#8b5cf6" />,
      color: "rgba(139, 92, 246, 0.15)",
      description: "Ask Expensy AI anything about your money: 'Can I afford a ₹3,000 dinner tonight?', 'How can I save more on food?', or 'Summarize my weekly expenses.'",
      highlights: [
        "Context-aware insights based on your real spending",
        "Adaptive Light & Dark canvas themes with ambient glow",
        "Reset quotas every night with 100% stateless privacy"
      ]
    },
    {
      id: "splits-dodge",
      title: "Split Bills & Dodge Mode",
      subtitle: "Settle shared expenses with friends & family",
      badge: "SOCIAL FINANCE",
      badgeColor: "#ec4899",
      icon: <Users size={36} color="#ec4899" />,
      color: "rgba(236, 72, 153, 0.15)",
      description: "Create shared family and roommate groups. Split bills equally or use Dodge Mode to assign custom fixed amounts to specific members with 1-tap instant UPI settlement.",
      highlights: [
        "Equal splits or custom individual Dodge contributions",
        "One-tap UPI payment links (GPay, PhonePe, Paytm)",
        "Real-time cloud synchronization within your authorized group"
      ]
    },
    {
      id: "networth-hub",
      title: "Total Net Worth & Multi-Asset Hub",
      subtitle: "Live consolidated balance of all your assets",
      badge: "WEALTH HUB",
      badgeColor: "#f59e0b",
      icon: <Landmark size={36} color="#f59e0b" />,
      color: "rgba(245, 158, 11, 0.15)",
      description: "Track your complete financial health: Bank Cash reserves, Stocks, Mutual Funds, Crypto, and Gold assets, subtracting active loans and borrowings to compute your live Net Worth.",
      highlights: [
        "Multi-asset ledger with instant real-time valuation",
        "Personal loan debt manager with repayment due dates",
        "Historical net worth trend charts & asset allocations"
      ]
    },
    {
      id: "privacy-sync",
      title: "Privacy-First & Cloud Synchronization",
      subtitle: "Your financial records belong 100% to you",
      badge: "SECURITY GUARANTEE",
      badgeColor: "#10b981",
      icon: <CheckCircle2 size={36} color="#10b981" />,
      color: "rgba(16, 185, 129, 0.15)",
      description: "Expensy operates with local-first speed: zero SMS parsing, zero contacts access, zero call logs, zero data selling, and AES-256 cloud encryption with 1-click CSV export.",
      highlights: [
        "Works 100% offline with background Firestore backup",
        "1-Click CSV Financial Data Export at any time",
        "Instant permanent account and data deletion controls"
      ]
    }
  ];

  const current = tutorialSteps[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === tutorialSteps.length - 1;

  const handleNext = () => {
    hapticLight();
    if (isLast) {
      onClose();
      startExpensyTour(0);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    hapticLight();
    if (!isFirst) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        touchAction: "none"
      }}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 15 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card-bg-solid, var(--card-bg, #ffffff))",
          borderRadius: "28px",
          width: "100%",
          maxWidth: "420px",
          maxHeight: "90vh",
          overflowY: "auto",
          overscrollBehavior: "contain",
          padding: "24px",
          border: "1px solid var(--border-color)",
          boxShadow: "0 24px 50px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          position: "relative"
        }}
      >
        {/* Header Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                fontSize: "10.5px",
                fontWeight: "800",
                color: current.badgeColor,
                background: current.color,
                padding: "3px 10px",
                borderRadius: "8px",
                letterSpacing: "0.5px"
              }}
            >
              {current.badge}
            </span>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
              {currentStep + 1} of {tutorialSteps.length}
            </span>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "var(--bg-secondary)",
              border: "none",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--text-muted)"
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Hero Icon Graphic */}
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "22px",
            background: current.color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            boxShadow: `0 8px 24px ${current.color}`
          }}
        >
          {current.icon}
        </div>

        {/* Title & Subtitle */}
        <h2 style={{ fontSize: "18px", fontWeight: "800", textAlign: "center", margin: "0 0 4px", color: "var(--text-main)" }}>
          {current.title}
        </h2>
        <p style={{ fontSize: "12.5px", color: "var(--primary-blue)", textAlign: "center", margin: "0 0 16px", fontWeight: "700" }}>
          {current.subtitle}
        </p>

        {/* Body Description */}
        <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.6", margin: "0 0 16px" }}>
          {current.description}
        </p>

        {/* Highlight Bullets */}
        <div
          style={{
            background: "var(--bg-secondary)",
            borderRadius: "16px",
            padding: "14px",
            marginBottom: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            border: "1px solid var(--border-color)"
          }}
        >
          {current.highlights.map((h, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
              <span style={{ color: current.badgeColor, fontSize: "14px", lineHeight: "1.3" }}>✓</span>
              <span style={{ fontSize: "12px", color: "var(--text-main)", fontWeight: "500", lineHeight: "1.4" }}>
                {h}
              </span>
            </div>
          ))}
        </div>

        {/* Step Progress Dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginBottom: "20px" }}>
          {tutorialSteps.map((_, idx) => (
            <button
              key={idx}
              onClick={() => { hapticLight(); setCurrentStep(idx); }}
              style={{
                width: currentStep === idx ? "22px" : "6px",
                height: "6px",
                borderRadius: "3px",
                background: currentStep === idx ? "var(--primary-blue)" : "var(--border-color)",
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "all 0.25s ease"
              }}
            />
          ))}
        </div>

        {/* Navigation Action Buttons */}
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {!isFirst && (
            <button
              onClick={handlePrev}
              style={{
                padding: "12px 16px",
                borderRadius: "16px",
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                color: "var(--text-main)",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              <ChevronLeft size={16} />
              Back
            </button>
          )}

          <button
            onClick={handleNext}
            style={{
              flex: 1,
              padding: "13px 20px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, var(--primary-blue, #6366f1), #8b5cf6)",
              border: "none",
              color: "#ffffff",
              fontWeight: "800",
              fontSize: "13.5px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              boxShadow: "0 4px 16px rgba(99, 102, 241, 0.35)"
            }}
          >
            {isLast ? "Got it! Start Tracking 🚀" : "Continue"}
            {!isLast && <ChevronRight size={16} />}
          </button>
        </div>

        {/* Interactive Tour Action */}
        <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px dashed var(--border-color)", display: "flex", flexDirection: "column", gap: "10px", alignItems: "center" }}>
          <button
            onClick={() => {
              hapticMedium();
              onClose();
              startExpensyTour(0);
            }}
            style={{
              width: "100%",
              padding: "11px 16px",
              background: "rgba(99, 102, 241, 0.08)",
              border: "1px solid rgba(99, 102, 241, 0.2)",
              borderRadius: "14px",
              color: "var(--primary-blue, #6366f1)",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px"
            }}
          >
            <span>🎯 Launch Interactive Home Tour</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
