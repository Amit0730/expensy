"use client";
import { useState } from "react";
import { X } from "lucide-react";
import Button from "./Button";
import Input from "./Input";
import { StorageService } from "../utils/storage";
import { hapticLight, hapticSuccess, hapticError } from "../utils/haptics";
import { dismissKeyboard } from "../utils/keyboard";

export default function AddInvestmentModal({ isOpen = false, onClose }) {
  const [assetName, setAssetName] = useState("");
  const [amount, setAmount] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!assetName.trim() || !amount || parseFloat(amount) <= 0) {
      hapticError();
      return;
    }

    const newInv = {
      id: "inv_" + Date.now(),
      name: assetName.trim(),
      amount: parseFloat(amount),
      date: new Date().toISOString()
    };

    await StorageService.saveInvestment(newInv);
    hapticSuccess();
    setAssetName("");
    setAmount("");
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(8px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onScroll={() => dismissKeyboard()}
        onTouchMove={(e) => dismissKeyboard()}
        style={{
          background: "var(--card-bg-solid, var(--card-bg))",
          borderRadius: "28px",
          width: "100%",
          maxWidth: "420px",
          maxHeight: "90vh",
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch",
          padding: "24px",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-lg)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--text-main)" }}>Add Investment</h3>
          <button onClick={() => { hapticLight(); onClose(); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Asset Name</label>
            <Input
              type="text"
              placeholder="e.g. Nifty 50 Index Fund, Stocks"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Invested Amount (₹)</label>
            <Input
              type="number"
              placeholder="10000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="1"
            />
          </div>

          <Button type="submit" fullWidth style={{ marginTop: "8px" }}>
            Save Investment
          </Button>
        </form>
      </div>
    </div>
  );
}
