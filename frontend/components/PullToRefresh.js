"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowDown, RefreshCw } from "lucide-react";
import { hapticLight, hapticMedium } from "../utils/haptics";

export default function PullToRefresh({ children, onRefresh }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const startY = useRef(0);
  const currentY = useRef(0);
  const containerRef = useRef(null);

  const PULL_THRESHOLD = 75;
  const MAX_PULL = 120;

  const handleTouchStart = (e) => {
    // Only allow pull-to-refresh if page is scrolled at top
    if (window.scrollY > 5) return;
    const touch = e.touches[0];
    startY.current = touch.clientY;
    currentY.current = touch.clientY;
    setIsPulling(true);
  };

  const handleTouchMove = (e) => {
    if (!isPulling || isRefreshing) return;
    if (window.scrollY > 5) {
      setPullDistance(0);
      setIsPulling(false);
      return;
    }

    const touch = e.touches[0];
    currentY.current = touch.clientY;
    const diff = currentY.current - startY.current;

    if (diff > 0) {
      // Apply resistance formula
      const distance = Math.min(MAX_PULL, diff * 0.45);
      setPullDistance(distance);
      if (distance >= PULL_THRESHOLD && pullDistance < PULL_THRESHOLD) {
        hapticLight();
      }
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = async () => {
    if (!isPulling) return;
    setIsPulling(false);

    if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
      hapticMedium();
      setIsRefreshing(true);
      setPullDistance(55); // Hold down while refreshing

      try {
        if (onRefresh) {
          await onRefresh();
        }
      } catch (err) {
        console.error("Pull to refresh error:", err);
      } finally {
        setIsRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        position: "relative",
        width: "100%",
        minHeight: "100%",
        overflowX: "hidden",
      }}
    >
      {/* Pull Down Indicator Header */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: `${pullDistance}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          transition: isPulling ? "none" : "height 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
          zIndex: 100,
          pointerEvents: "none",
        }}
      >
        {pullDistance > 10 && (
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              background: "var(--card-bg-solid, #1e293b)",
              boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
              border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary-blue, #3b82f6)",
              transform: `scale(${Math.min(1, pullDistance / PULL_THRESHOLD)})`,
              transition: "transform 0.1s ease",
            }}
          >
            {isRefreshing ? (
              <RefreshCw
                size={18}
                style={{
                  animation: "spin 0.8s linear infinite",
                }}
              />
            ) : (
              <ArrowDown
                size={18}
                style={{
                  transform: `rotate(${Math.min(180, (pullDistance / PULL_THRESHOLD) * 180)}deg)`,
                  transition: "transform 0.15s ease",
                }}
              />
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* Main Content pushed down smoothly when pulled */}
      <div
        style={{
          transform: `translateY(${pullDistance}px)`,
          transition: isPulling ? "none" : "transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
