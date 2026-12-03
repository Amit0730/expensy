"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Search, Eye, EyeOff, Plus, IndianRupee,
  Car, Home, Briefcase, Landmark, PieChart, Shield, Sparkles,
  X, Trash2, Edit3, Lock, AlertCircle, ArrowUpRight, ArrowDownRight,
  CheckCircle2, TrendingUp, Coins, BarChart3, CreditCard, RotateCcw
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { hapticLight, hapticMedium, hapticSuccess } from "../../utils/haptics";
import ThemeToggle from "../../components/ThemeToggle";
import AppHeader from "../../components/AppHeader";
import { safeBack } from "../../utils/navigation";
import { hasActiveSubscription } from "../../utils/entitlements";
import { calculateTotalNetWorth } from "../../utils/financialEngine";

// Predefined asset categories tailored for Expensy wealth tracking
const ASSET_CATEGORIES = [
  { id: "bank_cash", name: "Bank Accounts & Cash", icon: Landmark, color: "#10b981", bg: "rgba(16, 185, 129, 0.12)" },
  { id: "investments", name: "Stocks & Mutual Funds", icon: TrendingUp, color: "#6366f1", bg: "rgba(99, 102, 241, 0.12)" },
  { id: "real_estate", name: "Real Estate & Land", icon: Home, color: "#ec4899", bg: "rgba(236, 72, 153, 0.12)" },
  { id: "gold", name: "Gold & Precious Metals", icon: Sparkles, color: "#f59e0b", bg: "rgba(245, 158, 11, 0.12)" },
  { id: "vehicle", name: "Vehicles", icon: Car, color: "#3b82f6", bg: "rgba(59, 130, 246, 0.12)" },
  { id: "epf_pf", name: "EPF & Fixed Deposits", icon: Briefcase, color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.12)" },
  { id: "crypto", name: "Crypto & Digital Assets", icon: Coins, color: "#f97316", bg: "rgba(249, 115, 22, 0.12)" },
];

export default function NetWorthPage() {
  const router = useRouter();
  const { user, isDeveloper } = useAuth();
  const { investments, budget, expenses, loans, savingsGoals, income } = useData();

  const [mounted, setMounted] = useState(false);
  const [activeView, setActiveView] = useState("assets"); // 'assets' | 'liabilities'
  const [searchQuery, setSearchQuery] = useState("");
  const [isAmountHidden, setIsAmountHidden] = useState(false);
  const [showExactAmount, setShowExactAmount] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddLiabilityModalOpen, setIsAddLiabilityModalOpen] = useState(false);

  // Category Edit Modal State
  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editAmountInput, setEditAmountInput] = useState("");

  // Custom Asset Form State
  const [selectedCategory, setSelectedCategory] = useState("investments");
  const [customAssetName, setCustomAssetName] = useState("");
  const [customAssetWorth, setCustomAssetWorth] = useState("");
  const [customAssetNotes, setCustomAssetNotes] = useState("");

  // Custom Liability Form State
  const [liabilityName, setLiabilityName] = useState("");
  const [liabilityAmount, setLiabilityAmount] = useState("");
  const [liabilityType, setLiabilityType] = useState("loan");

  const currentUid = user?.rawUid || user?.canonicalId || user?.uid || "guest";

  // User Custom Assets, Liabilities & Category Manual Overrides
  const [customAssets, setCustomAssets] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(`expensy_custom_networth_assets_${currentUid}`);
      return saved ? JSON.parse(saved) : [];
    } catch (_) { return []; }
  });

  const [customLiabilities, setCustomLiabilities] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(`expensy_custom_networth_liabilities_${currentUid}`);
      return saved ? JSON.parse(saved) : [];
    } catch (_) { return []; }
  });

  const [categoryOverrides, setCategoryOverrides] = useState(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(`expensy_category_overrides_${currentUid}`);
      return saved ? JSON.parse(saved) : {};
    } catch (_) { return {}; }
  });

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const hidden = localStorage.getItem("expensy_networth_hidden") === "true";
      setIsAmountHidden(hidden);

      const savedAssets = localStorage.getItem(`expensy_custom_networth_assets_${currentUid}`);
      if (savedAssets) {
        try { setCustomAssets(JSON.parse(savedAssets)); } catch (_) {}
      }

      const savedLiabilities = localStorage.getItem(`expensy_custom_networth_liabilities_${currentUid}`);
      if (savedLiabilities) {
        try { setCustomLiabilities(JSON.parse(savedLiabilities)); } catch (_) {}
      }

      const savedOverrides = localStorage.getItem(`expensy_category_overrides_${currentUid}`);
      if (savedOverrides) {
        try { setCategoryOverrides(JSON.parse(savedOverrides)); } catch (_) {}
      }
    }
  }, [currentUid]);

  const saveCustomAssets = (updated) => {
    setCustomAssets(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`expensy_custom_networth_assets_${currentUid}`, JSON.stringify(updated));
    }
  };

  const saveCustomLiabilities = (updated) => {
    setCustomLiabilities(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`expensy_custom_networth_liabilities_${currentUid}`, JSON.stringify(updated));
    }
  };

  const saveCategoryOverrides = (updated) => {
    setCategoryOverrides(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`expensy_category_overrides_${currentUid}`, JSON.stringify(updated));
    }
  };

  const handleToggleHidden = () => {
    hapticLight();
    const next = !isAmountHidden;
    setIsAmountHidden(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("expensy_networth_hidden", String(next));
    }
  };

  // Open Edit Category Modal
  const handleOpenEditCategory = (cat, currentVal) => {
    hapticLight();
    setEditingCategory(cat);
    setEditAmountInput(String(currentVal ?? 0));
    setIsEditCategoryModalOpen(true);
  };

  // Save Category Amount Edit (Supports 0, 100000, or any number)
  const handleSaveCategoryEdit = (e) => {
    e?.preventDefault();
    if (!editingCategory) return;
    
    // Parse amount cleanly: empty or invalid fallback to 0
    const raw = editAmountInput.trim();
    const parsedVal = raw === "" ? 0 : Number(raw);
    if (isNaN(parsedVal) || parsedVal < 0) return;

    hapticSuccess();
    const nextOverrides = {
      ...categoryOverrides,
      [editingCategory.id]: parsedVal
    };
    saveCategoryOverrides(nextOverrides);
    setIsEditCategoryModalOpen(false);
    setEditingCategory(null);
  };

  // Reset Category Override to Auto-Sync
  const handleResetCategoryEdit = () => {
    if (!editingCategory) return;
    hapticMedium();
    const nextOverrides = { ...categoryOverrides };
    delete nextOverrides[editingCategory.id];
    saveCategoryOverrides(nextOverrides);
    setIsEditCategoryModalOpen(false);
    setEditingCategory(null);
  };

  // Add Custom Asset Handler
  const handleAddAsset = (e) => {
    e.preventDefault();
    if (!customAssetName.trim() || customAssetWorth === "" || isNaN(customAssetWorth)) return;

    hapticSuccess();
    const newAsset = {
      id: "asset_" + Date.now(),
      name: customAssetName.trim(),
      worth: parseFloat(customAssetWorth) || 0,
      categoryId: selectedCategory,
      notes: customAssetNotes.trim(),
      createdAt: new Date().toISOString()
    };

    saveCustomAssets([newAsset, ...customAssets]);
    setCustomAssetName("");
    setCustomAssetWorth("");
    setCustomAssetNotes("");
    setIsAddModalOpen(false);
  };

  const handleDeleteAsset = (id) => {
    hapticMedium();
    saveCustomAssets(customAssets.filter(a => a.id !== id));
  };

  // Add Liability Handler
  const handleAddLiability = (e) => {
    e.preventDefault();
    if (!liabilityName.trim() || liabilityAmount === "" || isNaN(liabilityAmount)) return;

    hapticSuccess();
    const newLiability = {
      id: "liab_" + Date.now(),
      name: liabilityName.trim(),
      amount: parseFloat(liabilityAmount) || 0,
      type: liabilityType,
      createdAt: new Date().toISOString()
    };

    saveCustomLiabilities([newLiability, ...customLiabilities]);
    setLiabilityName("");
    setLiabilityAmount("");
    setIsAddLiabilityModalOpen(false);
  };

  const handleDeleteLiability = (id) => {
    hapticMedium();
    saveCustomLiabilities(customLiabilities.filter(l => l.id !== id));
  };

  // ── Calculation Engines (Shared single source of truth) ──
  const {
    totalInvestmentsValue,
    liquidCash,
    totalLoansOwed,
    categoryValues,
    totalAssetsWorth,
    netWorth: netWorthTotal
  } = useMemo(() => {
    return calculateTotalNetWorth({
      investments,
      income,
      expenses,
      loans,
      customAssets,
      customLiabilities,
      categoryOverrides
    });
  }, [investments, income, expenses, loans, customAssets, customLiabilities, categoryOverrides]);

  const debtToAssetRatio = useMemo(() => {
    if (totalAssetsWorth <= 0) return 0;
    return Math.min(100, Math.round((totalLoansOwed / totalAssetsWorth) * 100));
  }, [totalAssetsWorth, totalLoansOwed]);

  // Format currency helpers
  const formatCurrency = (val) => {
    if (isAmountHidden) return "••••••";
    const num = Number(val) || 0;
    if (showExactAmount) {
      return `₹${Math.round(num).toLocaleString('en-IN')}`;
    }
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)} K`;
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  };

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return ASSET_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return ASSET_CATEGORIES.filter(c => c.name.toLowerCase().includes(q));
  }, [searchQuery]);

  const isAllowed = Boolean(isDeveloper || hasActiveSubscription(user));

  if (!mounted) {
    return <div style={{ minHeight: "100vh", background: "var(--bg-color, #f8fafc)" }} />;
  }

  // PREMIUM / SUBSCRIBER GATE
  if (!isAllowed) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-color)",
        color: "var(--text-main)",
        padding: "24px",
        textAlign: "center"
      }}>
        <div style={{
          width: "68px",
          height: "68px",
          borderRadius: "22px",
          background: "rgba(239, 68, 68, 0.12)",
          color: "#ef4444",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "16px"
        }}>
          <Lock size={32} />
        </div>
        <h2 style={{ fontSize: "22px", fontWeight: "700", marginBottom: "8px" }}>Subscriber Feature</h2>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", maxWidth: "340px", marginBottom: "24px", lineHeight: "1.5" }}>
          Total Net Worth tracking is an exclusive Premium & Subscriber feature. Upgrade to unlock full asset & liability tracking.
        </p>
        <button
          onClick={() => safeBack(router, "/dashboard")}
          style={{
            padding: "12px 24px",
            borderRadius: "14px",
            background: "var(--primary-blue)",
            color: "#ffffff",
            fontWeight: "600",
            border: "none",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
        >
          <ArrowLeft size={18} /> Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-color, #f8fafc)",
      color: "var(--text-main, #0f172a)",
      display: "flex",
      flexDirection: "column",
      paddingBottom: "100px"
    }}>
      {/* ── GLOBAL ROUNDED TOP HEADER ── */}
      <div style={{ padding: "16px 16px 0 16px" }}>
        <AppHeader
          title="Total Net Worth"
          subtitle="Assets vs Liabilities Intelligence"
          backHref="/dashboard"
          badge={
            <span style={{
              fontSize: "9px",
              fontWeight: "800",
              padding: "2px 6px",
              borderRadius: "4px",
              background: "linear-gradient(90deg, #6366f1, #a855f7)",
              color: "#ffffff"
            }}>DEV ONLY</span>
          }
          maxWidth="768px"
          rightAction={
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                onClick={handleToggleHidden}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  border: "1px solid var(--border-color, #e2e8f0)",
                  background: "var(--bg-secondary, #f1f5f9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-main)",
                  cursor: "pointer"
                }}
                title={isAmountHidden ? "Show amounts" : "Hide amounts"}
              >
                {isAmountHidden ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <ThemeToggle />
            </div>
          }
        />
      </div>

      <main style={{
        maxWidth: "768px",
        width: "100%",
        margin: "0 auto",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "18px"
      }}>
        {/* ── PREMIUM DARK HERO BANNER ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: "linear-gradient(135deg, #090e24 0%, #1e1b4b 55%, #0f172a 100%)",
            borderRadius: "24px",
            padding: "24px 20px",
            color: "#ffffff",
            boxShadow: "0 16px 36px -10px rgba(99, 102, 241, 0.35)",
            position: "relative",
            overflow: "hidden"
          }}
        >
          {/* Subtle glow orb */}
          <div style={{
            position: "absolute",
            top: "-40px",
            right: "-40px",
            width: "140px",
            height: "140px",
            borderRadius: "50%",
            background: "rgba(99, 102, 241, 0.25)",
            filter: "blur(40px)",
            pointerEvents: "none"
          }} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Shield size={14} color="#818cf8" />
              <span style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "0.08em", color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>
                Total Net Worth
              </span>
            </div>
            <button
              onClick={() => setShowExactAmount(!showExactAmount)}
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: "14px",
                padding: "3px 8px",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              {showExactAmount ? "Compact" : "Full Exact"}
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "36px", fontWeight: "900", margin: 0, letterSpacing: "-0.5px" }}>
              {formatCurrency(netWorthTotal)}
            </h2>
            <span style={{
              fontSize: "11px",
              fontWeight: "700",
              color: netWorthTotal >= 0 ? "#34d399" : "#f87171",
              background: netWorthTotal >= 0 ? "rgba(52, 211, 153, 0.15)" : "rgba(248, 113, 113, 0.15)",
              padding: "2px 8px",
              borderRadius: "20px"
            }}>
              {netWorthTotal >= 0 ? "Positive Wealth" : "Net Deficit"}
            </span>
          </div>

          {/* Asset vs Liability Quick Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <div>
              <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)" }}>Total Assets</span>
              <p style={{ fontSize: "16px", fontWeight: "800", color: "#34d399", margin: "2px 0 0" }}>
                {formatCurrency(totalAssetsWorth)}
              </p>
            </div>
            <div>
              <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)" }}>Total Liabilities</span>
              <p style={{ fontSize: "16px", fontWeight: "800", color: "#f87171", margin: "2px 0 0" }}>
                {formatCurrency(totalLoansOwed)}
              </p>
            </div>
          </div>
        </motion.div>

        {/* ── ASSET ALLOCATION BAR ── */}
        <div style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "20px",
          padding: "16px",
          boxShadow: "var(--shadow-sm)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)" }}>Asset Allocation</span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>7 Asset Classes</span>
          </div>

          <div style={{
            height: "10px",
            borderRadius: "8px",
            display: "flex",
            overflow: "hidden",
            background: "var(--bg-secondary, #e2e8f0)",
            marginBottom: "12px"
          }}>
            {ASSET_CATEGORIES.map(cat => {
              const val = categoryValues[cat.id] || 0;
              const pct = totalAssetsWorth > 0 ? (val / totalAssetsWorth) * 100 : 0;
              if (pct <= 0) return null;
              return (
                <div
                  key={cat.id}
                  style={{
                    width: `${pct}%`,
                    background: cat.color,
                    transition: "width 0.3s ease"
                  }}
                  title={`${cat.name}: ${pct.toFixed(1)}%`}
                />
              );
            })}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px" }}>
            {ASSET_CATEGORIES.filter(cat => (categoryValues[cat.id] || 0) > 0).map(cat => (
              <div key={cat.id} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--text-secondary)" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: cat.color }} />
                <span>{cat.name} ({totalAssetsWorth > 0 ? ((categoryValues[cat.id] / totalAssetsWorth) * 100).toFixed(0) : 0}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── ASSETS VS LIABILITIES SWITCHER ── */}
        <div style={{
          display: "flex",
          background: "var(--bg-secondary, #f1f5f9)",
          padding: "4px",
          borderRadius: "16px"
        }}>
          <button
            onClick={() => {
              hapticLight();
              setActiveView("assets");
            }}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "12px",
              border: "none",
              background: activeView === "assets" ? "var(--primary-blue, #6366f1)" : "transparent",
              color: activeView === "assets" ? "#ffffff" : "var(--text-muted)",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            Assets ({formatCurrency(totalAssetsWorth)})
          </button>
          <button
            onClick={() => {
              hapticLight();
              setActiveView("liabilities");
            }}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "12px",
              border: "none",
              background: activeView === "liabilities" ? "var(--primary-blue, #6366f1)" : "transparent",
              color: activeView === "liabilities" ? "#ffffff" : "var(--text-muted)",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            Liabilities ({formatCurrency(totalLoansOwed)})
          </button>
        </div>

        {/* ── ASSETS VIEW ── */}
        {activeView === "assets" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* Search & Add Bar */}
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <div style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--card-bg, #ffffff)",
                border: "1px solid var(--border-color, #e2e8f0)",
                borderRadius: "14px",
                padding: "8px 14px"
              }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search assets or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: "none",
                    background: "transparent",
                    outline: "none",
                    fontSize: "13px",
                    color: "var(--text-main)",
                    width: "100%"
                  }}
                />
              </div>

              <button
                onClick={() => {
                  hapticLight();
                  setIsAddModalOpen(true);
                }}
                style={{
                  background: "var(--primary-blue, #6366f1)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "14px",
                  padding: "8px 16px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                  whiteSpace: "nowrap"
                }}
              >
                <Plus size={16} /> Add Asset
              </button>
            </div>

            {/* Asset Categories Grid */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {filteredCategories.map(cat => {
                const Icon = cat.icon;
                const val = categoryValues[cat.id] ?? 0;
                const isOverridden = categoryOverrides[cat.id] !== undefined;
                const pct = totalAssetsWorth > 0 ? ((val / totalAssetsWorth) * 100).toFixed(1) : 0;
                const catCustoms = customAssets.filter(a => a.categoryId === cat.id);

                return (
                  <div
                    key={cat.id}
                    style={{
                      background: "var(--card-bg, #ffffff)",
                      border: isOverridden ? "1.5px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color, #e2e8f0)",
                      borderRadius: "18px",
                      padding: "16px",
                      boxShadow: "var(--shadow-sm)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{
                          width: "42px",
                          height: "42px",
                          borderRadius: "12px",
                          background: cat.bg,
                          color: cat.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: "14px", fontWeight: "700", margin: "0 0 2px", color: "var(--text-main)" }}>
                            {cat.name}
                          </h3>
                          <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                            {pct}% of total wealth
                          </p>
                        </div>
                      </div>

                      {/* EDIT OPTION TO THE LEFT OF AMOUNT */}
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <button
                          onClick={() => handleOpenEditCategory(cat, val)}
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "10px",
                            border: "1px solid var(--border-color, #e2e8f0)",
                            background: isOverridden ? "rgba(99, 102, 241, 0.12)" : "var(--bg-secondary, #f1f5f9)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "var(--primary-blue, #6366f1)",
                            cursor: "pointer",
                            transition: "all 0.2s"
                          }}
                          title={`Edit ${cat.name} amount`}
                        >
                          <Edit3 size={15} />
                        </button>

                        <div style={{ textAlign: "right" }}>
                          <p style={{ fontSize: "15px", fontWeight: "800", margin: "0 0 2px", color: "var(--text-main)" }}>
                            {formatCurrency(val)}
                          </p>
                          {(isOverridden || catCustoms.length > 0) && (
                            <span style={{ 
                              fontSize: "10px", 
                              color: isOverridden ? "var(--primary-blue, #6366f1)" : "var(--text-muted)",
                              fontWeight: isOverridden ? "700" : "500"
                            }}>
                              {isOverridden ? "Manual entry" : `${catCustoms.length} custom item${catCustoms.length === 1 ? '' : 's'}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown of custom items under this category */}
                    {catCustoms.length > 0 && (
                      <div style={{ marginTop: "12px", borderTop: "1px solid var(--border-color, #f1f5f9)", paddingTop: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        {catCustoms.map(item => (
                          <div key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", color: "var(--text-secondary)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <span style={{ fontWeight: "600" }}>{item.name}</span>
                              {item.notes && <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>({item.notes})</span>}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontWeight: "700", color: "var(--text-main)" }}>{formatCurrency(item.worth)}</span>
                              <button
                                onClick={() => handleDeleteAsset(item.id)}
                                style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: "2px" }}
                                title="Delete asset"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── LIABILITIES VIEW ── */}
        {activeView === "liabilities" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => {
                  hapticLight();
                  setIsAddLiabilityModalOpen(true);
                }}
                style={{
                  background: "#ef4444",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "14px",
                  padding: "8px 16px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer"
                }}
              >
                <Plus size={16} /> Add Liability / Debt
              </button>
            </div>

            {totalLoansOwed === 0 ? (
              <div style={{
                background: "var(--card-bg, #ffffff)",
                border: "1px solid var(--border-color, #e2e8f0)",
                borderRadius: "18px",
                padding: "32px 20px",
                textAlign: "center"
              }}>
                <CheckCircle2 size={38} color="#10b981" style={{ margin: "0 auto 10px" }} />
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", marginBottom: "4px" }}>
                  Zero Outstanding Debt!
                </h3>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                  You currently have no recorded borrowed loans or pending liabilities.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {/* Expensy Loans */}
                {loans?.filter(l => l.type === "borrowed" && !l.isSettled).map(loan => (
                  <div
                    key={loan.id}
                    style={{
                      background: "var(--card-bg, #ffffff)",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      borderRadius: "18px",
                      padding: "16px",
                      boxShadow: "var(--shadow-sm)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "12px",
                        background: "rgba(239, 68, 68, 0.12)",
                        color: "#ef4444",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}>
                        <Briefcase size={18} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: "14px", fontWeight: "700", margin: "0 0 2px", color: "var(--text-main)" }}>
                          {loan.person || loan.name || "Borrowed Loan"}
                        </h4>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                          Expensy Loan Ledger
                        </p>
                      </div>
                    </div>
                    <p style={{ fontSize: "15px", fontWeight: "800", color: "#ef4444", margin: 0 }}>
                      -{formatCurrency(loan.amount)}
                    </p>
                  </div>
                ))}

                {/* Custom Liabilities */}
                {customLiabilities.map(liab => (
                  <div
                    key={liab.id}
                    style={{
                      background: "var(--card-bg, #ffffff)",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      borderRadius: "18px",
                      padding: "16px",
                      boxShadow: "var(--shadow-sm)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "12px",
                        background: "rgba(239, 68, 68, 0.12)",
                        color: "#ef4444",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}>
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: "14px", fontWeight: "700", margin: "0 0 2px", color: "var(--text-main)" }}>
                          {liab.name}
                        </h4>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                          Custom Liability ({liab.type})
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <p style={{ fontSize: "15px", fontWeight: "800", color: "#ef4444", margin: 0 }}>
                        -{formatCurrency(liab.amount)}
                      </p>
                      <button
                        onClick={() => handleDeleteLiability(liab.id)}
                        style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: "4px" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── WEALTH INTELLIGENCE INSIGHTS CARD ── */}
        <div style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "20px",
          padding: "18px",
          boxShadow: "var(--shadow-sm)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <Sparkles size={16} color="var(--primary-blue)" />
            <h3 style={{ fontSize: "14px", fontWeight: "700", margin: 0, color: "var(--text-main)" }}>
              Net Worth Intelligence
            </h3>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div style={{ background: "var(--bg-secondary, #f8fafc)", padding: "12px", borderRadius: "14px" }}>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Liquid Capital</span>
              <p style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)", margin: "4px 0 0" }}>
                {formatCurrency(liquidCash)}
              </p>
            </div>
            <div style={{ background: "var(--bg-secondary, #f8fafc)", padding: "12px", borderRadius: "14px" }}>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Debt Burden</span>
              <p style={{ fontSize: "15px", fontWeight: "800", color: debtToAssetRatio > 40 ? "#ef4444" : "#10b981", margin: "4px 0 0" }}>
                {debtToAssetRatio}% of Wealth
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* ── EDIT CATEGORY AMOUNT MODAL (Supports 0, 100000, etc.) ── */}
      <AnimatePresence>
        {isEditCategoryModalOpen && editingCategory && (
          <div style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "24px",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: editingCategory.bg,
                    color: editingCategory.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}>
                    <editingCategory.icon size={18} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                      Edit Amount
                    </h3>
                    <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                      {editingCategory.name}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsEditCategoryModalOpen(false)} 
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveCategoryEdit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Total Estimated Amount (₹)
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "14px", fontSize: "16px", fontWeight: "700", color: "var(--text-muted)" }}>
                      ₹
                    </span>
                    <input
                      type="number"
                      placeholder="0"
                      value={editAmountInput}
                      onChange={(e) => setEditAmountInput(e.target.value)}
                      required
                      min="0"
                      style={{
                        width: "100%",
                        padding: "12px 12px 12px 32px",
                        borderRadius: "12px",
                        border: "1.5px solid var(--border-color, #e2e8f0)",
                        background: "var(--bg-secondary, #f8fafc)",
                        color: "var(--text-main)",
                        fontSize: "16px",
                        fontWeight: "700",
                        outline: "none"
                      }}
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {[0, 10000, 50000, 100000, 500000, 1000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditAmountInput(String(preset))}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "10px",
                        border: "1px solid var(--border-color, #e2e8f0)",
                        background: editAmountInput === String(preset) ? "var(--primary-blue, #6366f1)" : "var(--bg-secondary, #f1f5f9)",
                        color: editAmountInput === String(preset) ? "#ffffff" : "var(--text-main)",
                        fontSize: "11px",
                        fontWeight: "700",
                        cursor: "pointer"
                      }}
                    >
                      {preset === 0 ? "₹0" : preset >= 100000 ? `₹${preset / 100000} Lakh` : `₹${(preset / 1000).toLocaleString('en-IN')}k`}
                    </button>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                  {categoryOverrides[editingCategory.id] !== undefined && (
                    <button
                      type="button"
                      onClick={handleResetCategoryEdit}
                      style={{
                        flex: 1,
                        padding: "12px",
                        borderRadius: "14px",
                        background: "var(--bg-secondary, #f1f5f9)",
                        color: "var(--text-main)",
                        fontWeight: "700",
                        fontSize: "13px",
                        border: "1px solid var(--border-color, #e2e8f0)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px"
                      }}
                    >
                      <RotateCcw size={14} /> Reset
                    </button>
                  )}
                  <button
                    type="submit"
                    style={{
                      flex: 2,
                      padding: "12px",
                      borderRadius: "14px",
                      background: "var(--primary-blue, #6366f1)",
                      color: "#ffffff",
                      fontWeight: "700",
                      fontSize: "13px",
                      border: "none",
                      cursor: "pointer"
                    }}
                  >
                    Save Amount
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── ADD CUSTOM ASSET MODAL ── */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "24px",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                  Add Custom Asset
                </h3>
                <button onClick={() => setIsAddModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddAsset} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  >
                    {ASSET_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Asset Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Hyundai Creta, 24K Gold Bar, Flat in Bangalore"
                    value={customAssetName}
                    onChange={(e) => setCustomAssetName(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Current Estimated Worth (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 850000"
                    value={customAssetWorth}
                    onChange={(e) => setCustomAssetWorth(e.target.value)}
                    required
                    min="0"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Purchased in 2024"
                    value={customAssetNotes}
                    onChange={(e) => setCustomAssetNotes(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    marginTop: "8px",
                    padding: "12px",
                    borderRadius: "14px",
                    background: "var(--primary-blue, #6366f1)",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "14px",
                    border: "none",
                    cursor: "pointer"
                  }}
                >
                  Save Asset
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── ADD CUSTOM LIABILITY MODAL ── */}
      <AnimatePresence>
        {isAddLiabilityModalOpen && (
          <div style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "24px",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                  Add Custom Liability
                </h3>
                <button onClick={() => setIsAddLiabilityModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddLiability} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Liability Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Credit Card Balance, Home Loan EMI, Friend Loan"
                    value={liabilityName}
                    onChange={(e) => setLiabilityName(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                    Outstanding Amount (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 45000"
                    value={liabilityAmount}
                    onChange={(e) => setLiabilityAmount(e.target.value)}
                    required
                    min="0"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      border: "1px solid var(--border-color, #e2e8f0)",
                      background: "var(--bg-secondary, #f8fafc)",
                      color: "var(--text-main)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    marginTop: "8px",
                    padding: "12px",
                    borderRadius: "14px",
                    background: "#ef4444",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "14px",
                    border: "none",
                    cursor: "pointer"
                  }}
                >
                  Save Liability
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
