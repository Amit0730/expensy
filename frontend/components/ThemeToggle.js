"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { hapticLight } from "../utils/haptics";

export default function ThemeToggle() {
  const { themeMode, toggleThemeMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleToggle = (e) => {
    e.stopPropagation();
    hapticLight();
    toggleThemeMode();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      suppressHydrationWarning
      style={{
        background: "var(--card-bg)",
        border: "1px solid var(--border-color)",
        borderRadius: "50%",
        width: "40px",
        height: "40px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        color: "var(--text-main)",
        boxShadow: "var(--shadow-sm)",
        transition: "transform 0.15s ease",
        transform: "scale(1)",
        userSelect: "none"
      }}
      aria-label="Toggle Dark Mode"
    >
      {!mounted ? (
        <Moon size={20} />
      ) : themeMode === "light" ? (
        <Moon size={20} />
      ) : (
        <Sun size={20} />
      )}
    </button>
  );
}
