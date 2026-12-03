"use client";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

export default function TotalLoanCard({ loans = [], isLoading = false }) {
  const router = useRouter();

  const { totalBorrowed, owedToYou, youOwe } = (loans || []).reduce(
    (acc, curr) => {
      const amt = Number(curr.amount || 0);
      if (curr.type === "borrowed" || curr.type === "you_owe") {
        acc.youOwe += amt;
        acc.totalBorrowed += amt;
      } else {
        acc.owedToYou += amt;
      }
      return acc;
    },
    { totalBorrowed: 0, owedToYou: 0, youOwe: 0 }
  );

  return (
    <div
      onClick={() => router.push("/loans")}
      style={{
        background: "var(--card-bg)",
        borderRadius: "var(--radius-card, 24px)",
        padding: "20px",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
        cursor: "pointer",
        marginBottom: "8px",
        transition: "all 0.2s ease"
      }}
    >
      {/* Total Borrowed Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "8px",
        }}
      >
        {/* Icon bubble */}
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: "rgba(239,68,68,0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
            <path d="M15 9H9l3 3-3 3h6" />
          </svg>
        </div>
        <span
          style={{
            fontSize: "16px",
            fontWeight: "700",
            color: "var(--text-main)",
          }}
        >
          Total Borrowed
        </span>
        <div style={{ marginLeft: "auto" }}>
          <ChevronRight size={18} color="var(--text-muted)" />
        </div>
      </div>

      {/* Big amount */}
      <div style={{ marginBottom: "4px" }}>
        <span
          suppressHydrationWarning
          style={{
            fontSize: "36px",
            fontWeight: "800",
            color: "var(--user-data-color, var(--text-main))",
            letterSpacing: "-0.03em",
            display: "block",
          }}
        >
          ₹{totalBorrowed.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
        </span>
        <span style={{ fontSize: "13px", color: "var(--text-muted)", fontWeight: "500" }}>
          Amount to be repaid
        </span>
      </div>

      {/* Sub-row: owed to you */}
      {owedToYou > 0 && (
        <div
          style={{
            marginTop: "10px",
            padding: "10px 14px",
            background: "rgba(16,185,129,0.06)",
            borderRadius: "12px",
            border: "1px solid rgba(16,185,129,0.15)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
            Owed to You
          </span>
          <span style={{ fontSize: "14px", fontWeight: "700", color: "#10b981" }}>
            ₹{owedToYou.toLocaleString("en-IN")}
          </span>
        </div>
      )}
    </div>
  );
}
