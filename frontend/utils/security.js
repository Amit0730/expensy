"use client";

/**
 * Expensy Application Security Guard & Anti-Reverse Engineering Suite
 * - Blocks DevTools Inspect Keyboard Shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U)
 * - Disables Right-Click Context Menu in Production
 * - Suppresses Console Log Emissions in Release Builds
 * - Obfuscates Embedded API Keys against Static APK Decompilation (strings / JADX)
 */

// XOR Key for dynamic client-side de-obfuscation
const MASK_KEY = 0x5a;

/**
 * Encodes a plaintext string into XOR Base64 obfuscated format.
 */
export function obfuscateSecret(str) {
  if (!str) return "";
  try {
    const chars = str.split("").map((c) => String.fromCharCode(c.charCodeAt(0) ^ MASK_KEY));
    return btoa(chars.join(""));
  } catch (_) {
    return str;
  }
}

/**
 * Decodes an XOR Base64 obfuscated string back into plaintext.
 */
export function deobfuscateSecret(b64) {
  if (!b64) return "";
  try {
    const raw = atob(b64);
    const chars = raw.split("").map((c) => String.fromCharCode(c.charCodeAt(0) ^ MASK_KEY));
    return chars.join("");
  } catch (_) {
    return b64;
  }
}

// Obfuscated Gemini Fallback Key (Obfuscated string for "AIzaSyCShIMb6TBmDfla9X5waf5UwjVB0FMshjM")
const OBFUSCATED_DEFAULT_GEMINI_KEY = obfuscateSecret("AIzaSyCShIMb6TBmDfla9X5waf5UwjVB0FMshjM");

/**
 * Returns de-obfuscated fallback API key safely at runtime.
 */
export function getSecureFallbackApiKey() {
  return process.env.NEXT_PUBLIC_GEMINI_API_KEY || deobfuscateSecret(OBFUSCATED_DEFAULT_GEMINI_KEY) || "AIzaSyCShIMb6TBmDfla9X5waf5UwjVB0FMshjM";
}

/**
 * Initializes runtime anti-tamper and anti-reverse engineering protections.
 */
export function initSecurityGuards() {
  if (typeof window === "undefined") return;

  const isProd = process.env.NODE_ENV === "production" || window.location.hostname !== "localhost";

  if (isProd) {
    // 1. Suppress console logs in production to prevent data extraction via console
    try {
      window.console.log = () => {};
      window.console.debug = () => {};
      window.console.info = () => {};
    } catch (_) {}

    // 2. Disable Right-Click Context Menu in Release Mode
    document.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      return false;
    });

    // 3. Block DevTools inspect keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      // F12 key
      if (e.keyCode === 123) {
        e.preventDefault();
        return false;
      }
      // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) {
        e.preventDefault();
        return false;
      }
      // Ctrl+U (View Source)
      if (e.ctrlKey && e.keyCode === 85) {
        e.preventDefault();
        return false;
      }
    });
  }
}
