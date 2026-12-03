"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ChevronUp, ShoppingBag, Utensils, Car,
  Film, Zap, DollarSign, Heart, Book
} from "lucide-react";
import { hapticLight, hapticMedium } from "../utils/haptics";
import EmptyState from "./EmptyState";
import AnimatedAmount from "./AnimatedAmount";

function getCategoryIcon(cat = "") {
  const c = cat.toLowerCase();
  if (c.includes("food") || c.includes("coffee") || c.includes("dining") || c.includes("restaurant"))
    return <Utensils size={20} color="#6366f1" />;
  if (c.includes("travel") || c.includes("cab") || c.includes("fuel") || c.includes("transport"))
    return <Car size={20} color="#10b981" />;
  if (c.includes("shopping") || c.includes("grocery"))
    return <ShoppingBag size={20} color="#f59e0b" />;
  if (c.includes("entertainment") || c.includes("movie") || c.includes("netflix"))
    return <Film size={20} color="#8b5cf6" />;
  if (c.includes("utility") || c.includes("bill") || c.includes("electric"))
    return <Zap size={20} color="#ef4444" />;
  if (c.includes("health") || c.includes("medical") || c.includes("gym"))
    return <Heart size={20} color="#f97316" />;
  if (c.includes("education") || c.includes("book") || c.includes("course"))
    return <Book size={20} color="#06b6d4" />;
  return <DollarSign size={20} color="#6366f1" />;
}

export default function RecentExpenses({ expenses = [], limit = 5, isLoading = false }) {
  const router = useRouter();
  const [minimized, setMinimized] = useState(false);

  const recent = (expenses || []).slice(0, limit);

  return (
    <div style={{ marginBottom: "24px" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <h2
          style={{
            fontSize: "20px",
            fontWeight: "700",
            margin: 0,
            color: "var(--text-main)",
            letterSpacing: "-0.01em",
          }}
        >
          Recent Expenses
        </h2>
        <button
          onClick={() => setMinimized(!minimized)}
          style={{
            background: "var(--card-bg)",
            border: "1px solid var(--border-color)",
            cursor: "pointer",
            color: "var(--text-muted)",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "9999px",
            transition: "all 0.2s",
            boxShadow: "var(--shadow-sm)",
          }}
          aria-label="Toggle"
        >
          <ChevronUp
            size={16}
            style={{
              transform: minimized ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.25s ease",
            }}
          />
        </button>
      </div>

      {!minimized && (
        <>
          {recent.length === 0 ? (
            <EmptyState
              icon={DollarSign}
              title="No expenses yet"
              description="Start by adding or scanning your first purchase!"
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {recent.map((exp, idx) => (
                <div
                  key={exp.id || idx}
                  style={{
                    position: "relative",
                    borderRadius: "16px",
                    overflow: "hidden"
                  }}
                >
                  {/* Background Action Buttons revealed on swipe */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0 16px",
                      borderRadius: "16px",
                      background: "var(--bg-secondary)"
                    }}
                  >
                    {/* Left Swipe Action (Split Expense) */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#8b5cf6", fontWeight: "700", fontSize: "12px" }}>
                      <span>👥</span>
                      <span>Split</span>
                    </div>
                    {/* Right Swipe Action (Delete) */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#ef4444", fontWeight: "700", fontSize: "12px" }}>
                      <span>Delete</span>
                      <span>🗑️</span>
                    </div>
                  </div>

                  {/* Swipeable Motion Container */}
                  <motion.div
                    drag="x"
                    dragConstraints={{ left: -80, right: 80 }}
                    dragElastic={0.1}
                    onDragEnd={async (_, info) => {
                      if (info.offset.x < -60) {
                        // Swiped Left -> Delete
                        if (confirm(`Delete expense '${exp.title || exp.category || "Expense"}'?`)) {
                          try {
                            const { StorageService } = await import("../utils/storage");
                            await StorageService.deleteExpense(exp.id);
                          } catch (e) { console.error("Swipe delete error", e); }
                        }
                      } else if (info.offset.x > 60) {
                        // Swiped Right -> Split with Family
                        router.push(`/family?splitAmount=${exp.amount}&splitReason=${encodeURIComponent(exp.title || exp.category || "Expense")}`);
                      }
                    }}
                    onClick={() => router.push(`/expense-details?id=${exp.id}`)}
                    style={{
                      padding: "14px 16px",
                      background: "var(--card-bg)",
                      borderRadius: "16px",
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      cursor: "pointer",
                      boxShadow: "var(--shadow-sm)",
                      position: "relative",
                      zIndex: 2,
                      userSelect: "none"
                    }}
                  >
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "14px",
                        background: "var(--bg-secondary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      {exp.image ? (
                        <img
                          src={exp.image}
                          alt=""
                          style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "14px" }}
                        />
                      ) : (
                        getCategoryIcon(exp.category || exp.title)
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "14px",
                          fontWeight: "700",
                          color: "var(--text-main)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {exp.title || exp.category || "Expense"}
                      </p>
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: "11px",
                          color: "var(--text-muted)",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        {exp.date || "Today"}
                        {exp.category && (
                          <>
                            <span>•</span>
                            <span>{exp.category}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <span
                      style={{
                        fontSize: "15px",
                        fontWeight: "700",
                        color: "var(--user-data-color, var(--text-main))",
                        letterSpacing: "-0.01em",
                        flexShrink: 0,
                      }}
                    >
                      <AnimatedAmount amount={exp.amount} />
                    </span>
                  </motion.div>
                </div>
              ))}


              {/* View All button */}
              {expenses.length > limit && (
                <button
                  onClick={() => router.push("/expenses")}
                  style={{
                    background: "none",
                    border: "1px solid var(--border-color)",
                    color: "var(--primary-blue)",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                    padding: "12px",
                    borderRadius: "14px",
                    width: "100%",
                    transition: "all 0.2s ease",
                  }}
                >
                  View All ({expenses.length}) <ChevronRight size={14} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
