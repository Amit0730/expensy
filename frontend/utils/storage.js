"use client";

// ── Active UID & Canonical User Helpers ──────────────────────────────────────
let _currentUID = null;

/**
 * Safe localStorage setter with automatic QuotaExceeded recovery & bloated key pruning
 */
export function safeLocalStorageSet(key, value) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    if (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014) {
      console.warn(`[STORAGE] QuotaExceeded on key "${key}". Pruning bloated temporary cache...`);
      try {
        // Remove old/temporary/redundant cache keys
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("expensy_pfp_") || k.startsWith("expensy_raw_img_") || k.includes("temp_") || k === "expensy_pfp_cache" || k.startsWith("dev_chat_draft_"))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        localStorage.setItem(key, value);
      } catch (retryErr) {
        console.warn(`[STORAGE] Unable to write key "${key}" after pruning:`, retryErr);
      }
    } else {
      console.warn(`[STORAGE] setItem error on "${key}":`, err);
    }
  }
}

export function getCanonicalUID(uid, email) {
  if (uid && typeof uid === "string" && uid !== "anon" && !uid.startsWith("guest_") && !uid.includes("@")) {
    return uid;
  }
  if (uid && typeof uid === "string" && (uid.startsWith("guest_") || uid === "anon")) {
    return uid;
  }
  if (_currentUID && _currentUID !== "anon" && !_currentUID.startsWith("guest_")) {
    return _currentUID;
  }
  if (typeof window !== "undefined") {
    try {
      // 1. Guest session check (Guest must NEVER fall back to cached user)
      const guest = localStorage.getItem("expensy_guest_session");
      if (guest) {
        const parsed = JSON.parse(guest);
        if (parsed?.uid) return parsed.uid;
      }
      // 2. Authenticated user check
      const isAuthenticated = localStorage.getItem("expensy_session_authenticated") === "true";
      if (isAuthenticated) {
        const cached = localStorage.getItem("expensy_cached_user");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.rawUid && !parsed.rawUid.includes("@")) return parsed.rawUid;
          if (parsed?.uid && !parsed.uid.includes("@")) return parsed.uid;
        }
      }
    } catch (_) {}
  }
  if (uid && typeof uid === "string") {
    return uid;
  }
  const cleanEmail = (email || "").toLowerCase().trim();
  if (cleanEmail && cleanEmail.includes("@")) {
    return cleanEmail.replace(/[^a-zA-Z0-9]/g, "_");
  }
  return "anon";
}

export function recordDeviceAccount(account) {
  if (typeof window === "undefined" || !account) return;
  try {
    const cleanEmail = (account.email || "").toLowerCase().trim();
    const canonicalId = getCanonicalUID(account.uid, cleanEmail);
    if (!canonicalId || canonicalId === "anon" || canonicalId.startsWith("guest_")) return;

    const raw = localStorage.getItem("expensy_known_accounts");
    const list = raw ? JSON.parse(raw) : [];
    const filtered = list.filter(a => a.canonicalId !== canonicalId && (!cleanEmail || (a.email || "").toLowerCase().trim() !== cleanEmail));

    const entry = {
      uid: canonicalId,
      canonicalId,
      email: cleanEmail || account.email || "",
      name: account.name || account.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
      displayName: account.displayName || account.name || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
      photoURL: account.photoURL || "",
      lastLoginAt: new Date().toISOString()
    };

    filtered.unshift(entry);
    localStorage.setItem("expensy_known_accounts", JSON.stringify(filtered.slice(0, 10)));
  } catch (_) {}
}

export function getDeviceAccounts() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("expensy_known_accounts");
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export function purgeLegacyGlobalKeys() {
  if (typeof window === "undefined") return;
  const legacyGlobalKeys = [
    "expensy_user_tier",
    "expensy_tier_expires_at",
    "expensy_user_premium",
    "expensy_subscription_cancelled",
    "expensy_dev_simulate_free",
    "expensy_pfp_cache",
    "expensy_active_app_icon",
    "expensy_expenses",
    "expensy_loans",
    "expensy_budget",
    "expensy_user",
    "expensy_savings_goals",
    "expensy_investments",
    "expensy_subscriptions",
    "expensy_incomes",
    "expensy_user_phone",
    "expensy_phone_verified",
    "expensy_user_birthday",
    "expensy_ui_style",
    "expensy_cached_user",
    "expensy_guest_session"
  ];
  legacyGlobalKeys.forEach(k => {
    try { localStorage.removeItem(k); } catch (_) {}
  });
}

export function clearSessionState() {
  _currentUID = null;
  purgeLegacyGlobalKeys();
}

export function migrateLegacyUserData(canonicalId, altIds = []) {
  if (typeof window === "undefined" || !canonicalId || canonicalId === "anon" || canonicalId.startsWith("guest_")) return;
  try {
    const bases = [
      BASE_EXPENSES, BASE_LOANS, BASE_BUDGET, BASE_USER,
      BASE_GOALS, BASE_INVESTMENTS, BASE_SUBSCRIPTIONS, BASE_IMAGES
    ];

    // Only migrate from explicit non-empty alternate IDs belonging to this user
    const validAlts = Array.from(new Set(altIds.filter(id => id && id !== canonicalId && id !== "anon")));

    bases.forEach(base => {
      const canonicalKey = `${base}_${canonicalId}`;
      let canonicalVal = localStorage.getItem(canonicalKey);

      if (!canonicalVal) {
        for (const alt of validAlts) {
          const altKey = `${base}_${alt}`;
          const altVal = localStorage.getItem(altKey);
          if (altVal) {
            localStorage.setItem(canonicalKey, altVal);
            break;
          }
        }
      }
    });

    // Check onboarding flag
    const canonicalOnboardingKey = `expensy_onboarding_complete_${canonicalId}`;
    if (!localStorage.getItem(canonicalOnboardingKey)) {
      for (const alt of validAlts) {
        const altOnbKey = `expensy_onboarding_complete_${alt}`;
        if (localStorage.getItem(altOnbKey) === "true") {
          localStorage.setItem(canonicalOnboardingKey, "true");
          break;
        }
      }
    }
  } catch (_) {}
}

export function setCurrentUID(uid, email) {
  const canonical = getCanonicalUID(uid, email);
  _currentUID = canonical || null;
  if (canonical && canonical !== "anon" && !canonical.startsWith("guest_")) {
    migrateLegacyUserData(canonical, [uid, email]);
  }
}

export function getCurrentUID() {
  return _currentUID || getCanonicalUID();
}

// ── Per-user key helpers ──────────────────────────────────────────────────────
function key(base) {
  if (!_currentUID || _currentUID === "anon") {
    _currentUID = getCanonicalUID();
  }
  const uid = _currentUID || "anon";
  return `${base}_${uid}`;
}

const BASE_EXPENSES      = "expensy_expenses";
const BASE_INCOMES       = "expensy_incomes";
const BASE_LOANS         = "expensy_loans";
const BASE_BUDGET        = "expensy_budget";
const BASE_USER          = "expensy_user";
const BASE_GOALS         = "expensy_savings_goals";
const BASE_INVESTMENTS   = "expensy_investments";
const BASE_SUBSCRIPTIONS = "expensy_subscriptions";
const BASE_IMAGES        = "expensy_images";

// ── Financial Accuracy & Date Safety Helpers ─────────────────────────────────
export function roundCurrency(val) {
  if (val === null || val === undefined || isNaN(val)) return 0;
  const num = typeof val === "number" ? val : parseFloat(val);
  if (isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  const str = String(dateStr).trim();
  // If format is YYYY-MM-DD
  const match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return new Date(year, month, day);
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

// ── High Definition Image Compression & IndexedDB Storage Helpers ───────────
const compressImageDataUrl = (dataUrl, maxDim = 2400, quality = 0.94) => {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !dataUrl || typeof dataUrl !== "string") {
      resolve(dataUrl);
      return;
    }
    if (!dataUrl.startsWith("data:image")) {
      resolve(dataUrl);
      return;
    }
    if (dataUrl.length < 300000) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        let width = img.width;
        let height = img.height;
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
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed);
      } catch (e) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

let _idbInstance = null;
const getIDB = () => {
  if (typeof window === "undefined" || !window.indexedDB) return Promise.resolve(null);
  if (!_idbInstance) {
    _idbInstance = new Promise((resolve) => {
      try {
        const req = indexedDB.open("expensy_media_db", 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains("images")) {
            db.createObjectStore("images");
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }
  return _idbInstance;
};

export const saveImageIDB = async (id, data) => {
  const db = await getIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("images", "readwrite");
      const store = tx.objectStore("images");
      const req = store.put(data, id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
};

export const readImageIDB = async (id) => {
  const db = await getIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("images", "readonly");
      const store = tx.objectStore("images");
      const req = store.get(id);
      req.onsuccess = (e) => resolve(e.target.result || null);
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
};

export const deleteImageIDB = async (id) => {
  if (!id) return false;
  const db = await getIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("images", "readwrite");
      const store = tx.objectStore("images");
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
};

// ── Clear ALL data for a given UID (used ONLY on explicit deleteAccount) ────
export function clearUserData(uid) {
  if (typeof window === "undefined") return;
  const canonicalId = getCanonicalUID(uid);
  const prefixes = [uid ? `_${uid}` : "", canonicalId ? `_${canonicalId}` : ""];
  const bases = [
    BASE_EXPENSES, BASE_LOANS, BASE_BUDGET, BASE_USER,
    BASE_GOALS, BASE_INVESTMENTS, BASE_SUBSCRIPTIONS, BASE_IMAGES,
  ];
  bases.forEach(b => {
    prefixes.forEach(p => {
      try { localStorage.removeItem(`${b}${p}`); } catch (_) {}
    });
    try { localStorage.removeItem(b); } catch (_) {}
  });
  try { localStorage.removeItem(`expensy_onboarding_complete_${uid}`); } catch (_) {}
  try { localStorage.removeItem(`expensy_onboarding_complete_${canonicalId}`); } catch (_) {}
  try { localStorage.removeItem("expensy_onboarding_complete"); } catch (_) {}
}

// ── Clear the currently-active user's data ───────────────────────────────────
export function clearCurrentUserData() {
  clearUserData(_currentUID);
}

// ── Firestore sync target helper ──────────────────────────────────────────────
async function getFirestoreTargetUid() {
  try {
    const { auth } = await import("./firebase.js");
    if (auth?.currentUser?.uid) {
      return auth.currentUser.uid;
    }
  } catch (_) {}

  let target = _currentUID;
  if (!target || target === "anon") {
    try {
      const cached = localStorage.getItem("expensy_cached_user");
      if (cached) {
        const parsed = JSON.parse(cached);
        target = parsed.rawUid || parsed.uid || getCanonicalUID(parsed.uid, parsed.email);
      }
    } catch (_) {}
  }
  return target && target !== "anon" && !target.startsWith("guest_") ? target : null;
}

import { FreeTierGuard } from "./freeTierGuard.js";

async function syncExpenseToFirestore(expense) {
  try {
    if (!FreeTierGuard.canWriteFirestore()) {
      console.log("ℹ️ FreeTierGuard: Firestore daily write cap reached. Stored 100% locally for zero billing risk.");
      return;
    }
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db, uploadReceiptImageToStorage } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;

    let payload = { ...expense };
    const imgRef = expense.receiptImage || expense.imagePath || expense.image || expense.billPhoto || expense.photoURL;
    
    if (imgRef && typeof imgRef === "string") {
      let rawDataUrl = null;
      if (imgRef.startsWith("data:")) {
        rawDataUrl = imgRef;
      } else if (!imgRef.startsWith("http")) {
        const idbImg = await readImageIDB(imgRef);
        if (idbImg) {
          rawDataUrl = idbImg.startsWith("data:") ? idbImg : `data:image/jpeg;base64,${idbImg}`;
        }
      }

      // 1. Upload to Firebase Storage for permanent multi-device persistence
      if (rawDataUrl && uploadReceiptImageToStorage) {
        try {
          const uploadRes = await uploadReceiptImageToStorage(targetUid, String(expense.id), rawDataUrl);
          if (uploadRes?.downloadURL) {
            payload.receiptImage = uploadRes.downloadURL;
            payload.receiptStoragePath = uploadRes.storagePath;
            payload.photoURL = uploadRes.downloadURL;
            payload.image = uploadRes.downloadURL;
          }
        } catch (uploadErr) {
          console.warn("Storage upload note, saving fallback dataUrl:", uploadErr);
        }
      }

      if (rawDataUrl) {
        payload.imageDataUrl = rawDataUrl;
      }
    }

    await setDoc(
      doc(db, "users", targetUid, "expenses", String(expense.id)),
      {
        ...payload,
        uid: targetUid,
        createdAt: expense.createdAt || new Date().toISOString(),
        updatedAt: serverTimestamp(),
        syncedAt: serverTimestamp()
      },
      { merge: true }
    );
    FreeTierGuard.recordFirestoreWrite();
  } catch (err) {
    console.warn("Firestore expense sync error:", err);
  }
}

async function deleteExpenseFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "expenses", String(id)));
  } catch (err) {
    console.warn("Firestore expense delete error:", err);
  }
}

async function syncIncomeToFirestore(income) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid, "incomes", String(income.id)), { ...income, syncedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore income sync error:", err);
  }
}

async function deleteIncomeFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "incomes", String(id)));
  } catch (err) {
    console.warn("Firestore income delete error:", err);
  }
}

async function syncBudgetToFirestore(amount) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid), { budget: Number(amount), updatedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore budget sync error:", err);
  }
}

async function triggerLeaderboardSync() {
  try {
    if (typeof window === "undefined") return;
    const { syncUserToLeaderboard } = await import("./leaderboard.js");
    const user = await StorageService.getUser();
    if (!user || user.isGuest) return;
    const expenses = await StorageService.getExpenses();
    const budget = await StorageService.getBudget();
    if (syncUserToLeaderboard) {
      syncUserToLeaderboard({ user, expenses, budget });
    }
  } catch (_) {}
}

async function syncUserToFirestore(userProfile) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(
      doc(db, "users", targetUid),
      { ...userProfile, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (err) {
    console.warn("Firestore user profile sync error:", err);
  }
}

async function syncLoanToFirestore(loan) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid, "loans", String(loan.id)), { ...loan, syncedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore loan sync error:", err);
  }
}

async function deleteLoanFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "loans", String(id)));
  } catch (err) {
    console.warn("Firestore loan delete error:", err);
  }
}

async function syncGoalToFirestore(goal) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid, "savings_goals", String(goal.id)), { ...goal, syncedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore goal sync error:", err);
  }
}

async function deleteGoalFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "savings_goals", String(id)));
  } catch (err) {
    console.warn("Firestore goal delete error:", err);
  }
}

async function syncInvestmentToFirestore(inv) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid, "investments", String(inv.id)), { ...inv, syncedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore investment sync error:", err);
  }
}

async function deleteInvestmentFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "investments", String(id)));
  } catch (err) {
    console.warn("Firestore investment delete error:", err);
  }
}

async function syncSubscriptionToFirestore(sub) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    if (!db) return;
    await setDoc(doc(db, "users", targetUid, "subscriptions", String(sub.id)), { ...sub, syncedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Firestore subscription sync error:", err);
  }
}

async function deleteSubscriptionFromFirestore(id) {
  try {
    const targetUid = await getFirestoreTargetUid();
    if (!targetUid) return;
    const { db } = await import("./firebase.js");
    const { doc, deleteDoc } = await import("firebase/firestore");
    if (!db) return;
    await deleteDoc(doc(db, "users", targetUid, "subscriptions", String(id)));
  } catch (err) {
    console.warn("Firestore subscription delete error:", err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────

export const StorageService = {
  async getExpenses() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_EXPENSES));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error("Storage error getExpenses:", e);
      return [];
    }
  },

  async saveExpense(expense) {
    if (typeof window === "undefined") return;
    try {
      const expenses = await this.getExpenses();
      const deduped = expenses.filter(e => String(e.id) !== String(expense.id));
      const updated = [expense, ...deduped];
      localStorage.setItem(key(BASE_EXPENSES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      // Only sync to Firestore for real (non-guest) users
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        syncExpenseToFirestore(expense);
        triggerLeaderboardSync();
      }
    } catch (e) {
      console.error("Storage error saveExpense:", e);
    }
  },

  async updateExpense(idOrExpense, updates) {
    if (typeof window === "undefined") return;
    try {
      let targetId;
      let dataToMerge;
      if (typeof idOrExpense === "object" && idOrExpense !== null) {
        targetId = idOrExpense.id;
        dataToMerge = idOrExpense;
      } else {
        targetId = idOrExpense;
        dataToMerge = updates || {};
      }
      if (!targetId) return;

      const expenses = await this.getExpenses();
      const updated = expenses.map(e => (String(e.id) === String(targetId) ? { ...e, ...dataToMerge } : e));
      localStorage.setItem(key(BASE_EXPENSES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      const updatedExp = updated.find(e => String(e.id) === String(targetId));
      if (updatedExp && _currentUID && !_currentUID.startsWith("guest_")) {
        syncExpenseToFirestore(updatedExp);
        triggerLeaderboardSync();
      }
    } catch (e) {
      console.error("Storage error updateExpense:", e);
    }
  },

  async deleteExpense(id) {
    if (typeof window === "undefined") return;
    try {
      const expenses = await this.getExpenses();
      const updated = expenses.filter(e => String(e.id) !== String(id));
      localStorage.setItem(key(BASE_EXPENSES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        deleteExpenseFromFirestore(id);
        triggerLeaderboardSync();
      }
    } catch (e) {
      console.error("Storage error deleteExpense:", e);
    }
  },

  async clearExpenses() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(key(BASE_EXPENSES));
    window.dispatchEvent(new Event("financial-data-updated"));
  },

  async getIncomes() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_INCOMES));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error("Storage error getIncomes:", e);
      return [];
    }
  },

  async saveIncome(income) {
    if (typeof window === "undefined") return;
    try {
      const incomes = await this.getIncomes();
      const deduped = incomes.filter(i => String(i.id) !== String(income.id));
      const updated = [income, ...deduped];
      localStorage.setItem(key(BASE_INCOMES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        syncIncomeToFirestore(income);
      }
    } catch (e) {
      console.error("Storage error saveIncome:", e);
    }
  },

  async updateIncome(idOrIncome, updates) {
    if (typeof window === "undefined") return;
    try {
      let targetId;
      let dataToMerge;
      if (typeof idOrIncome === "object" && idOrIncome !== null) {
        targetId = idOrIncome.id;
        dataToMerge = idOrIncome;
      } else {
        targetId = idOrIncome;
        dataToMerge = updates || {};
      }
      if (!targetId) return;

      const incomes = await this.getIncomes();
      const updated = incomes.map(i => (String(i.id) === String(targetId) ? { ...i, ...dataToMerge } : i));
      localStorage.setItem(key(BASE_INCOMES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      const updatedInc = updated.find(i => String(i.id) === String(targetId));
      if (updatedInc && _currentUID && !_currentUID.startsWith("guest_")) {
        syncIncomeToFirestore(updatedInc);
      }
    } catch (e) {
      console.error("Storage error updateIncome:", e);
    }
  },

  async deleteIncome(id) {
    if (typeof window === "undefined") return;
    try {
      const incomes = await this.getIncomes();
      const updated = incomes.filter(i => String(i.id) !== String(id));
      localStorage.setItem(key(BASE_INCOMES), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        deleteIncomeFromFirestore(id);
      }
    } catch (e) {
      console.error("Storage error deleteIncome:", e);
    }
  },

  async clearIncomes() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(key(BASE_INCOMES));
    window.dispatchEvent(new Event("financial-data-updated"));
  },

  async getLoans() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_LOANS));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error("Storage error getLoans:", e);
      return [];
    }
  },

  async saveLoan(loan) {
    if (typeof window === "undefined") return;
    try {
      const loans = await this.getLoans();
      const updated = [loan, ...loans];
      localStorage.setItem(key(BASE_LOANS), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        syncLoanToFirestore(loan);
      }
    } catch (e) {
      console.error("Storage error saveLoan:", e);
    }
  },

  async updateLoan(idOrLoan, updates) {
    if (typeof window === "undefined") return;
    try {
      let targetId;
      let dataToMerge;
      if (typeof idOrLoan === "object" && idOrLoan !== null) {
        targetId = idOrLoan.id;
        dataToMerge = idOrLoan;
      } else {
        targetId = idOrLoan;
        dataToMerge = updates || {};
      }
      if (!targetId) return;

      const loans = await this.getLoans();
      const updated = loans.map(l => (String(l.id) === String(targetId) ? { ...l, ...dataToMerge } : l));
      localStorage.setItem(key(BASE_LOANS), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      const updatedLoan = updated.find(l => String(l.id) === String(targetId));
      if (updatedLoan && _currentUID && !_currentUID.startsWith("guest_")) {
        syncLoanToFirestore(updatedLoan);
      }
    } catch (e) {
      console.error("Storage error updateLoan:", e);
    }
  },

  async deleteLoan(id) {
    if (typeof window === "undefined") return;
    try {
      const loans = await this.getLoans();
      const updated = loans.filter(l => l.id !== id);
      localStorage.setItem(key(BASE_LOANS), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        deleteLoanFromFirestore(id);
      }
    } catch (e) {
      console.error("Storage error deleteLoan:", e);
    }
  },

  async clearLoans() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(key(BASE_LOANS));
    window.dispatchEvent(new Event("financial-data-updated"));
  },

  async getBudget() {
    if (typeof window === "undefined") return 0;
    try {
      const activeUid = _currentUID || getCanonicalUID();
      const scopedKey = activeUid && activeUid !== "anon" ? `expensy_budget_${activeUid}` : null;
      const data = (scopedKey && localStorage.getItem(scopedKey)) || localStorage.getItem(key(BASE_BUDGET));
      return data ? parseFloat(data) : 0;
    } catch (e) {
      return 0;
    }
  },

  async setBudget(amount) {
    if (typeof window === "undefined") return;
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    const activeUid = _currentUID || getCanonicalUID();
    localStorage.setItem(key(BASE_BUDGET), String(numAmount));
    if (activeUid && activeUid !== "anon") {
      localStorage.setItem(`expensy_budget_${activeUid}`, String(numAmount));
    }
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      syncBudgetToFirestore(numAmount);
      triggerLeaderboardSync();
    }
  },

  async saveBudget(amount) {
    return this.setBudget(amount);
  },

  async getUser() {
    if (typeof window === "undefined") return null;
    try {
      const data = localStorage.getItem(key(BASE_USER));
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  },

  async updateUser(updates, options = { silent: false }) {
    if (typeof window === "undefined") return;
    try {
      const current = await this.getUser() || {};
      const updated = { ...current, ...updates };
      localStorage.setItem(key(BASE_USER), JSON.stringify(updated));
      if (!options?.silent) {
        window.dispatchEvent(new Event("user-updated"));
      }
      if (_currentUID && !_currentUID.startsWith("guest_")) {
        // Run cloud sync asynchronously in background
        syncUserToFirestore(updated).catch(() => {});
      }
      return updated;
    } catch (e) {
      console.error("Storage error updateUser:", e);
    }
  },

  async getSavingsGoals() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_GOALS));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  async saveSavingsGoal(goal) {
    if (typeof window === "undefined") return;
    const goals = await this.getSavingsGoals();
    const deduped = goals.filter(g => String(g.id) !== String(goal.id));
    const updated = [goal, ...deduped];
    localStorage.setItem(key(BASE_GOALS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      syncGoalToFirestore(goal);
    }
  },

  async updateSavingsGoal(id, updates) {
    if (typeof window === "undefined") return;
    const goals = await this.getSavingsGoals();
    const updated = goals.map(g => (String(g.id) === String(id) ? { ...g, ...updates } : g));
    localStorage.setItem(key(BASE_GOALS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    const updatedGoal = updated.find(g => String(g.id) === String(id));
    if (updatedGoal && _currentUID && !_currentUID.startsWith("guest_")) {
      syncGoalToFirestore(updatedGoal);
    }
  },

  async deleteSavingsGoal(id) {
    if (typeof window === "undefined") return;
    const goals = await this.getSavingsGoals();
    const updated = goals.filter(g => String(g.id) !== String(id));
    localStorage.setItem(key(BASE_GOALS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      deleteGoalFromFirestore(id);
    }
  },

  async getInvestments() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_INVESTMENTS));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  async saveInvestment(inv) {
    if (typeof window === "undefined") return;
    const invs = await this.getInvestments();
    const deduped = invs.filter(i => String(i.id) !== String(inv.id));
    const updated = [inv, ...deduped];
    localStorage.setItem(key(BASE_INVESTMENTS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      syncInvestmentToFirestore(inv);
    }
  },

  async deleteInvestment(id) {
    if (typeof window === "undefined") return;
    const invs = await this.getInvestments();
    const updated = invs.filter(i => String(i.id) !== String(id));
    localStorage.setItem(key(BASE_INVESTMENTS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      deleteInvestmentFromFirestore(id);
    }
  },

  async getSubscriptions() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key(BASE_SUBSCRIPTIONS));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  async saveSubscription(sub) {
    if (typeof window === "undefined") return;
    const subs = await this.getSubscriptions();
    const deduped = subs.filter(s => String(s.id) !== String(sub.id));
    const updated = [sub, ...deduped];
    localStorage.setItem(key(BASE_SUBSCRIPTIONS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      syncSubscriptionToFirestore(sub);
    }
    return sub.id || Date.now().toString();
  },

  async updateSubscription(id, updates) {
    if (typeof window === "undefined") return;
    const subs = await this.getSubscriptions();
    const updated = subs.map(s => (String(s.id) === String(id) ? { ...s, ...updates } : s));
    localStorage.setItem(key(BASE_SUBSCRIPTIONS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    const updatedSub = updated.find(s => String(s.id) === String(id));
    if (updatedSub && _currentUID && !_currentUID.startsWith("guest_")) {
      syncSubscriptionToFirestore(updatedSub);
    }
  },

  async deleteSubscription(id) {
    if (typeof window === "undefined") return;
    const subs = await this.getSubscriptions();
    const updated = subs.filter(s => String(s.id) !== String(id));
    localStorage.setItem(key(BASE_SUBSCRIPTIONS), JSON.stringify(updated));
    window.dispatchEvent(new Event("financial-data-updated"));
    if (_currentUID && !_currentUID.startsWith("guest_")) {
      deleteSubscriptionFromFirestore(id);
    }
  },

  async getPayments() {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(key("payments"));
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  async savePayment(payment) {
    if (typeof window === "undefined" || !payment) return;
    try {
      const list = await this.getPayments();
      const deduped = list.filter(p => String(p.id) !== String(payment.id) && String(p.referenceId) !== String(payment.referenceId));
      const updated = [payment, ...deduped];
      localStorage.setItem(key("payments"), JSON.stringify(updated));
      window.dispatchEvent(new Event("financial-data-updated"));

      if (_currentUID && !_currentUID.startsWith("guest_")) {
        const targetUid = await getFirestoreTargetUid();
        if (targetUid) {
          const { db } = await import("./firebase.js");
          const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
          if (db) {
            await setDoc(doc(db, "users", targetUid, "payments", String(payment.id || payment.referenceId)), {
              ...payment,
              syncedAt: serverTimestamp()
            }, { merge: true }).catch(() => {});
          }
        }
      }
    } catch (e) {
      console.error("Storage error savePayment:", e);
    }
  },

  async saveImage(base64Data) {
    if (!base64Data) return null;
    const imgId = "img_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
    if (typeof window !== "undefined") {
      try {
        const rawBase64 = base64Data.startsWith("data:") || base64Data.startsWith("http")
          ? base64Data
          : `data:image/jpeg;base64,${base64Data}`;

        const compressed = await compressImageDataUrl(rawBase64);

        // 1. High capacity storage: IndexedDB (no quota limit)
        await saveImageIDB(imgId, compressed);

        // 2. Secondary fallback: localStorage user store
        try {
          const userImages = JSON.parse(localStorage.getItem(key(BASE_IMAGES)) || "{}");
          userImages[imgId] = compressed;
          localStorage.setItem(key(BASE_IMAGES), JSON.stringify(userImages));
        } catch (e) {
          console.warn("localStorage quota full for user store, stored in IndexedDB:", e);
        }

        // 3. Secondary fallback: localStorage global store
        try {
          const globalImages = JSON.parse(localStorage.getItem(BASE_IMAGES) || "{}");
          globalImages[imgId] = compressed;
          localStorage.setItem(BASE_IMAGES, JSON.stringify(globalImages));
        } catch (e) {
          console.warn("localStorage quota full for global store, stored in IndexedDB:", e);
        }

        return imgId;
      } catch (e) {
        console.error("Storage error saveImage:", e);
        const compressed = await compressImageDataUrl(base64Data);
        return compressed;
      }
    }
    return imgId;
  },

  async readImage(imgId) {
    if (typeof window === "undefined" || !imgId) return null;
    if (typeof imgId === "string" && (imgId.startsWith("data:") || imgId.startsWith("http"))) return imgId;
    try {
      // 1. IndexedDB primary lookup
      const idbData = await readImageIDB(imgId);
      if (idbData) {
        return idbData.startsWith("data:") || idbData.startsWith("http")
          ? idbData
          : `data:image/jpeg;base64,${idbData}`;
      }

      // 2. Fallback: try active user-prefixed key in localStorage
      let images = JSON.parse(localStorage.getItem(key(BASE_IMAGES)) || "{}");
      let stored = images[imgId];

      // 3. Fallback: try raw un-prefixed key "expensy_images"
      if (!stored) {
        images = JSON.parse(localStorage.getItem(BASE_IMAGES) || "{}");
        stored = images[imgId];
      }

      // 4. Fallback: search all localStorage keys containing "images"
      if (!stored) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.includes("images")) {
            try {
              const parsed = JSON.parse(localStorage.getItem(k) || "{}");
              if (parsed && parsed[imgId]) {
                stored = parsed[imgId];
                break;
              }
            } catch (err) {}
          }
        }
      }

      // 5. Fallback: check expenses list for matching expense ID or imagePath
      if (!stored) {
        try {
          const exps = await this.getExpenses();
          const match = exps?.find(e => String(e.id) === String(imgId) || e.imagePath === imgId || e.receiptImage === imgId);
          if (match) {
            const raw = match.receiptImage || match.imageDataUrl || match.photoURL || match.image || match.billPhoto;
            if (raw && typeof raw === "string") {
              stored = raw;
            }
          }
        } catch (_) {}
      }

      if (!stored) return null;
      return stored.startsWith("data:") || stored.startsWith("http")
        ? stored
        : `data:image/jpeg;base64,${stored}`;
    } catch (e) {
      return null;
    }
  },

  async savePfpIDB(uid, dataUrl) {
    if (!uid || !dataUrl) return false;
    return saveImageIDB("user_pfp_" + uid, dataUrl);
  },

  async readPfpIDB(uid) {
    if (!uid) return null;
    return readImageIDB("user_pfp_" + uid);
  },

  async deleteImage(imgId) {
    if (!imgId) return false;
    try {
      await deleteImageIDB(imgId);
      // Also remove from localStorage images dictionary if present
      const userKey = key(BASE_IMAGES);
      const userImages = JSON.parse(localStorage.getItem(userKey) || "{}");
      if (userImages[imgId]) {
        delete userImages[imgId];
        localStorage.setItem(userKey, JSON.stringify(userImages));
      }
      const globalImages = JSON.parse(localStorage.getItem(BASE_IMAGES) || "{}");
      if (globalImages[imgId]) {
        delete globalImages[imgId];
        localStorage.setItem(BASE_IMAGES, JSON.stringify(globalImages));
      }
      return true;
    } catch (_) {
      return false;
    }
  },

  saveImageIDB,
  readImageIDB,
  deleteImageIDB,

  async deleteAccount() {
    if (typeof window === "undefined") return;
    const activeUid = _currentUID || (function() {
      try {
        const cached = localStorage.getItem("expensy_cached_user");
        if (cached) return JSON.parse(cached)?.uid;
        const guest = localStorage.getItem("expensy_guest_session");
        if (guest) return JSON.parse(guest)?.uid;
      } catch (_) {}
      return null;
    })();

    if (activeUid) {
      clearUserData(activeUid);
      try { localStorage.removeItem(`expensy_onboarding_complete_${activeUid}`); } catch (_) {}
    }

    // Clear global keys & session keys
    const keysToRemove = [
      "expensy_cached_user",
      "expensy_guest_session",
      "expensy_onboarding_complete",
      "expensy_device_permissions_granted",
      "expensy_expenses",
      "expensy_loans",
      "expensy_budget",
      "expensy_user",
      "expensy_savings_goals",
      "expensy_investments",
      "expensy_subscriptions",
      "expensy_images"
    ];
    keysToRemove.forEach(k => {
      try { localStorage.removeItem(k); } catch (_) {}
    });

    _currentUID = null;
    return true;
  },

  async login(email, password) {
    const user = {
      uid: "user_" + Date.now(),
      name: email.split("@")[0] || "User",
      email: email,
      isGuest: false,
      isDeveloper: email.toLowerCase() === "amitkumarsingh24688@gmail.com",
      isPaidPremium: email.toLowerCase() === "amitkumarsingh24688@gmail.com"
    };
    await this.updateUser(user);
    return user;
  },

  async register(email, password) {
    return this.login(email, password);
  },

  async resetPassword(email) {
    return true;
  },

  async loginWithGoogle() {
    try {
      const { signInWithGoogleSafe } = await import("./firebase.js");
      const user = await signInWithGoogleSafe();
      if (user) {
        await this.updateUser(user);
        return user;
      }
    } catch (e) {
      console.warn("StorageService loginWithGoogle notice:", e);
    }
    const fallbackUser = {
      uid: "google_user_" + Date.now(),
      name: "Google User",
      email: "user@gmail.com",
      photoURL: "",
      isNewUser: false,
      isGuest: false,
      isDeveloper: false,
      isPaidPremium: false
    };
    await this.updateUser(fallbackUser);
    return fallbackUser;
  },

  async readLocalData(k, userType) {
    if (typeof window === "undefined") return [];
    try {
      const storageKey = k === "expenses" ? key(BASE_EXPENSES)
        : k === "loans" ? key(BASE_LOANS)
        : key(`expensy_${k}`);
      const data = localStorage.getItem(storageKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  async writeLocalData(k, userType, data) {
    if (typeof window === "undefined") return;
    try {
      const storageKey = k === "expenses" ? key(BASE_EXPENSES)
        : k === "loans" ? key(BASE_LOANS)
        : key(`expensy_${k}`);
      localStorage.setItem(storageKey, JSON.stringify(data));
      window.dispatchEvent(new Event("data-updated"));
    } catch (e) {}
  },

  async transferGuestData(newUid) {
    return true;
  },

  async clearGuestSession() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("expensy_guest_session");
      localStorage.removeItem("expensy_cached_user");
    }
  },

  async syncToGroupExpenses(groupId, expense) {
    return true;
  },

  async getWeeklyStats() {
    const expenses = await this.getExpenses();
    const total = expenses.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
    return { totalSpent: total, count: expenses.length };
  },

  async markNotificationRead(id) {
    return true;
  },

  async readArchive(type, uid) {
    return [];
  },

  async writeArchive(type, data, uid) {
    return true;
  },

  async syncFromFirebase(uid, userEmail) {
    if (typeof window === "undefined") return null;
    let email = userEmail;
    if (!email) {
      try {
        const cached = localStorage.getItem("expensy_cached_user");
        if (cached) {
          const parsed = JSON.parse(cached);
          email = parsed?.email || "";
        }
      } catch (_) {}
    }

    const canonicalId = getCanonicalUID(uid, email);
    if (!canonicalId || canonicalId === "anon" || canonicalId.startsWith("guest_")) return null;

    try {
      setCurrentUID(canonicalId, email);

      const { fetchCloudDataFromFirestore } = await import("./firebase.js");
      const cloudData = await fetchCloudDataFromFirestore(canonicalId, email);

      // Race-condition guard: Verify active user is STILL canonicalId
      if (_currentUID !== canonicalId) {
        console.warn(`[StorageService] Discarding syncFromFirebase result for ${canonicalId} because active user changed to ${_currentUID}`);
        return null;
      }

      if (cloudData) {
        const mergeDeduplicated = (localList, cloudList) => {
          const map = new Map();
          (localList || []).forEach(item => {
            if (item && item.id != null) map.set(String(item.id), item);
          });
          (cloudList || []).forEach(item => {
            if (item && item.id != null) {
              const existing = map.get(String(item.id)) || {};
              map.set(String(item.id), { ...existing, ...item });
            }
          });
          return Array.from(map.values());
        };

        if (Array.isArray(cloudData.expenses)) {
          const localExp = await this.getExpenses();
          const mergedExp = mergeDeduplicated(localExp, cloudData.expenses);
          localStorage.setItem(key(BASE_EXPENSES), JSON.stringify(mergedExp));

          for (const exp of cloudData.expenses) {
            const rawImg = exp.imageDataUrl || exp.receiptImage || exp.imagePath || exp.image;
            if (rawImg && typeof rawImg === "string" && (rawImg.startsWith("data:") || rawImg.startsWith("http"))) {
              const imgKey = exp.imagePath || exp.id || ("img_" + exp.id);
              saveImageIDB(imgKey, rawImg).catch(() => {});
            }
          }
        }

        if (Array.isArray(cloudData.loans)) {
          const localLoans = await this.getLoans();
          const mergedLoans = mergeDeduplicated(localLoans, cloudData.loans);
          localStorage.setItem(key(BASE_LOANS), JSON.stringify(mergedLoans));
        }

        if (cloudData.budget !== undefined && cloudData.budget !== null && Number(cloudData.budget) > 0) {
          localStorage.setItem(key(BASE_BUDGET), String(cloudData.budget));
          localStorage.setItem(`expensy_budget_${canonicalId}`, String(cloudData.budget));
        } else {
          // If Firestore has no budget or 0, but local storage has a valid budget > 0, preserve and sync upwards
          const existingLocalBudget = await this.getBudget();
          if (existingLocalBudget > 0 && canonicalId && !canonicalId.startsWith("guest_")) {
            syncBudgetToFirestore(existingLocalBudget);
          }
        }

        if (Array.isArray(cloudData.goals)) {
          const localGoals = await this.getSavingsGoals();
          const mergedGoals = mergeDeduplicated(localGoals, cloudData.goals);
          localStorage.setItem(key(BASE_GOALS), JSON.stringify(mergedGoals));
        }

        if (Array.isArray(cloudData.investments)) {
          const localInvs = await this.getInvestments();
          const mergedInvs = mergeDeduplicated(localInvs, cloudData.investments);
          localStorage.setItem(key(BASE_INVESTMENTS), JSON.stringify(mergedInvs));
        }

        if (Array.isArray(cloudData.subscriptions)) {
          const localSubs = await this.getSubscriptions();
          const mergedSubs = mergeDeduplicated(localSubs, cloudData.subscriptions);
          localStorage.setItem(key(BASE_SUBSCRIPTIONS), JSON.stringify(mergedSubs));
        }

        if (Array.isArray(cloudData.incomes)) {
          const localIncs = await this.getIncomes();
          const mergedIncs = mergeDeduplicated(localIncs, cloudData.incomes);
          localStorage.setItem(key(BASE_INCOMES), JSON.stringify(mergedIncs));
        }

        if (cloudData.userProfile) {
          const current = await this.getUser() || {};
          const customName = current.name || current.displayName;
          const mergedName = customName || cloudData.userProfile.name || cloudData.userProfile.displayName;
          const mergedPhone = current.phoneNumber || current.phone || cloudData.userProfile.phoneNumber || cloudData.userProfile.phone;
          const mergedPhoneVerified = !!(current.phoneVerified || cloudData.userProfile.phoneVerified || (mergedPhone && String(mergedPhone).replace(/\D/g, "").length >= 10));

          const isDev = (email || "").toLowerCase().trim() === "amitkumarsingh24688@gmail.com" || cloudData.userProfile.isDeveloper === true;
          let isPaid = isDev || (cloudData.userProfile.isPaidPremium === true);
          let tier = isDev ? "premium" : (cloudData.userProfile.membershipTier || "free");
          const expiresAt = cloudData.userProfile.premiumExpiresAt || null;

          if (!isDev && isPaid && expiresAt) {
            if (new Date(expiresAt) <= new Date()) {
              isPaid = false;
              tier = "free";
            }
          }
          if (!isDev && !isPaid) {
            tier = "free";
          }

          const updated = { 
            ...current, 
            ...cloudData.userProfile, 
            canonicalId, 
            uid: canonicalId,
            name: mergedName,
            displayName: mergedName,
            phoneNumber: mergedPhone,
            phone: mergedPhone,
            phoneVerified: mergedPhoneVerified,
            isDeveloper: isDev,
            isPaidPremium: isPaid,
            membershipTier: tier,
            premiumExpiresAt: expiresAt
          };
          localStorage.setItem(key(BASE_USER), JSON.stringify(updated));
          localStorage.setItem(`expensy_user_${canonicalId}`, JSON.stringify(updated));
          localStorage.setItem("expensy_cached_user", JSON.stringify(updated));
          if (tier && tier !== "free" && isPaid) {
            localStorage.setItem(`expensy_user_tier_${canonicalId}`, tier);
            if (expiresAt) localStorage.setItem(`expensy_tier_expires_at_${canonicalId}`, expiresAt);
          } else {
            localStorage.removeItem(`expensy_user_tier_${canonicalId}`);
            localStorage.removeItem(`expensy_tier_expires_at_${canonicalId}`);
          }
          if (mergedPhone) {
            localStorage.setItem(`expensy_user_phone_${canonicalId}`, mergedPhone);
          }
          if (mergedPhoneVerified) {
            localStorage.setItem(`expensy_phone_verified_${canonicalId}`, "true");
          }

          if (cloudData.userProfile.photoURL) {
            try {
              const { cacheAndPreloadPfp } = await import("./pfpCache");
              cacheAndPreloadPfp(cloudData.userProfile.photoURL, canonicalId, email);
            } catch (_) {}
          }

          if (cloudData.userProfile.photoURL && typeof cloudData.userProfile.photoURL === "string" && cloudData.userProfile.photoURL.startsWith("data:")) {
            saveImageIDB("user_pfp_" + canonicalId, cloudData.userProfile.photoURL).catch(() => {});
          }

          // ── Restore Theme Mode (Light / Dark) ───────────────────────────────
          if (cloudData.userProfile.themeMode || cloudData.userProfile.settings?.themeMode) {
            const tm = cloudData.userProfile.themeMode || cloudData.userProfile.settings?.themeMode;
            const validMode = tm === "dark" ? "dark" : "light";
            localStorage.setItem(`expensy_theme_mode_${canonicalId}`, validMode);
            localStorage.setItem("expensy_theme_mode", validMode);
            localStorage.setItem("theme", validMode);
            if (typeof document !== "undefined") {
              document.documentElement.setAttribute("data-theme", validMode);
            }
          }

          // ── Restore Custom Theme Settings ─────────────────────────────────
          if (cloudData.userProfile.theme || cloudData.userProfile.settings?.theme) {
            const th = cloudData.userProfile.theme || cloudData.userProfile.settings?.theme;
            localStorage.setItem(`expensy_theme_${canonicalId}`, JSON.stringify(th));
            try {
              const { applyTextTheme, applyWallpaperVars } = await import("./theme.js");
              applyTextTheme(th.headingColor || null, th.subtitleColor || null);
              applyWallpaperVars(th.customWallpaper || null, Boolean(th.wallpaperBlur));
            } catch (_) {}
          }

          // ── Restore Custom UI Design Language ─────────────────────────────
          if (cloudData.userProfile.uiStyle || cloudData.userProfile.settings?.uiStyle) {
            const st = cloudData.userProfile.uiStyle || cloudData.userProfile.settings?.uiStyle;
            localStorage.setItem(`expensy_ui_style_${canonicalId}`, st);
            localStorage.setItem("expensy_ui_style", st);
            try {
              const { applyUIStyleToDOM } = await import("./uiStyles.js");
              applyUIStyleToDOM(st);
            } catch (_) {}
          }

          recordDeviceAccount(updated);
        }

        localStorage.setItem(`expensy_onboarding_complete_${canonicalId}`, "true");
        window.dispatchEvent(new Event("financial-data-updated"));
        window.dispatchEvent(new Event("user-updated"));
        return cloudData;
      }
    } catch (err) {
      console.error("StorageService syncFromFirebase error:", err);
    }
    return null;
  },

  async isUserRegistered(uid, email) {
    if (typeof window === "undefined") return false;
    const canonicalId = getCanonicalUID(uid, email);
    if (!canonicalId || canonicalId === "anon") return false;

    if (canonicalId.startsWith("guest_")) {
      const localOnboarding = localStorage.getItem(`expensy_onboarding_complete_${canonicalId}`) === "true";
      const localBudgetStr = localStorage.getItem(`expensy_budget_${canonicalId}`) || localStorage.getItem(key(BASE_BUDGET));
      const hasValidBudget = localBudgetStr && parseFloat(localBudgetStr) > 0;
      return !!(localOnboarding || hasValidBudget);
    }

    // 1. Check local user-scoped onboarding completion, valid profile, or valid budget
    const localUserStr = localStorage.getItem(`expensy_user_${canonicalId}`) ||
                         (uid && localStorage.getItem(`expensy_user_${uid}`)) ||
                         localStorage.getItem("expensy_cached_user");
    let hasLocalProfile = false;
    if (localUserStr) {
      try {
        const parsed = JSON.parse(localUserStr);
        if (parsed && (parsed.name || parsed.displayName || parsed.onboardingComplete)) {
          hasLocalProfile = true;
        }
      } catch (_) {}
    }

    const localOnboarding = localStorage.getItem(`expensy_onboarding_complete_${canonicalId}`) === "true" ||
                            (uid && localStorage.getItem(`expensy_onboarding_complete_${uid}`) === "true") ||
                            localStorage.getItem("expensy_onboarding_complete") === "true" ||
                            hasLocalProfile;
    const localBudgetStr = localStorage.getItem(`expensy_budget_${canonicalId}`) ||
                          (uid && localStorage.getItem(`expensy_budget_${uid}`)) ||
                          localStorage.getItem(key(BASE_BUDGET));
    const hasValidBudget = localBudgetStr && parseFloat(localBudgetStr) > 0;

    if (localOnboarding || hasValidBudget) {
      localStorage.setItem(`expensy_onboarding_complete_${canonicalId}`, "true");
      return true;
    }

    // 2. Check Firestore for explicit onboarding completion or set budget or user profile (with 1.5s timeout)
    try {
      const { db } = await import("./firebase.js");
      const { doc, getDoc } = await import("firebase/firestore");
      if (db) {
        const uidsToCheck = [canonicalId];
        if (uid && uid !== canonicalId) uidsToCheck.push(uid);

        const checkPromise = (async () => {
          for (const targetId of uidsToCheck) {
            try {
              const userSnap = await getDoc(doc(db, "users", targetId));
              if (userSnap && userSnap.exists && userSnap.exists()) {
                const data = userSnap.data();
                if (data && (data.onboardingComplete === true || (data.budget != null && parseFloat(data.budget) > 0) || data.name || data.displayName)) {
                  localStorage.setItem(`expensy_onboarding_complete_${canonicalId}`, "true");
                  if (data.budget != null) {
                    localStorage.setItem(`expensy_budget_${canonicalId}`, String(data.budget));
                  }
                  if (data.name || data.displayName) {
                    localStorage.setItem(`expensy_user_${canonicalId}`, JSON.stringify(data));
                  }
                  return true;
                }
              }

              // Check registered_gmail_accounts
              const gSnap = await getDoc(doc(db, "registered_gmail_accounts", targetId));
              if (gSnap && gSnap.exists && gSnap.exists()) {
                const gData = gSnap.data();
                if (gData && (gData.displayName || gData.name)) {
                  localStorage.setItem(`expensy_onboarding_complete_${canonicalId}`, "true");
                  return true;
                }
              }
            } catch (_) {}
          }
          return false;
        })();

        const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(false), 1500));
        const res = await Promise.race([checkPromise, timeoutPromise]);
        if (res) return true;
      }
    } catch (err) {
      console.warn("isUserRegistered Firestore check notice:", err);
    }

    return false;
  },

  setupOnlineSyncListener() {
    if (typeof window === "undefined" || window._hasSyncListener) return;
    window._hasSyncListener = true;

    const triggerSync = () => {
      const cached = localStorage.getItem("expensy_cached_user");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed?.uid && !parsed.isGuest) {
            this.syncFromFirebase(parsed.uid, parsed.email);
          }
        } catch (_) {}
      }
    };

    window.addEventListener("online", triggerSync);
    window.addEventListener("focus", triggerSync);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        triggerSync();
      }
    });
  },

  async importAccountBackup(backupData, activeUser) {
    if (!backupData || !activeUser) {
      return { success: false, error: "Invalid backup data or no active user session." };
    }

    const currentUid = activeUser.rawUid || activeUser.canonicalId || activeUser.uid || "";
    const currentEmail = (activeUser.email || "").toLowerCase().trim();
    const backupUid = backupData.user?.uid || backupData.uid || "";
    const backupEmail = (backupData.user?.email || backupData.email || "").toLowerCase().trim();

    // 1. Strict Identity Check:
    // Backup must match either the user's primary UID, canonical UID, or normalized email.
    const isSameUid = backupUid && currentUid && (
      backupUid === currentUid || 
      getCanonicalUID(backupUid, backupEmail) === getCanonicalUID(currentUid, currentEmail)
    );
    const isSameEmail = backupEmail && currentEmail && backupEmail === currentEmail;

    if (!isSameUid && !isSameEmail) {
      return {
        success: false,
        isAccountMismatch: true,
        backupOwner: backupEmail || backupUid || "Another Account",
        currentAccount: currentEmail || currentUid || "Your Account",
        error: `Account Mismatch: This backup was created by "${backupEmail || backupUid}". It cannot be restored into "${currentEmail || currentUid}". Cross-account data restoration is strictly prohibited.`
      };
    }

    // 2. Extract and Validate Payload
    const fin = backupData.financialData || backupData;
    const expensesToImport = Array.isArray(fin.expenses) ? fin.expenses : (Array.isArray(backupData.expenses) ? backupData.expenses : []);
    const loansToImport = Array.isArray(fin.loans) ? fin.loans : (Array.isArray(backupData.loans) ? backupData.loans : []);
    const investmentsToImport = Array.isArray(fin.investments) ? fin.investments : (Array.isArray(backupData.investments) ? backupData.investments : []);
    const subscriptionsToImport = Array.isArray(fin.subscriptions) ? fin.subscriptions : (Array.isArray(backupData.subscriptions) ? backupData.subscriptions : []);
    const incomesToImport = Array.isArray(fin.income) ? fin.income : (Array.isArray(fin.incomes) ? fin.incomes : []);
    const budgetToImport = fin.budget !== undefined && fin.budget !== null ? Number(fin.budget) : null;

    // 3. Deduplicate and Merge with existing local records
    const mergeDeduplicated = (localList, importList) => {
      const map = new Map();
      (localList || []).forEach(item => {
        if (item && item.id != null) map.set(String(item.id), item);
      });
      (importList || []).forEach(item => {
        if (item && item.id != null) {
          const existing = map.get(String(item.id)) || {};
          map.set(String(item.id), { ...existing, ...item });
        }
      });
      return Array.from(map.values());
    };

    const localExp = await this.getExpenses();
    const mergedExp = mergeDeduplicated(localExp, expensesToImport);
    localStorage.setItem(key(BASE_EXPENSES), JSON.stringify(mergedExp));

    const localLoans = await this.getLoans();
    const mergedLoans = mergeDeduplicated(localLoans, loansToImport);
    localStorage.setItem(key(BASE_LOANS), JSON.stringify(mergedLoans));

    if (budgetToImport !== null && !isNaN(budgetToImport) && budgetToImport > 0) {
      localStorage.setItem(key(BASE_BUDGET), String(budgetToImport));
      const scopedKey = currentUid ? `expensy_budget_${currentUid}` : null;
      if (scopedKey) localStorage.setItem(scopedKey, String(budgetToImport));
    }

    if (investmentsToImport.length > 0) {
      const localInvs = await this.getInvestments();
      const mergedInvs = mergeDeduplicated(localInvs, investmentsToImport);
      localStorage.setItem(key(BASE_INVESTMENTS), JSON.stringify(mergedInvs));
    }

    if (subscriptionsToImport.length > 0) {
      const localSubs = await this.getSubscriptions();
      const mergedSubs = mergeDeduplicated(localSubs, subscriptionsToImport);
      localStorage.setItem(key(BASE_SUBSCRIPTIONS), JSON.stringify(mergedSubs));
    }

    if (incomesToImport.length > 0) {
      const localIncs = await this.getIncomes();
      const mergedIncs = mergeDeduplicated(localIncs, incomesToImport);
      localStorage.setItem(key(BASE_INCOMES), JSON.stringify(mergedIncs));
    }

    // 4. Trigger Instant UI Update
    window.dispatchEvent(new Event("financial-data-updated"));

    // 5. Cloud Sync (if authenticated non-guest)
    if (currentUid && !currentUid.startsWith("guest_")) {
      try {
        const { db } = await import("./firebase.js");
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        if (db) {
          const updatePayload = {
            lastBackupRestoredAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };
          if (budgetToImport !== null && !isNaN(budgetToImport)) updatePayload.budget = budgetToImport;
          await setDoc(doc(db, "users", currentUid), updatePayload, { merge: true });

          for (const exp of expensesToImport) {
            if (exp && exp.id) {
              await setDoc(doc(db, "users", currentUid, "expenses", String(exp.id)), { ...exp, syncedAt: serverTimestamp() }, { merge: true });
            }
          }
        }
      } catch (cloudErr) {
        console.warn("Cloud sync after backup restore notice:", cloudErr);
      }
    }

    return {
      success: true,
      restoredExpenses: expensesToImport.length,
      totalExpenses: mergedExp.length,
      restoredBudget: budgetToImport,
      restoredLoans: loansToImport.length,
      account: currentEmail || currentUid
    };
  }
};

export async function withTimeout(promise, ms = 5000, fallback = null) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

StorageService.withTimeout = withTimeout;
StorageService.clearSessionState = clearSessionState;

