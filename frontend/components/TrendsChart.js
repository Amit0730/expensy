"use client";
import Card from "./Card";

export default function TrendsChart({ expenses = [] }) {
  return (
    <Card title="Monthly Trends Analytics">
      <div style={{ height: "140px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: "13px" }}>
        Spending trends breakdown ready
      </div>
    </Card>
  );
}
