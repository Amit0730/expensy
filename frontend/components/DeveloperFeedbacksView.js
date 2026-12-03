"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search, Star, Trash2, CheckCircle2, Circle, Clock,
  Filter, ArrowUpDown, Sparkles, AlertTriangle, RefreshCw
} from "lucide-react";
import {
  FEEDBACK_CATEGORIES,
  subscribeToFeedbacksForDev,
  markFeedbackRead,
  deleteFeedbackDoc
} from "../utils/feedback";
import { hapticLight, hapticMedium, hapticSuccess, hapticHeavy } from "../utils/haptics";

export default function DeveloperFeedbacksView({ onUnreadCountChange }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "new" | "read"
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc"); // "desc" | "asc"

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }

  // ── 1. Real-time Subscription to Feedbacks ──────────────────────────────────
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToFeedbacksForDev(({ feedbacks: list, unreadCount }) => {
      setFeedbacks(list);
      setLoading(false);
      if (onUnreadCountChange) {
        onUnreadCountChange(unreadCount);
      }
    });

    return () => unsubscribe();
  }, [onUnreadCountChange]);

  // ── 2. Filter & Search Logic ────────────────────────────────────────────────
  const filteredFeedbacks = useMemo(() => {
    let result = [...feedbacks];

    // Status filter
    if (statusFilter === "new") {
      result = result.filter((f) => !f.isRead);
    } else if (statusFilter === "read") {
      result = result.filter((f) => f.isRead);
    }

    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter((f) => f.category === categoryFilter);
    }

    // Search query (User name, Email, Feedback text)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((f) =>
        (f.displayName || "").toLowerCase().includes(q) ||
        (f.email || "").toLowerCase().includes(q) ||
        (f.text || "").toLowerCase().includes(q)
      );
    }

    // Sort order
    result.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
    });

    return result;
  }, [feedbacks, statusFilter, categoryFilter, searchQuery, sortOrder]);

  const handleToggleRead = async (item, e) => {
    e.stopPropagation();
    hapticLight();
    const nextReadState = !item.isRead;
    await markFeedbackRead(item.id, nextReadState);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    hapticHeavy();
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    await deleteFeedbackDoc(targetId);
  };

  const handleTriggerDevTest = () => {
    hapticMedium();
    window.dispatchEvent(new CustomEvent("expensy_open_feedback_prompt"));
  };

  const totalCount = feedbacks.length;
  const unreadCount = feedbacks.filter((f) => !f.isRead).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {/* ── Top Action Bar: Search, Stats & Test Prompt ──────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h4 style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-muted, #94a3b8)", margin: 0, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            User Feedbacks ({totalCount})
            {unreadCount > 0 && (
              <span style={{ marginLeft: "8px", background: "#ef4444", color: "#fff", fontSize: "11px", fontWeight: "900", padding: "2px 8px", borderRadius: "999px" }}>
                {unreadCount} NEW
              </span>
            )}
          </h4>
        </div>

        {/* Developer Test Mode Trigger */}
        <button
          type="button"
          onClick={handleTriggerDevTest}
          title="Simulate in-app user feedback prompt without waiting 7 days"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(99, 102, 241, 0.2))",
            border: "1px solid rgba(139, 92, 246, 0.35)",
            borderRadius: "12px",
            padding: "6px 12px",
            color: "#8b5cf6",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
            transition: "all 0.15s ease"
          }}
        >
          <Sparkles size={14} />
          <span>Test Feedback Prompt</span>
        </button>
      </div>

      {/* ── Search Input Capsule (Single Surface, Zero Double Background) ─────── */}
      <div className="dev-search-capsule">
        <Search size={16} color="var(--text-muted, #94a3b8)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          className="dev-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by user, email, or message..."
          autoComplete="off"
          spellCheck="false"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            style={{
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontSize: "12px",
              padding: 0
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* ── Filters & Sorting Row ────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px", scrollbarWidth: "none" }}>
        {/* Status Pills */}
        <button
          onClick={() => { hapticLight(); setStatusFilter("all"); }}
          style={{
            padding: "5px 12px",
            borderRadius: "10px",
            border: statusFilter === "all" ? "1px solid #8b5cf6" : "1px solid var(--border-color, rgba(255,255,255,0.1))",
            background: statusFilter === "all" ? "rgba(139, 92, 246, 0.15)" : "transparent",
            color: statusFilter === "all" ? "#8b5cf6" : "var(--text-muted, #94a3b8)",
            fontSize: "11.5px",
            fontWeight: "700",
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          All ({totalCount})
        </button>

        <button
          onClick={() => { hapticLight(); setStatusFilter("new"); }}
          style={{
            padding: "5px 12px",
            borderRadius: "10px",
            border: statusFilter === "new" ? "1px solid #ef4444" : "1px solid var(--border-color, rgba(255,255,255,0.1))",
            background: statusFilter === "new" ? "rgba(239, 68, 68, 0.15)" : "transparent",
            color: statusFilter === "new" ? "#ef4444" : "var(--text-muted, #94a3b8)",
            fontSize: "11.5px",
            fontWeight: "700",
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          New ({unreadCount})
        </button>

        <button
          onClick={() => { hapticLight(); setStatusFilter("read"); }}
          style={{
            padding: "5px 12px",
            borderRadius: "10px",
            border: statusFilter === "read" ? "1px solid #10b981" : "1px solid var(--border-color, rgba(255,255,255,0.1))",
            background: statusFilter === "read" ? "rgba(16, 185, 129, 0.15)" : "transparent",
            color: statusFilter === "read" ? "#10b981" : "var(--text-muted, #94a3b8)",
            fontSize: "11.5px",
            fontWeight: "700",
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          Read ({totalCount - unreadCount})
        </button>

        <div style={{ width: "1px", height: "20px", background: "var(--border-color, rgba(255,255,255,0.1))", margin: "auto 4px" }} />

        {/* Category Pills */}
        {FEEDBACK_CATEGORIES.map((cat) => {
          const isSelected = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                hapticLight();
                setCategoryFilter(isSelected ? "all" : cat.id);
              }}
              style={{
                padding: "5px 10px",
                borderRadius: "10px",
                border: isSelected ? `1px solid ${cat.color}` : "1px solid var(--border-color, rgba(255,255,255,0.1))",
                background: isSelected ? `${cat.color}20` : "transparent",
                color: isSelected ? cat.color : "var(--text-muted, #94a3b8)",
                fontSize: "11.5px",
                fontWeight: isSelected ? "700" : "500",
                cursor: "pointer",
                whiteSpace: "nowrap"
              }}
            >
              {cat.label}
            </button>
          );
        })}

        {/* Sort Toggle */}
        <button
          onClick={() => {
            hapticLight();
            setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
          }}
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            padding: "5px 10px",
            borderRadius: "10px",
            border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
            background: "transparent",
            color: "var(--text-muted, #94a3b8)",
            fontSize: "11.5px",
            fontWeight: "600",
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <ArrowUpDown size={12} />
          <span>{sortOrder === "desc" ? "Newest First" : "Oldest First"}</span>
        </button>
      </div>

      {/* ── Feedback Cards List ──────────────────────────────────────────────── */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px 16px", color: "var(--text-muted)" }}>
          <RefreshCw size={22} className="animate-spin" style={{ margin: "0 auto 8px" }} />
          <p style={{ margin: 0, fontSize: "13px" }}>Loading feedbacks...</p>
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "48px 16px",
            background: "var(--bg-secondary, rgba(255, 255, 255, 0.03))",
            borderRadius: "20px",
            border: "1px dashed var(--border-color, rgba(255, 255, 255, 0.1))",
            color: "var(--text-muted, #94a3b8)"
          }}
        >
          <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: "700" }}>No feedbacks found.</p>
          <p style={{ margin: 0, fontSize: "12px" }}>
            {searchQuery || categoryFilter !== "all" || statusFilter !== "all"
              ? "Try adjusting your search query or filters."
              : "When users submit in-app feedback, it will appear here in real-time."}
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredFeedbacks.map((item) => {
            const catObj = FEEDBACK_CATEGORIES.find((c) => c.id === item.category) || {
              label: item.category || "General",
              color: "#64748b"
            };

            const formattedDate = item.createdAt
              ? new Date(item.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })
              : "Recent";

            const initials = (item.displayName || "U")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={item.id}
                style={{
                  background: item.isRead
                    ? "var(--bg-secondary, rgba(255, 255, 255, 0.04))"
                    : "rgba(139, 92, 246, 0.06)",
                  border: item.isRead
                    ? "1px solid var(--border-color, rgba(255, 255, 255, 0.08))"
                    : "1.5px solid rgba(139, 92, 246, 0.35)",
                  borderRadius: "20px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  position: "relative",
                  boxShadow: item.isRead ? "none" : "0 4px 20px rgba(139, 92, 246, 0.12)",
                  transition: "all 0.2s ease"
                }}
              >
                {/* Header: User Info & Meta */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {/* User Avatar Initials */}
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #8b5cf6, #3b82f6)",
                        color: "#ffffff",
                        fontSize: "13px",
                        fontWeight: "800",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0
                      }}
                    >
                      {initials}
                    </div>

                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-main, #ffffff)" }}>
                          {item.displayName || "Expensy User"}
                        </span>
                        {item.email && (
                          <span style={{ fontSize: "11px", color: "var(--text-muted, #94a3b8)" }}>
                            ({item.email})
                          </span>
                        )}
                        {item.isTest && (
                          <span style={{ background: "rgba(139, 92, 246, 0.2)", color: "#a78bfa", fontSize: "10px", fontWeight: "800", padding: "1px 6px", borderRadius: "6px" }}>
                            TEST
                          </span>
                        )}
                      </div>

                      {/* Stars & Category Tag */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "3px" }}>
                        {item.rating && (
                          <div style={{ display: "flex", gap: "2px" }}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={13}
                                color={star <= item.rating ? "#f59e0b" : "var(--text-muted, #cbd5e1)"}
                                fill={star <= item.rating ? "#f59e0b" : "none"}
                              />
                            ))}
                          </div>
                        )}

                        <span
                          style={{
                            background: `${catObj.color}1a`,
                            color: catObj.color,
                            fontSize: "11px",
                            fontWeight: "700",
                            padding: "2px 8px",
                            borderRadius: "8px",
                            border: `1px solid ${catObj.color}33`
                          }}
                        >
                          {catObj.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Date & Status Pill */}
                  <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-muted, #94a3b8)" }}>
                      {formattedDate}
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "800",
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: item.isRead ? "rgba(148, 163, 184, 0.15)" : "rgba(239, 68, 68, 0.15)",
                        color: item.isRead ? "var(--text-muted, #94a3b8)" : "#ef4444",
                        textTransform: "uppercase"
                      }}
                    >
                      {item.isRead ? "Read" : "New"}
                    </span>
                  </div>
                </div>

                {/* Feedback Message Body */}
                <div
                  style={{
                    fontSize: "13.5px",
                    lineHeight: "1.55",
                    color: "var(--text-main, #e2e8f0)",
                    background: "var(--bg-secondary, rgba(0, 0, 0, 0.15))",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word"
                  }}
                >
                  &ldquo;{item.text}&rdquo;
                </div>

                {/* Bottom Actions Row */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "4px" }}>
                  <button
                    type="button"
                    onClick={(e) => handleToggleRead(item, e)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "transparent",
                      border: "none",
                      color: item.isRead ? "var(--text-muted, #94a3b8)" : "#8b5cf6",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      padding: "4px 6px"
                    }}
                  >
                    {item.isRead ? (
                      <>
                        <Circle size={14} />
                        <span>Mark as Unread</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} />
                        <span>Mark as Read</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticLight();
                      setDeleteTarget({ id: item.id, name: item.displayName || "User" });
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      borderRadius: "10px",
                      padding: "4px 10px",
                      color: "#ef4444",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      cursor: "pointer"
                    }}
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Delete Confirmation Dialog ──────────────────────────────────────── */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.7)",
            backdropFilter: "blur(6px)",
            zIndex: 10005,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--card-bg-solid, #0f172a)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "24px",
              width: "100%",
              maxWidth: "380px",
              padding: "24px",
              color: "var(--text-main, #ffffff)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5)",
              textAlign: "center"
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
                color: "#ef4444"
              }}
            >
              <AlertTriangle size={24} />
            </div>

            <h3 style={{ fontSize: "17px", fontWeight: "800", margin: "0 0 6px" }}>
              Delete Feedback?
            </h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted, #94a3b8)", margin: "0 0 20px" }}>
              Are you sure you want to delete this feedback from <strong>{deleteTarget.name}</strong>? This action cannot be undone.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "14px",
                  border: "1px solid var(--border-color, rgba(255, 255, 255, 0.1))",
                  background: "transparent",
                  color: "var(--text-main, #ffffff)",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "14px",
                  border: "none",
                  background: "#ef4444",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
