// frontend/utils/pfpCache.js
import { StorageService } from "./storage.js";

// In-memory cache map for instantaneous (0ms) PFP retrieval
const _pfpMemoryCache = new Map();

/**
 * Purges all in-memory PFP caches on logout or account switch.
 */
export function clearPfpMemoryCache() {
  _pfpMemoryCache.clear();
}

/**
 * Optimizes Google avatar URLs to an optimal high-definition size (1200px)
 * to ensure crystal clear rendering on retina/OLED mobile screens and modals.
 */
export function getOptimizedPhotoUrl(url, size = 1200) {
  if (!url || typeof url !== "string") return url || null;
  if (url.includes("googleusercontent.com")) {
    return url.replace(/=s\d+(-c)?/i, `=s${size}-c`);
  }
  return url;
}

/**
 * Synchronously retrieves cached PFP from in-memory cache or localStorage
 * following the exact priority order:
 * 1. User's custom Expensy profile photo (customPhotoURL / local custom cache)
 * 2. Google / Gmail profile photo (googlePhotoURL / provider photoURL)
 * 3. Fallback to null (for initials / avatar icon)
 */
export function getSynchronousCachedPfp(user) {
  if (typeof window === "undefined" || !user) return null;
  if (user.isGuest || (typeof user.uid === "string" && user.uid.startsWith("guest_"))) return null;

  const uid = user.rawUid || user.canonicalId || user.uid;
  const email = (user.email || "").toLowerCase().trim();

  // 1. Check custom photo first (Highest Priority)
  const customPhoto = user.customPhotoURL || user.customProfilePhoto;
  if (customPhoto && typeof customPhoto === "string" && (customPhoto.startsWith("data:image") || customPhoto.startsWith("http"))) {
    if (uid) _pfpMemoryCache.set(uid, customPhoto);
    return customPhoto;
  }

  // 2. User-scoped custom localStorage cache
  try {
    if (uid && uid !== "anon" && !uid.startsWith("guest_")) {
      const customCached = localStorage.getItem(`expensy_custom_pfp_${uid}`);
      if (customCached && (customCached.startsWith("data:image") || customCached.startsWith("http"))) {
        _pfpMemoryCache.set(uid, customCached);
        return customCached;
      }
    }
  } catch (_) {}

  // 3. In-memory cache
  if (uid && _pfpMemoryCache.has(uid)) return _pfpMemoryCache.get(uid);
  if (email && _pfpMemoryCache.has(email)) return _pfpMemoryCache.get(email);

  // 4. User-scoped general PFP cache
  try {
    if (uid && uid !== "anon" && !uid.startsWith("guest_")) {
      const cached = localStorage.getItem(`expensy_pfp_cache_${uid}`);
      if (cached && (cached.startsWith("data:image") || cached.startsWith("http"))) {
        _pfpMemoryCache.set(uid, cached);
        return cached;
      }
    }
  } catch (_) {}

  // 5. Google / Provider photo fallback
  const googlePhoto = user.googlePhotoURL || user.photoURL || user.profileImage;
  if (googlePhoto && typeof googlePhoto === "string" && googlePhoto.startsWith("http")) {
    const opt = getOptimizedPhotoUrl(googlePhoto, 1200);
    if (uid) _pfpMemoryCache.set(uid, opt);
    return opt;
  }

  if (googlePhoto && typeof googlePhoto === "string" && googlePhoto.startsWith("data:image")) {
    if (uid) _pfpMemoryCache.set(uid, googlePhoto);
    return googlePhoto;
  }

  return null;
}

/**
 * Converts a remote image URL to a high-definition base64 data URL
 * using an offscreen canvas.
 */
export async function convertUrlToBase64(url, maxDim = 1200, quality = 0.94) {
  if (!url || typeof url !== "string") return null;
  if (url.startsWith("data:image")) return url;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(url);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(dataUrl);
        } catch (e) {
          // If canvas is tainted or conversion fails, resolve with raw URL
          resolve(url);
        }
      };
      img.onerror = () => {
        resolve(url);
      };
      img.src = url;
    } catch (_) {
      resolve(url);
    }
  });
}

/**
 * Preloads, caches, and stores PFP in-memory, in localStorage, and in IndexedDB.
 * Dispatches an event so all mounted components update smoothly without flickering.
 */
export async function cacheAndPreloadPfp(photoUrlOrId, uid, email) {
  if (typeof window === "undefined" || !photoUrlOrId) return null;

  const targetUid = uid || (email ? email.toLowerCase().trim().replace(/[^a-zA-Z0-9]/g, "_") : null);

  try {
    let resolvedDataUrl = null;

    // 1. If it's a file ID or custom image key in StorageService
    if (typeof photoUrlOrId === "string" && !photoUrlOrId.startsWith("http") && !photoUrlOrId.startsWith("data:")) {
      resolvedDataUrl = await StorageService.readImage(photoUrlOrId);
    }
    // 2. If it's a remote URL (e.g. Google avatar)
    else if (typeof photoUrlOrId === "string" && photoUrlOrId.startsWith("http")) {
      const optimizedUrl = getOptimizedPhotoUrl(photoUrlOrId, 1200);
      resolvedDataUrl = await convertUrlToBase64(optimizedUrl, 1200, 0.94);
    }
    // 3. Already a data URL
    else if (typeof photoUrlOrId === "string" && photoUrlOrId.startsWith("data:")) {
      resolvedDataUrl = photoUrlOrId;
    }

    if (resolvedDataUrl) {
      if (targetUid) {
        _pfpMemoryCache.set(targetUid, resolvedDataUrl);
        try {
          localStorage.setItem(`expensy_pfp_cache_${targetUid}`, resolvedDataUrl);
        } catch (e) {
          console.warn("localStorage PFP cache quota notice:", e);
        }
      }
      if (email) {
        _pfpMemoryCache.set(email.toLowerCase().trim(), resolvedDataUrl);
      }
      _pfpMemoryCache.set(photoUrlOrId, resolvedDataUrl);

      // Also persist to IndexedDB
      if (targetUid && resolvedDataUrl.startsWith("data:")) {
        StorageService.savePfpIDB?.(targetUid, resolvedDataUrl).catch?.(() => {});
      }

      window.dispatchEvent(new CustomEvent("expensy-pfp-cached", { detail: { uid: targetUid, dataUrl: resolvedDataUrl } }));
      return resolvedDataUrl;
    }
  } catch (err) {
    console.warn("cacheAndPreloadPfp error:", err);
  }

  return null;
}
