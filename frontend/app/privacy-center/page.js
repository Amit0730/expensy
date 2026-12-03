"use client";

import { useState, useRef } from "react";
import { ArrowLeft, Shield, Download, Trash2, Eye, Lock, FileText, Database, CheckCircle2, AlertTriangle, Key, Smartphone, HardDrive, RefreshCw, Upload, UserCheck, XCircle, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { StorageService } from "../../utils/storage";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";

export default function PrivacyCenterPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { expenses, budget, loans, investments, income, subscriptions } = useData();

  const [exportingFormat, setExportingFormat] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSyncingBackup, setIsSyncingBackup] = useState(false);
  const [syncMismatchError, setSyncMismatchError] = useState(null);
  const [syncSuccessResult, setSyncSuccessResult] = useState(null);

  const fileInputRef = useRef(null);
  const uid = user?.rawUid || user?.canonicalId || user?.uid || "anonymous";
  const userEmail = (user?.email || "").toLowerCase().trim();

  // ── 1. Export Clean Human-Readable PDF Statement ─────────────────────────────
  const handleExportPDF = () => {
    try {
      setExportingFormat("PDF");
      hapticMedium();

      const totalSpent = (expenses || []).reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
      const generatedDate = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

      const catMap = {};
      (expenses || []).forEach(e => {
        const cat = e.category || "General";
        catMap[cat] = (catMap[cat] || 0) + (parseFloat(e.amount) || 0);
      });
      const topCategories = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

      const printHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Expensy Financial Statement - ${user?.name || "User"}</title>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
            body { padding: 40px; color: #0f172a; background: #ffffff; line-height: 1.5; font-size: 13px; margin: 0; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 24px; }
            .brand { font-size: 24px; font-weight: 800; color: #6366f1; letter-spacing: -0.5px; }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 2px; }
            .meta { text-align: right; font-size: 12px; color: #475569; }
            .summary-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; }
            .card-title { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
            .card-val { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 4px; }
            .section-title { font-size: 15px; font-weight: 800; color: #1e293b; margin: 24px 0 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
            th { background: #f1f5f9; padding: 10px 12px; text-align: left; font-weight: 700; color: #334155; border-bottom: 1.5px solid #cbd5e1; }
            td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #334155; }
            tr:nth-child(even) { background: #fafafa; }
            .amount { font-weight: 700; color: #0f172a; text-align: right; }
            .th-amount { text-align: right; }
            .category-tag { background: #eef2ff; color: #4f46e5; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; display: inline-block; }
            .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }
            @media print {
              body { padding: 20px; }
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <!-- Mobile & Web Back / Action Bar -->
          <div class="no-print" style="position: sticky; top: -40px; margin: -40px -40px 24px -40px; padding: 12px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; z-index: 10000; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
            <button onclick="if(window.history.length > 1) { window.history.back(); } else { window.close(); }" style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #0f172a; padding: 8px 16px; border-radius: 10px; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
              ← Back
            </button>
            <div style="font-size: 13px; font-weight: 700; color: #475569;">
              Statement Preview
            </div>
            <button onclick="window.print()" style="background: #6366f1; border: none; color: #ffffff; padding: 8px 18px; border-radius: 10px; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
              🖨️ Print / PDF
            </button>
          </div>

          <div class="header">
            <div>
              <div class="brand">EXPENSY</div>
              <div class="subtitle">Personal Financial Statement & Expense Ledger</div>
            </div>
            <div class="meta">
              <div><strong>Account:</strong> ${user?.name || user?.displayName || "User"} (${userEmail || "Local User"})</div>
              <div><strong>Generated:</strong> ${generatedDate}</div>
            </div>
          </div>

          <div class="summary-cards">
            <div class="card">
              <div class="card-title">Total Spending</div>
              <div class="card-val">₹${totalSpent.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</div>
            </div>
            <div class="card">
              <div class="card-title">Monthly Budget</div>
              <div class="card-val">${budget > 0 ? `₹${Number(budget).toLocaleString("en-IN")}` : "Not Set"}</div>
            </div>
            <div class="card">
              <div class="card-title">Total Transactions</div>
              <div class="card-val">${(expenses || []).length} Entries</div>
            </div>
          </div>

          ${topCategories.length > 0 ? `
            <div class="section-title">Category Breakdown</div>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 24px;">
              ${topCategories.slice(0, 6).map(([cat, amt]) => `
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center;">
                  <span class="category-tag">${cat}</span>
                  <strong style="color: #0f172a;">₹${amt.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                </div>
              `).join("")}
            </div>
          ` : ""}

          <div class="section-title">Itemized Expense Ledger (${(expenses || []).length} Entries)</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Title / Description</th>
                <th>Category</th>
                <th>Payment Method</th>
                <th class="th-amount">Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              ${(expenses && expenses.length > 0) ? expenses.map(e => `
                <tr>
                  <td>${e.date || "—"}</td>
                  <td><strong>${e.title || e.reason || e.merchant || "Expense"}</strong></td>
                  <td><span class="category-tag">${e.category || "General"}</span></td>
                  <td>${e.paymentMethod || "UPI"}</td>
                  <td class="amount">₹${(parseFloat(e.amount) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                </tr>
              `).join("") : `
                <tr>
                  <td colspan="5" style="text-align: center; color: #94a3b8; padding: 24px;">No expense records available.</td>
                </tr>
              `}
            </tbody>
          </table>

          <div class="footer">
            Expensy Smart Expense Tracker & Financial Manager • Confidential Report
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
        </html>
      `;

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(printHtml);
        printWindow.document.close();
      } else {
        const fileId = userEmail ? userEmail.replace(/[^a-zA-Z0-9]/g, "_") : uid;
        downloadOrShareFile({
          filename: `expensy_statement_${fileId}_${new Date().toISOString().slice(0, 10)}.html`,
          mimeType: "text/html;charset=utf-8;",
          content: printHtml
        });
      }

      hapticSuccess();
      setTimeout(() => setExportingFormat(null), 1500);
    } catch (err) {
      console.error("PDF Export error:", err);
      hapticError();
      setExportingFormat(null);
    }
  };

  /**
   * Cross-platform file export handler that works on Android Capacitor & Web Browsers
   */
  const downloadOrShareFile = async ({ filename, mimeType, content }) => {
    const blob = new Blob([content], { type: mimeType });

    // 1. Web Share API with File (Native Android & iOS Capacitor)
    if (typeof navigator !== "undefined" && typeof File !== "undefined") {
      try {
        const file = new File([blob], filename, { type: mimeType });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: filename,
            text: `Expensy Export: ${filename}`
          });
          return true;
        }
      } catch (shareErr) {
        if (shareErr.name === "AbortError") return true;
        console.warn("navigator.share failed, trying direct anchor download:", shareErr);
      }
    }

    // 2. Direct Anchor Click (Chrome & Desktop)
    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 2000);
      return true;
    } catch (anchorErr) {
      console.warn("Anchor click failed, trying base64 URI fallback:", anchorErr);
    }

    // 3. Base64 Data URI Fallback
    try {
      const base64Data = typeof btoa !== "undefined" ? btoa(unescape(encodeURIComponent(content))) : "";
      if (base64Data) {
        const dataUri = `data:${mimeType};base64,${base64Data}`;
        const link = document.createElement("a");
        link.href = dataUri;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => document.body.removeChild(link), 2000);
        return true;
      }
    } catch (dataErr) {
      console.error("All export mechanisms failed:", dataErr);
      throw new Error("Unable to save export on this device.");
    }
  };

  const handleExportCSV = async () => {
    try {
      setExportingFormat("CSV");
      hapticMedium();

      const headers = ["ID", "Date", "Time", "Title / Reason", "Merchant", "Category", "Amount (INR)", "Payment Method", "Notes"];
      const rows = (expenses || []).map(e => [
        `"${e.id || ""}"`,
        `"${e.date || ""}"`,
        `"${e.time || ""}"`,
        `"${(e.title || e.reason || "").replace(/"/g, '""')}"`,
        `"${(e.merchant || "").replace(/"/g, '""')}"`,
        `"${e.category || "General"}"`,
        parseFloat(e.amount) || 0,
        `"${e.paymentMethod || "UPI"}"`,
        `"${(e.notes || "").replace(/"/g, '""')}"`
      ]);

      const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
      const fileId = userEmail ? userEmail.replace(/[^a-zA-Z0-9]/g, "_") : uid;
      const filename = `expensy_expenses_${fileId}_${new Date().toISOString().slice(0, 10)}.csv`;

      await downloadOrShareFile({
        filename,
        mimeType: "text/csv;charset=utf-8;",
        content: csvContent
      });

      hapticSuccess();
      setTimeout(() => setExportingFormat(null), 1500);
    } catch (err) {
      console.error("CSV Export failed:", err);
      hapticError();
      alert("CSV export notice: " + (err.message || "Failed to download CSV"));
      setExportingFormat(null);
    }
  };

  const handleExportJSON = async () => {
    try {
      setExportingFormat("JSON");
      hapticMedium();

      const exportPayload = {
        app: "Expensy",
        backupVersion: "2.0",
        exportDate: new Date().toISOString(),
        user: {
          uid,
          name: user?.name || "User",
          email: userEmail
        },
        financialData: {
          budget: budget || 0,
          expenses: expenses || [],
          loans: loans || [],
          investments: investments || [],
          income: income || [],
          subscriptions: subscriptions || [],
          totalExpenseCount: (expenses || []).length,
          totalSpent: (expenses || []).reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0)
        }
      };

      const jsonStr = JSON.stringify(exportPayload, null, 2);
      const fileId = userEmail ? userEmail.replace(/[^a-zA-Z0-9]/g, "_") : uid;
      const filename = `expensy_backup_${fileId}_${new Date().toISOString().slice(0, 10)}.json`;

      await downloadOrShareFile({
        filename,
        mimeType: "application/json;charset=utf-8;",
        content: jsonStr
      });

      hapticSuccess();
      setTimeout(() => setExportingFormat(null), 1500);
    } catch (err) {
      console.error("JSON Export failed:", err);
      hapticError();
      alert("Backup export notice: " + (err.message || "Failed to download JSON"));
      setExportingFormat(null);
    }
  };

  const handleAutoSync = async () => {
    setIsSyncingBackup(true);
    hapticMedium();
    setSyncMismatchError(null);
    setSyncSuccessResult(null);

    try {
      if (user && !user.isGuest) {
        await StorageService.syncFromFirebase(uid, userEmail);
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("data-updated"));
        window.dispatchEvent(new Event("storage-updated"));
        window.dispatchEvent(new Event("user-updated"));
      }

      const freshExpenses = await StorageService.getExpenses();
      const freshBudget = await StorageService.getBudget();
      const freshLoans = await StorageService.getLoans();

      hapticSuccess();
      setSyncSuccessResult({
        restoredExpenses: (freshExpenses || []).length,
        totalExpenses: (freshExpenses || []).length,
        restoredBudget: freshBudget,
        restoredLoans: (freshLoans || []).length,
        account: userEmail || user?.name || "This Device"
      });
    } catch (err) {
      console.error("Auto-sync error:", err);
      hapticError();
      alert("Sync notice: " + (err.message || "Failed to complete cloud sync."));
    } finally {
      setIsSyncingBackup(false);
    }
  };

  const triggerFilePicker = () => {
    hapticLight();
    setSyncMismatchError(null);
    setSyncSuccessResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSyncingBackup(true);
    hapticMedium();

    try {
      const text = await file.text();
      let backupData;
      try {
        backupData = JSON.parse(text);
      } catch (parseErr) {
        throw new Error("The selected file is not a valid JSON backup file.");
      }

      const res = await StorageService.importAccountBackup(backupData, user);

      if (!res.success) {
        hapticError();
        if (res.isAccountMismatch) {
          setSyncMismatchError({
            backupOwner: res.backupOwner,
            currentAccount: res.currentAccount,
            message: res.error
          });
        } else {
          alert(res.error || "Failed to restore backup.");
        }
        return;
      }

      hapticSuccess();
      setSyncSuccessResult({
        restoredExpenses: res.restoredExpenses || 0,
        totalExpenses: res.totalExpenses || 0,
        restoredBudget: res.restoredBudget,
        restoredLoans: res.restoredLoans || 0,
        account: res.account
      });
    } catch (err) {
      console.error("Backup import error:", err);
      hapticError();
      alert(err.message || "Failed to read backup file.");
    } finally {
      setIsSyncingBackup(false);
    }
  };

  const handleDeleteAccountData = async () => {
    try {
      setIsDeleting(true);
      hapticMedium();

      // Clear all local storage for this user
      if (typeof window !== "undefined" && uid) {
        localStorage.removeItem(`expensy_expenses_${uid}`);
        localStorage.removeItem(`expensy_budget_${uid}`);
        localStorage.removeItem(`expensy_user_tier_${uid}`);
        localStorage.removeItem(`expensy_tier_expires_at_${uid}`);
        localStorage.removeItem(`expensy_user_phone_${uid}`);
        localStorage.removeItem(`expensy_phone_verified_${uid}`);
      }

      // Delete remote Firestore document if authenticated
      if (!uid.startsWith("guest_")) {
        try {
          const { db } = await import("../../utils/firebase");
          const { doc, deleteDoc } = await import("firebase/firestore");
          if (db) {
            await deleteDoc(doc(db, "users", uid));
          }
        } catch (_) {}
      }

      hapticSuccess();
      await logout();
      router.push("/");
    } catch (err) {
      console.error("Failed to delete account data:", err);
      hapticError();
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-color)",
      color: "var(--text-main)",
      fontFamily: "inherit"
    }}>
      <div style={{
        maxWidth: "540px",
        margin: "0 auto",
        padding: "20px 16px 80px"
      }}>
        {/* Header */}
        {/* Global Rounded Top Header */}
        <AppHeader
          title="Privacy & Data"
          subtitle="Personal data export, local backup & device sync"
          backHref="/profile"
          maxWidth="640px"
        />

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* 1. Complete Financial Data Export Card */}
          <div className="card-bg" style={{
            background: "var(--card-bg)",
            border: "1px solid var(--border-color)",
            borderRadius: "20px",
            padding: "20px",
            boxShadow: "var(--shadow-sm)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Download size={18} color="var(--primary-blue, #6366f1)" />
              </div>
              <h3 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-primary)" }}>Complete Financial Data Export</h3>
            </div>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 16px", lineHeight: "1.4" }}>
              Export all your financial records into printable PDF statements, syncable backups, or CSV spreadsheets.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {/* Primary PDF Statement Button */}
              <button
                onClick={handleExportPDF}
                style={{
                  padding: "14px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(139, 92, 246, 0.15) 100%)",
                  border: "1.5px solid rgba(99, 102, 241, 0.35)",
                  color: "var(--primary-blue, #6366f1)",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px"
                }}
              >
                <Printer size={17} />
                <span>{exportingFormat === "PDF" ? "Generating Statement..." : "Export Printable PDF Statement"}</span>
              </button>

              {/* Secondary JSON Backup & CSV Spreadsheet Row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  onClick={handleExportJSON}
                  style={{
                    padding: "12px",
                    borderRadius: "14px",
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-primary)",
                    fontSize: "12.5px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px"
                  }}
                >
                  <Database size={16} />
                  <span>{exportingFormat === "JSON" ? "Exporting..." : "Full Backup (.json)"}</span>
                </button>
                <button
                  onClick={handleExportCSV}
                  style={{
                    padding: "12px",
                    borderRadius: "14px",
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-primary)",
                    fontSize: "12.5px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px"
                  }}
                >
                  <FileText size={16} />
                  <span>{exportingFormat === "CSV" ? "Exporting..." : "Spreadsheet (.csv)"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Local Backup & Strict Restore Card */}
          <div className="card-bg" style={{
            background: "var(--card-bg)",
            border: "1px solid var(--border-color)",
            borderRadius: "20px",
            padding: "20px",
            boxShadow: "var(--shadow-sm)"
          }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              style={{ display: "none" }}
            />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "10px", background: "rgba(16, 185, 129, 0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <RefreshCw size={18} color="#10b981" />
                </div>
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-primary)" }}>Automatic Cloud &amp; Device Sync</h3>
                </div>
              </div>
              <span style={{
                fontSize: "10px",
                fontWeight: "800",
                padding: "3px 8px",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.12)",
                color: "#10b981"
              }}>
                🟢 Live Synced
              </span>
            </div>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 14px", lineHeight: "1.4" }}>
              Automatically sync and restore your latest financial records across all your devices and cloud storage in real-time.
            </p>

            <button
              onClick={handleAutoSync}
              disabled={isSyncingBackup}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.18) 100%)",
                border: "1.5px solid rgba(16, 185, 129, 0.35)",
                color: "#10b981",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.2s"
              }}
            >
              {isSyncingBackup ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Synchronizing Cloud &amp; Local Data...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={16} />
                  <span>Auto-Sync &amp; Restore Data Now</span>
                </>
              )}
            </button>

            <div style={{ textAlign: "center", marginTop: "10px" }}>
              <button
                type="button"
                onClick={triggerFilePicker}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "11px",
                  textDecoration: "underline",
                  cursor: "pointer",
                  padding: "4px"
                }}
              >
                Or import from a .json backup file
              </button>
            </div>
          </div>

          {/* 3. Delete Account Data Button */}
          <div style={{ marginTop: "8px" }}>
            <button
              onClick={() => { hapticLight(); setShowDeleteConfirm(true); }}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "16px",
                background: "rgba(239, 68, 68, 0.08)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                color: "#ef4444",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px"
              }}
            >
              <Trash2 size={16} />
              <span>Delete All Account &amp; Financial Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Account Mismatch Modal */}
      {syncMismatchError && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.65)",
          backdropFilter: "blur(6px)",
          zIndex: 2500,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "420px",
            width: "100%",
            boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            textAlign: "center"
          }}>
            <div style={{ width: "54px", height: "54px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.12)", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <XCircle size={30} />
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 8px" }}>
              Account Mismatch — Sync Blocked
            </h3>
            <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: "0 0 16px", lineHeight: "1.4" }}>
              To ensure complete privacy and data isolation, backups cannot be restored into a different account.
            </p>

            <div style={{
              background: "var(--bg-secondary)",
              borderRadius: "14px",
              padding: "12px 14px",
              marginBottom: "18px",
              textAlign: "left",
              fontSize: "12px",
              border: "1px solid var(--border-color)",
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }}>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "11px" }}>Backup Created By:</span>
                <strong style={{ color: "#ef4444", wordBreak: "break-all" }}>{syncMismatchError.backupOwner}</strong>
              </div>
              <div style={{ height: "1px", background: "var(--border-color)" }} />
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "11px" }}>Currently Signed In As:</span>
                <strong style={{ color: "var(--text-main)", wordBreak: "break-all" }}>{syncMismatchError.currentAccount}</strong>
              </div>
            </div>

            <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "0 0 18px", lineHeight: "1.35" }}>
              Please sign into <strong>{syncMismatchError.backupOwner}</strong> to restore this financial data.
            </p>

            <button
              onClick={() => setSyncMismatchError(null)}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "14px",
                background: "var(--primary-blue, #6366f1)",
                border: "none",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer"
              }}
            >
              Understood
            </button>
          </div>
        </div>
      )}

      {/* Sync Success Modal */}
      {syncSuccessResult && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.65)",
          backdropFilter: "blur(6px)",
          zIndex: 2500,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "420px",
            width: "100%",
            boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            textAlign: "center"
          }}>
            <div style={{ width: "54px", height: "54px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.12)", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <CheckCircle2 size={30} />
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 8px" }}>
              Data Restored &amp; Synced!
            </h3>
            <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: "0 0 16px", lineHeight: "1.4" }}>
              Your financial records have been restored and bound to your account.
            </p>

            <div style={{
              background: "var(--bg-secondary)",
              borderRadius: "14px",
              padding: "12px 14px",
              marginBottom: "18px",
              textAlign: "left",
              fontSize: "12.5px",
              border: "1px solid var(--border-color)",
              display: "flex",
              flexDirection: "column",
              gap: "6px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-muted)" }}>Restored Expenses:</span>
                <strong style={{ color: "var(--text-main)" }}>+{syncSuccessResult.restoredExpenses} records</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-muted)" }}>Total Expenses:</span>
                <strong style={{ color: "var(--text-main)" }}>{syncSuccessResult.totalExpenses} entries</strong>
              </div>
              {syncSuccessResult.restoredBudget ? (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Monthly Budget:</span>
                  <strong style={{ color: "#10b981" }}>₹{Number(syncSuccessResult.restoredBudget).toLocaleString()}</strong>
                </div>
              ) : null}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-muted)" }}>Account:</span>
                <strong style={{ color: "var(--text-main)", wordBreak: "break-all" }}>{syncSuccessResult.account}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => { setSyncSuccessResult(null); router.push("/dashboard"); }}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "14px",
                  background: "var(--primary-blue, #6366f1)",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => setSyncSuccessResult(null)}
                style={{
                  padding: "12px 18px",
                  borderRadius: "14px",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-main)",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showDeleteConfirm && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(6px)",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: "var(--card-bg-solid, #ffffff)",
            borderRadius: "24px",
            padding: "24px",
            maxWidth: "400px",
            width: "100%",
            boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            border: "1px solid var(--border-color)",
            textAlign: "center"
          }}>
            <div style={{ width: "52px", height: "52px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.12)", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <AlertTriangle size={26} />
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: "800", color: "var(--text-main)", margin: "0 0 8px" }}>
              Permanently Delete Account Data?
            </h3>
            <p style={{ fontSize: "12.5px", color: "var(--text-muted)", margin: "0 0 20px", lineHeight: "1.4" }}>
              This will erase all recorded expenses, receipts, and settings for your account from cloud and device storage.
            </p>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{ flex: 1, padding: "12px", borderRadius: "14px", background: "var(--bg-secondary)", border: "1px solid var(--border-color)", color: "var(--text-main)", fontSize: "13px", fontWeight: "700", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccountData}
                disabled={isDeleting}
                style={{ flex: 1, padding: "12px", borderRadius: "14px", background: "#ef4444", border: "none", color: "#ffffff", fontSize: "13px", fontWeight: "700", cursor: "pointer" }}
              >
                {isDeleting ? "Deleting..." : "Yes, Delete All"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
