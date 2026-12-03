"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Calendar, Clock, DollarSign, Image as ImageIcon, Edit, Trash2, ShoppingBag, Users, CheckCircle2, Sparkles, Crown, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StorageService } from "../../utils/storage";
import { useData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import Card from "../../components/Card";
import AddExpenseModal from "../../components/AddExpenseModal";
import MarqueeText from "../../components/MarqueeText";
import AppHeader from "../../components/AppHeader";
import { safeBack } from "../../utils/navigation";
import { AdMobService } from "../../utils/admob";
import { analyzeExpenseContext } from "../../utils/aiExpenseAdviser";
import { hasEntitlement, ENTITLEMENTS } from "../../utils/entitlements";

function ExpenseDetailsContent() {
    const { t } = useTranslation();
    const searchParams = useSearchParams();
    const id = searchParams.get("id");
    const backTo = searchParams.get("backTo") || "";
    const router = useRouter();
    const { expenses, budget, loading } = useData();
    const { user } = useAuth();
    const [expense, setExpense] = useState(null);
    const [imageSrc, setImageSrc] = useState(null);
    const [loadingImage, setLoadingImage] = useState(false);

    // Edit/Delete State
    const [showEditModal, setShowEditModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (!id) {
            setExpense(null);
            setNotFound(true);
            return;
        }
        const found = expenses.find((e) => e.id?.toString() === id);
        if (found) {
            setExpense(found);
            setNotFound(false);
            return;
        }
        setExpense(null);
        setNotFound(false);
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const stored = await StorageService.getExpenses();
                if (!active) return;
                const match = Array.isArray(stored) ? stored.find((e) => e.id?.toString() === id) : null;
                if (match) {
                    setExpense(match);
                    setNotFound(false);
                } else {
                    setNotFound(true);
                }
            } catch (_) {
                if (active) setNotFound(true);
            }
        }, 500);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [expenses, loading, id]);

    useEffect(() => {
        const loadImage = async () => {
            const imgKey = expense?.imagePath || expense?.receiptImage || expense?.image || expense?.photoURL || expense?.billPhoto || expense?.receipt || expense?.photo;
            if (imgKey) {
                if (typeof imgKey === "string" && (imgKey.startsWith("data:") || imgKey.startsWith("http"))) {
                    setImageSrc(imgKey);
                    setLoadingImage(false);
                    return;
                }
                setLoadingImage(true);
                try {
                    const src = await StorageService.readImage(imgKey);
                    if (src && (src.startsWith("data:") || src.startsWith("http"))) {
                        setImageSrc(src);
                    } else {
                        // Fallback check if any property has a raw base64 string
                        const fallbackData = Object.values(expense).find(v => typeof v === "string" && v.startsWith("data:image"));
                        setImageSrc(fallbackData || null);
                    }
                } catch (error) {
                    console.error("Failed to load image", error);
                    const fallbackData = Object.values(expense).find(v => typeof v === "string" && v.startsWith("data:image"));
                    setImageSrc(fallbackData || null);
                } finally {
                    setLoadingImage(false);
                }
            } else {
                const fallbackData = expense ? Object.values(expense).find(v => typeof v === "string" && v.startsWith("data:image")) : null;
                setImageSrc(fallbackData || null);
                setLoadingImage(false);
            }
        };
        loadImage();
    }, [expense]);

    useEffect(() => {
        const handleBackButton = (e) => {
            e.preventDefault();
            router.push(`/expenses?backTo=${encodeURIComponent(backTo)}`);
        };
        window.addEventListener("app-back-button", handleBackButton);
        return () => window.removeEventListener("app-back-button", handleBackButton);
    }, [backTo, router]);

    // ── Derive Multi-Items List ────────────────────────────────────────────────
    const itemsList = useMemo(() => {
        if (!expense) return [];

        // Direct items array attached to expense object
        if (Array.isArray(expense.items) && expense.items.length > 0) {
            return expense.items.map(item => ({
                name: item.title || item.name || item.reason || "Item",
                amount: parseFloat(item.amount || item.price || 0)
            }));
        }

        // Batch items shared across expenses via batchId
        if (expense.batchId && Array.isArray(expenses)) {
            const batchMembers = expenses.filter(e => e.batchId === expense.batchId);
            if (batchMembers.length > 1) {
                return batchMembers.map(item => ({
                    name: item.reason || item.title || "Item",
                    amount: parseFloat(item.amount || 0),
                    id: item.id
                }));
            }
        }

        return [];
    }, [expense, expenses]);

    const displayTitle = useMemo(() => {
        if (!expense) return "Expense Title";
        if (expense.merchant && expense.merchant.trim() !== "") return expense.merchant;
        if (expense.storeName && expense.storeName.trim() !== "") return expense.storeName;
        if (expense.store && expense.store.trim() !== "") return expense.store;
        if (expense.vendor && expense.vendor.trim() !== "") return expense.vendor;

        if (itemsList.length > 1 || expense.batchId) {
            return expense.title || expense.reason || "Itemized Receipt";
        }

        return expense.title || expense.reason || expense.merchant || "Expense Title";
    }, [expense, itemsList]);

    const totalItemsAmount = useMemo(() => {
        if (itemsList.length > 0) {
            return itemsList.reduce((sum, item) => sum + (item.amount || 0), 0);
        }
        return expense?.amount || 0;
    }, [itemsList, expense]);

    const aiAnalysis = useMemo(() => {
        if (!expense) return null;
        return analyzeExpenseContext({
            title: expense.reason || expense.title || expense.merchant || "",
            amount: totalItemsAmount || expense.amount || 0,
            currentCategory: expense.category || "General",
            user,
            expenses,
            budget
        });
    }, [expense, totalItemsAmount, user, expenses, budget]);

    // ── Derive Split Details ──────────────────────────────────────────────────
    const splitInfo = useMemo(() => {
        if (!expense) return null;

        if (expense.splitDetails) {
            return expense.splitDetails;
        }

        if (expense.splitWith || expense.groupName || expense.splits) {
            const groupName = expense.groupName || expense.splitWith || "Group Split";
            const totalAmount = expense.totalBatchAmount || totalItemsAmount || expense.amount || 0;
            const perPersonShare = expense.splitAmount !== undefined
                ? expense.splitAmount
                : (expense.splits && Object.values(expense.splits).length > 0
                    ? Object.values(expense.splits)[0]
                    : totalAmount / 2);

            let rawSplitMembers = expense.splitMembers || expense.selectedMembers || [];
            if (typeof rawSplitMembers[0] === 'object' && rawSplitMembers[0].name) {
                rawSplitMembers = rawSplitMembers.map(m => m.name);
            } else if (rawSplitMembers.length === 0 && expense.splitWith) {
                rawSplitMembers = [expense.splitWith];
            }

            let rawDodgeMembers = expense.dodgeMembers || expense.dodgedMembers || [];
            if (typeof rawDodgeMembers[0] === 'object' && rawDodgeMembers[0].name) {
                rawDodgeMembers = rawDodgeMembers.map(m => m.name);
            }

            return {
                groupName,
                totalAmount,
                perPersonShare,
                splitMembers: rawSplitMembers.map(name => typeof name === 'string' ? { name, amount: perPersonShare, isDodging: false } : name),
                dodgeMembers: rawDodgeMembers.map(name => typeof name === 'string' ? { name, amount: 0, isDodging: true } : name),
                splits: expense.splits || {},
                paidByName: expense.paidByName || "You"
            };
        }

        return null;
    }, [expense, totalItemsAmount]);

    const handleDelete = async () => {
        if (!confirm(t('delete_confirm_msg'))) return;

        setIsDeleting(true);
        try {
            router.push(`/expenses?backTo=${encodeURIComponent(backTo)}`);
            await StorageService.deleteExpense(id);
            AdMobService.showInterstitial().catch(() => {});
        } catch (error) {
            console.error("Failed to delete expense", error);
            alert("Failed to delete expense");
            setIsDeleting(false);
        }
    };

    const handleUpdate = async (updatedData) => {
        try {
            await StorageService.updateExpense(updatedData);
            setExpense({ ...expense, ...updatedData });
            setShowEditModal(false);
        } catch (error) {
            console.error("Failed to update expense", error);
            alert("Failed to update expense");
        }
    };

    if ((loading || !expense) && !isDeleting) {
        const fallbackBack = backTo ? `/expenses?backTo=${encodeURIComponent(backTo)}` : "/expenses";
        const isMissing = !id || notFound;
        return (
            <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)" }}>
                <AppHeader
                    title={t('expense_details') || "Expense Details"}
                    backHref={fallbackBack}
                    maxWidth="640px"
                />
                <div style={{ maxWidth: "420px", margin: "48px auto", textAlign: "center", padding: "28px 20px", background: "var(--card-bg)", borderRadius: "20px", border: "1px solid var(--border-color)" }}>
                    <p style={{ color: "var(--text-muted)", margin: "0 0 18px", fontSize: "14px", fontWeight: "600" }}>
                        {!id
                            ? (t('no_expense_id') || "No expense ID selected.")
                            : isMissing
                                ? "Expense record not found or already deleted."
                                : (t('loading') || "Loading...")}
                    </p>
                    {isMissing && (
                        <button
                            type="button"
                            onClick={() => safeBack(router, fallbackBack)}
                            style={{
                                padding: "11px 20px",
                                borderRadius: "14px",
                                border: "none",
                                background: "var(--primary-blue, #6366f1)",
                                color: "#ffffff",
                                fontWeight: "700",
                                fontSize: "13px",
                                cursor: "pointer"
                            }}
                        >
                            Back to Expenses
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)", paddingBottom: "100px" }}>
            {/* Global Rounded Top Header */}
            <AppHeader
                title={t('expense_details') || "Expense Details"}
                backHref={`/expenses?backTo=${encodeURIComponent(backTo)}`}
                maxWidth="640px"
                rightAction={
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            type="button"
                            onClick={() => setShowEditModal(true)}
                            style={{
                                background: "var(--bg-secondary)",
                                border: "1px solid var(--border-color)",
                                width: "36px",
                                height: "36px",
                                borderRadius: "50%",
                                cursor: "pointer",
                                color: "var(--primary-blue)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                            title={t('edit')}
                        >
                            <Edit size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isDeleting}
                            style={{
                                background: "rgba(239, 68, 68, 0.12)",
                                border: "1px solid rgba(239, 68, 68, 0.25)",
                                width: "36px",
                                height: "36px",
                                borderRadius: "50%",
                                cursor: "pointer",
                                color: "#ef4444",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                            title={t('delete')}
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                }
            />

            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

                {/* Store / Expense Title Pill Card (Matching Image 1 Copy) */}
                <div
                    style={{
                        background: "rgba(99, 102, 241, 0.08)",
                        border: "1.5px solid rgba(99, 102, 241, 0.25)",
                        borderRadius: "18px",
                        padding: "12px 18px",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        boxShadow: "0 2px 8px rgba(99, 102, 241, 0.05)"
                    }}
                >
                    <div style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "10px",
                        background: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "18px",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.06)"
                    }}>
                        🏪
                    </div>
                    <span style={{ fontSize: "16px", fontWeight: "800", color: "#6366f1", letterSpacing: "-0.2px" }}>
                        {displayTitle}
                    </span>
                </div>

                {/* Main Amount Card */}
                <div
                    style={{
                        background: "var(--card-bg)",
                        padding: "24px",
                        borderRadius: "24px",
                        textAlign: "center",
                        boxShadow: "var(--shadow-sm)",
                    }}
                >
                    <div style={{ fontSize: "40px", fontWeight: "800", color: "var(--text-main)", marginBottom: "8px" }}>
                        ₹{(totalItemsAmount || expense?.amount || 0).toLocaleString('en-IN')}
                    </div>
                    <div
                        style={{
                            display: "inline-block",
                            marginTop: "8px",
                            padding: "6px 14px",
                            background: "var(--bg-secondary)",
                            borderRadius: "12px",
                            fontSize: "14px",
                            fontWeight: "600",
                            color: "var(--text-main)",
                        }}
                    >
                        {expense?.category}
                    </div>
                </div>

                {/* AI Expense Advisor Spending Context Card */}
                {aiAnalysis && (
                    <div style={{
                        background: aiAnalysis.isLocked 
                            ? "rgba(245, 158, 11, 0.08)" 
                            : "linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(245, 158, 11, 0.08) 100%)",
                        border: aiAnalysis.isLocked 
                            ? "1px dashed rgba(245, 158, 11, 0.3)" 
                            : "1px solid rgba(99, 102, 241, 0.2)",
                        borderRadius: "20px",
                        padding: "16px 18px",
                        boxShadow: "var(--shadow-sm)"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                {aiAnalysis.isLocked ? <Crown size={16} color="#f59e0b" /> : <Sparkles size={16} color="#6366f1" />}
                                <h4 style={{ fontSize: "14px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                                    {aiAnalysis.isLocked ? "AI Spending Advisor" : "AI Spending Context"}
                                </h4>
                            </div>
                            {aiAnalysis.isLocked ? (
                                <Link 
                                    href="/subscriptions" 
                                    style={{ fontSize: "11px", fontWeight: "800", color: "#f59e0b", textDecoration: "none", display: "flex", alignItems: "center", gap: "3px" }}
                                >
                                    Full Premium <ArrowRight size={11} />
                                </Link>
                            ) : (
                                aiAnalysis.pacingTag && (
                                    <span style={{
                                        fontSize: "10px",
                                        fontWeight: "800",
                                        padding: "2px 8px",
                                        borderRadius: "6px",
                                        background: aiAnalysis.pacingTag === "Budget Warning" ? "rgba(239, 68, 68, 0.15)" : "rgba(99, 102, 241, 0.15)",
                                        color: aiAnalysis.pacingTag === "Budget Warning" ? "#ef4444" : "#6366f1"
                                    }}>
                                        {aiAnalysis.pacingTag}
                                    </span>
                                )
                            )}
                        </div>

                        {aiAnalysis.isLocked ? (
                            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>
                                Unlock automated AI category comparisons, spending pace context, and real-time budget forecasting with Full Premium.
                            </p>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                {aiAnalysis.observation && (
                                    <p style={{ fontSize: "12.5px", color: "var(--text-main)", margin: 0, fontWeight: "600", lineHeight: "1.4" }}>
                                        {aiAnalysis.observation}
                                    </p>
                                )}
                                {aiAnalysis.advice && (
                                    <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: 0, lineHeight: "1.4" }}>
                                        {aiAnalysis.advice}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Multi-Item / Receipt Breakdown Section */}
                {itemsList.length > 0 && (
                    <div
                        style={{
                            background: "var(--card-bg)",
                            padding: "20px",
                            borderRadius: "24px",
                            boxShadow: "var(--shadow-sm)",
                            border: "1px solid var(--border-color, rgba(226, 232, 240, 0.8))",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "rgba(99, 102, 241, 0.12)", color: "var(--primary-blue, #6366f1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <ShoppingBag size={20} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 2px" }}>
                                        Receipt Items ({itemsList.length})
                                    </h3>
                                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                                        Itemized list with prices
                                    </p>
                                </div>
                            </div>
                            <span style={{ fontSize: "12px", fontWeight: "800", background: "rgba(16, 185, 129, 0.12)", color: "#10b981", padding: "4px 10px", borderRadius: "999px" }}>
                                Total: ₹{totalItemsAmount.toLocaleString("en-IN")}
                            </span>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {itemsList.map((item, index) => (
                                <div
                                    key={index}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        padding: "12px 14px",
                                        borderRadius: "16px",
                                        background: "var(--bg-secondary, rgba(248, 250, 252, 0.8))",
                                        border: "1px solid var(--border-color, rgba(226, 232, 240, 0.6))",
                                    }}
                                >
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: 0, overflow: "hidden", marginRight: "12px" }}>
                                        <span style={{ width: "24px", height: "24px", borderRadius: "8px", background: "var(--card-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "800", color: "var(--text-muted)", flexShrink: 0 }}>
                                            {index + 1}
                                        </span>
                                        <div style={{ flex: "1 1 0%", minWidth: 0, width: "0px", overflow: "hidden" }}>
                                            <MarqueeText
                                                text={item.name}
                                                speed={28}
                                                style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-main)" }}
                                            />
                                        </div>
                                    </div>
                                    <span style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)", flexShrink: 0 }}>
                                        ₹{item.amount.toLocaleString("en-IN")}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Info Grid (Date & Time) */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <Card>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                            <Calendar size={20} color="var(--primary-blue)" />
                            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{t('date')}</span>
                            <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-main)" }}>
                                {expense?.date ? new Date(expense.date).toLocaleDateString() : ""}
                            </span>
                        </div>
                    </Card>
                    <Card>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                            <Clock size={20} color="var(--primary-purple)" />
                            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{t('time')}</span>
                            <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-main)" }}>
                                {expense?.time ? expense.time : expense?.date ? new Date(expense.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                            </span>
                        </div>
                    </Card>
                </div>

                {/* Receipt Image */}
                {imageSrc ? (
                    <div
                        style={{
                            background: "var(--card-bg)",
                            padding: "24px",
                            borderRadius: "24px",
                            boxShadow: "var(--shadow-sm)",
                        }}
                    >
                        <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: "var(--text-main)" }}>
                            <ImageIcon size={20} />
                            {t('receipt_photo') || "Receipt / Bill Photo"}
                        </h3>
                        {loadingImage ? (
                            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                                {t('loading_image') || "Loading bill image..."}
                            </div>
                        ) : (
                            <img
                                src={imageSrc}
                                alt="Receipt / Bill"
                                onError={() => setImageSrc(null)}
                                style={{ width: "100%", borderRadius: "16px", objectFit: "cover", maxHeight: "450px" }}
                            />
                        )}
                    </div>
                ) : (
                    <div
                        style={{
                            background: "var(--card-bg)",
                            padding: "24px",
                            borderRadius: "24px",
                            textAlign: "center",
                            color: "var(--text-muted)",
                            boxShadow: "var(--shadow-sm)",
                        }}
                    >
                        {t('no_receipt_attached') || "No receipt/bill photo attached"}
                    </div>
                )}

                {/* Split Expense Breakdown Card (Shown at the bottom if split) */}
                {splitInfo && (
                    <div
                        style={{
                            background: "var(--card-bg)",
                            padding: "20px",
                            borderRadius: "24px",
                            boxShadow: "var(--shadow-sm)",
                            border: "1.5px solid rgba(99, 102, 241, 0.3)",
                        }}
                    >
                        {/* Header */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <Users size={20} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 2px" }}>
                                        Bill Split Details
                                    </h3>
                                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                                        {splitInfo.groupName ? `Group: ${splitInfo.groupName}` : "Shared Bill"}
                                    </p>
                                </div>
                            </div>
                            <span style={{ fontSize: "11px", fontWeight: "800", background: "rgba(99, 102, 241, 0.12)", color: "var(--primary-blue, #6366f1)", padding: "4px 10px", borderRadius: "999px" }}>
                                🤝 SPLIT
                            </span>
                        </div>

                        {/* Details Grid */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                            <div style={{ background: "var(--bg-secondary)", padding: "12px", borderRadius: "14px", border: "1px solid var(--border-color)" }}>
                                <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", fontWeight: "600" }}>Paid By</span>
                                <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>
                                    {splitInfo.paidByName || "You"}
                                </span>
                            </div>
                            <div style={{ background: "var(--bg-secondary)", padding: "12px", borderRadius: "14px", border: "1px solid var(--border-color)" }}>
                                <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", fontWeight: "600" }}>Per Person Share</span>
                                <span style={{ fontSize: "14px", fontWeight: "800", color: "#10b981" }}>
                                    ₹{splitInfo.perPersonShare ? splitInfo.perPersonShare.toLocaleString("en-IN") : "0"}
                                </span>
                            </div>
                        </div>

                        {/* Member Breakdown List */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                Group Members &amp; Amounts
                            </span>

                            {/* Split Members */}
                            {splitInfo.splitMembers && splitInfo.splitMembers.map((m, idx) => {
                                const memberName = typeof m === "string" ? m : (m.name || m.email || `Member ${idx + 1}`);
                                const memberAmount = typeof m === "object" && m.amount !== undefined ? m.amount : splitInfo.perPersonShare;

                                return (
                                    <div
                                        key={`split-${idx}`}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "10px 14px",
                                            borderRadius: "14px",
                                            background: "rgba(16, 185, 129, 0.08)",
                                            border: "1px solid rgba(16, 185, 129, 0.2)",
                                        }}
                                    >
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <span style={{ fontSize: "14px" }}>🤝</span>
                                            <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>
                                                {memberName}
                                            </span>
                                        </div>
                                        <span style={{ fontSize: "14px", fontWeight: "800", color: "#10b981" }}>
                                            ₹{memberAmount ? memberAmount.toLocaleString("en-IN") : "0"}
                                        </span>
                                    </div>
                                );
                            })}

                            {/* Dodged Members */}
                            {splitInfo.dodgeMembers && splitInfo.dodgeMembers.map((m, idx) => {
                                const memberName = typeof m === "string" ? m : (m.name || m.email || `Member ${idx + 1}`);

                                return (
                                    <div
                                        key={`dodge-${idx}`}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "10px 14px",
                                            borderRadius: "14px",
                                            background: "rgba(239, 68, 68, 0.06)",
                                            border: "1px solid rgba(239, 68, 68, 0.2)",
                                        }}
                                    >
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <span style={{ fontSize: "14px" }}>🛡️</span>
                                            <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>
                                                {memberName} <span style={{ fontSize: "11px", fontWeight: "600", color: "#ef4444" }}>(Dodged)</span>
                                            </span>
                                        </div>
                                        <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-muted)" }}>
                                            ₹0
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

            </div>

            {showEditModal && (
                <AddExpenseModal
                    initialData={expense}
                    onClose={() => setShowEditModal(false)}
                    onSave={handleUpdate}
                />
            )}
        </div>
    );
}

export default function ExpenseDetails() {
    const { t } = useTranslation();
    return (
        <Suspense fallback={<div>{t('loading')}</div>}>
            <ExpenseDetailsContent />
        </Suspense>
    );
}
