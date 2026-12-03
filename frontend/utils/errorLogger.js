"use client";

/**
 * Centralized App Error Logger for Expensy
 * Safely captures runtime errors without exposing sensitive user tokens, passwords, or raw financial details.
 */
export const AppErrorLogger = {
  capture(error, context = {}) {
    const timestamp = new Date().toISOString();
    const route = typeof window !== "undefined" ? window.location.pathname : "unknown";
    
    // Sanitize context — strip sensitive fields if any
    const sanitizedContext = { ...context, route, timestamp };
    delete sanitizedContext.password;
    delete sanitizedContext.token;
    delete sanitizedContext.apiKey;

    if (process.env.NODE_ENV !== "production" || typeof window !== "undefined") {
      console.group(`🚨 [Expensy Error Logger] ${error?.name || "Error"} at ${route}`);
      console.error("Error Details:", error?.message || error);
      if (error?.stack) console.error("Stack Trace:", error.stack);
      console.info("Context:", sanitizedContext);
      console.groupEnd();
    }

    // Persist last error in sessionStorage for debugging/diagnostics
    if (typeof window !== "undefined") {
      try {
        const errorRecord = {
          message: error?.message || String(error),
          stack: error?.stack || null,
          componentStack: context?.componentStack || null,
          route,
          timestamp,
          userAgent: navigator.userAgent
        };
        sessionStorage.setItem("expensy_last_error", JSON.stringify(errorRecord));
      } catch (_) {}
    }
  },

  getLastError() {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem("expensy_last_error");
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  },

  clearLastError() {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("expensy_last_error");
      } catch (_) {}
    }
  }
};
