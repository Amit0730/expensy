"use client";

import { useState, useEffect, useMemo, memo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, Trash2, Plus, HandCoins, Edit2, Calendar, Bell, BellOff, CheckCircle2 } from "lucide-react";
import { StorageService } from "../../utils/storage";
import Link from "next/link";
import AddLoanModal from "../../components/AddLoanModal";
import { useData } from "../../context/DataContext";
import LoanInsights from "../../components/LoanInsights";
import { useTranslation } from "react-i18next";
import NotificationToast from "../../components/NotificationToast";
import { NotificationService } from "../../utils/notifications";
import { CelebrationService } from "../../utils/celebrations";
import { useAuth } from "../../context/AuthContext";
import PullToRefresh from "../../components/PullToRefresh";
import AppHeader from "../../components/AppHeader";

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

const MemoizedAddLoanModal = memo(AddLoanModal);

export default function Loans() {
    const { t } = useTranslation();
    const router = useRouter();
    const { loans, loading } = useData(); // Use DataContext
    const [searchTerm, setSearchTerm] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [editingLoan, setEditingLoan] = useState(null);
    const [notification, setNotification] = useState(null); // Add notification state
    const { user } = useAuth();

    const handleToggleNotification = async (loan) => {
        if (!loan) return;
        const newStatus = !loan.enableNotification;
        const updated = { ...loan, enableNotification: newStatus };

        try {
            await StorageService.updateLoan(updated);
            if (newStatus) {
                NotificationService.scheduleLoanReminder(updated).catch(e => console.error(e));
            } else {
                NotificationService.cancelLoanReminder(updated.id).catch(e => console.error(e));
            }
            CelebrationService.triggerSuccess();
            setNotification({
                message: newStatus ? `Reminders enabled for ${loan.source || loan.personName}` : `Reminders disabled for ${loan.source || loan.personName}`,
                type: "success",
                title: newStatus ? "Reminders Enabled 🔔" : "Reminders Disabled 🔕"
            });
        } catch (err) {
            console.error("Failed to toggle loan notification:", err);
        }
    };

    const handleTogglePaidStatus = async (loan) => {
        if (!loan) return;
        const isPaid = loan.status === "paid" || loan.status === "settled";
        const newStatus = isPaid ? "active" : "paid";
        const updated = {
            ...loan,
            status: newStatus,
            paidDate: newStatus === "paid" ? new Date().toISOString().slice(0, 10) : null
        };

        try {
            await StorageService.updateLoan(updated);
            if (newStatus === "paid") {
                NotificationService.cancelLoanReminder(updated.id).catch(() => {});
                CelebrationService.triggerSuccess();
                setNotification({
                    message: `🎉 Loan of ₹${loan.amount} (${loan.source || loan.personName}) marked as Paid! Saved in history.`,
                    type: "success",
                    title: "Loan Settled! 💸"
                });
            } else {
                setNotification({
                    message: `Reopened loan of ₹${loan.amount} as Pending.`,
                    type: "info",
                    title: "Loan Status Updated"
                });
            }
        } catch (err) {
            console.error("Failed to update loan status:", err);
        }
    };

    const handleRefresh = async () => {
        if (user?.isGuest) {
            window.dispatchEvent(new Event("data-updated"));
        }
    };

    const filteredLoans = useMemo(() => {
        if (!searchTerm) return loans;
        const lower = searchTerm.toLowerCase();
        return loans.filter(
            (l) =>
                (l.source || "").toLowerCase().includes(lower) ||
                (l.amount || "").toString().includes(lower)
        );
    }, [searchTerm, loans]);

    // loadLoans function removed


    const handleSaveLoan = useMemo(() => async (newLoan) => {
        try {
            const loanId = Date.now().toString() + "_" + Math.random().toString(36).substring(2, 11);
            const loanWithId = { ...newLoan, id: loanId };

            StorageService.saveLoan(loanWithId).catch(e => console.error("Save loan failed", e));

            // 1. Schedule future reminders if enabled
            if (newLoan.enableNotification) {
                NotificationService.scheduleLoanReminder(loanWithId).catch(e => console.error("Schedule reminder failed", e));
            }

            setShowAddModal(false);
            CelebrationService.triggerSuccess();

            const toastMsg = `Added ₹${newLoan.amount} borrowed from ${newLoan.source}`;

            setNotification({
                message: toastMsg,
                type: "success",
                title: t('success') || "Success"
            });

            // 2. Immediate native notification (feedback)
            await NotificationService.sendNotification(
                "Loan Recorded for {{name}} 🤝",
                toastMsg
            );
        } catch (error) {
            console.error("Failed to save loan:", error);
            alert(t('failed_save_loan') + ": " + error.message);
        }
    }, [t]);

    const handleEdit = (loan) => {
        setEditingLoan(loan);
    };

    const handleUpdate = useMemo(() => async (updatedLoan) => {
        console.log("UPDATE: Starting loan update for:", updatedLoan);
        try {
            StorageService.updateLoan(updatedLoan).catch(e => console.error("Update loan failed", e));

            // Re-schedule reminders
            if (updatedLoan.enableNotification) {
                NotificationService.scheduleLoanReminder(updatedLoan).catch(e => console.error("Schedule reminder failed", e));
            } else {
                NotificationService.cancelLoanReminder(updatedLoan.id).catch(e => console.error("Cancel reminder failed", e));
            }

            const toastMsg = `Updated loan for ₹${updatedLoan.amount} from ${updatedLoan.source}`;

            setNotification({
                message: toastMsg,
                type: "success",
                title: t('success') || "Success"
            });

            // Immediate native notification
            await NotificationService.sendNotification(
                "Loan Updated for {{name}} 🤝",
                toastMsg
            );
        } catch (error) {
            console.error("Failed to update loan:", error);
            alert(t('failed_update_loan') + ": " + error.message);
        } finally {
            setEditingLoan(null);
        }
    }, [t]);

    const confirmDelete = (id) => {
        setDeletingId(id);
    };

    // Need to implement deleteLoan in StorageService if not exists, 
    // but for now let's assume we fetch all, filter and save all back? 
    // Or add a delete method. Checking storage.js suggests we might need to add it or do it manually here.
    // Ideally, update StorageService. But to be safe, let's just do:
    // getLoans -> filter -> saveLoans (need a setter provided by StorageService? No, usually distinct methods).
    // I'll check storage.js content shortly, but usually it has deleteExpense. If it lacks deleteLoan, I'll add it.
    // For this step I will implement it assuming StorageService.deleteLoan exists or I'll implement a polyfill here.

    const handleDelete = async () => {
        if (deletingId) {
            setIsDeleting(true);
            console.log("DELETE: Starting loan delete for ID:", deletingId);
            try {
                await StorageService.deleteLoan(deletingId);
                console.log("DELETE: Loan deleted triggered");
                // Context updates automatically
            } catch (error) {
                console.error("Failed to delete loan:", error);
                alert(t('failed_delete_loan') + ": " + error.message);
            } finally {
                setDeletingId(null);
                setIsDeleting(false);
            }
        }
    };

    // Group by date
    const groupedLoans = useMemo(() => {
        return filteredLoans.reduce((groups, loan) => {
            const rawDate = loan.takenDate || loan.date;
            let dateLabel;
            try {
                const d = new Date(rawDate);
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
            groups[dateLabel].push(loan);
            return groups;
        }, {});
    }, [filteredLoans, t]);

    const [showClearConfirm, setShowClearConfirm] = useState(false);

    const handleClearAll = async () => {
        try {
            StorageService.clearLoans().catch(e => console.error("Clear loans failed", e));
            setShowClearConfirm(false);
            // Context normally updates automatically if onSnapshot is used, 
            // but clearLoans might need manual trigger or wait for snapshot.
            // Since we use onSnapshot in DataContext, it should propagate.
        } catch (error) {
            console.error("Failed to clear loans:", error);
            alert(t('failed_clear_loans'));
        }
    };

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg-color)", display: "flex", flexDirection: "column" }}>
            {/* Global Rounded Top Header */}
            <div style={{ padding: "16px 16px 0 16px" }}>
              <AppHeader
                title={t('your_borrowed') || "Loan Ledger"}
                backHref="/dashboard"
                maxWidth="640px"
                rightAction={
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {loans.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(true)}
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
                    )}
                    <button
                      type="button"
                      onClick={() => setShowAddModal(true)}
                      style={{
                        background: "var(--primary-blue)",
                        color: "white",
                        border: "none",
                        borderRadius: "50%",
                        width: "36px",
                        height: "36px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        boxShadow: "var(--shadow-sm)"
                      }}
                      title="Add Loan"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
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

            {/* Insights */}
            <LoanInsights loans={loans} />

            <SearchInput
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder={t('search_borrowed')}
            />

            {/* List */}
            {loading ? (
                <div style={{ textAlign: "center", marginTop: "48px", color: "var(--text-muted)" }}>
                    <p>{t('loading') || "Loading..."}</p>
                </div>
            ) : Object.keys(groupedLoans).length === 0 ? (
                <div
                    style={{
                        textAlign: "center",
                        marginTop: "48px",
                        color: "var(--text-muted)",
                    }}
                >
                    <p>{t('no_borrowed_found')}</p>
                </div>
            ) : (
                Object.entries(groupedLoans).map(([date, items]) => (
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
                            {items.map((loan, index) => (
                                <div
                                    key={loan.id || index}
                                    onClick={() => router.push(`/loan-details?id=${loan.id}`)}
                                    style={{
                                        background: "var(--card-bg-solid)",
                                        padding: "14px 16px",
                                        borderRadius: "18px",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "10px",
                                        boxShadow: "var(--shadow-sm)",
                                        border: "1px solid var(--border-color)",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease"
                                    }}
                                >
                                    {/* Top Row: Avatar Icon + Source Name on Left, Amount on Right */}
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                                            <div
                                                style={{
                                                    width: "38px",
                                                    height: "38px",
                                                    borderRadius: "12px",
                                                    background: (loan.status === "paid" || loan.status === "settled") ? "rgba(16, 185, 129, 0.12)" : "var(--bg-secondary)",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    color: (loan.status === "paid" || loan.status === "settled") ? "#10b981" : "var(--primary-blue)",
                                                    flexShrink: 0
                                                }}
                                            >
                                                <HandCoins size={20} />
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <h4
                                                    style={{
                                                        fontSize: "15.5px",
                                                        fontWeight: "700",
                                                        color: "var(--text-main)",
                                                        margin: 0,
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis",
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {loan.source}
                                                </h4>
                                            </div>
                                        </div>

                                        {/* Amount */}
                                        <span
                                            style={{
                                                fontSize: "18px",
                                                fontWeight: "800",
                                                color: (loan.status === "paid" || loan.status === "settled") ? "#10b981" : "var(--user-data-color, var(--primary-red))",
                                                flexShrink: 0
                                            }}
                                        >
                                            ₹{loan.amount}
                                        </span>
                                    </div>

                                    {/* Bottom Row: Dates on Left & Action Buttons (Paid, Bell, Edit, Trash) on Right */}
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            flexWrap: "wrap",
                                            gap: "8px",
                                            paddingTop: "8px",
                                            borderTop: "1px solid var(--border-color)"
                                        }}
                                    >
                                        {/* Dates */}
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                            <span style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "3px 7px",
                                                background: "var(--bg-secondary)",
                                                borderRadius: "6px",
                                                fontSize: "11px",
                                                color: "var(--text-muted)",
                                                fontWeight: "500"
                                            }}>
                                                <Calendar size={11} style={{ opacity: 0.7 }} />
                                                <span>{t('taken')}: {loan.takenDate || loan.date}</span>
                                            </span>

                                            <span style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "3px 7px",
                                                background: "rgba(59, 130, 246, 0.08)",
                                                borderRadius: "6px",
                                                fontSize: "11px",
                                                color: "var(--primary-blue)",
                                                fontWeight: "600"
                                            }}>
                                                <Calendar size={11} />
                                                <span>{t('pay')}: {loan.payDate || (loan.time?.includes("-") ? loan.time : t('not_set'))}</span>
                                            </span>
                                        </div>

                                        {/* Actions */}
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                                            {/* Reminder Bell */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleToggleNotification(loan);
                                                }}
                                                title={loan.enableNotification ? "Reminders On - Tap to Disable" : "Reminders Off - Tap to Enable"}
                                                style={{
                                                    background: loan.enableNotification ? "rgba(99, 102, 241, 0.12)" : "var(--bg-secondary)",
                                                    border: "none",
                                                    cursor: "pointer",
                                                    padding: "6px 8px",
                                                    borderRadius: "8px",
                                                    color: loan.enableNotification ? "var(--primary-blue, #6366f1)" : "var(--text-muted)",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center"
                                                }}
                                            >
                                                {loan.enableNotification ? <Bell size={15} /> : <BellOff size={15} />}
                                            </button>

                                            {/* Paid Toggle Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleTogglePaidStatus(loan);
                                                }}
                                                title={(loan.status === "paid" || loan.status === "settled") ? "Paid - Tap to mark Pending" : "Tap to mark as Paid"}
                                                style={{
                                                    background: (loan.status === "paid" || loan.status === "settled") ? "#10b981" : "rgba(16, 185, 129, 0.12)",
                                                    border: (loan.status === "paid" || loan.status === "settled") ? "none" : "1px solid rgba(16, 185, 129, 0.35)",
                                                    color: (loan.status === "paid" || loan.status === "settled") ? "#ffffff" : "#10b981",
                                                    borderRadius: "8px",
                                                    padding: "5px 10px",
                                                    fontSize: "12px",
                                                    fontWeight: "800",
                                                    cursor: "pointer",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "4px",
                                                    boxShadow: (loan.status === "paid" || loan.status === "settled") ? "0 2px 6px rgba(16, 185, 129, 0.3)" : "none",
                                                    transition: "all 0.2s ease"
                                                }}
                                            >
                                                <CheckCircle2 size={13} />
                                                {(loan.status === "paid" || loan.status === "settled") ? "Paid ✓" : "Paid"}
                                            </button>

                                            {/* Edit */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEdit(loan);
                                                }}
                                                style={{
                                                    background: "none",
                                                    border: "none",
                                                    cursor: "pointer",
                                                    padding: "4px",
                                                    color: "var(--primary-blue)",
                                                    display: "flex",
                                                    alignItems: "center"
                                                }}
                                            >
                                                <Edit2 size={16} />
                                            </button>

                                            {/* Delete */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    confirmDelete(loan.id);
                                                }}
                                                style={{
                                                    background: "none",
                                                    border: "none",
                                                    cursor: "pointer",
                                                    padding: "4px",
                                                    color: "#ef4444",
                                                    display: "flex",
                                                    alignItems: "center"
                                                }}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))
            )}
            </div>
        </PullToRefresh>

        {/* Add Modal */}
        {showAddModal && (
            <MemoizedAddLoanModal
                onClose={() => setShowAddModal(false)}
                onSave={handleSaveLoan}
            />
        )}

        {/* Edit Modal */}
        {editingLoan && (
            <MemoizedAddLoanModal
                initialData={editingLoan}
                onClose={() => setEditingLoan(null)}
                onSave={handleUpdate}
            />
        )}

        {/* Clear All Confirmation Modal */}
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
                    zIndex: 1000,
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
                        {t('clear_all_borrowed_title')}
                    </h3>
                    <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
                        {t('clear_all_borrowed_desc')}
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
                            {t('cancel')}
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
                    zIndex: 1000,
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
                        {t('delete_borrowed_title')}
                    </h3>
                    <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
                        {t('delete_borrowed_desc')}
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
                            {t('cancel')}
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
    </div>
    );
}
