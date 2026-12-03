"use client";

import { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Users, Receipt, CheckCircle2, CircleDashed, Send, Globe, DollarSign, Wallet } from "lucide-react";
import { safeBack } from "../../utils/navigation";
import { useRouter } from "next/navigation";
import { StorageService } from "../../utils/storage";
import { hapticLight, hapticMedium, hapticHeavy } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";

const CURRENCIES = [
  { code: "INR", symbol: "₹", rate: 1 },
  { code: "USD", symbol: "$", rate: 0.012 },
  { code: "EUR", symbol: "€", rate: 0.011 },
  { code: "GBP", symbol: "£", rate: 0.0094 },
  { code: "AED", symbol: "AED ", rate: 0.044 },
  { code: "CAD", symbol: "CA$", rate: 0.016 },
  { code: "AUD", symbol: "A$", rate: 0.018 }
];

export default function SplitBillsPage() {
  const router = useRouter();
  const { expenses } = useData();
  const [selectedCurrency, setSelectedCurrency] = useState(CURRENCIES[0]);

  // Filter split expenses
  const splitExpenses = useMemo(() => {
    return expenses.filter(e => e.splitWith && e.splitWith.trim() !== "");
  }, [expenses]);

  const totalOwedToYouINR = useMemo(() => {
    return splitExpenses.reduce((sum, exp) => {
      const isSettled = exp.splitWith.includes("(Settled)");
      if (isSettled) return sum;
      const amt = exp.splitAmount !== undefined ? exp.splitAmount : exp.amount / 2;
      return sum + Number(amt);
    }, 0);
  }, [splitExpenses]);

  const convertedTotal = (totalOwedToYouINR * selectedCurrency.rate).toLocaleString(undefined, {
    maximumFractionDigits: 2
  });

  const handleMarkSettled = async (exp) => {
    try {
      const updatedSplitWith = exp.splitWith.includes("(Settled)") 
        ? exp.splitWith.replace(" (Settled)", "") 
        : `${exp.splitWith} (Settled)`;
      
      await StorageService.updateExpense({ ...exp, splitWith: updatedSplitWith });
    } catch (error) {
      console.error("Failed to mark settled", error);
    }
  };

  const handleUPIPay = (personName, amount) => {
    hapticHeavy();
    // Default UPI string format
    const upiUri = `upi://pay?pa=amitkumarsingh24688@okicici&pn=${encodeURIComponent(personName)}&am=${amount}&cu=INR&tn=Expensy%20Settlement`;
    window.location.href = upiUri;
  };

  const pendingSplits = splitExpenses.filter(e => !e.splitWith.includes("(Settled)"));
  const settledSplits = splitExpenses.filter(e => e.splitWith.includes("(Settled)"));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-color)", paddingBottom: "120px" }}>
      {/* Global Rounded Top Header */}
      <div style={{ padding: "16px 16px 0 16px" }}>
        <AppHeader
          title="Split Bills"
          icon={<Users size={20} color="#10b981" />}
          backHref="/dashboard"
          maxWidth="640px"
          rightAction={
            <div style={{ display: "flex", alignItems: "center", gap: "4px", background: "var(--bg-secondary)", padding: "4px 8px", borderRadius: "12px", border: "1px solid var(--border-color)" }}>
              <Globe size={14} color="var(--primary-blue)" />
              <select
                value={selectedCurrency.code}
                onChange={(e) => {
                  hapticLight();
                  const curr = CURRENCIES.find(c => c.code === e.target.value);
                  if (curr) setSelectedCurrency(curr);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-main)",
                  fontSize: "12px",
                  fontWeight: "700",
                  outline: "none",
                  cursor: "pointer"
                }}
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code} style={{ background: "var(--card-bg)" }}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
          }
        />
      </div>

      <div style={{ padding: "20px" }}>
        
        {/* Total Owed Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: "linear-gradient(135deg,#10b981,#059669)", borderRadius: "24px", padding: "24px", color: "white", marginBottom: "24px", boxShadow: "0 8px 16px rgba(16,185,129,0.2)" }}>
          <p style={{ fontSize: "13px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", margin: "0 0 6px", opacity: 0.8 }}>Total Owed to You</p>
          <h2 style={{ fontSize: "36px", fontWeight: "800", margin: "0 0 16px" }}>
            {selectedCurrency.symbol}{convertedTotal}
          </h2>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ fontSize: "13px", margin: 0, opacity: 0.9 }}>From {pendingSplits.length} pending split(s)</p>
            <span style={{ fontSize: "11px", background: "rgba(255,255,255,0.2)", padding: "2px 8px", borderRadius: "8px", fontWeight: "700" }}>
              UPI Direct Supported
            </span>
          </div>
        </motion.div>

        {/* Pending Splits */}
        <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 16px" }}>Pending Splits</h3>
        {pendingSplits.length === 0 ? (
          <div style={{ textAlign: "center", padding: "30px 20px", background: "var(--card-bg)", borderRadius: "16px", marginBottom: "24px" }}>
            <Receipt size={32} color="var(--text-muted)" style={{ marginBottom: "12px", opacity: 0.5 }} />
            <p style={{ color: "var(--text-main)", fontSize: "15px", fontWeight: "600", margin: "0 0 4px" }}>No pending splits</p>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>You're all settled up!</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
            {pendingSplits.map((exp, i) => {
              const inrAmt = exp.splitAmount !== undefined ? exp.splitAmount : exp.amount / 2;
              const convertedAmt = (inrAmt * selectedCurrency.rate).toLocaleString(undefined, { maximumFractionDigits: 2 });
              return (
                <motion.div key={exp.id || i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} style={{ background: "var(--card-bg)", padding: "16px", borderRadius: "16px", display: "flex", alignItems: "center", gap: "14px", border: "1px solid var(--border-color)" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "rgba(16,185,129,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Users size={20} color="#10b981" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{exp.splitWith}</p>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                      owes for <strong>{exp.productName || exp.category}</strong>
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontSize: "16px", fontWeight: "800", color: "#10b981", margin: "0 0 4px" }}>
                      {selectedCurrency.symbol}{convertedAmt}
                    </p>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                      <button onClick={() => handleUPIPay(exp.splitWith, inrAmt)} style={{ background: "rgba(99,102,241,0.1)", border: "none", color: "var(--primary-blue)", fontSize: "11px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "3px", padding: "3px 8px", borderRadius: "8px" }}>
                        <Send size={11} /> UPI Pay
                      </button>
                      <button onClick={() => { hapticMedium(); handleMarkSettled(exp); }} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "11px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "3px", padding: 0 }}>
                        <CircleDashed size={12} /> Settle
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Settled Splits */}
        {settledSplits.length > 0 && (
          <>
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 16px" }}>Settled</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {settledSplits.map((exp, i) => {
                const inrAmt = exp.splitAmount !== undefined ? exp.splitAmount : exp.amount / 2;
                const convertedAmt = (inrAmt * selectedCurrency.rate).toLocaleString(undefined, { maximumFractionDigits: 2 });
                return (
                  <motion.div key={exp.id || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: "var(--bg-secondary)", padding: "16px", borderRadius: "16px", display: "flex", alignItems: "center", gap: "14px", opacity: 0.7 }}>
                    <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "var(--bg-color)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <CheckCircle2 size={20} color="var(--text-muted)" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-muted)", margin: "0 0 2px", textDecoration: "line-through" }}>{exp.splitWith.replace(" (Settled)", "")}</p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>{exp.productName || exp.category}</p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-muted)", margin: "0 0 4px" }}>
                        {selectedCurrency.symbol}{convertedAmt}
                      </p>
                      <button onClick={() => { hapticLight(); handleMarkSettled(exp); }} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "11px", cursor: "pointer", padding: 0 }}>
                        Undo
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
