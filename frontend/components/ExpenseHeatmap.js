"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info, AlertCircle, Sparkles, X, Cake } from "lucide-react";
import { useCurrency } from "../utils/useCurrency";
import { hapticLight } from "../utils/haptics";
import { useAuth } from "../context/AuthContext";
import { getIndianEventForDate, getIndianEventsForMonth, getFestivalTheme } from "../utils/indianCalendarEvents";

export default function ExpenseHeatmap({ expenses = [], budget = 50000 }) {
  const { user } = useAuth();
  const currencyObj = useCurrency();
  const fmtCurrency = currencyObj.formatCurrency || currencyObj.format || ((v) => `₹${Number(v || 0).toLocaleString()}`);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleString("default", { month: "long" });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // User Birthday Calculation
  const userBirthday = useMemo(() => {
    let bStr = user?.birthday;
    if (!bStr && typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("expensy_cached_user");
        if (cached) bStr = JSON.parse(cached)?.birthday;
      } catch (_) {}
    }
    if (!bStr) return null;
    try {
      const parts = bStr.split("-");
      if (parts.length >= 3) {
        const bMonth = parseInt(parts[1], 10) - 1;
        const bDay = parseInt(parts[2], 10);
        return {
          year: parseInt(parts[0], 10),
          month: bMonth,
          day: bDay,
          dateStr: `${year}-${String(bMonth + 1).padStart(2, "0")}-${String(bDay).padStart(2, "0")}`
        };
      }
    } catch (_) {}
    return null;
  }, [user?.birthday, year]);

  // Aggregate daily expenses for selected month
  const dailyData = useMemo(() => {
    const map = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      map[dateStr] = { total: 0, items: [] };
    }

    expenses.forEach((exp) => {
      if (!exp.date) return;
      const expDate = new Date(exp.date);
      if (expDate.getFullYear() === year && expDate.getMonth() === month) {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(expDate.getDate()).padStart(2, "0")}`;
        if (map[dateStr]) {
          const amt = parseFloat(exp.amount) || 0;
          map[dateStr].total += amt;
          map[dateStr].items.push(exp);
        }
      }
    });

    return map;
  }, [expenses, year, month, daysInMonth]);

  // Indian & Hindu festivals for this month (including user's birthday if in this month)
  const monthEvents = useMemo(() => {
    const list = [...getIndianEventsForMonth(year, month)];
    if (userBirthday && userBirthday.month === month) {
      const bdayTitle = user?.name ? `${user.name.split(/\s+/)[0]}'s Birthday` : "Your Birthday";
      list.push({
        day: userBirthday.day,
        title: `${bdayTitle} 🎂`,
        emoji: "🎂",
        type: "birthday",
        dateStr: userBirthday.dateStr
      });
      list.sort((a, b) => a.day - b.day);
    }
    return list;
  }, [year, month, userBirthday, user?.name]);

  // Calculate trailing empty cells on the last row
  const totalOccupiedSlots = firstDayOfWeek + daysInMonth;
  const trailingEmptySlots = (7 - (totalOccupiedSlots % 7)) % 7;

  // Most prominent festival/special day of this month
  const prominentEvent = useMemo(() => {
    if (!monthEvents || monthEvents.length === 0) return null;
    // Prefer birthday if in this month
    const bdayEv = monthEvents.find(e => e.type === "birthday");
    if (bdayEv) return bdayEv;
    const gazetted = monthEvents.find(e => e.type === "gazetted");
    if (gazetted) return gazetted;
    const hindu = monthEvents.find(e => e.type === "hindu");
    if (hindu) return hindu;
    return monthEvents[0];
  }, [monthEvents]);

  // Average daily budget threshold
  const dailyBudgetAverage = (budget || 50000) / daysInMonth;

  // Check if a date matches today
  const today = new Date();
  const isToday = (d) =>
    today.getFullYear() === year &&
    today.getMonth() === month &&
    today.getDate() === d;

  const getHeatmapTileStyle = (total, isCurrentDay, isSelected, indianEvent, isBirthday) => {
    if (isSelected) {
      return {
        bg: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
        color: "#ffffff",
        border: "2px solid #ffffff",
        shadow: "0 4px 14px rgba(99, 102, 241, 0.5)",
        textShadow: "none"
      };
    }

    // Special Birthday Theme with vibrant Cake Gradient & Glow
    if (isBirthday) {
      return {
        bg: "linear-gradient(135deg, #ec4899 0%, #f43f5e 45%, #fbbf24 100%)",
        color: "#ffffff",
        border: isCurrentDay ? "2.5px solid #ffffff" : "1.5px solid rgba(251, 191, 36, 0.9)",
        shadow: "0 4px 16px rgba(236, 72, 153, 0.5)",
        textShadow: "0 1px 2px rgba(0,0,0,0.3)"
      };
    }

    const festTheme = indianEvent ? getFestivalTheme(indianEvent) : null;

    if (total === 0) {
      if (festTheme) {
        return {
          bg: festTheme.bg,
          color: festTheme.color,
          border: isCurrentDay ? "2.5px solid #6366f1" : festTheme.border,
          shadow: festTheme.shadow,
          textShadow: festTheme.textShadow || "none"
        };
      }
      return {
        bg: isCurrentDay ? "rgba(99, 102, 241, 0.12)" : "var(--bg-secondary, #f1f5f9)",
        color: isCurrentDay ? "#6366f1" : "var(--text-secondary, #475569)",
        border: isCurrentDay ? "2px solid #6366f1" : "1px solid var(--border-color, #e2e8f0)",
        shadow: isCurrentDay ? "0 0 10px rgba(99, 102, 241, 0.25)" : "none",
        textShadow: "none"
      };
    }

    // When there is spending on a festival day, use the festival background
    if (festTheme) {
      return {
        bg: festTheme.bg,
        color: festTheme.color,
        border: isCurrentDay ? "2.5px solid #6366f1" : festTheme.border,
        shadow: festTheme.shadow,
        textShadow: festTheme.textShadow || "none"
      };
    }

    const ratio = total / dailyBudgetAverage;
    if (ratio <= 0.4) {
      // Low spend — Emerald Green
      return {
        bg: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
        color: "#ffffff",
        border: isCurrentDay ? "2px solid #6366f1" : "none",
        shadow: "0 2px 8px rgba(16, 185, 129, 0.3)",
        textShadow: "none"
      };
    }
    if (ratio <= 0.9) {
      // Moderate spend — Amber Yellow
      return {
        bg: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
        color: "#ffffff",
        border: isCurrentDay ? "2px solid #6366f1" : "none",
        shadow: "0 2px 8px rgba(245, 158, 11, 0.3)",
        textShadow: "none"
      };
    }
    if (ratio <= 1.6) {
      // High spend — Coral Orange/Red
      return {
        bg: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
        color: "#ffffff",
        border: isCurrentDay ? "2px solid #6366f1" : "none",
        shadow: "0 2px 8px rgba(249, 115, 22, 0.3)",
        textShadow: "none"
      };
    }
    // Very high / Excessive spend — Deep Crimson Red
    return {
      bg: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
      color: "#ffffff",
      border: isCurrentDay ? "2px solid #6366f1" : "none",
      shadow: "0 2px 8px rgba(239, 68, 68, 0.4)",
      textShadow: "none"
    };
  };

  const handleMonthChange = (offset) => {
    hapticLight();
    setSelectedDay(null);
    setCurrentDate(new Date(year, month + offset, 1));
  };

  const selectedEvent = useMemo(() => {
    if (!selectedDay) return null;
    const parts = selectedDay.split("-");
    if (parts.length === 3) {
      const dayNum = parseInt(parts[2], 10);
      if (userBirthday && userBirthday.month === month && userBirthday.day === dayNum) {
        const name = user?.name ? user.name.split(/\s+/)[0] : "You";
        return {
          title: `Happy Birthday, ${name}! 🎉`,
          emoji: "🎂",
          type: "birthday",
          day: dayNum,
          description: "Wishing you a happy birthday filled with abundant wealth and financial peace!"
        };
      }
      return getIndianEventForDate(year, month, dayNum);
    }
    return null;
  }, [selectedDay, year, month, userBirthday, user?.name]);

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div
      style={{
        background: "var(--card-bg, #ffffff)",
        backdropFilter: "blur(12px)",
        borderRadius: "24px",
        padding: "20px",
        border: "1px solid var(--border-color, #e2e8f0)",
        boxShadow: "var(--shadow-sm, 0 4px 12px rgba(0,0,0,0.05))",
        marginTop: "16px",
        touchAction: "pan-y"
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ padding: "8px", borderRadius: "12px", background: "rgba(99, 102, 241, 0.15)", color: "var(--primary-blue, #6366f1)" }}>
            <CalendarIcon size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", margin: 0, color: "var(--text-main, #0f172a)" }}>
              Spending Heatmap
            </h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "2px 0 0" }}>
              Daily expenditure density & Indian Calendar
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            onClick={() => handleMonthChange(-1)}
            style={{
              background: "var(--bg-secondary, #f1f5f9)",
              border: "1px solid var(--border-color, #e2e8f0)",
              borderRadius: "10px",
              padding: "6px",
              color: "var(--text-main, #0f172a)",
              cursor: "pointer"
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: "13px", fontWeight: "700", padding: "0 8px", color: "var(--text-main, #0f172a)" }}>
            {monthName} {year}
          </span>
          <button
            onClick={() => handleMonthChange(1)}
            style={{
              background: "var(--bg-secondary, #f1f5f9)",
              border: "1px solid var(--border-color, #e2e8f0)",
              borderRadius: "10px",
              padding: "6px",
              color: "var(--text-main, #0f172a)",
              cursor: "pointer"
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Days header */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "6px", marginBottom: "8px", textAlign: "center" }}>
        {daysOfWeek.map((day) => (
          <span key={day} style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted, #94a3b8)" }}>
            {day}
          </span>
        ))}
      </div>

      {/* Calendar Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "6px", touchAction: "pan-y" }}>
        {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
          <div key={`empty-${idx}`} style={{ height: "40px" }} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
          const dayData = dailyData[dateStr] || { total: 0, items: [] };
          const isSelected = selectedDay === dateStr;
          const isCurrentDay = isToday(dayNum);
          const isBirthday = !!(userBirthday && userBirthday.month === month && userBirthday.day === dayNum);
          const indianEvent = getIndianEventForDate(year, month, dayNum);
          const styleConfig = getHeatmapTileStyle(dayData.total, isCurrentDay, isSelected, indianEvent, isBirthday);

          return (
            <motion.div
              key={dateStr}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                hapticLight();
                setSelectedDay(isSelected ? null : dateStr);
              }}
              style={{
                height: "40px",
                borderRadius: "12px",
                background: styleConfig.bg,
                border: isCurrentDay ? undefined : styleConfig.border,
                borderTop: isCurrentDay ? "2.5px solid #ef4444" : undefined,
                borderLeft: isCurrentDay ? "2.5px solid #ef4444" : undefined,
                borderRight: isCurrentDay ? "2.5px solid #3b82f6" : undefined,
                borderBottom: isCurrentDay ? "2.5px solid #3b82f6" : undefined,
                boxShadow: isCurrentDay 
                  ? "0 0 10px rgba(239, 68, 68, 0.25), 0 0 10px rgba(59, 130, 246, 0.25)" 
                  : styleConfig.shadow,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                position: "relative",
                transition: "all 0.18s ease",
                overflow: "hidden",
                touchAction: "pan-y"
              }}
            >
              {/* Birthday or Festival micro-badge */}
              {isBirthday ? (
                <span
                  title={`🎂 Birthday Celebration`}
                  style={{
                    position: "absolute",
                    top: "2px",
                    right: "2px",
                    fontSize: "9px",
                    lineHeight: "1"
                  }}
                >
                  🎂
                </span>
              ) : indianEvent ? (
                <span
                  title={`${indianEvent.emoji} ${indianEvent.title}`}
                  style={{
                    position: "absolute",
                    top: "2.5px",
                    right: "3px",
                    fontSize: "7.5px",
                    lineHeight: "1"
                  }}
                >
                  {indianEvent.emoji}
                </span>
              ) : null}

              <span style={{
                fontSize: "12px",
                fontWeight: isSelected || isCurrentDay || isBirthday || indianEvent || dayData.total > 0 ? "800" : "600",
                color: styleConfig.color,
                textShadow: styleConfig.textShadow
              }}>
                {dayNum}
              </span>
              {dayData.total > 0 && (
                <span style={{
                  fontSize: "7.5px",
                  fontWeight: "800",
                  color: styleConfig.color,
                  textShadow: styleConfig.textShadow,
                  opacity: 0.95,
                  lineHeight: "1"
                }}>
                  {fmtCurrency(dayData.total, true)}
                </span>
              )}
            </motion.div>
          );
        })}

        {/* ── Empty Space near Last Day of the Month (Indian & Hindu Calendar Event Capsule) ── */}
        {trailingEmptySlots > 0 && (
          <div
            onClick={() => {
              hapticLight();
              if (prominentEvent) {
                setSelectedDay(prominentEvent.dateStr);
              }
            }}
            style={{
              gridColumn: `span ${trailingEmptySlots}`,
              height: "40px",
              borderRadius: "12px",
              background: prominentEvent?.title?.toLowerCase()?.includes("independence") || prominentEvent?.title?.toLowerCase()?.includes("republic")
                ? "linear-gradient(135deg, rgba(255, 153, 51, 0.25) 0%, rgba(255, 255, 255, 0.4) 50%, rgba(19, 136, 8, 0.25) 100%)"
                : "linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(139, 92, 246, 0.15))",
              border: prominentEvent?.title?.toLowerCase()?.includes("independence") || prominentEvent?.title?.toLowerCase()?.includes("republic")
                ? "1.5px dashed #ff9933"
                : "1px dashed rgba(249, 115, 22, 0.45)",
              padding: "0 10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              overflow: "hidden",
              transition: "transform 0.15s, background 0.15s"
            }}
            title={prominentEvent ? `Special: ${prominentEvent.day} ${monthName} - ${prominentEvent.title}` : "Indian Calendar"}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
              <span style={{ fontSize: "16px", flexShrink: 0 }}>
                {prominentEvent ? prominentEvent.emoji : "🇮🇳"}
              </span>
              <div style={{ minWidth: 0 }}>
                <p style={{
                  fontSize: "11px",
                  fontWeight: "800",
                  color: "var(--text-main, #fff)",
                  margin: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}>
                  {prominentEvent ? `${prominentEvent.day} ${monthName.slice(0, 3)}: ${prominentEvent.title}` : "Indian Calendar"}
                </p>
                {monthEvents.length > 1 && (
                  <p style={{ fontSize: "9px", color: "#f97316", margin: "1px 0 0", fontWeight: "700", whiteSpace: "nowrap" }}>
                    +{monthEvents.length - 1} more festival{monthEvents.length > 2 ? "s" : ""}
                  </p>
                )}
              </div>
            </div>
            <Sparkles size={13} color="#f97316" style={{ flexShrink: 0, opacity: 0.95 }} />
          </div>
        )}
      </div>

      {/* Month Festivals & Important Events Pills */}
      {monthEvents.length > 0 && (
        <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-color, rgba(255,255,255,0.06))" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted, #94a3b8)", display: "flex", alignItems: "center", gap: "4px" }}>
              <span>🇮🇳</span> Important Days & Festivals ({monthEvents.length})
            </span>
            <span style={{ fontSize: "10px", color: "var(--text-muted, #94a3b8)", opacity: 0.8 }}>
              Tap any event to view date
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", paddingBottom: "4px" }}>
            {monthEvents.map((ev, i) => (
              <button
                key={i}
                onClick={() => {
                  hapticLight();
                  setSelectedDay(selectedDay === ev.dateStr ? null : ev.dateStr);
                }}
                style={{
                  background: selectedDay === ev.dateStr ? "linear-gradient(135deg, #f97316, #ea580c)" : "var(--bg-secondary, rgba(255,255,255,0.05))",
                  border: selectedDay === ev.dateStr ? "1px solid #f97316" : "1px solid var(--border-color, rgba(255,255,255,0.1))",
                  color: selectedDay === ev.dateStr ? "#fff" : "var(--text-main, #fff)",
                  padding: "4px 9px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  flexShrink: 0,
                  transition: "all 0.15s ease"
                }}
              >
                <span>{ev.emoji}</span>
                <span style={{ fontWeight: "700" }}>{ev.day} {monthName.slice(0, 3)}</span>
                <span style={{ opacity: 0.9 }}>- {ev.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Heatmap Legend */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-color, rgba(255,255,255,0.08))", fontSize: "11px", color: "var(--text-muted, #94a3b8)" }}>
        <span>Low spend</span>
        <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
          <span title="Zero spend" style={{ width: "14px", height: "14px", borderRadius: "4px", backgroundColor: "var(--bg-secondary, #f1f5f9)", border: "1px solid var(--border-color, #cbd5e1)" }} />
          <span title="Low spend" style={{ width: "14px", height: "14px", borderRadius: "4px", background: "linear-gradient(135deg, #10b981, #059669)" }} />
          <span title="Moderate spend" style={{ width: "14px", height: "14px", borderRadius: "4px", background: "linear-gradient(135deg, #f59e0b, #d97706)" }} />
          <span title="High spend" style={{ width: "14px", height: "14px", borderRadius: "4px", background: "linear-gradient(135deg, #f97316, #ea580c)" }} />
          <span title="Excessive spend" style={{ width: "14px", height: "14px", borderRadius: "4px", background: "linear-gradient(135deg, #ef4444, #dc2626)" }} />
        </div>
        <span>High spend</span>
      </div>

      {/* Selected Day Drawer */}
      <AnimatePresence>
        {selectedDay && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px dashed var(--border-color, rgba(255,255,255,0.15))" }}
          >
            {/* Festival / Special Day Badge for selected day */}
            {selectedEvent && (
              <div style={{
                padding: "8px 12px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(234, 88, 12, 0.08))",
                border: "1px solid rgba(249, 115, 22, 0.35)",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "12px"
              }}>
                <span style={{ fontSize: "20px" }}>{selectedEvent.emoji}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "13px", fontWeight: "700", margin: 0, color: "var(--text-main, #fff)" }}>
                    {selectedEvent.title}
                  </p>
                  <p style={{ fontSize: "10.5px", color: "var(--text-muted, #94a3b8)", margin: 0 }}>
                    {selectedEvent.type === "gazetted" ? "Gazetted Indian Public Holiday 🇮🇳" : selectedEvent.type === "hindu" ? "Auspicious Hindu Festival 🪔" : "Special Day & Observance"}
                  </p>
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main, #fff)" }}>
                  📅 {new Date(selectedDay).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                </span>
                <span style={{ fontSize: "12.5px", fontWeight: "800", color: "var(--primary-blue, #6366f1)" }}>
                  Total: {fmtCurrency(dailyData[selectedDay]?.total || 0)}
                </span>
              </div>

              {/* Close / Dismiss Button */}
              <button
                onClick={() => {
                  hapticLight();
                  setSelectedDay(null);
                }}
                style={{
                  background: "var(--bg-secondary, rgba(255,255,255,0.08))",
                  border: "1px solid var(--border-color, rgba(255,255,255,0.15))",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-muted, #94a3b8)",
                  cursor: "pointer",
                  flexShrink: 0,
                  transition: "all 0.15s ease"
                }}
                title="Close day view"
              >
                <X size={15} />
              </button>
            </div>

            {dailyData[selectedDay]?.items.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "150px", overflowY: "auto" }}>
                {dailyData[selectedDay].items.map((item, i) => (
                  <div
                    key={item.id || i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderRadius: "10px",
                      background: "var(--bg-secondary, rgba(255,255,255,0.04))",
                      fontSize: "12.5px"
                    }}
                  >
                    <span style={{ fontWeight: "600", color: "var(--text-main, #fff)" }}>{item.title || item.category}</span>
                    <span style={{ fontWeight: "700", color: "#ef4444" }}>-{fmtCurrency(item.amount)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "var(--text-muted, #94a3b8)", margin: 0, textAlign: "center", padding: "10px" }}>
                No expenses logged on this day 🎉
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

