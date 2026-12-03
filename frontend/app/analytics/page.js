"use client";

import { useState, useEffect, useMemo, memo } from "react";
import { useData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { safeBack } from "../../utils/navigation";
import { hapticLight, hapticSuccess, hapticHeavy } from "../../utils/haptics";
import { StorageService } from "../../utils/storage";
import {
  subscribeToLeaderboard,
  syncUserToLeaderboard,
  claimLeaderboardReward,
  checkRewardClaimed,
  getCurrentPeriodKey,
  calculateUserLeaderboardStats
} from "../../utils/leaderboard";
import {
  ArrowLeft, Brain, TrendingUp, TrendingDown, ShoppingBag, Utensils,
  Car, Zap, Film, ShoppingCart, Tag, Calendar, ChevronRight,
  Sparkles, ArrowUpRight, ArrowDownRight, BookOpen, Leaf,
  AlertTriangle, Lightbulb
} from "lucide-react";

import dynamic from 'next/dynamic';

const TrendsChart = dynamic(() => import('../../components/TrendsChart'), { ssr: false });
const CategoryTimeChart = dynamic(() => import('../../components/CategoryTimeChart'), { ssr: false });
import ExpenseHeatmap from '../../components/ExpenseHeatmap';
import FinancialHealthCard from '../../components/FinancialHealthCard';
import ThemeToggle from '../../components/ThemeToggle';
import AppHeader from '../../components/AppHeader';
import AnalyticsSegmentedHeader from '../../components/AnalyticsSegmentedHeader';
import LeaderboardView from '../../components/LeaderboardView';
import {
  calculateSpendingPrediction,
  calculateMonthOverMonthComparison,
  calculateSafeToSpend
} from "../../utils/financialEngine";
import { calculateFinancialHealthScore } from "../../utils/financialHealth";
import { detectAnomalies } from "../../utils/anomaly";

// ─── Helpers ────────────────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  "Food & Dining": Utensils, "Food": Utensils, "Transportation": Car,
  "Shopping": ShoppingBag, "Bills & Utilities": Zap, "Bills": Zap,
  "Entertainment": Film, "Groceries": ShoppingCart,
  "General": Tag, "Other": Tag, Travel: Car,
};

const CATEGORY_COLORS = {
  "Food & Dining": "#f97316", "Food": "#f97316", "Transportation": "#3b82f6",
  "Travel": "#3b82f6", "Shopping": "#8b5cf6", "Bills & Utilities": "#10b981",
  "Bills": "#10b981", "Entertainment": "#ec4899", "Groceries": "#14b8a6",
  "General": "#6b7280", "Other": "#6b7280",
};



function startOf(period) {
  const now = new Date();
  if (period === "week") { const d = new Date(now); d.setDate(now.getDate() - now.getDay()); d.setHours(0, 0, 0, 0); return d; }
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "year") return new Date(now.getFullYear(), 0, 1);
  return new Date(0);
}

function filterByPeriod(expenses, period) {
  if (!Array.isArray(expenses)) return [];
  const start = startOf(period);
  return expenses.filter(e => {
    try {
      const d = new Date(e?.date || e?.createdAt || 0);
      return !isNaN(d.getTime()) && d >= start;
    } catch {
      return false;
    }
  });
}

function groupByCategory(expenses) {
  if (!Array.isArray(expenses)) return [];
  const map = {};
  for (const e of expenses) {
    const cat = e?.category || "General";
    const amt = Math.max(0, parseFloat(e?.amount) || 0);
    map[cat] = (map[cat] || 0) + amt;
  }
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

function groupByDay(expenses) {
  if (!Array.isArray(expenses)) return [];
  const map = {};
  for (const e of expenses) {
    let day = "Unknown";
    try {
      if (typeof e?.date === "string" && e.date.length >= 10) {
        day = e.date.slice(0, 10);
      } else if (e?.date) {
        const d = new Date(e.date);
        if (!isNaN(d.getTime())) day = d.toISOString().slice(0, 10);
      }
    } catch (_) {}
    const amt = Math.max(0, parseFloat(e?.amount) || 0);
    map[day] = (map[day] || 0) + amt;
  }
  return Object.entries(map).filter(([k]) => k !== "Unknown").sort((a, b) => a[0].localeCompare(b[0]));
}

function generateInsights(expenses, period, budget) {
  try {
    if (!Array.isArray(expenses) || expenses.length === 0) return [];
    const total = expenses.reduce((s, e) => s + (parseFloat(e?.amount) || 0), 0);
    const cats = groupByCategory(expenses);
    const insights = [];

    if (cats.length > 0 && cats[0]) {
      const topCat = cats[0];
      const pct = total > 0 ? ((topCat[1] / total) * 100).toFixed(0) : "0";
      insights.push({
        id: "top_cat",
        icon: "🏆",
        title: "Top Spending Category",
        body: `You spent the most on **${topCat[0]}** — ₹${Number(topCat[1] || 0).toFixed(0)} (${pct}% of total).`,
        color: CATEGORY_COLORS[topCat[0]] || "#6b7280"
      });
    }

    if (budget > 0 && period === "month") {
      const pct = (total / budget) * 100;
      if (pct > 90) {
        insights.push({ id: "budget", icon: "⚠️", title: "Budget Alert", body: `You've used **${pct.toFixed(0)}%** of your monthly budget. Only ₹${Math.max(0, budget - total).toFixed(0)} left!`, color: "#ef4444" });
      } else {
        insights.push({ id: "budget", icon: "✅", title: "Budget Health", body: `You've used **${pct.toFixed(0)}%** of your monthly budget. ₹${Math.max(0, budget - total).toFixed(0)} remaining.`, color: "#10b981" });
      }
    }

    const dayMap = groupByDay(expenses);
    if (dayMap.length > 0) {
      const busiestDay = dayMap.reduce((a, b) => b[1] > a[1] ? b : a, dayMap[0]);
      if (busiestDay && busiestDay[0]) {
        try {
          const formattedDate = new Date(busiestDay[0] + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
          insights.push({ id: "habit", icon: "📅", title: "Spending Habit", body: `Your heaviest spending day was **${formattedDate}** with ₹${Number(busiestDay[1] || 0).toFixed(0)} spent.`, color: "#f59e0b" });
        } catch (_) {}
      }
    }

    if (cats.length >= 3) {
      insights.push({ id: "variety", icon: "🔍", title: "Spending Diversity", body: `You spent across **${cats.length} categories** this ${period}. Consolidating helps save more.`, color: "#8b5cf6" });
    }

    const days = period === "week" ? 7 : period === "month" ? 30 : 365;
    const avgPerDay = (total / days).toFixed(0);
    insights.push({ id: "avg", icon: "📊", title: "Daily Average", body: `You're spending about **₹${avgPerDay}/day** this ${period}. That adds up to ~₹${(Number(avgPerDay) * 30).toLocaleString("en-IN")} over a month.`, color: "#3b82f6" });

    return insights;
  } catch (err) {
    console.warn("generateInsights error:", err);
    return [];
  }
}

// ─── Sub-components ──────────────────────────────────────────────────────────
const SpendingByDateChart = memo(function SpendingByDateChart({ data }) {
  const [hovered, setHovered] = useState(null);
  const validData = Array.isArray(data) ? data.filter(d => Array.isArray(d) && !isNaN(Number(d[1]))) : [];
  if (validData.length === 0) return (
    <div style={{ textAlign: "center", padding: "24px 16px", color: "var(--text-muted, #64748b)", fontSize: "13px", background: "var(--bg-secondary, rgba(241, 245, 249, 0.5))", borderRadius: "14px", border: "1px dashed var(--border-color, #cbd5e1)" }}>
      <p style={{ margin: "0 0 4px 0", fontWeight: "700", color: "var(--text-main, #0f172a)" }}>📊 No expenses recorded in this period</p>
      <p style={{ margin: 0, fontSize: "12px" }}>Select another period above or tap '+' to log an expense.</p>
    </div>
  );

  const maxVal = Math.max(...validData.map(d => Number(d[1]) || 0), 1);
  const W = 320; const H = 120; const padL = 44; const padR = 12; const padT = 12; const padB = 28;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = validData.length;

  // Build SVG points safely
  const pts = validData.map(([, val], i) => {
    const numVal = Number(val) || 0;
    return {
      x: padL + (n === 1 ? chartW / 2 : (i / Math.max(1, n - 1)) * chartW),
      y: padT + chartH - (numVal / maxVal) * chartH,
      val: numVal,
    };
  });

  // Smooth polyline using cardinal spline control points
  const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
  const areaPath = [
    `M ${pts[0].x} ${padT + chartH}`,
    ...pts.map(p => `L ${p.x} ${p.y}`),
    `L ${pts[pts.length - 1].x} ${padT + chartH}`,
    'Z'
  ].join(' ');

  // Y-axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(f => ({
    y: padT + chartH - f * chartH,
    label: f === 0 ? '0' : `₹${Math.round(maxVal * f).toLocaleString('en-IN')}`,
  }));

  // X-axis labels — show at most 6 evenly spaced
  const xLabels = n <= 7
    ? pts.map((p, i) => ({ x: p.x, label: data[i][0].slice(5) }))
    : [0, Math.floor(n*0.2), Math.floor(n*0.4), Math.floor(n*0.6), Math.floor(n*0.8), n-1]
        .filter((v,i,a) => a.indexOf(v) === i)
        .map(i => ({ x: pts[i].x, label: data[i][0].slice(5) }));

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', overflow: 'visible' }}
        onMouseLeave={() => setHovered(null)}
      >
        <defs>
          <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {yTicks.map((t, i) => (
          <line key={i} x1={padL} x2={W - padR} y1={t.y} y2={t.y}
            stroke="rgba(99,102,241,0.12)" strokeWidth="1" strokeDasharray={i === 0 ? '0' : '4 3'} />
        ))}

        {/* Y-axis labels */}
        {yTicks.map((t, i) => (
          <text key={i} x={padL - 4} y={t.y + 4} textAnchor="end"
            style={{ fontSize: '6px', fill: 'var(--text-muted)', fontFamily: 'inherit' }}>
            {t.label}
          </text>
        ))}

        {/* X-axis labels */}
        {xLabels.map((xl, i) => (
          <text key={i} x={xl.x} y={H - 4} textAnchor="middle"
            style={{ fontSize: '6px', fill: 'var(--text-muted)', fontFamily: 'inherit' }}>
            {xl.label}
          </text>
        ))}

        {/* Area fill */}
        <motion.path
          d={areaPath}
          fill="url(#sg)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        />

        {/* Line */}
        <motion.polyline
          points={polyline}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />

        {/* Dots + hover zones */}
        {pts.map((p, i) => (
          <g key={i}
            onMouseEnter={() => setHovered(i)}
            onTouchStart={() => setHovered(hovered === i ? null : i)}
          >
            <circle cx={p.x} cy={p.y} r={10} fill="transparent" style={{ cursor: 'pointer' }} />
            <motion.circle
              cx={p.x} cy={p.y}
              r={hovered === i ? 5 : 3}
              fill={hovered === i ? '#fff' : '#6366f1'}
              stroke={hovered === i ? '#6366f1' : 'transparent'}
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.03 + 0.5, duration: 0.25 }}
              style={{ cursor: 'pointer' }}
            />
            {/* Tooltip */}
            {hovered === i && (
              <g>
                <rect
                  x={p.x - 26}
                  y={p.y - 26}
                  width={52} height={18}
                  rx={6} fill="#4f46e5"
                />
                <text x={p.x} y={p.y - 13} textAnchor="middle"
                  style={{ fontSize: '7px', fill: 'white', fontWeight: '700', fontFamily: 'inherit' }}>
                  ₹{p.val.toLocaleString('en-IN')}
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
});

const DonutChart = memo(function DonutChart({ categories, total }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const size = 110; const r = 40; const cx = size / 2, cy = size / 2;
  let cumAngle = -90;
  const arcs = categories.map(([cat, val]) => {
    const pct = val / total; const angle = pct * 360; const startAngle = cumAngle; cumAngle += angle;
    const toRad = a => (a * Math.PI) / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle)); const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(cumAngle)); const y2 = cy + r * Math.sin(toRad(cumAngle));
    return { cat, val, pct, path: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${angle > 180 ? 1 : 0} 1 ${x2} ${y2} Z`, color: CATEGORY_COLORS[cat] || "#6b7280" };
  });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
      <svg width={size} height={size} style={{ flexShrink: 0, overflow: "visible" }}>
        <circle cx={cx} cy={cy} r={r} fill="var(--bg-color)" />
        {arcs.map((a, i) => (
          <path
            key={i}
            d={a.path}
            fill={a.color}
            opacity={activeIndex === null || activeIndex === i ? 1 : 0.35}
            onClick={() => {
              hapticLight();
              setActiveIndex(activeIndex === i ? null : i);
            }}
            style={{
              cursor: "pointer",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
              transform: activeIndex === i ? "scale(1.05)" : "scale(1)",
              transformOrigin: `${cx}px ${cy}px`
            }}
          />
        ))}
        <circle cx={cx} cy={cy} r={r * 0.62} fill="var(--card-bg)" />
        
        {/* Center hole labels */}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          style={{ fontSize: "6px", fontWeight: "700", fill: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em" }}
        >
          {activeIndex !== null ? arcs[activeIndex].cat.slice(0, 10) : "TOTAL"}
        </text>
        <text
          x={cx}
          y={cy + 7}
          textAnchor="middle"
          style={{ fontSize: "9px", fontWeight: "800", fill: activeIndex !== null ? arcs[activeIndex].color : "var(--text-main)" }}
        >
          {activeIndex !== null
            ? `₹${arcs[activeIndex].val.toFixed(0)}`
            : `₹${total.toFixed(0)}`}
        </text>
      </svg>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "5px", minWidth: 0 }}>
        {arcs.map((a, i) => {
          const Icon = CATEGORY_ICONS[a.cat] || Tag; return (
            <div
              key={i}
              onClick={() => {
                hapticLight();
                setActiveIndex(activeIndex === i ? null : i);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                cursor: "pointer",
                padding: "3px 6px",
                borderRadius: "8px",
                background: activeIndex === i ? "var(--bg-color)" : "transparent",
                transition: "all 0.2s"
              }}
            >
              <div style={{ width: "9px", height: "9px", borderRadius: "3px", background: a.color, flexShrink: 0 }} />
              <Icon size={11} color={a.color} />
              <span style={{ fontSize: "11px", color: activeIndex === i ? "var(--text-main)" : "var(--text-muted)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: activeIndex === i ? "700" : "400" }}>{a.cat}</span>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-main)" }}>₹{a.val.toFixed(0)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
});

function generateAiTips(expenses, budget, income, subscriptions, loans) {
  const tips = [];
  const total = (expenses || []).reduce((s, e) => s + (parseFloat(e?.amount) || 0), 0);
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysRemaining = Math.max(1, daysInMonth - currentDay);

  if (budget > 0) {
    const remainingBudget = Math.max(0, budget - total);
    const safeDaily = (remainingBudget / daysRemaining).toFixed(0);
    tips.push({
      id: "safe_daily",
      icon: "🎯",
      title: "Safe-to-Spend Daily Pace",
      body: `You have **₹${Number(safeDaily).toLocaleString("en-IN")}/day** available for the remaining ${daysRemaining} days of this month to stay strictly within your budget.`,
      color: "#10b981"
    });
  }

  if (Array.isArray(subscriptions) && subscriptions.length > 0) {
    const subTotal = subscriptions.reduce((s, sub) => s + (parseFloat(sub?.amount) || 0), 0);
    if (subTotal > 0) {
      tips.push({
        id: "recurring_sub",
        icon: "💳",
        title: "Recurring Subscriptions Audit",
        body: `You have **${subscriptions.length} recurring subscriptions** totaling **₹${subTotal.toLocaleString("en-IN")}/month**. Reviewing inactive subscriptions can free up significant monthly savings.`,
        color: "#6366f1"
      });
    }
  }

  if (Array.isArray(loans) && loans.length > 0) {
    const loanTotal = loans.reduce((s, l) => s + (parseFloat(l?.amount) || 0), 0);
    if (loanTotal > 0) {
      tips.push({
        id: "debt_tip",
        icon: "⚖️",
        title: "Loan & Debt Management",
        body: `You have active liabilities totaling **₹${loanTotal.toLocaleString("en-IN")}**. Paying extra toward highest-interest loans first reduces overall interest costs.`,
        color: "#f59e0b"
      });
    }
  }

  return tips;
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
const PERIODS = [{ id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "year", label: "Year" }, { id: "all", label: "All Time" }];

export default function AnalyticsPage() {
  const router = useRouter();
  const { expenses, budget, loans, income, subscriptions, loading, showToast, isOffline } = useData();
  const { user } = useAuth();
  const [period, setPeriod] = useState("month");
  const [activeTab, setActiveTab] = useState("analytics"); // "analytics" | "leaderboard"
  const [expandedInsight, setExpandedInsight] = useState(null);
  const [hasMounted, setHasMounted] = useState(false);
  const [acceptingPremium, setAcceptingPremium] = useState(false);
  const [premiumAccepted, setPremiumAccepted] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const currentUid = user?.canonicalId || user?.rawUid || user?.uid;
  const [optedIn, setOptedIn] = useState(true);

  // Check if user already claimed the free leaderboard reward for current period
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (hasMounted) {
      setOptedIn(user?.leaderboardOptIn !== false);
    }
  }, [hasMounted, user?.leaderboardOptIn]);

  // Real-time Firestore subscription for leaderboard (only updates on period or UID switch)
  useEffect(() => {
    setLeaderboardLoading(true);

    const unsubscribe = subscribeToLeaderboard(period, currentUid || null, (data) => {
      setLeaderboard(data || []);
      setLeaderboardLoading(false);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [period, currentUid]);

  // Non-blocking background sync to leaderboard
  useEffect(() => {
    if (user && !user.isGuest && currentUid) {
      const timer = setTimeout(() => {
        syncUserToLeaderboard({ user, expenses: expenses || [], budget: budget || 0 });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [currentUid, period]);

  // Check period claim record in Firestore & local cache
  useEffect(() => {
    async function checkClaim() {
      if (currentUid) {
        const periodKey = getCurrentPeriodKey(period);
        const claimed = await checkRewardClaimed(currentUid, periodKey);
        setAlreadyClaimed(claimed);
      }
    }
    checkClaim();
  }, [currentUid, period]);

  const localStats = useMemo(() => {
    return calculateUserLeaderboardStats(expenses || [], budget || 0, period);
  }, [expenses, budget, period]);

  const effectiveLeaderboard = useMemo(() => {
    const userEmail = (user?.email || "").toLowerCase().trim();

    if (leaderboard && leaderboard.length > 0) {
      // Mark matching entry by UID or email as current user
      const updated = leaderboard.map(u => {
        const match = Boolean(
          (currentUid && u.uid === currentUid) ||
          (userEmail && u.email && u.email.toLowerCase().trim() === userEmail)
        );
        return match ? { ...u, isCurrentUser: true } : u;
      });

      const hasCurrentUser = updated.some(u => u.isCurrentUser);
      if (hasCurrentUser || !localStats.hasValidBudget || user?.leaderboardOptIn === false) {
        return updated;
      }

      const localUserDoc = {
        uid: currentUid || "local_user",
        email: userEmail,
        name: (user?.leaderboardDisplayName || user?.displayName || user?.name || (userEmail ? userEmail.split("@")[0] : "You")).trim(),
        photoURL: user?.photoURL || user?.profileImage || null,
        period,
        spent: localStats.spent,
        budget: localStats.budget,
        usedPct: Math.round(localStats.usedPct * 100) / 100,
        savedPct: Math.round(localStats.savedPct * 100) / 100,
        isCurrentUser: true,
        optedIn: true
      };
      const combined = [...updated, localUserDoc];
      combined.sort((a, b) => {
        if (b.savedPct !== a.savedPct) return b.savedPct - a.savedPct;
        if (a.usedPct !== b.usedPct) return a.usedPct - b.usedPct;
        return 0;
      });
      return combined.map((u, i) => ({ ...u, rank: i + 1 }));
    }

    if (localStats.hasValidBudget && user?.leaderboardOptIn !== false) {
      return [{
        uid: currentUid || "local_user",
        email: userEmail,
        name: (user?.leaderboardDisplayName || user?.displayName || user?.name || (userEmail ? userEmail.split("@")[0] : "You")).trim(),
        photoURL: user?.photoURL || user?.profileImage || null,
        period,
        spent: localStats.spent,
        budget: localStats.budget,
        usedPct: Math.round(localStats.usedPct * 100) / 100,
        savedPct: Math.round(localStats.savedPct * 100) / 100,
        rank: 1,
        isCurrentUser: true,
        optedIn: true
      }];
    }

    return [];
  }, [leaderboard, localStats, currentUid, user, period]);

  const userEntry = useMemo(() => effectiveLeaderboard.find(u => u.isCurrentUser), [effectiveLeaderboard]);
  const isTop3 = userEntry && userEntry.rank <= 3 && (userEntry.savedPct || 0) > 0;
  const premiumExpiresAt = user?.premiumExpiresAt;
  const alreadyPremium = hasMounted && !!(user?.isPaidPremium && (!user?.premiumExpiresAt || new Date(user.premiumExpiresAt) > new Date()));
  const showAcceptPremium = isTop3 && !alreadyPremium && !premiumAccepted && !alreadyClaimed;

  const handleAcceptPremium = async () => {
    if (!userEntry || userEntry.rank > 3) return;
    setAcceptingPremium(true);
    try {
      await claimLeaderboardReward({
        user,
        period,
        rank: userEntry.rank,
        savedPct: userEntry.savedPct
      });
      hapticSuccess();
      setPremiumAccepted(true);
      setAlreadyClaimed(true);
      showToast("Reward Claimed! 🎉", "You have unlocked 30 days of Expensy Full Premium!");
    } catch (e) {
      console.error("Failed to accept premium:", e);
      showToast("Notice", e.message || "Failed to claim reward.");
    } finally {
      setAcceptingPremium(false);
    }
  };

  const handleToggleOptIn = async () => {
    hapticLight();
    const newOpt = !optedIn;
    setOptedIn(newOpt);
    await StorageService.updateUser({ leaderboardOptIn: newOpt });
    syncUserToLeaderboard({ user: { ...user, leaderboardOptIn: newOpt }, expenses: expenses || [], budget: budget || 0 });
    showToast("Privacy Updated", newOpt ? "You will appear on the leaderboard." : "You are now hidden from the leaderboard.");
  };

  const filtered = useMemo(() => period === "all" ? expenses : filterByPeriod(expenses, period), [expenses, period]);
  const total = useMemo(() => filtered.reduce((s, e) => s + (parseFloat(e?.amount) || 0), 0), [filtered]);
  const categories = useMemo(() => groupByCategory(filtered), [filtered]);
  const dailyData = useMemo(() => groupByDay(filtered), [filtered]);
  const insights = useMemo(() => generateInsights(filtered, period, budget), [filtered, period, budget]);
  const aiTips = useMemo(() => generateAiTips(filtered, budget, income, subscriptions, loans), [filtered, budget, income, subscriptions, loans]);
  const allAiInsights = useMemo(() => [...insights, ...aiTips], [insights, aiTips]);
  const anomalies = useMemo(() => detectAnomalies(expenses), [expenses]);
  const prediction = useMemo(() => calculateSpendingPrediction({ expenses, budget }), [expenses, budget]);
  const healthScore = useMemo(() => calculateFinancialHealthScore({ budget, expenses, income, subscriptions, loans }), [budget, expenses, income, subscriptions, loans]);
  const momComparison = useMemo(() => calculateMonthOverMonthComparison(expenses), [expenses]);

  const prevFiltered = useMemo(() => {
    if (period === "all") return [];
    const start = startOf(period); const duration = Date.now() - start.getTime();
    const prevStart = new Date(start.getTime() - duration);
    return expenses.filter(e => { const d = new Date(e.date); return d >= prevStart && d < start; });
  }, [expenses, period]);
  const prevTotal = useMemo(() => prevFiltered.reduce((s, e) => s + (parseFloat(e?.amount) || 0), 0), [prevFiltered]);
  const change = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;

  return (
    <div style={{ minHeight: "100%", width: "100%", position: "relative", paddingBottom: "160px" }}>
      {/* ── Global Top Header ── */}
      <div style={{ padding: "16px 16px 8px 16px", maxWidth: "768px", margin: "0 auto" }}>
        <AppHeader
          title={<AnalyticsSegmentedHeader activeTab={activeTab} onTabChange={setActiveTab} />}
          backHref="/dashboard"
          maxWidth="768px"
          rightAction={
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ThemeToggle />
            </div>
          }
        />

        {/* Period Selector Tabs (Specific to AI Analytics View) */}
        {activeTab === "analytics" && (
          <div style={{
            display: "flex",
            gap: "6px",
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "16px",
            padding: "5px",
            marginTop: "10px",
            border: "1px solid var(--border-color, #e2e8f0)",
            boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))"
          }}>
            {PERIODS.map(p => {
              const isAct = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setPeriod(p.id);
                  }}
                  style={{
                    flex: 1,
                    padding: "8px 4px",
                    fontSize: "12px",
                    fontWeight: isAct ? "800" : "600",
                    color: isAct ? "#ffffff" : "var(--text-muted, #64748b)",
                    background: isAct
                      ? "linear-gradient(135deg, var(--primary-blue, #6366f1) 0%, var(--primary-purple, #8b5cf6) 100%)"
                      : "transparent",
                    border: "none",
                    borderRadius: "12px",
                    cursor: "pointer",
                    boxShadow: isAct ? "0 2px 8px rgba(99, 102, 241, 0.3)" : "none",
                    transition: "all 0.2s ease"
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Main Content Area (AI Analytics or Leaderboard) ── */}
      <main style={{ padding: "0 16px", maxWidth: "768px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
        {activeTab === "leaderboard" ? (
          <LeaderboardView
            user={user}
            leaderboard={effectiveLeaderboard}
            leaderboardLoading={leaderboardLoading}
            optedIn={optedIn}
            onToggleOptIn={handleToggleOptIn}
            userEntry={userEntry}
            isTop3={isTop3}
            showAcceptPremium={showAcceptPremium}
            acceptingPremium={acceptingPremium}
            onAcceptPremium={handleAcceptPremium}
            period={period}
            onPeriodChange={setPeriod}
            periods={[
              { id: "month", label: "This Month" },
              { id: "year", label: "This Year" },
              { id: "all", label: "All Time" }
            ]}
          />
        ) : (
          <>
            {/* Anomaly Alerts Banner */}
        {anomalies.length > 0 && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "16px", padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <AlertTriangle size={14} color="#d97706" />
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#92400e" }}>Spending Anomalies Detected</span>
            </div>
            {anomalies.map((a, i) => (
              <p key={i} style={{ fontSize: "12px", color: "#92400e", margin: "4px 0 0" }}>• {a.message}</p>
            ))}
          </div>
        )}

        {/* Section 1: Financial Health Score */}
        <section aria-label="Financial Health Score">
          <FinancialHealthCard
            budget={budget}
            expenses={expenses}
            income={income || []}
            subscriptions={subscriptions || []}
            loans={loans || []}
          />
        </section>

        {/* Section 2: Spending Heatmap */}
        <section aria-label="Spending Heatmap">
          <ExpenseHeatmap expenses={expenses} budget={budget} />
        </section>

        {/* Section 3: Total Spent Summary */}
        <section aria-label="Total Spent Summary">
          <div style={{ background: "linear-gradient(135deg, var(--primary-blue, #6366f1), var(--primary-blue-hover, #4f46e5))", borderRadius: "20px", padding: "22px", boxShadow: "0 8px 24px rgba(99, 102, 241, 0.25)" }}>
            <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "12px", margin: "0 0 3px" }}>Total Spent ({period})</p>
            <h2 style={{ color: "white", fontSize: "34px", fontWeight: "800", margin: "0 0 6px" }}>₹{total.toLocaleString("en-IN")}</h2>
            {change !== null && (
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                {change >= 0 ? <ArrowUpRight size={14} color="#fca5a5" /> : <ArrowDownRight size={14} color="#6ee7b7" />}
                <span style={{ fontSize: "12px", color: change >= 0 ? "#fca5a5" : "#6ee7b7" }}>{Math.abs(change).toFixed(1)}% vs last {period}</span>
              </div>
            )}
            <p style={{ color: "rgba(255,255,255,0.55)", fontSize: "11px", margin: "6px 0 0" }}>{filtered.length} transactions</p>
          </div>
        </section>

        {/* Section 4: Spending by Date */}
        <section aria-label="Spending by Date">
          <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "18px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "14px" }}>
              <Calendar size={15} color="var(--primary-blue, #6366f1)" />
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main, #0f172a)", margin: 0 }}>Spending by Date</h3>
              <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-muted, #64748b)", background: "var(--bg-secondary, #f1f5f9)", padding: "2px 8px", borderRadius: "20px" }}>₹ per day</span>
            </div>
            <SpendingByDateChart data={dailyData} />
          </div>
        </section>

        {/* Section 5: Category Breakdown */}
        <section aria-label="Category Breakdown">
          <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "18px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "14px" }}>
              <Tag size={15} color="var(--primary-blue, #6366f1)" />
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main, #0f172a)", margin: 0 }}>Category Breakdown</h3>
            </div>
            {categories.length > 0 ? (
              <DonutChart categories={categories} total={total} />
            ) : (
              <p style={{ color: "var(--text-muted, #64748b)", fontSize: "12.5px", margin: 0, textAlign: "center", padding: "12px 0" }}>
                No category transactions recorded in this period.
              </p>
            )}
          </div>
        </section>

        {/* Section 6: AI Tips & Actionable Insights */}
        <section aria-label="AI Tips & Insights">
          <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "18px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "14px" }}>
              <Sparkles size={15} color="#f59e0b" />
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main, #0f172a)", margin: 0 }}>AI Tips &amp; Actionable Insights</h3>
              <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-muted, #64748b)", background: "var(--bg-secondary, #f1f5f9)", padding: "2px 7px", borderRadius: "20px" }}>Auto-generated</span>
            </div>
            {isOffline ? (
              <p style={{ color: "var(--text-muted, #64748b)", fontSize: "13px", margin: 0, fontStyle: "italic" }}>
                🔌 AI Insights require an active network connection.
              </p>
            ) : allAiInsights.length === 0 ? (
              <p style={{ color: "var(--text-muted, #64748b)", fontSize: "13px", margin: 0 }}>Add expenses to see personalized AI insights &amp; tips!</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {allAiInsights.map((ins) => (
                  <div
                    key={ins.id}
                    onClick={() => {
                      hapticLight();
                      setExpandedInsight(expandedInsight === ins.id ? null : ins.id);
                    }}
                    style={{
                      background: "var(--bg-secondary, #f1f5f9)",
                      borderRadius: "14px",
                      padding: "12px 14px",
                      cursor: "pointer",
                      borderLeft: `4px solid ${ins.color}`,
                      border: "1px solid var(--border-color, #e2e8f0)",
                      transition: "background 0.2s"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "16px" }}>{ins.icon}</span>
                      <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main, #0f172a)", margin: 0, flex: 1 }}>{ins.title}</p>
                      <ChevronRight size={14} color="var(--text-muted, #64748b)" style={{ transform: expandedInsight === ins.id ? "rotate(90deg)" : "none", transition: "transform 0.2s" }} />
                    </div>
                    {expandedInsight === ins.id && (
                      <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "8px 0 0 24px", lineHeight: "1.5" }}
                        dangerouslySetInnerHTML={{ __html: ins.body.replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-main, #0f172a)">$1</strong>') }} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 7: Month-End Spend Forecast */}
        <section aria-label="Month-End Spend Forecast">
          <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "20px", padding: "20px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.15)", color: "var(--primary-blue, #6366f1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <TrendingUp size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: 0 }}>
                  Month-End Spend Forecast
                </h3>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", fontWeight: "600" }}>
                  Linear velocity model ({prediction.currentDay} of {prediction.daysInMonth} days)
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
              <div style={{ background: "var(--bg-secondary, #f1f5f9)", borderRadius: "14px", padding: "12px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", fontWeight: "600" }}>Current Daily Burn</span>
                <h4 style={{ fontSize: "18px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: "4px 0 0" }}>
                  ₹{prediction.dailyVelocity.toLocaleString("en-IN")}/day
                </h4>
              </div>
              <div style={{ background: "var(--bg-secondary, #f1f5f9)", borderRadius: "14px", padding: "12px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", fontWeight: "600" }}>Projected Month-End</span>
                <h4 style={{ fontSize: "18px", fontWeight: "800", color: prediction.isProjectedOverBudget ? "#ef4444" : "#10b981", margin: "4px 0 0" }}>
                  ₹{prediction.projectedMonthEnd.toLocaleString("en-IN")}
                </h4>
              </div>
            </div>

            {budget > 0 && (
              <div style={{
                padding: "12px 14px",
                borderRadius: "12px",
                background: prediction.isProjectedOverBudget ? "rgba(239, 68, 68, 0.08)" : "rgba(16, 185, 129, 0.08)",
                border: `1px solid ${prediction.isProjectedOverBudget ? "rgba(239, 68, 68, 0.25)" : "rgba(16, 185, 129, 0.25)"}`,
                fontSize: "12.5px",
                color: prediction.isProjectedOverBudget ? "#ef4444" : "#10b981",
                fontWeight: "600",
                lineHeight: "1.4"
              }}>
                {prediction.isProjectedOverBudget
                  ? `⚠️ At your current rate, projected monthly spending is ₹${prediction.projectedMonthEnd.toLocaleString("en-IN")}. You may exceed your budget by ₹${prediction.projectedOverUnder.toLocaleString("en-IN")}.`
                  : `✅ At your current spending rate, projected monthly spending is ₹${prediction.projectedMonthEnd.toLocaleString("en-IN")}. You'll save approx. ₹${prediction.projectedSavings.toLocaleString("en-IN")} this month!`}
              </div>
            )}
          </div>
        </section>

        {/* Section 9: Category-Wise Spending Projections */}
        <section aria-label="Category-Wise Spending Projections">
          {prediction.categoryPredictions.length > 0 && (
            <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "20px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: "0 0 12px 0" }}>
                Category-Wise Projected Spending
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {prediction.categoryPredictions.slice(0, 6).map((c, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      background: "var(--bg-secondary, #f1f5f9)"
                    }}
                  >
                    <div>
                      <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main, #0f172a)" }}>{c.category}</span>
                      <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", marginLeft: "8px" }}>₹{c.dailyVelocity}/day</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main, #0f172a)" }}>₹{c.projectedMonthEnd.toLocaleString("en-IN")}</span>
                      <span style={{ fontSize: "10px", color: "var(--text-muted, #64748b)", display: "block" }}>{c.pctOfTotal}% of total</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Section 10: Financial Health Score Breakdown */}
        <section aria-label="Financial Health Score Detailed Breakdown">
          <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "20px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: 0 }}>
                Financial Health Score Detailed Breakdown
              </h4>
              <span style={{ fontSize: "12px", fontWeight: "800", color: healthScore.gradeColor }}>
                {healthScore.score}/100 (Grade {healthScore.grade})
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {healthScore.factors.map((f, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", padding: "6px 0", borderBottom: "1px solid var(--border-color, #e2e8f0)" }}>
                  <span style={{ color: "var(--text-muted, #64748b)" }}>{f.icon} {f.name}</span>
                  <strong style={{ color: "var(--text-main, #0f172a)" }}>{f.score}/{f.max} pts</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 11: Unusual Spending Outliers / Anomalies */}
        <section aria-label="Unusual Spending Outliers">
          {anomalies.length > 0 && (
            <div style={{ background: "var(--card-bg, #ffffff)", borderRadius: "20px", padding: "18px", border: "1px solid var(--border-color, #e2e8f0)", boxShadow: "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "800", color: "#f59e0b", margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: "6px" }}>
                <AlertTriangle size={16} /> Unusual Spending Outliers
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {anomalies.slice(0, 4).map((a, i) => (
                  <div key={i} style={{ background: "var(--bg-secondary, #f1f5f9)", borderRadius: "12px", padding: "12px", border: "1px solid var(--border-color, #e2e8f0)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <strong style={{ fontSize: "13px", color: "var(--text-main, #0f172a)" }}>{a.title}</strong>
                      <strong style={{ fontSize: "13px", color: "#ef4444" }}>₹{a.amount.toLocaleString("en-IN")}</strong>
                    </div>
                    <p style={{ fontSize: "11.5px", color: "var(--text-muted, #64748b)", margin: 0, lineHeight: "1.4" }}>
                      {a.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
          </>
        )}
      </main>
    </div>
  );
}
