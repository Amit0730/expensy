"use client";
import Card from "./Card";

export default function LoanInsights({ loans = [] }) {
  const activeCount = (loans || []).filter(l => l.status !== "settled" && l.status !== "paid").length;
  const paidCount = (loans || []).filter(l => l.status === "settled" || l.status === "paid").length;
  return (
    <Card title="Loan Summary Insights">
      <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5" }}>
        You currently have <strong style={{ color: "var(--text-main)" }}>{activeCount} active loan(s)</strong>
        {paidCount > 0 && <span style={{ color: "#10b981", fontWeight: "700" }}> ({paidCount} settled in history)</span>}.
      </p>
    </Card>
  );
}
