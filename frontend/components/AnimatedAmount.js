"use client";

import { useEffect, useState, useRef } from "react";
import { prefersReducedMotion } from "../utils/motion";

/**
 * AnimatedAmount - Apple-quality financial number count-up component.
 * 
 * Guarantees:
 * - Animates ONLY when the numeric value genuinely changes.
 * - Zero repeated animation loops on re-renders.
 * - Respects currency formatting, negative values, and decimals.
 * - Safely cancels requestAnimationFrame on unmount or fast navigation.
 * - Instant value switch when prefers-reduced-motion is active.
 */
export default function AnimatedAmount({
  amount = 0,
  currency = "₹",
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 450,
  style = {},
  className = ""
}) {
  const numericTarget = typeof amount === "number" ? amount : parseFloat(String(amount).replace(/[^0-9.-]+/g, "")) || 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const prevValueRef = useRef(numericTarget);
  const rafRef = useRef(null);

  useEffect(() => {
    const prev = prevValueRef.current;
    const next = numericTarget;

    // Only run animation when value genuinely changes numerically
    if (Math.abs(prev - next) < 0.001) {
      setDisplayValue(next);
      return;
    }

    // Skip animation if accessibility prefers reduced motion
    if (prefersReducedMotion()) {
      setDisplayValue(next);
      prevValueRef.current = next;
      return;
    }

    const startTime = performance.now();
    const startVal = prev;
    const diff = next - startVal;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      
      // Apple smooth cubic ease-out curve: 1 - (1 - t)^3
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = startVal + diff * easeOut;

      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplayValue(next);
        prevValueRef.current = next;
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [numericTarget, duration]);

  // Format currency output cleanly with commas and decimals
  const isNegative = displayValue < 0;
  const absoluteVal = Math.abs(displayValue);
  
  let formattedNumber = absoluteVal.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });

  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "baseline", ...style }}>
      {isNegative ? "-" : ""}{prefix}{currency}{formattedNumber}{suffix}
    </span>
  );
}
