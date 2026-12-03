"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { StorageService } from "../../utils/storage";
import { NotificationService } from "../../utils/notifications";
import Button from "../../components/Button";
import Input from "../../components/Input";
import { Wallet, ArrowLeft, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { CelebrationService } from "../../utils/celebrations";
import { hapticSuccess, hapticLight } from "../../utils/haptics";

export default function BudgetSetup() {
  const { t } = useTranslation();
  const router = useRouter();
  const [budget, setBudget] = useState("");
  const [currentSavedBudget, setCurrentSavedBudget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [backTo, setBackTo] = useState("");
  
  useEffect(() => {
    async function loadCurrentBudget() {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        setIsEdit(params.get("edit") === "true");
        setBackTo(params.get("backTo") || "");

        const existing = await StorageService.getBudget();
        if (existing) {
          setBudget(String(existing));
          setCurrentSavedBudget(Number(existing));
        }
      }
    }
    loadCurrentBudget();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!budget) return;

    setLoading(true);
    try {
      const amount = parseFloat(budget);
      await StorageService.setBudget(amount);
      
      // Play haptics and confetti celebration safely
      try { hapticSuccess(); } catch (e) {}
      try { CelebrationService?.triggerSuccess?.(); } catch (e) {}
      
      // Show success step
      setShowSuccess(true);

      // Trigger local device notification
      try {
        await NotificationService.sendNotification(
          "Monthly Budget Saved! 💰",
          `Your budget of ₹${amount.toLocaleString()} has been set.`
        );
      } catch (notifyErr) {
        console.warn("Failed to trigger local notification", notifyErr);
      }

      // Transition to next onboarding step or previous screen
      setTimeout(() => {
        if (backTo) {
          router.replace(backTo);
        } else if (isEdit) {
          router.replace("/profile");
        } else {
          router.replace("/permissions-setup");
        }
      }, 1400);
    } catch (error) {
      console.error(error);
      alert("Failed to save budget");
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        padding: "24px",
        backgroundColor: "transparent",
      }}
    >
      {/* Header */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          marginBottom: "32px",
        }}
      >
        <button
          aria-label="Go back"
          onClick={() => {
            hapticLight();
            if (backTo) {
              router.push(backTo);
            } else if (isEdit) {
              router.push("/profile");
            } else {
              router.push("/birthday-setup");
            }
          }}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            color: "inherit",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
          }}
        >
          <ArrowLeft size={24} />
        </button>
        <h1 style={{ fontSize: "20px", fontWeight: "700" }}>{t('set_budget')}</h1>
      </header>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <AnimatePresence mode="wait">
          {!showSuccess ? (
            <motion.div
              key="input-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <div
                  style={{
                    background: "var(--primary-blue)",
                    width: "64px",
                    height: "64px",
                    borderRadius: "16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px auto",
                    color: "white",
                  }}
                >
                  <Wallet size={32} />
                </div>
                <h2
                  style={{ fontSize: "24px", fontWeight: "800", marginBottom: "8px" }}
                >
                  {t('set_monthly_budget')}
                </h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                  {t('budget_desc')}
                </p>

                {/* Current Budget Indicator Pill */}
                <div style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(99, 102, 241, 0.12)",
                  border: "1.5px solid rgba(99, 102, 241, 0.3)",
                  borderRadius: "20px",
                  padding: "8px 16px",
                  marginBottom: "4px"
                }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Current Budget:
                  </span>
                  <span style={{ fontSize: "15px", fontWeight: "800", color: "var(--primary-blue)" }}>
                    {currentSavedBudget && currentSavedBudget > 0 ? `₹${currentSavedBudget.toLocaleString("en-IN")}` : "Not Set"}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSave}>
                <Input
                  type="number"
                  placeholder={t('enter_amount')}
                  icon="wallet"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />

                <div style={{ marginTop: "24px" }}>
                  <Button fullWidth type="submit" disabled={loading}>
                    {loading ? t('processing') : t('start_tracking')}
                  </Button>
                </div>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="success-screen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                textAlign: "center",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <div
                style={{
                  background: "rgba(16, 185, 129, 0.1)",
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "24px",
                  color: "#10b981",
                }}
              >
                <CheckCircle size={48} />
              </div>
              <h2
                style={{ fontSize: "26px", fontWeight: "800", marginBottom: "12px", color: "var(--text-main)" }}
              >
                Budget Configured! 💰
              </h2>
              <p style={{ color: "var(--text-muted)", fontSize: "15px", maxWidth: "280px", lineHeight: "1.5" }}>
                Your monthly budget of ₹{parseFloat(budget).toLocaleString()} has been set.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
