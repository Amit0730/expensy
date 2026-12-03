"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

const CATEGORY_COLORS = {
  food: "#6366f1",
  transport: "#10b981",
  bills: "#8b5cf6",
  entertainment: "#f97316",
  shopping: "#f59e0b",
  health: "#ef4444",
  education: "#06b6d4",
  travel: "#14b8a6",
  other: "#94a3b8",
};

function getCategoryColor(cat = "") {
  const c = cat.toLowerCase();
  for (const key of Object.keys(CATEGORY_COLORS)) {
    if (c.includes(key)) return CATEGORY_COLORS[key];
  }
  return CATEGORY_COLORS.other;
}

const DEMO_CATEGORIES = [
  { label: "Food", value: 5000, color: CATEGORY_COLORS.food },
  { label: "Transport", value: 3000, color: CATEGORY_COLORS.transport },
  { label: "Bills", value: 8000, color: CATEGORY_COLORS.bills },
  { label: "Entertainment", value: 2000, color: CATEGORY_COLORS.entertainment },
];

function DonutChart({ segments, total, hovered, onHover }) {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 76;
  const innerR = 50;

  let cumAngle = -Math.PI / 2;
  const paths = segments.map((seg, i) => {
    const frac = total > 0 ? seg.value / total : 0;

    // Handle 100% single category (SVG arc degeneration bug fix)
    if (frac >= 0.999) {
      return {
        isFullCircle: true,
        outerR,
        innerR,
        cx,
        cy,
        color: seg.color,
        label: seg.label,
        value: seg.value,
        frac: 1,
        i,
      };
    }

    const angle = frac * 2 * Math.PI;
    const x1 = cx + outerR * Math.cos(cumAngle);
    const y1 = cy + outerR * Math.sin(cumAngle);
    const x2 = cx + innerR * Math.cos(cumAngle);
    const y2 = cy + innerR * Math.sin(cumAngle);
    cumAngle += angle;
    const x3 = cx + outerR * Math.cos(cumAngle);
    const y3 = cy + outerR * Math.sin(cumAngle);
    const x4 = cx + innerR * Math.cos(cumAngle);
    const y4 = cy + innerR * Math.sin(cumAngle);
    const large = angle > Math.PI ? 1 : 0;
    const d = [
      `M ${x1} ${y1}`,
      `A ${outerR} ${outerR} 0 ${large} 1 ${x3} ${y3}`,
      `L ${x4} ${y4}`,
      `A ${innerR} ${innerR} 0 ${large} 0 ${x2} ${y2}`,
      "Z",
    ].join(" ");
    return { d, color: seg.color, label: seg.label, value: seg.value, frac, i };
  });

  const hovSeg = hovered != null ? segments[hovered] : null;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
      {paths.map((p) =>
        p.isFullCircle ? (
          <circle
            key={p.i}
            cx={cx}
            cy={cy}
            r={(outerR + innerR) / 2}
            fill="none"
            stroke={p.color}
            strokeWidth={outerR - innerR}
            style={{
              transition: "transform 0.2s ease, opacity 0.2s ease",
              opacity: hovered != null && hovered !== p.i ? 0.45 : 1,
              cursor: "pointer",
            }}
            onMouseEnter={() => onHover(p.i)}
            onMouseLeave={() => onHover(null)}
            onTouchStart={() => onHover(p.i)}
            onTouchEnd={() => onHover(null)}
          />
        ) : (
          <path
            key={p.i}
            d={p.d}
            fill={p.color}
            stroke="var(--bg-color)"
            strokeWidth={hovered === p.i ? 3 : 2}
            style={{
              transform: hovered === p.i ? `scale(1.04)` : "scale(1)",
              transformOrigin: `${cx}px ${cy}px`,
              transition: "transform 0.2s ease, opacity 0.2s ease",
              opacity: hovered != null && hovered !== p.i ? 0.45 : 1,
              cursor: "pointer",
            }}
            onMouseEnter={() => onHover(p.i)}
            onMouseLeave={() => onHover(null)}
            onTouchStart={() => onHover(p.i)}
            onTouchEnd={() => onHover(null)}
          />
        )
      )}
      {/* Center label */}
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-muted)">
        {hovSeg ? hovSeg.label : "Total"}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--text-main)">
        {hovSeg
          ? `₹${hovSeg.value.toLocaleString("en-IN")}`
          : `₹${total.toLocaleString("en-IN")}`}
      </text>
    </svg>
  );
}

function CategoryBreakdown({ expenses }) {
  const router = useRouter();
  const [hovered, setHovered] = useState(null);

  const { segments, total, isDemoData } = useMemo(() => {
    if (!expenses || expenses.length === 0) {
      return { segments: DEMO_CATEGORIES, total: DEMO_CATEGORIES.reduce((s, d) => s + d.value, 0), isDemoData: true };
    }
    const map = {};
    for (const exp of expenses) {
      const cat = exp.category || "Other";
      if (!map[cat]) map[cat] = 0;
      map[cat] += Number(exp.amount) || 0;
    }
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    const segments = Object.entries(map).map(([label, value]) => ({
      label,
      value,
      color: getCategoryColor(label),
    })).sort((a, b) => b.value - a.value);
    return { segments, total, isDemoData: false };
  }, [expenses]);

  const hovSeg = hovered != null ? segments[hovered] : null;

  return (
    <div
      style={{
        background: "var(--card-bg)",
        borderRadius: "var(--radius-card, 24px)",
        padding: "20px",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
      }}
    >
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
      >
        <h4
          style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}
        >
          Category Breakdown
        </h4>
        <button
          onClick={() => router.push("/expenses")}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--text-muted)",
            display: "flex",
            alignItems: "center",
            padding: 0,
          }}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Tooltip for hovered segment */}
      {hovSeg && (
        <div
          style={{
            position: "absolute",
            background: "var(--card-bg-solid)",
            border: "1px solid var(--border-color)",
            borderRadius: "12px",
            padding: "10px 14px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
            zIndex: 50,
            fontSize: "13px",
            fontWeight: "600",
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: hovSeg.color, marginRight: "6px" }} />
          {hovSeg.label}: ₹{hovSeg.value.toLocaleString("en-IN")}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "center", position: "relative" }}>
        <DonutChart segments={segments} total={total} hovered={hovered} onHover={setHovered} />
      </div>

      {/* Legend */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px 20px",
          justifyContent: "center",
          marginTop: "16px",
        }}
      >
        {segments.map((seg, i) => (
          <div
            key={seg.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              opacity: hovered != null && hovered !== i ? 0.5 : 1,
              transition: "opacity 0.2s",
              cursor: "pointer",
            }}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                background: seg.color,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
              {seg.label}
            </span>
          </div>
        ))}
      </div>
      {isDemoData && (
        <p style={{ fontSize: "11px", color: "var(--text-muted)", textAlign: "center", marginTop: "8px", opacity: 0.7 }}>
          Demo data shown
        </p>
      )}
    </div>
  );
}

function MonthlyComparison({ expenses }) {
  const [tooltip, setTooltip] = useState(null); // 'last' | 'this'

  const { lastMonth, thisMonth, aiProjection, isDemoData } = useMemo(() => {
    if (!expenses || expenses.length === 0) {
      return { lastMonth: 7000, thisMonth: 11000, aiProjection: 3826, isDemoData: true };
    }
    const now = new Date();
    const thisM = now.getMonth();
    const thisY = now.getFullYear();
    const lastM = thisM === 0 ? 11 : thisM - 1;
    const lastY = thisM === 0 ? thisY - 1 : thisY;

    let last = 0, curr = 0;
    for (const exp of expenses) {
      const d = new Date(exp.date);
      if (!isNaN(d)) {
        if (d.getMonth() === lastM && d.getFullYear() === lastY) last += Number(exp.amount) || 0;
        if (d.getMonth() === thisM && d.getFullYear() === thisY) curr += Number(exp.amount) || 0;
      }
    }
    const today = now.getDate();
    const daysInMonth = new Date(thisY, thisM + 1, 0).getDate();
    const projection = today > 0 ? Math.round((curr / today) * daysInMonth) : curr;
    return { lastMonth: last, thisMonth: curr, aiProjection: projection, isDemoData: false };
  }, [expenses]);

  const maxVal = Math.max(lastMonth, thisMonth, aiProjection, 1);
  const lastH = (lastMonth / maxVal) * 120;
  const thisH = (thisMonth / maxVal) * 120;
  const projH = (aiProjection / maxVal) * 120;

  return (
    <div
      style={{
        background: "var(--card-bg)",
        borderRadius: "var(--radius-card, 24px)",
        padding: "20px",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ marginBottom: "16px" }}>
        <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 2px" }}>
          Monthly Comparison
        </h4>
        <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>(Tap bar for details)</p>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: "absolute",
            top: "52px",
            right: "20px",
            background: "var(--card-bg-solid)",
            border: "1px solid var(--border-color)",
            borderRadius: "12px",
            padding: "10px 14px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
            zIndex: 50,
            fontSize: "12px",
            minWidth: "160px",
          }}
        >
          <p style={{ fontWeight: "700", color: "var(--text-main)", margin: "0 0 6px" }}>
            {tooltip === "last" ? "Last Month" : "This Month"}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#6366f1" }} />
            <span style={{ color: "var(--text-main)", fontSize: "12px" }}>
              Spent: {(tooltip === "last" ? lastMonth : thisMonth).toLocaleString("en-IN")}
            </span>
          </div>
          {tooltip === "this" && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: "10px", height: "10px", borderRadius: "50%", border: "2px solid #6366f1", background: "transparent" }} />
              <span style={{ color: "var(--text-main)", fontSize: "12px" }}>
                AI Projection: {aiProjection.toLocaleString("en-IN")}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Bar chart */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-around",
          height: "130px",
          paddingBottom: "0",
          gap: "16px",
        }}
      >
        {/* Last Month */}
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", flex: 1, cursor: "pointer" }}
          onClick={() => setTooltip(tooltip === "last" ? null : "last")}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "60px",
              height: `${lastH}px`,
              borderRadius: "10px 10px 0 0",
              background: "var(--bg-secondary)",
              transition: "height 0.4s ease",
              minHeight: "8px",
            }}
          />
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", whiteSpace: "nowrap" }}>
            Last Month
          </span>
        </div>

        {/* This Month */}
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", flex: 1, cursor: "pointer" }}
          onClick={() => setTooltip(tooltip === "this" ? null : "this")}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", gap: "0" }}>
            {/* AI Projection part (above) */}
            {aiProjection > thisMonth && (
              <div
                style={{
                  width: "100%",
                  maxWidth: "60px",
                  height: `${projH - thisH}px`,
                  borderRadius: "10px 10px 0 0",
                  background: "rgba(99,102,241,0.18)",
                  minHeight: "4px",
                  transition: "height 0.4s ease",
                }}
              />
            )}
            {/* Spent bar */}
            <div
              style={{
                width: "100%",
                maxWidth: "60px",
                height: `${Math.min(thisH, projH > thisMonth ? projH : thisH)}px`,
                borderRadius: aiProjection > thisMonth ? "0 0 0 0" : "10px 10px 0 0",
                background: "linear-gradient(180deg, #818cf8 0%, #6366f1 100%)",
                transition: "height 0.4s ease",
                minHeight: "8px",
              }}
            />
          </div>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", whiteSpace: "nowrap" }}>
            This Month
          </span>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: "16px", marginTop: "12px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "12px", height: "12px", borderRadius: "3px", background: "var(--bg-secondary)" }} />
          <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>Spent</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "12px", height: "12px", borderRadius: "50%", border: "2px solid #6366f1", background: "transparent" }} />
          <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>AI Projection</span>
        </div>
      </div>

      {isDemoData && (
        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px", opacity: 0.7 }}>
          Demo data shown
        </p>
      )}
    </div>
  );
}

export default function SpendingGraphs({ expenses = [], isLoading = false }) {
  const isDemoData = !expenses || expenses.length === 0;

  return (
    <div style={{ marginBottom: "8px" }}>
      <h2 style={{ fontSize: "20px", fontWeight: "700", color: "var(--text-main)", marginBottom: "12px", letterSpacing: "-0.01em" }}>
        Spending Analysis
      </h2>

      {/* Demo Data Banner */}
      {isDemoData && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "14px",
            background: "rgba(99,102,241,0.08)",
            border: "1px solid rgba(99,102,241,0.18)",
            color: "var(--primary-blue)",
            fontSize: "13px",
            fontWeight: "600",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span>✨</span>
          <span>Viewing Demo Data. Add expenses to see real insights!</span>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <CategoryBreakdown expenses={expenses} />
        <MonthlyComparison expenses={expenses} />
      </div>
    </div>
  );
}
