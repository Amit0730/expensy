"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { hapticLight, hapticWarning } from "../utils/haptics";
import { recordRouteVisit, safeBack } from "../utils/navigation";

export default function BackButtonHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const lastBackPressRef = useRef(0);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname) {
      recordRouteVisit(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let appListener = null;

    const handleBack = async (e) => {
      try {
        // 1. If active element is an input/textarea, blur it to close virtual keyboard
        if (typeof document !== "undefined" && document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
          document.activeElement.blur();
          return;
        }

        // 2. Dispatch custom DOM event "app-back-button" so page-specific handlers can intercept
        const customEvent = new CustomEvent("app-back-button", { cancelable: true });
        const wasDefaultPrevented = !window.dispatchEvent(customEvent);

        // If a page handler intercepted and called e.preventDefault(), stop here
        if (wasDefaultPrevented) {
          return;
        }

        // 3. Check if any generic modal, dialog or overlay is open in the DOM
        const modalOverlay = document.querySelector(
          '.modal-overlay, [role="dialog"], [data-modal="true"], .fab-backdrop'
        );
        if (modalOverlay) {
          // Try finding a close button inside the modal
          const closeBtn = modalOverlay.querySelector(
            '.close-btn, [data-close], button[aria-label="Close"], button[aria-label="close"], [aria-label="Close"]'
          );
          if (closeBtn) {
            closeBtn.click();
            return;
          }
        }

        const currentPath = pathnameRef.current || window.location.pathname;

        // 4. Root screen handling (/dashboard, /, /index.html): Double-tap back button to exit native app
        if (currentPath === "/dashboard" || currentPath === "/" || currentPath === "/index.html") {
          const now = Date.now();
          if (now - lastBackPressRef.current < 2000) {
            hapticLight();
            try {
              const { App } = await import("@capacitor/app");
              App.exitApp();
            } catch (err) {
              console.warn("Could not exit app via Capacitor App plugin:", err);
            }
          } else {
            lastBackPressRef.current = now;
            hapticWarning();

            // Show toast for double-tap exit confirmation
            const existingToast = document.getElementById("expensy-exit-toast");
            if (existingToast) existingToast.remove();

            const toast = document.createElement("div");
            toast.id = "expensy-exit-toast";
            toast.innerText = "Press back again to exit Expensy";
            toast.style.cssText = `
              position: fixed;
              bottom: 90px;
              left: 50%;
              transform: translateX(-50%);
              background: rgba(15, 23, 42, 0.92);
              color: #ffffff;
              padding: 10px 20px;
              border-radius: 999px;
              font-size: 13px;
              font-weight: 600;
              z-index: 999999;
              box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
              pointer-events: none;
              backdrop-filter: blur(8px);
              -webkit-backdrop-filter: blur(8px);
              transition: opacity 0.3s ease;
            `;
            document.body.appendChild(toast);
            setTimeout(() => {
              toast.style.opacity = "0";
              setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
              }, 300);
            }, 1800);
          }
        } else {
          // 5. Nested screen navigation via unified safeBack
          safeBack(router);
        }
      } catch (e) {
        console.error("Safe back navigation fallback:", e);
        safeBack(router);
      }
    };

    // Attach Capacitor Native Hardware Back Button listener if on mobile platform
    async function initNativeBackButton() {
      try {
        if (Capacitor.isNativePlatform() || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
          const { App } = await import("@capacitor/app");
          appListener = await App.addListener("backButton", (data) => {
            handleBack(data);
          });
        }
      } catch (err) {
        console.warn("BackButtonHandler native init notice:", err);
      }
    }

    initNativeBackButton();

    // Fallback: Handle browser history popstate navigation
    const handlePopState = () => {
      const currentPath = window.location.pathname;
      if (currentPath !== "/dashboard" && currentPath !== "/" && currentPath !== "/index.html") {
        // Keeps user inside the app flow
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      if (appListener && typeof appListener.remove === "function") {
        appListener.remove();
      }
      window.removeEventListener("popstate", handlePopState);
    };
  }, [router]);

  return null;
}
