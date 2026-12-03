"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, FileText, Download, Calendar, Filter, Sparkles, 
  CheckCircle2, AlertCircle, Loader2, ArrowRight, Shield
} from "lucide-react";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { exportFinancialReportPDF } from "../utils/pdfExportEngine";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../utils/haptics";

export default function ExportFinancialModal({ isOpen, onClose }) {
  const { expenses = [], budget = 50000, goals = [] } = useData();
  const { user } = useAuth();

  const [dateRangeKey, setDateRangeKey] = useState("all"); // "this_month" | "last_month" | "last_3_months" | "this_year" | "all" | "custom"
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(null);

  // Filter transactions according to selected range
  const filteredData = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    let start = null;
    let end = null;
    let label = "All Available Data";

    if (dateRangeKey === "this_month") {
      start = new Date(currentYear, currentMonth, 1);
      end = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
      label = now.toLocaleString("default", { month: "long", year: "numeric" });
    } else if (dateRangeKey === "last_month") {
      start = new Date(currentYear, currentMonth - 1, 1);
      end = new Date(currentYear, currentMonth, 0, 23, 59, 59);
      label = start.toLocaleString("default", { month: "long", year: "numeric" });
    } else if (dateRangeKey === "last_3_months") {
      start = new Date(currentYear, currentMonth - 2, 1);
      end = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
      label = "Last 3 Months";
    } else if (dateRangeKey === "this_year") {
      start = new Date(currentYear, 0, 1);
      end = new Date(currentYear, 11, 31, 23, 59, 59);
      label = `${currentYear} Year-to-Date`;
    } else if (dateRangeKey === "custom" && customStartDate) {
      start = new Date(customStartDate);
      end = customEndDate ? new Date(customEndDate + "T23:59:59") : new Date();
      label = `${start.toLocaleDateString("en-IN")} - ${end.toLocaleDateString("en-IN")}`;
    }

    const filteredExpenses = expenses.filter(e => {
      if (!e.date) return true;
      const d = new Date(e.date);
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });

    const totalAmt = filteredExpenses.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

    return {
      expenses: filteredExpenses,
      totalAmount: totalAmt,
      rangeLabel: label
    };
  }, [expenses, dateRangeKey, customStartDate, customEndDate]);

  // CSV Export Action
  const handleExportCSV = async () => {
    hapticMedium();
    setIsExporting(true);
    setExportSuccess(null);

    try {
      if (filteredData.expenses.length === 0) {
        alert("No transaction records found for the selected date range.");
        setIsExporting(false);
        return;
      }

      const headers = ["Date", "Type", "Title / Description", "Category", "Amount (INR)", "Payment Mode", "Notes"];
      const rows = filteredData.expenses.map(e => [
        e.date || "",
        "Expense",
        `"${(e.title || e.description || "").replace(/"/g, '""')}"`,
        `"${(e.category || "General").replace(/"/g, '""')}"`,
        parseFloat(e.amount) || 0,
        `"${(e.paymentMethod || e.paymentMode || "UPI/Cash").replace(/"/g, '""')}"`,
        `"${(e.notes || "").replace(/"/g, '""')}"`
      ]);

      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      const safeLabel = filteredData.rangeLabel.replace(/[^a-zA-Z0-9]/g, "_");
      link.setAttribute("download", `Expensy_Financial_Data_${safeLabel}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      hapticSuccess();
      setExportSuccess("CSV Export completed successfully!");
      setTimeout(() => setExportSuccess(null), 4000);
    } catch (err) {
      console.error("CSV Export failed:", err);
      hapticError();
      alert("Failed to export CSV: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  // PDF Export Action
  const handleExportPDF = async () => {
    hapticMedium();
    setIsExporting(true);
    setExportSuccess(null);

    try {
      exportFinancialReportPDF({
        expenses: filteredData.expenses,
        incomes: [],
        budget: budget || 50000,
        goals: goals || [],
        user: user || {},
        dateRange: filteredData.rangeLabel,
        currencySymbol: "₹"
      });

      hapticSuccess();
      setExportSuccess("PDF Report generated & ready!");
      setTimeout(() => setExportSuccess(null), 4000);
    } catch (err) {
      console.error("PDF Export failed:", err);
      hapticError();
      alert("Couldn't generate the PDF: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0, 0, 0, 0.65)",
      backdropFilter: "blur(10px)",
      zIndex: 9999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "16px"
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "24px",
          width: "100%",
          maxWidth: "480px",
          padding: "24px",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
          color: "var(--text-main, #0f172a)",
          position: "relative"
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: "42px",
              height: "42px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(99, 102, 241, 0.15))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#10b981"
            }}>
              <Download size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: "900", margin: 0, color: "var(--text-main)" }}>
                Export Financial Data
              </h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                Select date range & download raw CSV or styled PDF report
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              hapticLight();
              onClose();
            }}
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--text-main)"
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Date Range Selector */}
        <div style={{ marginBottom: "18px" }}>
          <label style={{ fontSize: "11px", fontWeight: "800", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px", display: "block" }}>
            Select Date Range
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {[
              { id: "this_month", label: "This Month" },
              { id: "last_month", label: "Last Month" },
              { id: "last_3_months", label: "Last 3 Months" },
              { id: "this_year", label: "This Year" },
              { id: "all", label: "All Available Data" },
              { id: "custom", label: "Custom Range" }
            ].map(r => (
              <button
                key={r.id}
                onClick={() => {
                  hapticLight();
                  setDateRangeKey(r.id);
                }}
                style={{
                  padding: "9px 12px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s",
                  background: dateRangeKey === r.id ? "var(--primary-blue, #6366f1)" : "var(--bg-secondary)",
                  color: dateRangeKey === r.id ? "#ffffff" : "var(--text-main)",
                  border: dateRangeKey === r.id ? "1px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color)"
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Custom Date Pickers */}
          {dateRangeKey === "custom" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>Start Date</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-secondary)",
                    color: "var(--text-main)",
                    fontSize: "12px"
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>End Date</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-secondary)",
                    color: "var(--text-main)",
                    fontSize: "12px"
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Filter Summary */}
        <div style={{
          background: "var(--bg-secondary)",
          borderRadius: "16px",
          padding: "12px 16px",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", textTransform: "uppercase" }}>Scope</span>
            <div style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>{filteredData.rangeLabel}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", textTransform: "uppercase" }}>Found</span>
            <div style={{ fontSize: "13px", fontWeight: "800", color: "var(--primary-blue, #6366f1)" }}>
              {filteredData.expenses.length} tx (₹{filteredData.totalAmount.toLocaleString("en-IN")})
            </div>
          </div>
        </div>

        {/* Feedback Alert */}
        {exportSuccess && (
          <div style={{
            background: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: "12px",
            padding: "10px 14px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            color: "#10b981",
            fontSize: "12px",
            fontWeight: "700"
          }}>
            <CheckCircle2 size={16} />
            <span>{exportSuccess}</span>
          </div>
        )}

        {/* Action Buttons: Dual CSV & PDF */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          {/* CSV Export */}
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            style={{
              padding: "14px",
              borderRadius: "16px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              color: "var(--text-main)",
              fontWeight: "800",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "6px",
              transition: "transform 0.15s, border-color 0.15s"
            }}
          >
            <Download size={20} color="#10b981" />
            <span>Export as CSV</span>
            <span style={{ fontSize: "10.5px", color: "var(--text-muted)", fontWeight: "500" }}>Raw spreadsheet data</span>
          </button>

          {/* PDF Export */}
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            style={{
              padding: "14px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
              border: "none",
              color: "#ffffff",
              fontWeight: "800",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 4px 14px rgba(99, 102, 241, 0.4)",
              transition: "transform 0.15s"
            }}
          >
            {isExporting ? <Loader2 size={20} className="animate-spin" /> : <FileText size={20} />}
            <span>Export as PDF</span>
            <span style={{ fontSize: "10.5px", color: "rgba(255,255,255,0.8)", fontWeight: "500" }}>Formatted visual report</span>
          </button>
        </div>

        {/* Safe Privacy Disclaimer */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "center", marginTop: "16px", fontSize: "11px", color: "var(--text-muted)" }}>
          <Shield size={12} color="#10b981" />
          <span>Only your own non-sensitive financial data is exported.</span>
        </div>
      </motion.div>
    </div>
  );
}
