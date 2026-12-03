"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { getDaysInMonth, MONTH_NAMES, formatCanonicalDate, parseCanonicalDate } from "../utils/zodiac";
import { hapticLight } from "../utils/haptics";

const ITEM_HEIGHT = 46;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT; // 230px
const CENTER_PADDING = (WHEEL_HEIGHT - ITEM_HEIGHT) / 2; // 92px

/**
 * Individual Single-Column Wheel
 */
function SingleWheel({
  items,
  selectedIndex,
  onSelect,
  formatItem = (item) => item,
  align = "center",
  width = "33%"
}) {
  const containerRef = useRef(null);
  const isInternalScroll = useRef(false);
  const scrollTimeoutRef = useRef(null);
  const lastHapticIndex = useRef(selectedIndex);

  // Sync scroll position when selectedIndex changes from parent or internal clamp
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(container.scrollTop - targetTop) > 1) {
      isInternalScroll.current = true;
      container.scrollTo({
        top: targetTop,
        behavior: "smooth"
      });
      const t = setTimeout(() => {
        isInternalScroll.current = false;
      }, 350);
      return () => clearTimeout(t);
    }
  }, [selectedIndex]);

  // Initial instant scroll on mount without animation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTop = selectedIndex * ITEM_HEIGHT;
  }, []);

  const handleScroll = useCallback((e) => {
    const container = e.target;
    if (!container) return;

    const scrollTop = container.scrollTop;
    const rawIndex = Math.round(scrollTop / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(rawIndex, items.length - 1));

    if (clampedIndex !== lastHapticIndex.current) {
      lastHapticIndex.current = clampedIndex;
      hapticLight();
    }

    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    scrollTimeoutRef.current = setTimeout(() => {
      if (clampedIndex !== selectedIndex) {
        onSelect(clampedIndex);
      }
    }, 90);
  }, [items.length, onSelect, selectedIndex]);

  const handleItemClick = (index) => {
    if (index === selectedIndex) return;
    hapticLight();
    const container = containerRef.current;
    if (container) {
      container.scrollTo({
        top: index * ITEM_HEIGHT,
        behavior: "smooth"
      });
    }
    onSelect(index);
  };

  return (
    <div
      style={{
        width,
        height: `${WHEEL_HEIGHT}px`,
        position: "relative",
        overflow: "hidden",
        userSelect: "none"
      }}
    >
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          height: "100%",
          overflowY: "auto",
          scrollSnapType: "y mandatory",
          paddingTop: `${CENTER_PADDING}px`,
          paddingBottom: `${CENTER_PADDING}px`,
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
          scrollBehavior: "smooth"
        }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        {items.map((item, index) => {
          const isSelected = index === selectedIndex;
          const distance = Math.abs(index - selectedIndex);
          
          let opacity = 1;
          let scale = 1;
          let fontWeight = "700";
          let color = "var(--text-main, #0f172a)";

          if (isSelected) {
            opacity = 1;
            scale = 1.06;
            fontWeight = "800";
            color = "var(--text-main, #0f172a)";
          } else if (distance === 1) {
            opacity = 0.55;
            scale = 0.96;
            fontWeight = "600";
            color = "var(--text-muted, #64748b)";
          } else {
            opacity = 0.22;
            scale = 0.88;
            fontWeight = "500";
            color = "var(--text-muted, #94a3b8)";
          }

          return (
            <div
              key={index}
              onClick={() => handleItemClick(index)}
              style={{
                height: `${ITEM_HEIGHT}px`,
                display: "flex",
                alignItems: "center",
                justifyContent: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center",
                paddingLeft: align === "left" ? "12px" : "4px",
                paddingRight: align === "right" ? "12px" : "4px",
                scrollSnapAlign: "center",
                cursor: "pointer",
                transition: "opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s ease",
                opacity,
                transform: `scale(${scale})`,
                fontSize: isSelected ? "17px" : "15px",
                fontWeight,
                color,
                whiteSpace: "nowrap"
              }}
            >
              {formatItem(item)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 3-Column Wheel Picker: DAY | MONTH | YEAR
 */
export default function BirthdayWheelPicker({
  value, // "YYYY-MM-DD" e.g. "2006-06-14"
  onChange, // ({ year, month, day, canonicalDate }) => void
  minAge = 0,
  maxAge = 120
}) {
  const currentYear = new Date().getFullYear();
  const maxYear = currentYear - minAge;
  const minYear = currentYear - maxAge;

  // Generate Year Array (Descending: Recent to Older)
  const years = useMemo(() => {
    const list = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  // Months: 1 to 12
  const months = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, []);

  // Parse Initial Date or Default to 2006-06-14 (or sensible 18-20 yr date)
  const initialDate = useMemo(() => {
    const parsed = parseCanonicalDate(value);
    if (parsed) return parsed;
    // Default sensible birthday: June 14, 2006
    return {
      year: Math.min(2006, maxYear),
      month: 6,
      day: 14
    };
  }, [value, maxYear]);

  const [selectedYear, setSelectedYear] = useState(initialDate.year);
  const [selectedMonth, setSelectedMonth] = useState(initialDate.month);
  const [selectedDay, setSelectedDay] = useState(initialDate.day);

  // Sync state if external value changes
  useEffect(() => {
    const parsed = parseCanonicalDate(value);
    if (parsed) {
      if (parsed.year !== selectedYear) setSelectedYear(parsed.year);
      if (parsed.month !== selectedMonth) setSelectedMonth(parsed.month);
      if (parsed.day !== selectedDay) setSelectedDay(parsed.day);
    }
  }, [value]);

  // Days array dynamically calculated from selected year and month (handles leap years 100% reliably)
  const daysInMonth = useMemo(() => {
    return getDaysInMonth(selectedYear, selectedMonth);
  }, [selectedYear, selectedMonth]);

  const days = useMemo(() => {
    const list = [];
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(d);
    }
    return list;
  }, [daysInMonth]);

  // Auto-clamp day if current day exceeds available days in newly selected month/year
  useEffect(() => {
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth);
      const canonicalDate = formatCanonicalDate(selectedYear, selectedMonth, daysInMonth);
      onChange?.({
        year: selectedYear,
        month: selectedMonth,
        day: daysInMonth,
        canonicalDate
      });
    }
  }, [daysInMonth, selectedDay, selectedMonth, selectedYear, onChange]);

  const handleDaySelect = (index) => {
    const day = days[index] || 1;
    setSelectedDay(day);
    const canonicalDate = formatCanonicalDate(selectedYear, selectedMonth, day);
    onChange?.({
      year: selectedYear,
      month: selectedMonth,
      day,
      canonicalDate
    });
  };

  const handleMonthSelect = (index) => {
    const month = months[index] || 1;
    const maxDays = getDaysInMonth(selectedYear, month);
    const clampedDay = Math.min(selectedDay, maxDays);
    setSelectedMonth(month);
    setSelectedDay(clampedDay);
    const canonicalDate = formatCanonicalDate(selectedYear, month, clampedDay);
    onChange?.({
      year: selectedYear,
      month,
      day: clampedDay,
      canonicalDate
    });
  };

  const handleYearSelect = (index) => {
    const year = years[index] || maxYear;
    const maxDays = getDaysInMonth(year, selectedMonth);
    const clampedDay = Math.min(selectedDay, maxDays);
    setSelectedYear(year);
    setSelectedDay(clampedDay);
    const canonicalDate = formatCanonicalDate(year, selectedMonth, clampedDay);
    onChange?.({
      year,
      month: selectedMonth,
      day: clampedDay,
      canonicalDate
    });
  };

  const dayIndex = Math.max(0, days.indexOf(selectedDay));
  const monthIndex = Math.max(0, months.indexOf(selectedMonth));
  const yearIndex = Math.max(0, years.indexOf(selectedYear));

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: "380px",
        margin: "0 auto",
        background: "var(--card-bg, #ffffff)",
        borderRadius: "28px",
        padding: "12px 14px",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.05)",
        border: "1px solid var(--border-color, rgba(226, 232, 240, 0.8))",
        overflow: "hidden"
      }}
    >
      {/* ── Selection Center Highlight Bar ───────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          top: `calc(${CENTER_PADDING}px + 12px)`,
          left: "14px",
          right: "14px",
          height: `${ITEM_HEIGHT}px`,
          background: "rgba(99, 102, 241, 0.08)",
          borderRadius: "14px",
          pointerEvents: "none",
          zIndex: 1,
          border: "1.5px solid rgba(99, 102, 241, 0.22)"
        }}
      />

      {/* ── 3-Column Wheels: DAY | MONTH | YEAR ─────────────────────────── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          zIndex: 2
        }}
      >
        {/* DAY Wheel */}
        <SingleWheel
          items={days}
          selectedIndex={dayIndex}
          onSelect={handleDaySelect}
          formatItem={(d) => String(d).padStart(2, "0")}
          align="center"
          width="26%"
        />

        {/* MONTH Wheel */}
        <SingleWheel
          items={months}
          selectedIndex={monthIndex}
          onSelect={handleMonthSelect}
          formatItem={(m) => MONTH_NAMES[m - 1]}
          align="center"
          width="44%"
        />

        {/* YEAR Wheel */}
        <SingleWheel
          items={years}
          selectedIndex={yearIndex}
          onSelect={handleYearSelect}
          formatItem={(y) => String(y)}
          align="center"
          width="30%"
        />
      </div>

      {/* ── Top & Bottom Soft Fading Lenses (3D Cylinder Wheel Illusion) ──── */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: `${CENTER_PADDING + 10}px`,
          background: "linear-gradient(to bottom, var(--card-bg, #ffffff) 20%, rgba(255, 255, 255, 0) 100%)",
          pointerEvents: "none",
          zIndex: 3
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: `${CENTER_PADDING + 10}px`,
          background: "linear-gradient(to top, var(--card-bg, #ffffff) 20%, rgba(255, 255, 255, 0) 100%)",
          pointerEvents: "none",
          zIndex: 3
        }}
      />
    </div>
  );
}
