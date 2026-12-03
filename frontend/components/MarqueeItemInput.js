"use client";

import { useState, useRef, useEffect } from "react";
import { Tag } from "lucide-react";
import MarqueeText from "./MarqueeText";

/**
 * Smart Marquee Product Name Input
 * - Rigid fixed dimensions, never stretches or changes box size based on content.
 * - When not editing: If text overflows, smoothly scrolls horizontally so user can read entire name without truncation.
 * - If text fits: Completely static.
 * - When tapped/focused: Instantly transitions to active standard input with cursor for immediate typing.
 */
export default function MarqueeItemInput({
  value = "",
  onChange,
  placeholder = "Product Name",
  required = true,
  style = {}
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isFocused && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isFocused]);

  const handleContainerClick = () => {
    setIsFocused(true);
  };

  return (
    <div
      onClick={handleContainerClick}
      style={{
        position: "relative",
        width: "100%",
        minWidth: 0,
        maxWidth: "100%",
        height: "48px",
        background: "var(--bg-secondary)",
        border: isFocused ? "1.5px solid var(--primary-blue, #6366f1)" : "1px solid var(--border-color)",
        borderRadius: "16px",
        display: "flex",
        alignItems: "center",
        padding: "0 12px 0 36px",
        cursor: "text",
        transition: "border-color 0.2s, box-shadow 0.2s",
        boxShadow: isFocused ? "0 0 0 3px rgba(99, 102, 241, 0.15)" : "none",
        overflow: "hidden",
        boxSizing: "border-box",
        ...style
      }}
    >
      {/* Tag Icon */}
      <div
        style={{
          position: "absolute",
          left: "12px",
          top: "50%",
          transform: "translateY(-50%)",
          pointerEvents: "none",
          color: isFocused ? "var(--primary-blue, #6366f1)" : "var(--text-muted)",
          display: "flex",
          alignItems: "center",
          zIndex: 2,
          transition: "color 0.2s"
        }}
      >
        <Tag size={16} />
      </div>

      {isFocused ? (
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={() => setIsFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              inputRef.current?.blur();
            }
          }}
          required={required}
          style={{
            width: "100%",
            minWidth: 0,
            maxWidth: "100%",
            height: "100%",
            background: "transparent",
            border: "none",
            outline: "none",
            fontSize: "14px",
            fontWeight: "600",
            color: "var(--text-main)",
            padding: 0,
            margin: 0,
            boxSizing: "border-box"
          }}
        />
      ) : (
        <div
          tabIndex={0}
          onFocus={() => setIsFocused(true)}
          style={{
            width: "100%",
            minWidth: 0,
            maxWidth: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            outline: "none",
            overflow: "hidden",
            boxSizing: "border-box"
          }}
        >
          {value ? (
            <MarqueeText
              text={value}
              speed={28}
              pauseStart={1.8}
              pauseEnd={1.8}
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "var(--text-main)",
                width: "100%",
                minWidth: 0
              }}
            />
          ) : (
            <span
              style={{
                fontSize: "14px",
                fontWeight: "500",
                color: "var(--text-muted)",
                userSelect: "none",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {placeholder}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
