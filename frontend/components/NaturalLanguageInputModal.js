"use client";

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Sparkles, X, ArrowRight, Check, Send, AlertCircle, Crown, Lock } from "lucide-react";
import Link from "next/link";
import { parseNaturalLanguageExpense } from "../utils/naturalLanguageParser";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { getUserMembershipTier } from "../utils/entitlements";
import { getAiQuota, recordSuccessfulAiUsage } from "../utils/aiQuotaEngine";
import { hapticLight, hapticSuccess, hapticMedium, hapticError } from "../utils/haptics";
import { dismissKeyboard } from "../utils/keyboard";

export default function NaturalLanguageInputModal({ isOpen = false, onClose }) {
  if (!isOpen) return null;

  const { user } = useAuth();
  const { addExpense } = useData();

  const tier = getUserMembershipTier(user);
  const isSmartTier = tier === "smart";
  const [quota, setQuota] = useState(() => getAiQuota(user, "voiceAiEntries"));

  const [promptText, setPromptText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [parsedExpense, setParsedExpense] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const recognitionRef = useRef(null);

  // Sync quota on mount and on usage updates
  useEffect(() => {
    setQuota(getAiQuota(user, "voiceAiEntries"));
    const handleUsageUpdated = () => {
      setQuota(getAiQuota(user, "voiceAiEntries"));
    };
    window.addEventListener("ai-usage-updated", handleUsageUpdated);
    return () => window.removeEventListener("ai-usage-updated", handleUsageUpdated);
  }, [user]);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-IN";

        recognition.onstart = () => {
          setIsListening(true);
          hapticMedium();
        };

        recognition.onresult = (event) => {
          let transcript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          if (transcript) {
            setPromptText(transcript);
            const parsed = parseNaturalLanguageExpense(transcript);
            setParsedExpense(parsed);
          }
        };

        recognition.onerror = (err) => {
          console.warn("[VoiceInput] Speech recognition error:", err);
          setIsListening(false);
          hapticError();
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      } else {
        setSpeechSupported(false);
      }
    }
  }, []);

  const isEntryBlocked = isSmartTier || !quota.isAllowed;

  const handleToggleVoice = () => {
    if (isEntryBlocked) {
      hapticMedium();
      return;
    }
    if (!recognitionRef.current) {
      alert("Voice input is not supported on this browser/webview. Please type your prompt.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      hapticLight();
    } else {
      setPromptText("");
      setParsedExpense(null);
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Could not start voice:", err);
      }
    }
  };

  const handleTextChange = (e) => {
    if (isEntryBlocked) return;
    const val = e.target.value;
    setPromptText(val);
    if (val.trim().length > 3) {
      const parsed = parseNaturalLanguageExpense(val);
      setParsedExpense(parsed);
    } else {
      setParsedExpense(null);
    }
  };

  const handleSaveParsedExpense = async () => {
    if (isEntryBlocked || !parsedExpense || !parsedExpense.isReady || isSubmitting) return;

    try {
      setIsSubmitting(true);
      hapticMedium();

      const newExp = {
        id: "exp_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
        title: parsedExpense.title || "Expense",
        reason: parsedExpense.title || "Expense",
        merchant: parsedExpense.merchant || undefined,
        amount: parseFloat(parsedExpense.amount) || 0,
        category: parsedExpense.category || "General",
        date: parsedExpense.date || new Date().toISOString().slice(0, 10),
        time: parsedExpense.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        paymentMethod: parsedExpense.paymentMethod || "UPI",
        notes: `Created via Natural Language Entry: "${promptText}"`
      };

      if (addExpense) {
        await addExpense(newExp);
      } else {
        const { StorageService } = await import("../utils/storage");
        await StorageService.saveExpense(newExp);
      }

      // ── ATOMIC SUCCESSFUL USAGE RECORDING ──
      // Only count quota when expense was successfully saved!
      await recordSuccessfulAiUsage(user, "voiceAiEntries");
      setQuota(getAiQuota(user, "voiceAiEntries"));

      hapticSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to save natural language expense:", err);
      hapticError();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(8px)",
        zIndex: 2100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onScroll={() => dismissKeyboard()}
        onTouchMove={() => dismissKeyboard()}
        style={{
          background: "var(--card-bg-solid, #ffffff)",
          borderRadius: "24px",
          padding: "24px",
          maxWidth: "460px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-y",
          scrollbarWidth: "none",
          boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
          border: "1px solid var(--border-color)",
          display: "flex",
          flexDirection: "column",
          gap: "16px"
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff" }}>
              <Sparkles size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>
                Voice &amp; AI Expense Entry
              </h3>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                Speak or type naturally to log an expense
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: "4px" }}>
            <X size={20} />
          </button>
        </div>

        {/* Quota Allowance Pill */}
        {!isSmartTier && (
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 12px",
            background: quota.isExhausted ? "rgba(239, 68, 68, 0.08)" : "var(--bg-secondary)",
            borderRadius: "12px",
            border: quota.isExhausted ? "1px solid rgba(239, 68, 68, 0.3)" : "1px solid var(--border-color)",
            fontSize: "11.5px"
          }}>
            <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>Monthly Usage:</span>
            <span style={{ fontWeight: "800", color: quota.isExhausted ? "#ef4444" : "var(--primary-blue)" }}>
              {quota.isUnlimited
                ? "Unlimited Access"
                : `${quota.used} of ${quota.maxLimit} used (${quota.remaining} remaining this month)`}
            </span>
          </div>
        )}

        {/* Smart Tier Locked Banner */}
        {isSmartTier && (
          <div style={{
            padding: "12px 14px",
            borderRadius: "16px",
            background: "rgba(245, 158, 11, 0.1)",
            border: "1px dashed rgba(245, 158, 11, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Crown size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: "12px", color: "var(--text-main)", fontWeight: "600" }}>
                Full Premium Only (30/mo)
              </span>
            </div>
            <Link href="/subscriptions" onClick={onClose} style={{ fontSize: "11.5px", fontWeight: "800", color: "#f59e0b", textDecoration: "none", display: "flex", alignItems: "center", gap: "3px" }}>
              Upgrade <ArrowRight size={12} />
            </Link>
          </div>
        )}

        {/* Free Tier Quota Exhausted Banner */}
        {!isSmartTier && quota.isExhausted && (
          <div style={{
            padding: "12px 14px",
            borderRadius: "16px",
            background: "rgba(239, 68, 68, 0.08)",
            border: "1px dashed rgba(239, 68, 68, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: "12px", color: "var(--text-main)", fontWeight: "600" }}>
                {tier === "free"
                  ? `Your 2 free entries for this month are used.`
                  : `Your ${quota.maxLimit} entries for this month are used.`}
              </span>
            </div>
            {tier === "free" && (
              <Link href="/subscriptions" onClick={onClose} style={{ fontSize: "11.5px", fontWeight: "800", color: "#6366f1", textDecoration: "none", display: "flex", alignItems: "center", gap: "3px" }}>
                Upgrade to Premium <ArrowRight size={12} />
              </Link>
            )}
          </div>
        )}

        {/* Input Box with Mic */}
        <div style={{ position: "relative" }}>
          <textarea
            value={promptText}
            onChange={handleTextChange}
            disabled={isEntryBlocked}
            placeholder={
              isSmartTier
                ? "Voice & AI Entry is locked for AI & Smart. Upgrade to Full Premium."
                : quota.isExhausted
                  ? "Monthly limit reached. Your allowance resets on the 1st of next month."
                  : (isListening ? "Listening... Speak your expense now..." : "e.g. 'Spent ₹450 on dinner at Domino\'s yesterday via UPI'")
            }
            rows={3}
            style={{
              width: "100%",
              padding: "14px 48px 14px 14px",
              borderRadius: "16px",
              border: isListening ? "2px solid #ef4444" : "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-main)",
              fontSize: "14px",
              fontFamily: "inherit",
              resize: "none",
              outline: "none",
              boxSizing: "border-box",
              opacity: isEntryBlocked ? 0.6 : 1
            }}
          />
          <button
            type="button"
            onClick={handleToggleVoice}
            disabled={isEntryBlocked}
            title={isListening ? "Stop Voice" : "Start Voice Input"}
            style={{
              position: "absolute",
              right: "12px",
              top: "12px",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: isListening ? "#ef4444" : (isEntryBlocked ? "var(--border-color)" : "var(--primary-blue, #6366f1)"),
              border: "none",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: isEntryBlocked ? "not-allowed" : "pointer",
              boxShadow: isListening ? "0 0 12px rgba(239, 68, 68, 0.5)" : "none",
              transition: "all 0.2s ease"
            }}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        </div>

        {/* Parsed Structure Preview Card */}
        {parsedExpense && parsedExpense.isReady && (
          <div style={{
            background: "linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(168, 85, 247, 0.08) 100%)",
            border: "1px solid rgba(99, 102, 241, 0.25)",
            borderRadius: "16px",
            padding: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "11px", fontWeight: "800", color: "#6366f1", textTransform: "uppercase" }}>
                AI Parsed Preview
              </span>
              <span style={{ fontSize: "11px", fontWeight: "800", background: "rgba(16, 185, 129, 0.15)", color: "#10b981", padding: "2px 8px", borderRadius: "6px" }}>
                Ready to Save
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Merchant / Item:</span>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>{parsedExpense.merchant}</div>
              </div>
              <div>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Amount:</span>
                <div style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)" }}>₹{parseFloat(parsedExpense.amount).toLocaleString("en-IN")}</div>
              </div>
              <div>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Category:</span>
                <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#6366f1" }}>{parsedExpense.category}</div>
              </div>
              <div>
                <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Date &amp; Payment:</span>
                <div style={{ fontSize: "12px", fontWeight: "600", color: "var(--text-main)" }}>{parsedExpense.date} • {parsedExpense.paymentMethod}</div>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        {!isEntryBlocked ? (
          <button
            type="button"
            onClick={handleSaveParsedExpense}
            disabled={!parsedExpense || !parsedExpense.isReady || isSubmitting}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "16px",
              background: parsedExpense?.isReady ? "linear-gradient(135deg, var(--primary-blue, #6366f1), #4f46e5)" : "var(--border-color)",
              color: parsedExpense?.isReady ? "#ffffff" : "var(--text-muted)",
              fontSize: "14px",
              fontWeight: "800",
              border: "none",
              cursor: parsedExpense?.isReady ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              transition: "all 0.2s ease"
            }}
          >
            <Check size={18} />
            <span>{isSubmitting ? "Saving..." : "Confirm & Log Expense"}</span>
          </button>
        ) : (
          <Link
            href="/subscriptions"
            onClick={onClose}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: "800",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxSizing: "border-box"
            }}
          >
            <Crown size={18} />
            <span>{isSmartTier ? "Upgrade to Full Premium" : "Upgrade for 30 Entries/Month"}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
