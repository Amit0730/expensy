"use client";

import { useState, useEffect, useMemo, memo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, Filter, Trash2, Edit2, Wallet, Banknote, Tag, Clock, Sparkles, Layers, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StorageService } from "../../utils/storage";
import Link from "next/link";
import AddExpenseModal from "../../components/AddExpenseModal";
import AddLoanModal from "../../components/AddLoanModal";
import { useData } from "../../context/DataContext";
import { useAuth, isUserPremium, isUserDeveloper } from "../../context/AuthContext";
import { getAiQuota } from "../../utils/aiQuotaEngine";
import NaturalLanguageInputModal from "../../components/NaturalLanguageInputModal";
import { NotificationService } from "../../utils/notifications";
import { CelebrationService } from "../../utils/celebrations";
import NotificationToast from "../../components/NotificationToast";
import { hapticLight, hapticMedium, hapticHeavy } from "../../utils/haptics";
import PullToRefresh from "../../components/PullToRefresh";
import AppHeader from "../../components/AppHeader";
import { db } from "../../utils/firebase";
import { doc, deleteDoc, getDocs, collection, query, where } from "firebase/firestore";


// Extract Search component to prevent parent re-renders when typing
const SearchInput = memo(({ value, onChange, placeholder }) => (
  <div
    style={{
      background: "var(--card-bg-solid)",
      padding: "10px 14px",
      borderRadius: "12px",
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "16px",
      boxShadow: "var(--shadow-sm)",
    }}
  >
    <Search size={20} color="var(--text-muted)" />
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        border: "none",
        outline: "none",
        fontSize: "14px",
        width: "100%",
        color: "var(--text-main)",
        background: "transparent",
      }}
    />
  </div>
));

SearchInput.displayName = "SearchInput";

const MemoizedAddExpenseModal = memo(AddExpenseModal);
const MemoizedAddLoanModal = memo(AddLoanModal);

const EditExpenseNameModal = memo(({ expense, onClose, onSave }) => {
  const initialName = expense.reason || expense.merchant || expense.title || "";
  const [name, setName] = useState(initialName);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      ...expense,
      reason: trimmed,
      title: trimmed,
      merchant: trimmed
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.65)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        zIndex: 10050,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "var(--card-bg-solid, #ffffff)",
          borderRadius: "24px",
          padding: "24px",
          width: "100%",
          maxWidth: "360px",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
          border: "1px solid var(--border-color)",
          fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <h3 style={{ fontSize: "18px", fontWeight: "800", margin: 0, color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
            <span>✏️</span> Edit Expense Name
          </h3>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 16px" }}>
          Update the name for <strong>₹{parseFloat(expense.amount || 0).toLocaleString("en-IN")}</strong> ({expense.category || "General"})
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
              Expense Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dinner with Friends, Grocery..."
              autoFocus
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: "14px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-secondary)",
                color: "var(--text-main)",
                fontSize: "15px",
                fontWeight: "600",
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "14px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-secondary)",
                color: "var(--text-main)",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer"
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "14px",
                border: "none",
                background: "linear-gradient(135deg, var(--primary-blue, #4f46e5) 0%, #8b5cf6 100%)",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer",
                opacity: name.trim() ? 1 : 0.6
              }}
            >
              Save Name
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

EditExpenseNameModal.displayName = "EditExpenseNameModal";

export default function Expenses() {
  const { t } = useTranslation();
  const router = useRouter();
  const { expenses, budget, loading } = useData(); // Use DataContext
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [backTo, setBackTo] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setBackTo(params.get("backTo") || "");
    }
  }, []);

  const [editingExpense, setEditingExpense] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false); // State for Loan Modal
  const [isFabOpen, setIsFabOpen] = useState(false); // State for FAB Menu

  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  const isDev = isUserDeveloper(user);
  const isPremium = isUserPremium(user) || isDev;
  const voiceQuota = getAiQuota(user, "voiceAiEntries");

  useEffect(() => {
    const handleBackButton = (e) => {
      if (isFabOpen) {
        e.preventDefault();
        setIsFabOpen(false);
      } else if (isAddModalOpen) {
        e.preventDefault();
        setIsAddModalOpen(false);
      } else if (isLoanModalOpen) {
        e.preventDefault();
        setIsLoanModalOpen(false);
      } else if (editingExpense) {
        e.preventDefault();
        setEditingExpense(null);
      } else if (showClearConfirm) {
        e.preventDefault();
        setShowClearConfirm(false);
      } else {
        e.preventDefault();
        if (backTo) {
          router.push(backTo);
        } else {
          router.push("/dashboard");
        }
      }
    };
    window.addEventListener("app-back-button", handleBackButton);
    return () => window.removeEventListener("app-back-button", handleBackButton);
  }, [isFabOpen, isAddModalOpen, isLoanModalOpen, editingExpense, showClearConfirm, backTo, router]);

  const handleRefresh = async () => {
    if (user?.isGuest) {
      window.dispatchEvent(new Event("data-updated"));
    }
  };

  const filteredExpenses = useMemo(() => {
    const list = expenses || [];
    if (!searchTerm) return list;
    const lower = searchTerm.toLowerCase();
    return list.filter(
      (e) =>
        (e.reason || "").toLowerCase().includes(lower) ||
        (e.amount || "").toString().includes(lower) ||
        (e.category || "").toLowerCase().includes(lower)
    );
  }, [searchTerm, expenses]);

  // loadExpenses function completely removed


  const confirmDelete = (id) => {
    setDeletingId(id);
  };

  const handleDelete = async () => {
    if (deletingId) {
      setIsDeleting(true);
      console.log("DELETE: Starting delete for ID:", deletingId);
      try {
        // ── 1. Get the expense before deleting so we can read its groupId ──
        const allExpenses = await StorageService.getExpenses();
        const expenseToDelete = allExpenses.find(e => String(e.id) === String(deletingId));

        // ── 2. Delete from local storage ──
        await StorageService.deleteExpense(deletingId);
        console.log("DELETE: StorageService.deleteExpense triggered");

        // ── 3. If this expense was linked to a group split, cascade delete from Firestore ──
        if (expenseToDelete) {
          try {
            if (expenseToDelete.groupId && expenseToDelete.groupExpenseId) {
              // Direct link via stored groupId + groupExpenseId
              await deleteDoc(doc(db, "groups", expenseToDelete.groupId, "expenses", expenseToDelete.groupExpenseId));
              console.log("DELETE: Cascade removed group expense", expenseToDelete.groupExpenseId, "from group", expenseToDelete.groupId);
            } else if (expenseToDelete.groupId) {
              // Has groupId but no groupExpenseId — try by personal expense ID
              await deleteDoc(doc(db, "groups", expenseToDelete.groupId, "expenses", String(deletingId)));
              console.log("DELETE: Removed from group", expenseToDelete.groupId);
            } else {
              // Fallback — search all groups the user is in for a group expense with personalExpenseId matching this id
              const { getDoc: getFirestoreDoc } = await import("firebase/firestore");
              const groupsSnap = await getDocs(
                query(collection(db, "groups"), where("memberIds", "array-contains", user?.uid || ""))
              );
              const deletePromises = groupsSnap.docs.map(async (groupDoc) => {
                // Search group expenses for one with personalExpenseId == deletingId
                const groupExpensesSnap = await getDocs(
                  query(collection(db, "groups", groupDoc.id, "expenses"), where("personalExpenseId", "==", String(deletingId)))
                );
                const byDirect = await getFirestoreDoc(doc(db, "groups", groupDoc.id, "expenses", String(deletingId)));
                const allToDelete = [...groupExpensesSnap.docs.map(d => d.ref)];
                if (byDirect.exists()) allToDelete.push(byDirect.ref);
                await Promise.all(allToDelete.map(ref => deleteDoc(ref)));
                if (allToDelete.length) console.log("DELETE: Cascade removed", allToDelete.length, "group expense(s) from", groupDoc.id);
              });
              await Promise.all(deletePromises);
            }
          } catch (groupErr) {
            console.warn("DELETE: Could not cascade delete from group:", groupErr.message);
            // Non-fatal — personal expense is already deleted
          }
        }

      } catch (error) {
        console.error("Failed to delete expense:", error);
        alert(t('failed_delete_expense') + ": " + error.message);
      } finally {
        setDeletingId(null);
        setIsDeleting(false);
      }
    }
  };

  const handleEdit = (expense) => {
    console.log("EDIT: Opening edit modal for:", expense);
    setEditingExpense(expense);
  };

  const handleUpdate = useMemo(() => async (updatedExpense) => {
    console.log("UPDATE: Starting update for:", updatedExpense);
    try {
      await StorageService.updateExpense(updatedExpense);
      console.log("UPDATE: StorageService.updateExpense triggered");

      setEditingExpense(null);
      CelebrationService.triggerSuccess();

      const toastMsg = `Updated ₹${updatedExpense.amount} for ${updatedExpense.reason || updatedExpense.category || "Expense"}`;

      setNotification({
        message: toastMsg,
        type: "success",
        title: t('success') || "Success"
      });

      // Immediate native notification
      NotificationService.sendNotification(
        `Expense Updated for ${user?.name || "You"} 📝`,
        toastMsg
      ).catch(e => console.error("Notification failed", e));
    } catch (error) {
      console.error("Failed to update expense:", error);
      alert(t('failed_save_expense', "Failed to update expense"));
    }
  }, [t]);


  const handleAdd = useMemo(() => async (newExpense) => {
    try {
      const expenseId = Date.now().toString() + "_" + Math.random().toString(36).substring(2, 11);
      const expenseWithId = { ...newExpense, id: expenseId };
      await StorageService.saveExpense(expenseWithId);
      setIsAddModalOpen(false);
      CelebrationService.triggerSuccess();

      const toastMsg = `Added ₹${newExpense.amount} for ${newExpense.reason || newExpense.category || "Expense"}`;

      setNotification({
        message: toastMsg,
        type: "success",
        title: t('success') || "Success"
      });

      // Immediate native notification
      NotificationService.sendNotification(
        `Expense Added for ${user?.name || "You"} 💸`,
        toastMsg
      ).catch(e => console.error("Notification failed", e));

      // Check Budget Alert
      if (user && budget > 0 && typeof NotificationService.checkBudget === "function") {
        const threshold = user.notificationThreshold || 95;
        NotificationService.checkBudget(newExpense.amount, budget, threshold).catch(e => console.error("Budget check failed", e));
      }
    } catch (error) {
      console.error("Failed to add expense:", error);
      alert(t('failed_save_expense', "Failed to add expense"));
    }
  }, [budget, t, user]);

  const handleAddLoan = useMemo(() => async (newLoan) => {
    try {
      const loanId = Date.now().toString() + "_" + Math.random().toString(36).substring(2, 11);
      const loanWithId = { ...newLoan, id: loanId };

      StorageService.saveLoan(loanWithId).catch(e => console.error("Save loan failed", e));

      // 1. Schedule future reminders if enabled
      if (newLoan.enableNotification) {
        NotificationService.scheduleLoanReminder(loanWithId).catch(e => console.error("Schedule reminder failed", e));
      }

      setIsLoanModalOpen(false);
      CelebrationService.triggerSuccess();

      const toastMsg = `Added ₹${newLoan.amount} borrowed from ${newLoan.source}`;

      setNotification({
        message: toastMsg,
        type: "success",
        title: t('success') || "Success"
      });

      // 2. Immediate native notification (feedback)
      NotificationService.sendNotification(
        `Loan Recorded for ${user?.name || "You"} 🤝`,
        toastMsg
      ).catch(e => console.error("Notification failed", e));
    } catch (error) {
      console.error("Failed to add loan:", error);
      alert(t('failed_save_loan') || "Failed to add loan");
    }
  }, [t]);

  // Group by date
  const groupedExpenses = useMemo(() => {
    return filteredExpenses.reduce((groups, expense) => {
      let dateLabel;
      try {
        const d = new Date(expense.date);
        if (isNaN(d.getTime())) {
          dateLabel = t('unknown_date') || "Unknown Date";
        } else {
          dateLabel = d.toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
        }
      } catch (e) {
        dateLabel = t('unknown_date') || "Unknown Date";
      }

      if (!groups[dateLabel]) {
        groups[dateLabel] = [];
      }
      groups[dateLabel].push(expense);
      return groups;
    }, {});
  }, [filteredExpenses, t]);



  const groupExpensesByBatch = (items) => {
    const groupsMap = new Map();
    (items || []).forEach((exp) => {
      const key = exp.batchId
        ? `batch_${exp.batchId}`
        : exp.createdAt && exp.createdAt.length >= 16
          ? `time_${exp.date || ''}_${exp.time || ''}_${exp.createdAt.slice(0, 16)}`
          : `time_${exp.date || ''}_${exp.time || exp.id}`;

      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key).push(exp);
    });
    return Array.from(groupsMap.values());
  };

  const handleClearAll = async () => {
    try {
      await StorageService.clearExpenses();
      setShowClearConfirm(false);
    } catch (error) {
      console.error("Failed to clear expenses:", error);
      alert(t('failed_clear_expenses'));
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-color)", display: "flex", flexDirection: "column" }}>
      {/* Global Rounded Top Header */}
      <div style={{ padding: "16px 16px 0 16px" }}>
        <AppHeader
          title={t('all_expenses') || "All Expenses"}
          backHref={backTo || "/dashboard"}
          maxWidth="640px"
          rightAction={
            mounted && (expenses || []).length > 0 ? (
              <button
                type="button"
                aria-label="Clear all expenses"
                onClick={() => { hapticHeavy(); setShowClearConfirm(true); }}
                style={{
                  background: "rgba(239, 68, 68, 0.12)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  color: "#ef4444",
                  cursor: "pointer",
                  padding: "6px 10px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                <Trash2 size={14} />
              </button>
            ) : null
          }
        />
      </div>

      <PullToRefresh onRefresh={handleRefresh}>
        <div
          style={{
            padding: "16px",
            paddingTop: "8px",
            paddingBottom: "100px", // spacing for bottom navigation bar
            background: "var(--bg-color)",
            minHeight: "100vh",
          }}
        >

      {/* Voice & AI Expense Entry for Premium / Developer users */}
      {mounted && (isPremium || isDev) && (
        <div style={{ marginBottom: "14px" }}>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setShowVoiceModal(true);
            }}
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(168, 85, 247, 0.12) 100%)",
              border: "1.5px solid rgba(99, 102, 241, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(99, 102, 241, 0.08)",
              textAlign: "left"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "34px",
                height: "34px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #6366f1, #a855f7)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                <Sparkles size={17} />
              </div>
              <div>
                <div style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>
                  Voice &amp; AI Expense Entry
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                  {isDev || voiceQuota.isUnlimited || voiceQuota.remaining === Infinity
                    ? "Unlimited entries this month"
                    : `${voiceQuota.remaining} entries left this month`}
                </div>
              </div>
            </div>
            <span style={{
              fontSize: "11px",
              fontWeight: "800",
              padding: "4px 10px",
              borderRadius: "10px",
              background: "var(--primary-blue, #6366f1)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              gap: "4px"
            }}>
              🎙️ Use Voice
            </span>
          </button>
        </div>
      )}

      <SearchInput
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder={t('search_expenses')}
      />

      {/* List */}
      {!mounted || loading ? (
        // Skeleton shimmer — shows instantly, not a blocking spinner
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "8px" }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} style={{
              height: "72px",
              borderRadius: "16px",
              background: "var(--card-bg-solid)",
              overflow: "hidden",
              position: "relative"
            }}>
              <div style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)",
                animation: "shimmer 1.2s infinite"
              }} />
            </div>
          ))}
          <style>{`@keyframes shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }`}</style>
        </div>
      ) : Object.keys(groupedExpenses).length === 0 ? (
        <div
          style={{
            textAlign: "center",
            marginTop: "48px",
            color: "var(--text-muted)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px"
          }}
        >
          <p style={{ margin: 0, fontSize: "15px", fontWeight: "600", color: "var(--text-secondary)" }}>
            {t('no_expenses_found')}
          </p>
          <button
            onClick={() => { hapticLight(); setIsAddModalOpen(true); }}
            style={{
              padding: "12px 24px",
              borderRadius: "999px",
              background: "linear-gradient(135deg, var(--primary-blue) 0%, #8b5cf6 100%)",
              color: "white",
              border: "none",
              fontWeight: "700",
              fontSize: "14px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "var(--shadow-md)"
            }}
          >
            <span style={{ fontSize: "18px" }}>+</span> Add Expense Now
          </button>
        </div>
      ) : (
        Object.entries(groupedExpenses).map(([date, items]) => {
          const batchGroups = groupExpensesByBatch(items);
          return (
            <div key={date} style={{ marginBottom: "24px" }}>
              <h3
                style={{
                  fontSize: "13px",
                  color: "var(--text-muted)",
                  marginBottom: "8px",
                  fontWeight: "600",
                }}
              >
                {date}
              </h3>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {batchGroups.map((group, groupIdx) => {
                  const isBatch = group.length > 1;
                  const mainExpense = group[0];
                  const totalBatchSum = isBatch ? group.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0) : parseFloat(mainExpense.amount || 0);
                  const foundMerchant = group.find(e => e.merchant && e.merchant.trim() !== "")?.merchant;
                  const displayTitle = foundMerchant || (isBatch ? (mainExpense.title || mainExpense.reason || "Itemized Receipt") : (mainExpense.merchant || mainExpense.reason || mainExpense.title || "Expense"));

                  return (
                    <div
                      key={`group-${groupIdx}-${mainExpense.id}`}
                      onClick={() => {
                        hapticLight();
                        router.push(
                          `/expense-details?id=${mainExpense.id}&backTo=${encodeURIComponent(
                            backTo
                          )}`
                        );
                      }}
                      style={{
                        background: "var(--card-bg-solid)",
                        padding: "14px 16px",
                        borderRadius: "16px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        boxShadow: "var(--shadow-sm)",
                        border: "1px solid var(--border-color, rgba(0, 0, 0, 0.06))",
                        cursor: "pointer",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "16px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "12px",
                            background: "var(--bg-secondary)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "18px",
                          }}
                        >
                          {mainExpense.merchant ? "🏪" : (
                            mainExpense.category === "General"
                              ? mainExpense.imagePath || mainExpense.image
                                ? "✨"
                                : "✍️"
                              : {
                                  Food: "🍔",
                                  Travel: "🚕",
                                  Shopping: "🛍️",
                                  Bills: "📄",
                                  Entertainment: "🎬",
                                  Health: "💊",
                                  Sports: "🏋️",
                                  Education: "📚",
                                }[mainExpense.category] || "📦"
                          )}
                        </div>
                        <div>
                          <h4
                            style={{
                              fontSize: "16px",
                              fontWeight: "700",
                              marginBottom: "4px",
                              color: "var(--text-main)",
                            }}
                          >
                            {displayTitle}
                          </h4>
                          <p
                            style={{
                              fontSize: "12px",
                              color: "var(--text-muted)",
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              margin: 0,
                            }}
                          >
                            <span>{mainExpense.category}</span>
                            <span>•</span>
                            <Clock size={12} style={{ opacity: 0.7 }} />
                            <span>{mainExpense.time}</span>
                            {isBatch && (
                              <>
                                <span>•</span>
                                <span style={{ fontSize: "11px", fontWeight: "800", color: "#6366f1", background: "rgba(99, 102, 241, 0.1)", padding: "1px 6px", borderRadius: "6px" }}>
                                  {group.length} items
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "16px",
                            fontWeight: "800",
                            color:
                              "var(--user-data-color, var(--text-main))",
                          }}
                        >
                          ₹{totalBatchSum.toLocaleString("en-IN")}
                        </span>
                        <button
                          type="button"
                          aria-label="Edit expense"
                          onClick={(e) => {
                            e.stopPropagation();
                            hapticLight();
                            handleEdit(mainExpense);
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: "4px",
                            color: "var(--primary-blue)",
                          }}
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete expense"
                          onClick={async (e) => {
                            e.stopPropagation();
                            hapticHeavy();
                            if (confirm("Delete this expense transaction?")) {
                              for (const exp of group) {
                                await StorageService.deleteExpense(exp.id);
                              }
                            }
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: "4px",
                            color: "#ef4444",
                          }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}

        </div>
      </PullToRefresh>

      {/* Edit Expense Name Modal */}
      {editingExpense && (
        <EditExpenseNameModal
          expense={editingExpense}
          onClose={() => setEditingExpense(null)}
          onSave={handleUpdate}
        />
      )}

      {/* Add Expense Modal */}
      {isAddModalOpen && (
        <MemoizedAddExpenseModal
          isOpen={true}
          onClose={() => setIsAddModalOpen(false)}
          onSave={handleAdd}
        />
      )}

      {/* Add Loan Modal */}
      {isLoanModalOpen && (
        <MemoizedAddLoanModal
          isOpen={true}
          onClose={() => setIsLoanModalOpen(false)}
          onSave={handleAddLoan}
        />
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10050,
          }}
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            style={{
              background: "var(--card-bg-solid)",
              padding: "24px",
              borderRadius: "24px",
              width: "80%",
              maxWidth: "320px",
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                marginBottom: "12px",
              }}
            >
              {t('clear_all_expenses_title')}
            </h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
              {t('clear_all_expenses_desc')}
            </p>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={() => setShowClearConfirm(false)}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "none",
                  background: "var(--bg-secondary)",
                  color: "var(--text-color)",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                {t('cancel_btn')}
              </button>
              <button
                onClick={handleClearAll}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#ef4444",
                  color: "white",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                {t('clear_all')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10050,
          }}
          onClick={() => !isDeleting && setDeletingId(null)}
        >
          <div
            style={{
              background: "var(--card-bg-solid)",
              padding: "24px",
              borderRadius: "24px",
              width: "80%",
              maxWidth: "320px",
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                marginBottom: "12px",
              }}
            >
              {t('delete_expense_title')}
            </h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
              {t('delete_expense_desc')}
            </p>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={() => setDeletingId(null)}
                disabled={isDeleting}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "none",
                  background: "var(--bg-secondary)",
                  color: "var(--text-color)",
                  fontWeight: "600",
                  cursor: isDeleting ? "not-allowed" : "pointer",
                  opacity: isDeleting ? 0.5 : 1
                }}
              >
                {t('cancel_btn')}
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#ef4444",
                  color: "white",
                  fontWeight: "600",
                  cursor: isDeleting ? "not-allowed" : "pointer",
                  opacity: isDeleting ? 0.5 : 1
                }}
              >
                {isDeleting ? t('deleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}


      
      {/* Notification Toast */}
      {notification && (
        <NotificationToast
          message={notification.message}
          type={notification.type}
          title={notification.title}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Voice & AI Natural Language Expense Entry Modal */}
      <NaturalLanguageInputModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
      />
    </div>
  );
}
