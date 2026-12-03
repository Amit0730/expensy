"use client";
import Card from "./Card";

export default function CategoryTimeChart({ expenses = [] }) {
  return (
    <Card title="Category Over Time">
      <div style={{ height: "140px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", fontSize: "13px" }}>
        Category breakdown over time chart ready
      </div>
    </Card>
  );
}
