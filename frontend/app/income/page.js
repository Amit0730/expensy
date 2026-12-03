"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, Plus, Wallet, ArrowLeft, Trash2, Calendar } from "lucide-react";
import { StorageService, roundCurrency, parseLocalDate } from "../../utils/storage";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useRef } from "react";
import AppHeader from "../../components/AppHeader";

const INCOME_TYPES = ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"];

const TYPE_COLORS = {
    Salary: "var(--primary-blue)",
    Freelance: "#10b981",
    Business: "#f59e0b",
    Investment: "var(--primary-blue)",
    Gift: "#ec4899",
    Other: "#6b7280",
};

export default function IncomePage() {
    const { user, loading: authLoading } = useAuth();
    const { income: contextIncomes, addIncome: ctxAddIncome, deleteIncome: ctxDeleteIncome } = useData();
    const [incomes, setIncomes] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);

    // Form state
    const [amount, setAmount] = useState("");
    const [source, setSource] = useState("Salary");
    const [note, setNote] = useState("");
    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [saving, setSaving] = useState(false);
    const isSubmittingRef = useRef(false);

    // Load saved incomes from StorageService
    const loadIncomes = async () => {
        try {
            const list = await StorageService.getIncomes();
            setIncomes(list || []);
        } catch (e) {
            console.error("Failed to load incomes:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (authLoading) return;
        loadIncomes();
    }, [authLoading, user?.uid]);

    useEffect(() => {
        const handleUpdate = () => loadIncomes();
        window.addEventListener("storage-updated", handleUpdate);
        window.addEventListener("data-updated", handleUpdate);
        return () => {
            window.removeEventListener("storage-updated", handleUpdate);
            window.removeEventListener("data-updated", handleUpdate);
        };
    }, []);

    const handleAdd = async () => {
        if (isSubmittingRef.current) return;
        const parsedAmount = roundCurrency(amount);
        if (parsedAmount <= 0) return;

        isSubmittingRef.current = true;
        setSaving(true);

        try {
            const entry = {
                id: "inc_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
                amount: parsedAmount,
                source,
                note: (note || "").trim(),
                date: date || new Date().toISOString().split("T")[0],
                createdAt: new Date().toISOString()
            };

            if (ctxAddIncome) {
                await ctxAddIncome(entry);
            } else {
                await StorageService.saveIncome(entry);
            }

            setAmount(""); 
            setNote(""); 
            setSource("Salary");
            setDate(new Date().toISOString().split("T")[0]);
            setShowForm(false);
            await loadIncomes();
        } catch (e) {
            console.error("Failed to add income:", e);
        } finally {
            isSubmittingRef.current = false;
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (ctxDeleteIncome) {
            await ctxDeleteIncome(id);
        } else {
            await StorageService.deleteIncome(id);
        }
        await loadIncomes();
    };

    const totalIncome = incomes.reduce((s, i) => s + (roundCurrency(i.amount) || 0), 0);
    const thisMonthIncomes = incomes.filter(i => {
        const d = parseLocalDate(i.date);
        const n = new Date();
        return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    });
    const thisMonthTotal = thisMonthIncomes.reduce((s, i) => s + (roundCurrency(i.amount) || 0), 0);

    if (authLoading || loading) {
        return (
            <div style={{ minHeight: "100vh", background: "var(--bg-color)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                Loading...
            </div>
        );
    }

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg-color)", paddingBottom: "100px" }}>
            {/* Global Rounded Top Header */}
            <div style={{ padding: "16px 16px 0 16px" }}>
              <AppHeader
                title="Income Tracker"
                subtitle="Track salary & other income"
                backHref="/dashboard"
                maxWidth="640px"
                rightAction={
                  <button
                    type="button"
                    onClick={() => setShowForm(true)}
                    style={{
                      background: "var(--primary-blue)",
                      border: "none",
                      borderRadius: "50%",
                      width: "36px",
                      height: "36px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: "white",
                      boxShadow: "var(--shadow-sm)"
                    }}
                    title="Add Income"
                  >
                    <Plus size={18} />
                  </button>
                }
              />
            </div>

            <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {/* Summary Cards */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div style={{ background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", borderRadius: "18px", padding: "18px" }}>
                        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "11px", margin: "0 0 4px" }}>This Month</p>
                        <p style={{ color: "white", fontSize: "22px", fontWeight: "800", margin: 0 }}>₹{thisMonthTotal.toLocaleString("en-IN")}</p>
                        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "11px", margin: "4px 0 0" }}>{thisMonthIncomes.length} entries</p>
                    </div>
                    <div style={{ background: "var(--card-bg)", borderRadius: "18px", padding: "18px", border: "1px solid var(--border-color)" }}>
                        <p style={{ color: "var(--text-muted)", fontSize: "11px", margin: "0 0 4px" }}>Total Income</p>
                        <p style={{ color: "var(--text-main)", fontSize: "22px", fontWeight: "800", margin: 0 }}>₹{totalIncome.toLocaleString("en-IN")}</p>
                        <p style={{ color: "var(--text-muted)", fontSize: "11px", margin: "4px 0 0" }}>{incomes.length} total</p>
                    </div>
                </div>

                {/* Income List */}
                {loading ? null : incomes.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "48px 20px" }}>
                        <TrendingUp size={48} color="var(--text-muted)" style={{ opacity: 0.3, marginBottom: "12px" }} />
                        <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>No income entries yet</p>
                        <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Tap + to record your first income</p>
                    </div>
                ) : (
                    <div style={{ background: "var(--card-bg)", borderRadius: "18px", overflow: "hidden", border: "1px solid var(--border-color)" }}>
                        {incomes.map((inc, i) => (
                            <motion.div
                                key={inc.id}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.04 }}
                                style={{ display: "flex", alignItems: "center", gap: "12px", padding: "14px 16px", borderBottom: i < incomes.length - 1 ? "1px solid var(--border-color)" : "none" }}
                            >
                                <div style={{ width: "38px", height: "38px", borderRadius: "12px", background: `${TYPE_COLORS[inc.source] || "#6b7280"}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                    <Wallet size={16} color={TYPE_COLORS[inc.source] || "#6b7280"} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <p style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{inc.source}</p>
                                    {inc.note && <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inc.note}</p>}
                                    <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0", display: "flex", alignItems: "center", gap: "3px" }}>
                                        <Calendar size={9} /> {new Date(inc.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                    </p>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                                    <span style={{ fontSize: "16px", fontWeight: "800", color: "#10b981" }}>+₹{inc.amount.toLocaleString("en-IN")}</span>
                                    <button onClick={() => handleDelete(inc.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px" }}>
                                        <Trash2 size={13} color="var(--text-muted)" />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Income Sheet */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowForm(false)}
                        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1000, display: "flex", alignItems: "flex-end" }}
                    >
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 28, stiffness: 380 }}
                            onClick={e => e.stopPropagation()}
                            style={{ width: "100%", background: "var(--card-bg)", borderRadius: "24px 24px 0 0", padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <h3 style={{ fontSize: "18px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>Add Income</h3>
                                <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>✕</button>
                            </div>

                            {/* Amount */}
                            <input
                                type="number"
                                inputMode="decimal"
                                placeholder="Amount (₹)"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                style={{ border: "1.5px solid var(--border-color)", borderRadius: "14px", padding: "14px 16px", fontSize: "20px", fontWeight: "700", color: "var(--text-main)", background: "var(--bg-color)", outline: "none", width: "100%" }}
                            />

                            {/* Source chips */}
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                {INCOME_TYPES.map(t => (
                                    <button key={t} onClick={() => setSource(t)} style={{ padding: "7px 16px", borderRadius: "20px", fontSize: "12px", fontWeight: source === t ? "700" : "500", color: source === t ? "white" : "var(--text-muted)", background: source === t ? (TYPE_COLORS[t] || "var(--primary-blue)") : "var(--bg-color)", border: `1.5px solid ${source === t ? (TYPE_COLORS[t] || "var(--primary-blue)") : "var(--border-color)"}`, cursor: "pointer" }}>
                                        {t}
                                    </button>
                                ))}
                            </div>

                            {/* Note */}
                            <input
                                type="text"
                                placeholder="Note (optional)"
                                value={note}
                                onChange={e => setNote(e.target.value)}
                                style={{ border: "1.5px solid var(--border-color)", borderRadius: "14px", padding: "12px 16px", fontSize: "14px", color: "var(--text-main)", background: "var(--bg-color)", outline: "none", width: "100%" }}
                            />

                            {/* Date */}
                            <input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                style={{ border: "1.5px solid var(--border-color)", borderRadius: "14px", padding: "12px 16px", fontSize: "14px", color: "var(--text-main)", background: "var(--bg-color)", outline: "none", width: "100%" }}
                            />

                            <button
                                onClick={handleAdd}
                                disabled={saving || !amount}
                                style={{ background: "linear-gradient(135deg,var(--primary-blue),var(--primary-purple))", border: "none", borderRadius: "16px", padding: "16px", color: "white", fontSize: "16px", fontWeight: "700", cursor: "pointer", opacity: !amount ? 0.5 : 1 }}
                            >
                                Save Income
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
