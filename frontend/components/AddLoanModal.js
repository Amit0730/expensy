"use client";
import { useState, useEffect, useRef } from "react";
import { X, Calendar } from "lucide-react";
import Button from "./Button";
import Input from "./Input";
import { StorageService, roundCurrency } from "../utils/storage";
import { hapticLight, hapticSuccess, hapticError } from "../utils/haptics";
import { dismissKeyboard } from "../utils/keyboard";

export default function AddLoanModal({ isOpen = true, onClose, onSave, initialData }) {
  const [personName, setPersonName] = useState(initialData?.personName || initialData?.source || "");
  const [amount, setAmount] = useState(initialData?.amount ? String(initialData.amount) : "");
  const [type, setType] = useState(initialData?.type || "lent"); // "lent" | "borrowed"
  const [startDate, setStartDate] = useState(initialData?.startDate || initialData?.takenDate || new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(initialData?.dueDate || initialData?.payDate || "");
  const [enableNotification, setEnableNotification] = useState(initialData?.enableNotification ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const touchStartYRef = useRef(0);
  const touchStartXRef = useRef(0);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartYRef.current = e.touches[0].clientY;
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches && e.touches.length > 0) {
      const deltaY = Math.abs(e.touches[0].clientY - touchStartYRef.current);
      const deltaX = Math.abs(e.touches[0].clientX - touchStartXRef.current);
      if (deltaY > 6 && deltaY >= deltaX) {
        dismissKeyboard();
      }
    }
  };

  const handleModalScroll = () => {
    dismissKeyboard();
  };

  // Lock body scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      const originalStyle = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalStyle || "unset";
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    const parsedAmount = roundCurrency(amount);
    if (!personName.trim() || parsedAmount <= 0) {
      hapticError();
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const newLoan = {
        id: initialData?.id || ("loan_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7)),
        personName: personName.trim(),
        source: personName.trim(),
        amount: parsedAmount,
        type,
        startDate: startDate || new Date().toISOString().slice(0, 10),
        takenDate: startDate || new Date().toISOString().slice(0, 10),
        dueDate: dueDate || null,
        payDate: dueDate || null,
        enableNotification,
        status: initialData?.status || "active"
      };

      if (onSave) {
        await onSave(newLoan);
      } else {
        await StorageService.saveLoan(newLoan);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("storage-updated"));
        }
      }

      hapticSuccess();
      setPersonName("");
      setAmount("");
      onClose();
    } catch (err) {
      hapticError();
      console.error("Loan save failed:", err);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        touchAction: "none"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onScroll={handleModalScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        style={{
          background: "var(--card-bg-solid, var(--card-bg))",
          borderRadius: "28px",
          width: "100%",
          maxWidth: "440px",
          maxHeight: "90vh",
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-y",
          padding: "24px",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-lg)",
          scrollbarWidth: "none"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--text-main)" }}>
            {initialData ? "Edit Loan Record" : "Add Loan Record"}
          </h3>
          <button onClick={() => { hapticLight(); onClose(); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Person Name</label>
            <Input
              type="text"
              placeholder="e.g. John Doe"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Amount (₹)</label>
            <Input
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="1"
            />
          </div>

          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "6px" }}>Transaction Type</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <button
                type="button"
                onClick={() => { hapticLight(); setType("lent"); }}
                style={{
                  padding: "10px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "13px",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer",
                  background: type === "lent" ? "var(--primary-green, #10b981)" : "var(--bg-secondary)",
                  color: type === "lent" ? "#ffffff" : "var(--text-main)"
                }}
              >
                Owed to You (Lent)
              </button>

              <button
                type="button"
                onClick={() => { hapticLight(); setType("borrowed"); }}
                style={{
                  padding: "10px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "13px",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer",
                  background: type === "borrowed" ? "var(--primary-red, #ef4444)" : "var(--bg-secondary)",
                  color: type === "borrowed" ? "#ffffff" : "var(--text-main)"
                }}
              >
                You Owe (Borrowed)
              </button>
            </div>
          </div>

          {/* Date Taken & Due Date Fields */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Date (Taken/Lent)</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Due Date (Optional)</label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Reminder Notifications Toggle */}
          <div
            onClick={() => setEnableNotification(!enableNotification)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              background: enableNotification ? "rgba(99, 102, 241, 0.08)" : "var(--bg-secondary)",
              border: enableNotification ? "1.5px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color)",
              borderRadius: "16px",
              cursor: "pointer",
              marginTop: "2px",
              transition: "all 0.2s ease"
            }}
          >
            <div>
              <p style={{ margin: "0 0 2px", fontSize: "13px", fontWeight: "700", color: "var(--text-main)" }}>
                {enableNotification ? "🔔 Due Date Reminders On" : "🔕 Due Date Reminders Off"}
              </p>
              <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)" }}>
                {enableNotification ? "Notify 1 day before & on pay date" : "No scheduled reminders"}
              </p>
            </div>
            <div
              style={{
                width: "44px",
                height: "24px",
                borderRadius: "12px",
                background: enableNotification ? "var(--primary-blue, #6366f1)" : "var(--border-color)",
                padding: "2px",
                display: "flex",
                alignItems: "center",
                transition: "background 0.2s ease"
              }}
            >
              <div
                style={{
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "#ffffff",
                  transform: enableNotification ? "translateX(20px)" : "translateX(0)",
                  transition: "transform 0.2s ease",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.15)"
                }}
              />
            </div>
          </div>

          <Button type="submit" fullWidth style={{ marginTop: "8px" }}>
            {initialData ? "Update Loan" : "Save Loan"}
          </Button>
        </form>
      </div>
    </div>
  );
}
