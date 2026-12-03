"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Calendar, Clock, DollarSign, HandCoins, Edit, Trash2, Bell, BellOff } from "lucide-react";
import { safeBack } from "../../utils/navigation";
import { useTranslation } from "react-i18next";
import { StorageService } from "../../utils/storage";
import { NotificationService } from "../../utils/notifications";
import { CelebrationService } from "../../utils/celebrations";
import { useData } from "../../context/DataContext";
import Card from "../../components/Card";
import AddLoanModal from "../../components/AddLoanModal";
import NotificationToast from "../../components/NotificationToast";
import AppHeader from "../../components/AppHeader";

function LoanDetailsContent() {
    const { t } = useTranslation();
    const searchParams = useSearchParams();
    const id = searchParams.get("id");
    const router = useRouter();
    const { loans, loading } = useData();
    const [loan, setLoan] = useState(null);
    const [notification, setNotification] = useState(null);

    // Edit/Delete State
    const [showEditModal, setShowEditModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (!id) {
            setLoan(null);
            setNotFound(true);
            return;
        }
        const found = loans.find((l) => l.id?.toString() === id);
        if (found) {
            setLoan(found);
            setNotFound(false);
            return;
        }
        setLoan(null);
        setNotFound(false);
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const stored = await StorageService.getLoans();
                if (!active) return;
                const match = Array.isArray(stored) ? stored.find((l) => l.id?.toString() === id) : null;
                if (match) {
                    setLoan(match);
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
    }, [loans, loading, id]);

    const handleDelete = async () => {
        if (!confirm(t('delete_borrowed_desc') || "Are you sure you want to delete this borrowed record?")) return;

        setIsDeleting(true);
        try {
            await StorageService.deleteLoan(id);
            // Cancel notification if it was enabled
            if (loan?.enableNotification) {
                NotificationService.cancelLoanReminder(id).catch(e => console.error("Cancel reminder failed", e));
            }
            
            safeBack(router, "/loans");
        } catch (error) {
            console.error("Failed to delete loan", error);
            alert(t('failed_delete_loan') || "Failed to delete loan");
            setIsDeleting(false);
        }
    };

    const handleUpdate = async (updatedData) => {
        try {
            StorageService.updateLoan(updatedData).catch(e => console.error("Update failed", e));

            // Reschedule notification
            if (updatedData.enableNotification) {
                NotificationService.scheduleLoanReminder(updatedData).catch(e => console.error("Schedule reminder failed", e));
            } else {
                NotificationService.cancelLoanReminder(updatedData.id).catch(e => console.error("Cancel reminder failed", e));
            }

            setLoan({ ...loan, ...updatedData });
            setShowEditModal(false);
            CelebrationService.triggerSuccess();

            const toastMsg = `Updated loan for ₹${updatedData.amount} from ${updatedData.source}`;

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
            console.error("Failed to update loan", error);
            alert(t('failed_update_loan') || "Failed to update loan");
        }
    };

    const handleToggleNotification = async () => {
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
            setLoan(updated);
            CelebrationService.triggerSuccess();
            setNotification({
                message: newStatus ? `Reminders enabled for ${loan.source}` : `Reminders disabled for ${loan.source}`,
                type: "success",
                title: newStatus ? "Reminders Enabled 🔔" : "Reminders Disabled 🔕"
            });
        } catch (err) {
            console.error("Failed to toggle notification:", err);
        }
    };

    const handleTogglePaidStatus = async () => {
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
                    message: `🎉 Loan of ₹${loan.amount} from ${loan.source} marked as Paid! Saved to history.`,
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
            setLoan(updated);
        } catch (err) {
            console.error("Failed to update loan status:", err);
        }
    };

    if ((loading || !loan) && !isDeleting) {
        const isMissing = !id || notFound;
        return (
            <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)" }}>
                <AppHeader
                    title={t('loan_details') || "Loan Details"}
                    backHref="/loans"
                    maxWidth="640px"
                />
                <div style={{ maxWidth: "420px", margin: "48px auto", textAlign: "center", padding: "28px 20px", background: "var(--card-bg)", borderRadius: "20px", border: "1px solid var(--border-color)" }}>
                    <p style={{ color: "var(--text-muted)", margin: "0 0 18px", fontSize: "14px", fontWeight: "600" }}>
                        {!id
                            ? (t('no_loan_id') || "No loan ID provided.")
                            : isMissing
                                ? "Loan record not found or already deleted."
                                : (t('loading') || "Loading...")}
                    </p>
                    {isMissing && (
                        <button
                            type="button"
                            onClick={() => safeBack(router, "/loans")}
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
                            Back to Loans
                        </button>
                    )}
                </div>
            </div>
        );
    }

    const isPaid = loan.status === "paid" || loan.status === "settled";

    return (
        <div style={{ padding: "24px", minHeight: "100vh", background: "var(--bg-color)" }}>
            {/* Global Rounded Top Header */}
            <AppHeader
                title={t('loan_details') || "Loan Details"}
                backHref="/loans"
                maxWidth="640px"
                rightAction={
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        {/* Header Paid Button */}
                        <button
                            type="button"
                            onClick={handleTogglePaidStatus}
                            style={{
                                background: isPaid ? "#10b981" : "rgba(16, 185, 129, 0.12)",
                                border: isPaid ? "none" : "1px solid rgba(16, 185, 129, 0.3)",
                                color: isPaid ? "#ffffff" : "#10b981",
                                padding: "6px 12px",
                                borderRadius: "12px",
                                fontSize: "12px",
                                fontWeight: "800",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px"
                            }}
                        >
                            {isPaid ? "Paid ✓" : "Mark Paid"}
                        </button>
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

            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

                {/* Main Amount Card */}
                <div
                    style={{
                        background: "var(--card-bg)",
                        padding: "32px 24px",
                        borderRadius: "24px",
                        textAlign: "center",
                        boxShadow: "var(--shadow-sm)",
                        border: "1px solid var(--border-color)",
                    }}
                >
                    <div style={{ fontSize: "40px", fontWeight: "800", color: "var(--text-main)", marginBottom: "8px" }}>
                        ₹{loan.amount}
                    </div>
                    <div style={{ fontSize: "18px", color: "var(--text-muted)", fontWeight: "500" }}>{loan.source}</div>
                    <div
                        onClick={handleToggleNotification}
                        title="Click to toggle reminders"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            marginTop: "16px",
                            padding: "8px 16px",
                            background: loan.enableNotification ? "rgba(99, 102, 241, 0.12)" : "var(--bg-secondary)",
                            borderRadius: "14px",
                            fontSize: "13px",
                            fontWeight: "700",
                            color: loan.enableNotification ? "var(--primary-blue, #6366f1)" : "var(--text-muted)",
                            border: loan.enableNotification ? "1px solid rgba(99, 102, 241, 0.3)" : "1px solid var(--border-color)",
                            alignSelf: "center",
                            width: "fit-content",
                            marginInline: "auto",
                            cursor: "pointer",
                            transition: "all 0.2s ease"
                        }}
                    >
                        {loan.enableNotification ? <Bell size={15} /> : <BellOff size={15} />}
                        {loan.enableNotification ? (t('loan_notification') || "Reminders On") : (t('off') || "Reminders Off")}
                    </div>
                </div>

                {/* Info Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <Card>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", textAlign: "center" }}>
                            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "var(--bg-secondary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Calendar size={20} color="var(--primary-blue)" />
                            </div>
                            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{t('loan_taken_date')}</span>
                            <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>
                                {loan.startDate || loan.takenDate ? new Date(loan.startDate || loan.takenDate).toLocaleDateString() : t('not_set')}
                            </span>
                        </div>
                    </Card>
                    <Card>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", textAlign: "center" }}>
                            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "var(--bg-secondary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <HandCoins size={20} color="var(--primary-green)" />
                            </div>
                            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{t('loan_pay_date')}</span>
                            <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>
                                {loan.dueDate || loan.payDate ? new Date(loan.dueDate || loan.payDate).toLocaleDateString() : t('not_set')}
                            </span>
                        </div>
                    </Card>
                </div>

                {/* Status & Notification Detail Card */}
                <div
                    onClick={handleToggleNotification}
                    style={{
                        background: "var(--card-bg)",
                        padding: "20px",
                        borderRadius: "20px",
                        border: "1px solid var(--border-color)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px",
                        cursor: "pointer"
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "14px", color: "var(--text-muted)" }}>{t('status') || "Status"}</span>
                        <span style={{
                            fontSize: "14px",
                            fontWeight: "700",
                            color: isPaid ? "#10b981" : "var(--primary-orange)",
                            background: isPaid ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.1)",
                            padding: "4px 12px",
                            borderRadius: "8px"
                        }}>
                            {isPaid ? "Paid / Settled ✓" : (t('pending') || "Pending")}
                        </span>
                    </div>
                    {isPaid && loan.paidDate && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>Date Paid:</span>
                            <span style={{ fontSize: "13px", fontWeight: "700", color: "#10b981" }}>
                                {new Date(loan.paidDate).toLocaleDateString()}
                            </span>
                        </div>
                    )}
                    <div style={{ height: "1px", background: "var(--border-color)" }}></div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>{t('notification_desc') || "Reminder details"}</span>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: loan.enableNotification ? "var(--primary-blue)" : "var(--text-muted)" }}>
                                {loan.enableNotification ? "Tap to Disable 🔕" : "Tap to Enable 🔔"}
                            </span>
                        </div>
                        <p style={{ fontSize: "14px", color: "var(--text-main)", lineHeight: "1.4", margin: "4px 0 0" }}>
                            {loan.enableNotification
                                ? "You will be reminded one day before and on the scheduled pay date."
                                : "Notifications are disabled for this loan."}
                        </p>
                    </div>
                </div>

            </div>

            {showEditModal && (
                <AddLoanModal
                    initialData={loan}
                    onClose={() => setShowEditModal(false)}
                    onSave={handleUpdate}
                />
            )}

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

export default function LoanDetails() {
    const { t } = useTranslation();
    return (
        <Suspense fallback={<div>{t('loading')}</div>}>
            <LoanDetailsContent />
        </Suspense>
    );
}
