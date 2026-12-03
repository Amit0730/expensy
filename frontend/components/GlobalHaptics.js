"use client";

import { useEffect } from "react";
import { hapticLight, checkIsHapticsAllowed } from "../utils/haptics";

export default function GlobalHaptics() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleGlobalClick = (e) => {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;

      // Quick fast-path for non-interactive static container tags
      const tag = target.tagName;
      if (tag === "HTML" || tag === "BODY" || tag === "MAIN" || tag === "SECTION") return;

      // Strictly ignore text inputs, textareas, and editable fields (never vibrate on typing)
      if (tag === "TEXTAREA" || (tag === "INPUT" && !["checkbox", "radio", "button", "submit", "reset"].includes(target.type)) || target.isContentEditable) {
        return;
      }

      // Check if clicked element or parent is a clickable interactive control
      const interactiveEl = target.closest(
        'button, a[href], [role="button"], [role="tab"], [role="switch"], input[type="checkbox"], input[type="radio"], input[type="range"], select, summary, [data-haptic="true"]'
      );

      if (interactiveEl) {
        if (interactiveEl.getAttribute("data-no-haptic") === "true") return;
        if (!checkIsHapticsAllowed()) return;
        // Trigger subtle light tap for interactive controls (deduplicated by haptics engine throttle)
        hapticLight();
      }
    };

    // Use click event so scroll/drag/swipe gestures do not trigger haptics
    window.addEventListener("click", handleGlobalClick, { capture: true, passive: true });

    return () => {
      window.removeEventListener("click", handleGlobalClick, { capture: true });
    };
  }, []);

  return null;
}
