"use client";

import { useState, useRef, useEffect } from "react";
import { motion, useAnimationControls } from "framer-motion";

/**
 * High-Performance Smart Marquee Text Component
 * - Automatically detects if text overflows container.
 * - If text fits: Completely static, zero animation, zero CPU usage.
 * - If text overflows: Smooth horizontal ping-pong scrolling with pauses at start and end.
 * - Velocity: ~28px/s for comfortable reading.
 * - Strictly respects prefers-reduced-motion accessibility.
 * - Cleans up animations immediately when unmounted or removed.
 */
export default function MarqueeText({
  text = "",
  className = "",
  style = {},
  speed = 28, // pixels per second
  pauseStart = 1.8, // seconds to pause at start
  pauseEnd = 1.8, // seconds to pause at end
  gap = 8
}) {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const [overflowDistance, setOverflowDistance] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const controls = useAnimationControls();

  // Measure text vs container overflow accurately
  useEffect(() => {
    let animFrameId;

    const measure = () => {
      if (!containerRef.current || !textRef.current) return;
      const containerWidth = containerRef.current.clientWidth;
      const textWidth = textRef.current.scrollWidth;
      const delta = textWidth - containerWidth;
      
      if (delta > 2) {
        setOverflowDistance(delta + gap);
      } else {
        setOverflowDistance(0);
      }
    };

    animFrameId = requestAnimationFrame(measure);

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      resizeObserver = new ResizeObserver(() => measure());
      resizeObserver.observe(containerRef.current);
      if (textRef.current) {
        resizeObserver.observe(textRef.current);
      }
    }

    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener("resize", measure);
      resizeObserver?.disconnect();
    };
  }, [text, gap]);

  // Run smooth ping-pong marquee cycle when overflow is detected
  useEffect(() => {
    let isCancelled = false;

    // Check prefers-reduced-motion
    const prefersReducedMotion = typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (overflowDistance <= 0 || isHovered || prefersReducedMotion) {
      controls.stop();
      controls.set({ x: 0 });
      return;
    }

    const scrollDuration = Math.max(1.4, overflowDistance / speed);

    const runMarqueeCycle = async () => {
      if (isCancelled) return;

      try {
        while (!isCancelled && overflowDistance > 0) {
          // 1. Initial pause at start position
          await controls.start({ x: 0, transition: { duration: 0 } });
          await new Promise(r => setTimeout(r, pauseStart * 1000));
          if (isCancelled) break;

          // 2. Smooth scroll to end
          await controls.start({
            x: -overflowDistance,
            transition: { duration: scrollDuration, ease: "linear" }
          });
          if (isCancelled) break;

          // 3. Pause at end so user can read complete last word/number
          await new Promise(r => setTimeout(r, pauseEnd * 1000));
          if (isCancelled) break;

          // 4. Smooth return to start
          await controls.start({
            x: 0,
            transition: { duration: Math.max(0.6, scrollDuration * 0.45), ease: "easeInOut" }
          });
          if (isCancelled) break;

          // 5. Brief rest before starting next cycle
          await new Promise(r => setTimeout(r, 600));
        }
      } catch (_) {}
    };

    runMarqueeCycle();

    return () => {
      isCancelled = true;
      controls.stop();
    };
  }, [overflowDistance, isHovered, speed, pauseStart, pauseEnd, controls]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={className}
      style={{
        overflow: "hidden",
        whiteSpace: "nowrap",
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        ...style
      }}
    >
      <motion.span
        ref={textRef}
        animate={controls}
        initial={{ x: 0 }}
        style={{
          display: "inline-block",
          whiteSpace: "nowrap",
          willChange: overflowDistance > 0 ? "transform" : "auto",
          minWidth: "max-content"
        }}
      >
        {text}
      </motion.span>
    </div>
  );
}
