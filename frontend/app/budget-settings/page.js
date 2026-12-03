"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Target, TrendingUp, CheckCircle2, Zap, AlertTriangle, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StorageService } from "../../utils/storage";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { hapticLight, hapticMedium, hapticSuccess } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";

const QUICK_INR = [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000];
const QUICK_USD = [100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000];

function fmt(amount, currency) {
  if (currency === "USD") return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function BudgetSettings() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { budget: currentBudget, expenses } = useData();
  const [currency, setCurrency] = useState("INR");
  const [mounted, setMounted] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setCurrency(localStorage.getItem("expensy_currency") || "INR");
    }
  }, []);

  const quickBudgets = currency === "USD" ? QUICK_USD : QUICK_INR;

  const now = new Date();
  const thisMonthSpent = (expenses || [])
    .filter(e => {
      const d = new Date(e.date || e.createdAt || 0);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  const usagePercent = currentBudget > 0 ? Math.min(100, (thisMonthSpent / currentBudget) * 100) : 0;
  const remaining = currentBudget - thisMonthSpent;

  useEffect(() => { if (!loading && !user) router.replace("/"); }, [user, loading, router]);
  useEffect(() => { if (currentBudget > 0) setInputValue(String(currentBudget)); }, [currentBudget]);

  const handleSave = async () => {
    const parsed = parseFloat(inputValue.replace(/[^0-9.]/g, ""));
    if (!parsed || parsed <= 0) { hapticLight(); return; }
    hapticMedium();
    setSaving(true);
    try {
      await StorageService.setBudget(parsed);
      hapticSuccess();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const newBudget = parseFloat(inputValue.replace(/[^0-9.]/g, "")) || 0;
  const budgetChanged = newBudget !== currentBudget && newBudget > 0;

  if (!mounted || loading || !user) return <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)" }} />;

  const barColor = usagePercent >= 90
    ? "linear-gradient(90deg, #ef4444, #dc2626)"
    : usagePercent >= 70
    ? "linear-gradient(90deg, #f59e0b, #d97706)"
    : "linear-gradient(90deg, #10b981, #059669)";

  const iconBg = usagePercent >= 90
    ? "rgba(239,68,68,0.15)"
    : usagePercent >= 70
    ? "rgba(245,158,11,0.15)"
    : "rgba(16,185,129,0.15)";

  const currSymbol = currency === "USD" ? "$" : "₹";

  return (
    <div style={{
      maxWidth: "540px",
      margin: "0 auto",
      padding: "24px 16px calc(env(safe-area-inset-bottom, 24px) + 80px)",
      minHeight: "100vh",
      background: "var(--bg-color)"
    }}>
      {/* Global Rounded Top Header */}
      <AppHeader
        title="Budget Settings"
        subtitle="Set your monthly spending limit"
        backHref="/profile"
        maxWidth="540px"
      />

      {/* Current month status */}
      {currentBudget > 0 && (
        <div style={{
          background: "var(--card-bg)",
          borderRadius: "24px",
          border: "1px solid var(--border-color)",
          padding: "20px",
          marginBottom: "20px",
          boxShadow: "var(--shadow-sm)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
            <div style={{
              width: "42px", height: "42px", borderRadius: "13px",
              background: iconBg,
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>
              {usagePercent >= 90
                ? <AlertTriangle size={20} color="#ef4444" />
                : usagePercent >= 70
                ? <TrendingUp size={20} color="#f59e0b" />
                : <Wallet size={20} color="var(--primary-green)" />}
            </div>
            <div>
              <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                This Month
              </p>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
                Budget: {fmt(currentBudget, currency)}
              </p>
            </div>
          </div>
          {/* Progress Bar */}
          <div style={{ height: "8px", background: "var(--bg-secondary)", borderRadius: "8px", overflow: "hidden", marginBottom: "10px" }}>
            <div style={{ height: "100%", width: `${usagePercent}%`, background: barColor, borderRadius: "8px", transition: "width 0.5s ease" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Spent: <strong style={{ color: "var(--text-main)" }}>{fmt(thisMonthSpent, currency)}</strong>
            </span>
            <span style={{ fontSize: "12px", color: remaining >= 0 ? "var(--primary-green)" : "#ef4444", fontWeight: "700" }}>
              {remaining >= 0 ? `${fmt(remaining, currency)} left` : `${fmt(Math.abs(remaining), currency)} over budget`}
            </span>
          </div>
        </div>
      )}

      {/* Set Budget Card */}
      <div style={{
        background: "var(--card-bg)",
        borderRadius: "24px",
        border: "1px solid var(--border-color)",
        padding: "20px",
        marginBottom: "20px",
        boxShadow: "var(--shadow-sm)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
          <div style={{
            width: "42px", height: "42px", borderRadius: "13px",
            background: "rgba(59, 130, 246, 0.15)",
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <Target size={20} color="var(--primary-blue)" />
          </div>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
              Set Monthly Budget
            </h3>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
              Your monthly spending limit in {currency}
            </p>
          </div>
        </div>

        {/* Amount Input */}
        <div style={{ position: "relative", marginBottom: "16px" }}>
          <span style={{
            position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)",
            fontSize: "18px", fontWeight: "700", color: "var(--text-muted)"
          }}>
            {currSymbol}
          </span>
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            placeholder="0"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onFocus={() => hapticLight()}
            style={{
              width: "100%",
              padding: "16px 16px 16px 44px",
              fontSize: "24px",
              fontWeight: "800",
              color: "var(--text-main)",
              background: "var(--bg-secondary)",
              border: `2px solid ${budgetChanged ? "var(--primary-blue)" : "var(--border-color)"}`,
              borderRadius: "16px",
              outline: "none",
              boxSizing: "border-box",
              transition: "border-color 0.2s"
            }}
          />
        </div>

        {/* Quick Select Chips */}
        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "10px", fontWeight: "600" }}>
          QUICK SELECT
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
          {quickBudgets.map(amount => {
            const label = currency === "USD"
              ? (amount >= 1000 ? `$${amount / 1000}k` : `$${amount}`)
              : (amount >= 100000 ? `₹${amount / 100000}L` : amount >= 1000 ? `₹${amount / 1000}K` : `₹${amount}`);
            const isSelected = inputValue === String(amount);
            return (
              <button
                key={amount}
                onClick={() => { hapticLight(); setInputValue(String(amount)); }}
                style={{
                  padding: "7px 14px",
                  borderRadius: "20px",
                  border: `1.5px solid ${isSelected ? "var(--primary-blue)" : "var(--border-color)"}`,
                  background: isSelected ? "var(--primary-blue)" : "var(--bg-secondary)",
                  color: isSelected ? "#ffffff" : "var(--text-muted)",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  transition: "all 0.15s"
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving || !budgetChanged}
          style={{
            width: "100%",
            padding: "15px",
            borderRadius: "16px",
            background: saved
              ? "linear-gradient(135deg, #10b981, #059669)"
              : budgetChanged
              ? "linear-gradient(135deg, var(--primary-blue), #3b82f6)"
              : "var(--bg-secondary)",
            color: (saved || budgetChanged) ? "#ffffff" : "var(--text-muted)",
            fontWeight: "700",
            fontSize: "15px",
            border: "none",
            cursor: budgetChanged ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            boxShadow: budgetChanged ? "0 4px 14px rgba(59, 130, 246, 0.3)" : "none",
            transition: "all 0.2s"
          }}
        >
          {saved
            ? <><CheckCircle2 size={18} /> Budget Saved!</>
            : saving
            ? "Saving..."
            : <><Target size={18} /> {budgetChanged ? `Set to ${fmt(newBudget, currency)}` : "Enter a Budget Amount"}</>}
        </button>
      </div>

      {/* Tips */}
      <div style={{
        background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.05))",
        borderRadius: "20px",
        border: "1px solid rgba(99,102,241,0.2)",
        padding: "16px 18px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
          <Zap size={16} color="#6366f1" />
          <p style={{ fontSize: "13px", fontWeight: "700", color: "#6366f1", margin: 0 }}>Budget Tips</p>
        </div>
        <ul style={{ margin: 0, padding: "0 0 0 16px", color: "var(--text-muted)", fontSize: "12px", lineHeight: "1.8" }}>
          <li>Set a realistic budget based on your actual income</li>
          <li>You will get notified when you reach your alert threshold</li>
          <li>Review your budget monthly for best results</li>
          <li>50% needs · 30% wants · 20% savings is a great rule</li>
        </ul>
      </div>
    </div>
  );
}

