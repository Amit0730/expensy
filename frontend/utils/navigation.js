"use client";

import { hapticLight } from "./haptics.js";

// Exhaustive logical parent mapping for all Expensy routes
export const ROUTE_PARENT_MAP = {
  "/chat": "/dashboard",
  "/analytics": "/dashboard",
  "/expenses": "/dashboard",
  "/expense-details": "/expenses",
  "/income": "/dashboard",
  "/savings": "/dashboard",
  "/investments": "/dashboard",
  "/networth": "/dashboard",
  "/loans": "/dashboard",
  "/loan-details": "/loans",
  "/split-bills": "/dashboard",
  "/subscriptions": "/dashboard",
  "/notifications": "/dashboard",
  "/budget-settings": "/dashboard",
  "/budget-setup": "/dashboard",
  "/family": "/dashboard",
  "/support": "/dashboard",
  "/our-other-apps": "/dashboard",
  "/about": "/dashboard",
  "/terms": "/dashboard",
  "/privacy": "/privacy-center",
  "/privacy-center": "/dashboard",
  "/languages": "/profile",
  "/profile": "/dashboard",
  "/profile/details": "/profile",
  "/theme-settings": "/profile",
  "/theme-settings/app-theme": "/theme-settings",
  "/theme-settings/app-ui": "/theme-settings",
  "/developer-access": "/dashboard",
  "/developer-access/registered-accounts": "/developer-access",
  "/developer-access/registered-accounts/details": "/developer-access/registered-accounts",
};

const HISTORY_KEY = "expensy_inapp_history_stack";
let memoryStack = [];

/**
 * Gets the active in-app navigation stack from sessionStorage & memory.
 */
export function getInAppHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryStack = parsed;
        return parsed;
      }
    }
  } catch (_) {}
  return memoryStack;
}

/**
 * Normalizes internal app routes by stripping query strings, hashes, trailing slashes, and `.html`.
 */
export function normalizeAppPath(pathname) {
  if (!pathname) return "/";
  const pathOnly = String(pathname).split("?")[0].split("#")[0];
  return pathOnly.replace(/\.html$/i, "").replace(/\/+$/, "") || "/";
}

/**
 * Resolves internal URLs for full-page `window.location.href` navigation in static/Capacitor builds.
 */
export function resolveAppHref(route) {
  if (typeof window === "undefined" || !route) return route || "/dashboard";
  if (/^(https?:|mailto:|tel:|\/\/)/i.test(route)) return route;

  const needsHtml =
    Boolean(window.Capacitor?.isNativePlatform?.()) ||
    window.location.protocol === "file:" ||
    /\.html$/i.test(window.location.pathname);

  if (!needsHtml) {
    return route;
  }

  const hashIdx = route.indexOf("#");
  const hashPart = hashIdx >= 0 ? route.slice(hashIdx) : "";
  const withoutHash = hashIdx >= 0 ? route.slice(0, hashIdx) : route;
  const queryIdx = withoutHash.indexOf("?");
  const queryPart = queryIdx >= 0 ? withoutHash.slice(queryIdx) : "";
  const pathPart = (queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash).replace(/\/+$/, "") || "/";

  if (pathPart === "/" || /\.[a-z0-9]+$/i.test(pathPart)) {
    return `${pathPart}${queryPart}${hashPart}`;
  }
  return `${pathPart}.html${queryPart}${hashPart}`;
}

/**
 * Records a visited route into the in-app history stack.
 */
export function recordRouteVisit(pathname) {
  if (typeof window === "undefined" || !pathname) return;
  const cleanPath = normalizeAppPath(pathname);
  if (cleanPath === "/_not-found" || cleanPath.startsWith("/api")) return;

  const stack = getInAppHistory();
  const lastPath = stack[stack.length - 1];

  if (lastPath !== cleanPath) {
    stack.push(cleanPath);
    if (stack.length > 50) stack.shift();
    memoryStack = stack;
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(stack));
    } catch (_) {}
  }
}

/**
 * Resolves the logical fallback route for a given pathname.
 */
export function getLogicalParentRoute(pathname) {
  if (!pathname) return "/dashboard";
  const cleanPath = normalizeAppPath(pathname);
  if (ROUTE_PARENT_MAP[cleanPath]) {
    return ROUTE_PARENT_MAP[cleanPath];
  }
  const parts = cleanPath.split("/").filter(Boolean);
  if (parts.length > 1) {
    parts.pop();
    const parentPath = "/" + parts.join("/");
    return ROUTE_PARENT_MAP[parentPath] || parentPath;
  }
  return "/dashboard";
}

/**
 * Universal safe in-app back navigation.
 * 1. Inspects the tracked in-app history stack.
 * 2. Pops to the actual previous in-app route if available.
 * 3. Falls back to explicit `fallbackPath` or the logical parent route.
 * 4. Navigates smoothly via client-side Next.js router with zero full-page reloads.
 */
export function safeBack(router, fallbackPath) {
  try {
    hapticLight();
  } catch (_) {}

  if (typeof window === "undefined" || !router) return;

  const currentPath = normalizeAppPath(window.location.pathname);
  const stack = getInAppHistory();

  // Remove trailing current path if present at top of stack
  while (stack.length > 0 && stack[stack.length - 1] === currentPath) {
    stack.pop();
  }

  let targetRoute = null;

  if (stack.length > 0) {
    targetRoute = stack.pop();
    memoryStack = stack;
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(stack));
    } catch (_) {}
  }

  // Fallback to explicit fallback or logical parent if no previous in-app route exists
  if (!targetRoute || normalizeAppPath(targetRoute) === currentPath) {
    targetRoute = fallbackPath || getLogicalParentRoute(currentPath);
  }

  // Prevent routing to the same page
  if (normalizeAppPath(targetRoute) === currentPath) {
    targetRoute = getLogicalParentRoute(currentPath);
  }

  try {
    router.push(targetRoute);
  } catch (err) {
    console.warn("[Navigation] Router push notice:", err);
    try {
      window.location.href = resolveAppHref(targetRoute);
    } catch (_) {}
  }
}

export default safeBack;
