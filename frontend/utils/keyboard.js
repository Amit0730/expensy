// frontend/utils/keyboard.js
import { Capacitor } from "@capacitor/core";

/**
 * Safely dismisses the on-screen virtual keyboard by:
 * 1. Blurring any active input/textarea/contentEditable element.
 * 2. Calling the Capacitor Keyboard plugin if available.
 */
export async function dismissKeyboard() {
  if (typeof document !== "undefined" && document.activeElement) {
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) {
      try {
        active.blur();
      } catch (_) {}
    }
  }

  try {
    if (typeof window !== "undefined" && Capacitor.isPluginAvailable("Keyboard")) {
      const { Keyboard } = await import("@capacitor/keyboard");
      await Keyboard.hide();
    }
  } catch (_) {}
}

/**
 * Helper callback for scroll containers to dismiss keyboard on scroll event.
 */
export function handleScrollDismissKeyboard() {
  dismissKeyboard();
}

/**
 * Initializes global scroll & touch detection for dismissing the virtual keyboard
 * as soon as a vertical scroll/drag gesture begins, without interfering with normal taps.
 */
export function initGlobalKeyboardDismissOnScroll() {
  if (typeof window === "undefined") return () => {};

  let touchStartY = 0;
  let touchStartX = 0;

  const onTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }
  };

  const onTouchMove = (e) => {
    if (e.touches && e.touches.length > 0) {
      const deltaY = Math.abs(e.touches[0].clientY - touchStartY);
      const deltaX = Math.abs(e.touches[0].clientX - touchStartX);
      // Dismiss keyboard when vertical drag gesture begins (> 8px)
      if (deltaY > 8 && deltaY >= deltaX) {
        if (
          document.activeElement &&
          (document.activeElement.tagName === "INPUT" ||
            document.activeElement.tagName === "TEXTAREA" ||
            document.activeElement.isContentEditable)
        ) {
          dismissKeyboard();
        }
      }
    }
  };

  const onScroll = () => {
    if (
      document.activeElement &&
      (document.activeElement.tagName === "INPUT" ||
        document.activeElement.tagName === "TEXTAREA" ||
        document.activeElement.isContentEditable)
    ) {
      dismissKeyboard();
    }
  };

  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });

  return () => {
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("scroll", onScroll, { capture: true });
  };
}
