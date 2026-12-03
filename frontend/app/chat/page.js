"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { hapticLight, hapticWarning, hapticMedium, hapticSuccess } from "../../utils/haptics";
import {
  ArrowLeft, Brain, Send, Sparkles, User, ChevronRight, Lightbulb, Zap, HelpCircle,
  Mic, Volume2, VolumeX, Copy, Check, RefreshCw, Trash2, AlertCircle, Lock,
  TrendingUp, PieChart, ShieldCheck, DollarSign, Wallet, Target, Activity
} from "lucide-react";
import { askGeminiStream } from "../../utils/ai";
import { StorageService } from "../../utils/storage";
import { getUserMembershipTier, isDeveloperAccount, hasActiveSubscription } from "../../utils/entitlements";
import { getAiQuota, recordSuccessfulAiUsage } from "../../utils/aiQuotaEngine";
import "./chat.css";
import ChatCanvas from './ChatCanvas';
import AppHeader from '../../components/AppHeader';
import { safeBack } from "../../utils/navigation";

// ── 2. Format Currency Helper ────────────────────────────────────────────────
const fmt = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

// ── 3. Rich Markdown Renderer with High Contrast ─────────────────────────────
function renderMarkdown(text) {
  if (!text) return "";

  const lines = text.split("\n");
  let resultLines = [];
  let inTable = false;
  let tableHtml = "";
  let inList = false;
  let listType = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Table Detection
    const isTableRow = trimmed.startsWith("|") && trimmed.endsWith("|");
    const isSeparator = /^\|[\s\-|]+\|$/.test(trimmed);

    if (isTableRow && !isSeparator) {
      if (inList) {
        resultLines.push(`</${listType}>`);
        inList = false;
        listType = null;
      }
      if (!inTable) {
        inTable = true;
        tableHtml = `<div style="overflow-x:auto;margin:12px 0;border-radius:12px;border:1px solid var(--border-color)"><table style="width:100%;border-collapse:collapse;font-size:12.5px;background:var(--card-bg)">`;
        const nextLine = lines[i + 1] || "";
        const isHeader = /^\|[\s\-|]+\|$/.test(nextLine.trim());
        const cells = trimmed.slice(1, -1).split("|").map(c => c.trim());
        if (isHeader) {
          tableHtml += `<thead><tr style="border-bottom:2px solid var(--border-color)">${cells.map(c => `<th style="padding:8px 12px;background:var(--bg-secondary);font-weight:700;text-align:left;color:var(--primary-blue)">${c}</th>`).join("")}</tr></thead><tbody>`;
        } else {
          tableHtml += `<tbody><tr style="border-bottom:1px solid var(--border-color)">${cells.map(c => `<td style="padding:8px 12px;color:var(--text-main)">${c}</td>`).join("")}</tr>`;
        }
      } else {
        const cells = trimmed.slice(1, -1).split("|").map(c => c.trim());
        tableHtml += `<tr style="border-bottom:1px solid var(--border-color)">${cells.map(c => `<td style="padding:8px 12px;color:var(--text-main)">${c}</td>`).join("")}</tr>`;
      }
      continue;
    } else if (isSeparator) {
      continue;
    } else {
      if (inTable) {
        tableHtml += `</tbody></table></div>`;
        resultLines.push(tableHtml);
        inTable = false;
        tableHtml = "";
      }
    }

    // List Detection
    const isBullet = trimmed.startsWith("•") || trimmed.startsWith("-") || trimmed.startsWith("*");
    const isOrdered = /^\d+\.\s/.test(trimmed);

    if (isBullet) {
      const bulletChar = trimmed.startsWith("•") ? "•" : (trimmed.startsWith("-") ? "-" : "*");
      const content = trimmed.slice(trimmed.indexOf(bulletChar) + 1).trim();
      if (!inList || listType !== "ul") {
        if (inList) resultLines.push(`</${listType}>`);
        inList = true;
        listType = "ul";
        resultLines.push(`<ul style="margin:6px 0;padding-left:20px;list-style-type:disc;color:var(--text-main)">`);
      }
      resultLines.push(`<li style="margin-bottom:4px;line-height:1.6">${content}</li>`);
      continue;
    } else if (isOrdered) {
      const dotIdx = trimmed.indexOf(".");
      const content = trimmed.slice(dotIdx + 1).trim();
      if (!inList || listType !== "ol") {
        if (inList) resultLines.push(`</${listType}>`);
        inList = true;
        listType = "ol";
        resultLines.push(`<ol style="margin:6px 0;padding-left:20px;color:var(--text-main)">`);
      }
      resultLines.push(`<li style="margin-bottom:4px;line-height:1.6">${content}</li>`);
      continue;
    } else {
      if (inList) {
        resultLines.push(`</${listType}>`);
        inList = false;
        listType = null;
      }
    }

    if (trimmed === "") {
      resultLines.push(`<div style="height:8px"></div>`);
      continue;
    }

    resultLines.push(`<p style="margin:0 0 6px 0;line-height:1.6;color:var(--text-main)">${trimmed}</p>`);
  }

  if (inTable) resultLines.push(`</tbody></table></div>`);
  if (inList) resultLines.push(`</${listType}>`);

  let html = resultLines.join("\n");
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-main);font-weight:700">$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em style="color:var(--text-muted)">$1</em>');
  html = html.replace(/`([^`]+)`/g, '<code style="background:var(--bg-secondary);color:var(--primary-blue);padding:2px 6px;border-radius:4px;font-size:12px">$1</code>');
  return html;
}

// ── 5. Message Bubble Component ─────────────────────────────────────────────
function MessageBubble({ msg, index, router, isDarkMode }) {
  const isAI = msg.role === "ai";
  const html = useMemo(() => renderMarkdown(msg.text), [msg.text]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        display: "flex",
        gap: "10px",
        marginBottom: "16px",
        flexDirection: isAI ? "row" : "row-reverse",
        alignItems: "flex-start"
      }}
    >
      {isAI && (
        <div style={{
          width: "32px",
          height: "32px",
          borderRadius: "10px",
          background: "linear-gradient(135deg, #6366f1, #a855f7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: "0 4px 12px rgba(99,102,241,0.25)"
        }}>
          <Brain size={16} color="white" />
        </div>
      )}

      <div style={{ maxWidth: "85%", minWidth: "120px" }}>
        <div
          className={isAI ? "chat-bubble-ai" : "chat-bubble-user"}
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {/* Action Row — Clean Timestamp Only */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px", paddingLeft: "4px", paddingRight: "4px" }}>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>
            {new Date(msg.time || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>

        {/* Dynamic Action Buttons */}
        {isAI && msg.actions && msg.actions.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "6px" }}>
            {msg.actions.map((act, i) => (
              <button
                key={i}
                onClick={() => router.push(act.path)}
                style={{
                  background: "var(--primary-blue-light, rgba(99,102,241,0.1))",
                  border: "1px solid rgba(var(--primary-blue-rgb, 99,102,241), 0.3)",
                  color: "var(--primary-blue, #6366f1)",
                  padding: "6px 12px",
                  borderRadius: "14px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                {act.label} <ChevronRight size={12} />
              </button>
            ))}
          </div>
        )}

        {/* Dynamic Follow-Up Chips */}
        {isAI && msg.followUps && msg.followUps.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
            {msg.followUps.map((fu, i) => (
              <button
                key={i}
                onClick={() => onFollowUp(fu)}
                className="chat-quick-chip"
                style={{ fontSize: "11px", padding: "5px 10px", display: "flex", alignItems: "center", gap: "4px" }}
              >
                <ChevronRight size={10} color="var(--primary-blue)" />
                {fu}
              </button>
            ))}
          </div>
        )}
      </div>

      {!isAI && (
        <div style={{
          width: "32px",
          height: "32px",
          borderRadius: "10px",
          background: "linear-gradient(135deg, var(--primary-blue), #3b82f6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0
        }}>
          <User size={16} color="white" />
        </div>
      )}
    </motion.div>
  );
}

// ── 6. Welcome Default Message ──────────────────────────────────────────────
const WELCOME_MSG = {
  role: "ai",
  text: "👋 **Welcome to Expensy AI Financial Advisor!**\n\nI analyze your live transactions, budgets, income, loans, and safe-to-spend velocity to give you CFP-grade financial guidance.\n\nAsk me anything about your finances or select an **Advisor Mode** above to get started!",
  time: new Date()
};

// ── 7. Main Chat Page Component ─────────────────────────────────────────────
export default function ChatPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { expenses = [], budget = 0, investments = [], income = [], loans = [], subscriptions = [] } = useData();

  const isDev = isDeveloperAccount(user) || (user?.email && user.email.toLowerCase().trim() === "amitkumarsingh24688@gmail.com");
  const membershipTier = getUserMembershipTier(user);
  const isPremium = hasActiveSubscription(user) || isDev;

  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastUserQuery, setLastUserQuery] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [savingsGoals, setSavingsGoals] = useState([]);

  // Theme observer
  const [isDarkMode, setIsDarkMode] = useState(false);
  useEffect(() => {
    setMounted(true);
    const updateTheme = () => {
      const theme = document.documentElement.getAttribute("data-theme") || "light";
      setIsDarkMode(theme === "dark");
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  // Back button
  const handleBack = useCallback((e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    safeBack(router, "/dashboard");
  }, [router]);

  // Load Savings Goals
  useEffect(() => {
    const loadGoals = async () => {
      try {
        const g = await StorageService.getSavingsGoals();
        setSavingsGoals(g || []);
      } catch (e) {
        console.warn("Goals load note:", e);
      }
    };
    loadGoals();
  }, []);

  // Load Chat History from Local Storage (Scoped to active UID)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const uid = user?.rawUid || user?.uid || "guest";
      const saved = localStorage.getItem(`expensy_ai_chat_history_${uid}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            return;
          }
        } catch (_) {}
      }
      setMessages([]);
    }
  }, [user?.rawUid, user?.uid]);

  // Save Chat History
  useEffect(() => {
    if (typeof window !== "undefined" && messages.length > 0) {
      const uid = user?.rawUid || user?.uid || "guest";
      localStorage.setItem(`expensy_ai_chat_history_${uid}`, JSON.stringify(messages));
    }
  }, [messages, user?.rawUid, user?.uid]);

  const chatMainRef = useRef(null);
  const scrollToBottom = useCallback(() => {
    if (chatMainRef.current) {
      chatMainRef.current.scrollTop = chatMainRef.current.scrollHeight;
    }
  }, []);

  // ── 8. Real-time Quota Calculation ─────────────────────────────────────────
  const quota = useMemo(() => {
    return getAiQuota(user, "aiChats");
  }, [user, messages.length]);

  // ── 11. Send Message Flow ───────────────────────────────────────────────────
  const sendMessage = useCallback(async (textOverride) => {
    const query = (textOverride || input).trim();
    if (!query || loading) return;

    // Quota Enforcement: Developer accounts bypass unconditionally
    if (!isDev && quota.isExhausted) {
      hapticWarning();
      setMessages(prev => [
        ...prev,
        {
          role: "ai",
          text: `⚠️ **Monthly AI Advisor Limit Reached**\n\nYou've used all **${quota.maxLimit}** AI chats for this month on the **${membershipTier.toUpperCase()}** plan. Your quota resets on the 1st of next month.\n\nUpgrade to **AI & Smart (15 chats/mo)** or **Full Premium (30 chats/mo)** for expanded limits!`,
          time: new Date(),
          actions: [{ label: "Upgrade Plan", path: "/subscriptions" }]
        }
      ]);
      return;
    }

    setInput("");
    setLastUserQuery(query);
    hapticMedium();

    const userMsg = { role: "user", text: query, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setTimeout(() => scrollToBottom(), 50);

    try {
      const aiMsg = { role: "ai", text: "", time: new Date() };
      setMessages(prev => [...prev, aiMsg]);

      let fullResponseText = "";
      const stream = askGeminiStream(
        query,
        {
          expenses,
          budget,
          investments,
          income,
          savingsGoals,
          subscriptions,
          loans,
          isPremium
        },
        messages.filter(m => m.text)
      );

      for await (const chunk of stream) {
        fullResponseText += chunk;
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], text: fullResponseText };
          return updated;
        });
        scrollToBottom();
      }

      // Record successful quota consumption ONLY upon complete stream
      if (!isDev) {
        await recordSuccessfulAiUsage(user, "aiChats");
      }

    } catch (err) {
      console.error("AI Advisor stream error:", err);
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "ai",
          text: "⚠️ **Connection Notice:** Unable to reach AI service. Please check your network connection and retry.",
          time: new Date()
        };
        return updated;
      });
    } finally {
      setLoading(false);
    }
  }, [input, loading, isDev, quota.isExhausted, membershipTier, expenses, budget, investments, income, savingsGoals, subscriptions, loans, isPremium, messages, user, scrollToBottom]);

  // Clear Chat
  const handleClearChat = () => {
    const uid = user?.rawUid || user?.uid || "guest";
    if (typeof window !== "undefined") {
      localStorage.removeItem(`expensy_ai_chat_history_${uid}`);
    }
    setMessages([]);
    setLastUserQuery("");
    setShowClearConfirm(false);
    hapticSuccess();
  };

  return (
    <div className="chat-root" data-theme={isDarkMode ? "dark" : "light"} suppressHydrationWarning>
      <ChatCanvas isDark={isDarkMode} />

      {/* Global Rounded Top Header */}
      <div style={{ padding: "16px 16px 0 16px", position: "relative", zIndex: 10 }}>
        <AppHeader
          title="Expensy AI Advisor"
          badge={
            mounted && isDev ? (
              <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "8px", background: "linear-gradient(135deg, #8b5cf6, #ec4899)", color: "#fff" }}>
                👑 MASTER DEV
              </span>
            ) : null
          }
          icon={
            <div style={{
              width: "32px",
              height: "32px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <Brain size={18} color="white" />
            </div>
          }
          backHref="/dashboard"
          maxWidth="768px"
          rightAction={
            mounted ? (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{
                  fontSize: "10.5px",
                  fontWeight: "700",
                  padding: "5px 9px",
                  borderRadius: "12px",
                  background: isDev ? "rgba(139,92,246,0.12)" : "rgba(99,102,241,0.12)",
                  color: isDev ? "#8b5cf6" : "var(--primary-blue, #6366f1)",
                  border: "1px solid rgba(99,102,241,0.25)",
                  whiteSpace: "nowrap",
                  letterSpacing: "-0.1px"
                }}>
                  {isDev || quota.isUnlimited || quota.remaining === Infinity ? "👑 Unlimited" : `${quota.remaining}/${quota.maxLimit} Chats left`}
                </span>
                <button
                  type="button"
                  onClick={() => { hapticMedium(); setShowClearConfirm(true); }}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "rgba(239, 68, 68, 0.12)",
                    border: "1px solid rgba(239, 68, 68, 0.25)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ef4444",
                    cursor: "pointer",
                    flexShrink: 0
                  }}
                  title="Clear chat"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <div style={{ width: "36px", height: "36px" }} />
            )
          }
        />
      </div>

      {/* ── Chat Messages Stream / Centered 3D Hero ────────────────────────── */}
      <div ref={chatMainRef} className="chat-main" style={{ zIndex: 5 }}>
        {messages.length === 0 || !messages.some(m => m.role === "user") ? (
          <div className="chat-welcome">
            {/* Glowing 3D AI Brain Badge */}
            <div className="chat-gemini-orb-wrap">
              <div className="chat-gemini-orb-ring" />
              <div className="chat-gemini-orb-body">
                <Brain size={38} color="#6366f1" />
              </div>
            </div>

            <h2 className="chat-welcome-title">Expensy AI Advisor</h2>

            <p className="chat-welcome-desc">
              Certified CFP-grade financial intelligence analyzing your live transactions, budgets, safe-to-spend velocity, and goals.
            </p>

            {/* Quick Starter Suggestion Grid */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "10px",
              width: "100%",
              maxWidth: "600px",
              marginTop: "24px"
            }}>
              {[
                { icon: "🎯", text: "How much can I safely spend today?" },
                { icon: "📊", text: "Am I over budget this month?" },
                { icon: "🍔", text: "How much did I spend on Food?" },
                { icon: "💡", text: "Where can I cut expenses to save?" },
                { icon: "🛍️", text: "Can I afford a ₹3,000 purchase today?" },
                { icon: "💎", text: "Summarize my net worth and loans" }
              ].map((prompt, pIdx) => (
                <button
                  key={pIdx}
                  onClick={() => sendMessage(prompt.text)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px 14px",
                    borderRadius: "16px",
                    background: "var(--card-bg-solid, rgba(255, 255, 255, 0.85))",
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                    border: "1px solid var(--border-color, rgba(226, 232, 240, 0.9))",
                    boxShadow: "0 4px 14px rgba(0, 0, 0, 0.03)",
                    color: "var(--text-main, #0f172a)",
                    fontSize: "12.5px",
                    fontWeight: "600",
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "all 0.2s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.borderColor = "var(--primary-blue, #6366f1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "none";
                    e.currentTarget.style.borderColor = "var(--border-color, rgba(226, 232, 240, 0.9))";
                  }}
                >
                  <span style={{ fontSize: "16px" }}>{prompt.icon}</span>
                  <span style={{ flex: 1 }}>{prompt.text}</span>
                  <ChevronRight size={14} color="var(--primary-blue, #6366f1)" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-messages-list">
            {messages.map((msg, idx) => (
              <MessageBubble
                key={idx}
                msg={msg}
                index={idx}
                router={router}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        )}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px", color: "var(--text-muted)", fontSize: "13px" }}>
            <div className="chat-ai-typing-dots">
              <span /><span /><span />
            </div>
            <span>Expensy AI is analyzing your finances...</span>
          </div>
        )}
      </div>

      {/* ── Dedicated Clean Chat Composer Footer ─────────────────────────── */}
      <footer className="chat-composer-footer">
        <div className={`chat-composer-capsule ${loading ? "is-searching" : ""}`}>
          {/* 1. Animated Liquid Mesh Gradient Background */}
          <div className="liquid-mesh-gradient-wrap" aria-hidden="true">
            <div className="liquid-mesh-blob blob-1" />
            <div className="liquid-mesh-blob blob-2" />
            <div className="liquid-mesh-blob blob-3" />
            <div className="liquid-mesh-blob blob-4" />
            <div className="liquid-mesh-caustics" />
          </div>

          {/* 2. Liquid Glass Sheen & Refraction Overlays */}
          <div className="liquid-glass-overlay" aria-hidden="true">
            <div className="liquid-glass-sheen" />
            <div className="liquid-glass-rim-highlight" />
            <div className="liquid-glass-prismatic-edge" />
          </div>

          {/* 3. Searching Indicator State (Matches Photo 2 when generating) */}
          {loading && (
            <div className="chat-composer-searching-state" aria-live="polite">
              <span className="liquid-searching-text">Searching...</span>
            </div>
          )}

          <input
            className={`chat-composer-input ${loading ? "searching-active" : ""}`}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={loading ? "" : "Ask Expensy AI anything about your finances..."}
            autoComplete="off"
            spellCheck="false"
            disabled={loading}
          />

          <button
            type="button"
            className={`chat-composer-send-btn ${loading ? "searching-hidden" : input.trim() ? "active" : "inactive"}`}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
      </footer>

      {/* Clear Chat Modal */}
      <AnimatePresence>
        {showClearConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="chat-confirm-overlay"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.45)",
              zIndex: 2000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px"
            }}
            onClick={() => setShowClearConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="chat-confirm-box"
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "24px",
                maxWidth: "380px",
                width: "100%",
                boxShadow: "0 20px 45px rgba(0, 0, 0, 0.25)",
                border: "1px solid var(--border-color)",
                textAlign: "left"
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "700", color: "var(--text-main)" }}>Clear Chat History?</h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "0 0 20px 0", lineHeight: "1.5" }}>
                This will reset your conversation. Your underlying financial records remain safe and untouched.
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "12px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-secondary, rgba(0,0,0,0.04))",
                    color: "var(--text-main)",
                    fontWeight: "600",
                    fontSize: "13px",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearChat}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "12px",
                    border: "none",
                    background: "#ef4444",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)"
                  }}
                >
                  Clear History
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
