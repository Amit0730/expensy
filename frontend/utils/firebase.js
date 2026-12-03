"use client";

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithCredential,
  signInAnonymously,
  sendPasswordResetEmail,
  updateProfile,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  orderBy,
  serverTimestamp,
  deleteDoc,
  onSnapshot
} from "firebase/firestore";
import {
  getStorage,
  ref as storageRef,
  uploadString,
  getDownloadURL,
  deleteObject
} from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCShIMb6TBmDfla9X5waf5UwjVB0FMshjM",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "expensy-37516.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "expensy-37516",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "expensy-37516.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "792071537792",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:792071537792:android:a879d7e208fa8e51ecd265"
};

// Initialize Firebase safely
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

/**
 * Sign out current Firebase Auth user cleanly
 */
export async function logoutFromFirebase() {
  try {
    if (auth) {
      await firebaseSignOut(auth);
      console.log("[FIREBASE_LOGOUT] Firebase Auth user signed out successfully.");
    }
  } catch (err) {
    console.warn("[FIREBASE_LOGOUT] Sign out notice:", err);
  }
}

/**
 * Upload receipt image to Firebase Storage under users/{uid}/expenseReceipts/{expenseId}/receipt.jpg
 */
export async function uploadReceiptImageToStorage(uid, expenseId, dataUrl) {
  if (!storage || !uid || !expenseId || !dataUrl) return null;
  try {
    const rawData = dataUrl.startsWith("data:") ? dataUrl : `data:image/jpeg;base64,${dataUrl}`;
    const path = `users/${uid}/expenseReceipts/${expenseId}/receipt.jpg`;
    const r = storageRef(storage, path);
    await uploadString(r, rawData, "data_url");
    const downloadURL = await getDownloadURL(r);
    return { downloadURL, storagePath: path };
  } catch (err) {
    console.warn("Failed to upload receipt image to Firebase Storage:", err);
    return null;
  }
}

/**
 * Upload profile photo to Firebase Storage under users/{uid}/profile/photo.jpg
 */
export async function uploadProfilePhotoToStorage(uid, dataUrl) {
  if (!storage || !uid || !dataUrl) return null;
  try {
    const rawData = dataUrl.startsWith("data:") ? dataUrl : `data:image/jpeg;base64,${dataUrl}`;
    const path = `users/${uid}/profile/photo.jpg`;
    const r = storageRef(storage, path);
    await uploadString(r, rawData, "data_url");
    const downloadURL = await getDownloadURL(r);
    return { downloadURL, storagePath: path };
  } catch (err) {
    console.warn("Failed to upload profile photo to Firebase Storage:", err);
    return null;
  }
}

/**
 * Upload custom wallpaper to Firebase Storage under users/{uid}/wallpaper/wallpaper.jpg
 */
export async function uploadWallpaperToStorage(uid, dataUrl) {
  if (!storage || !uid || !dataUrl) return null;
  try {
    const rawData = dataUrl.startsWith("data:") ? dataUrl : `data:image/jpeg;base64,${dataUrl}`;
    const path = `users/${uid}/wallpaper/wallpaper.jpg`;
    const r = storageRef(storage, path);
    await uploadString(r, rawData, "data_url");
    const downloadURL = await getDownloadURL(r);
    return { downloadURL, storagePath: path };
  } catch (err) {
    console.warn("Failed to upload wallpaper to Firebase Storage:", err);
    return null;
  }
}

/**
 * Delete custom wallpaper from Firebase Storage
 */
export async function deleteWallpaperFromStorage(uid) {
  if (!storage || !uid) return false;
  try {
    const path = `users/${uid}/wallpaper/wallpaper.jpg`;
    const r = storageRef(storage, path);
    await deleteObject(r);
    return true;
  } catch (err) {
    return false;
  }
}

export function isNative() {
  if (typeof window === "undefined") return false;
  try {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

export function toCanonicalUID(uid, email) {
  if (uid && typeof uid === "string" && uid !== "anon" && !uid.startsWith("guest_") && !uid.includes("@")) {
    return uid;
  }
  if (uid && typeof uid === "string" && (uid.startsWith("guest_") || uid === "anon")) {
    return uid;
  }
  const cleanEmail = (email || "").toLowerCase().trim();
  if (cleanEmail && cleanEmail.includes("@")) {
    return cleanEmail.replace(/[^a-zA-Z0-9]/g, "_");
  }
  return uid || "anon";
}

// ── Save / Update Registered Gmail Account in Firestore ──────────────────────
export async function registerOrUpdateGmailAccount(user) {
  if (!db || !user) return user || null;
  try {
    const cleanEmail = (user.email || "").toLowerCase().trim();
    const primaryUid = user.rawUid || (user.uid && !user.uid.includes("@") ? user.uid : null) || (cleanEmail ? cleanEmail.replace(/[^a-zA-Z0-9]/g, "_") : "anon");
    const emailSlug = cleanEmail ? cleanEmail.replace(/[^a-zA-Z0-9]/g, "_") : primaryUid;
    const displayName = user.displayName || user.name || (cleanEmail ? cleanEmail.split("@")[0] : "User");
    const photoURL = user.photoURL || "";

    // Quick fetch existing data from users collection with 2.5s timeout safety
    let existingData = {};
    try {
      const fetchPromise = Promise.all([
        getDoc(doc(db, "users", primaryUid)),
        emailSlug && emailSlug !== primaryUid ? getDoc(doc(db, "users", emailSlug)) : Promise.resolve(null)
      ]);
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve([]), 2500));
      const snaps = await Promise.race([fetchPromise, timeoutPromise]);
      (snaps || []).forEach(s => {
        if (s && s.exists && s.exists()) {
          existingData = { ...s.data(), ...existingData };
        }
      });
    } catch (_) {}

    const nowIso = new Date().toISOString();
    const firstRegisteredAt = existingData.firstRegisteredAt || existingData.createdAt || existingData.lastLoginAt || nowIso;
    
    // Priority for Name:
    // 1. User's saved custom Expensy profile name (from Firestore document)
    // 2. user.name (if explicitly passed)
    // 3. Google display name (during initial creation only)
    // 4. Safe fallback: email prefix or "User"
    const savedName = existingData.name || existingData.displayName;
    const initialGoogleName = (displayName && displayName !== cleanEmail.split("@")[0]) ? displayName : null;
    const finalDisplayName = savedName || user.name || initialGoogleName || (cleanEmail ? cleanEmail.split("@")[0] : "User");

    const finalPhotoURL = existingData.photoURL || photoURL || user.photoURL || "";
    const finalPhoneNumber = existingData.phoneNumber || existingData.phone || user.phoneNumber || user.phone || "";
    const isPhoneVerified = !!(existingData.phoneVerified !== undefined ? existingData.phoneVerified : (user.phoneVerified !== undefined ? user.phoneVerified : (finalPhoneNumber && String(finalPhoneNumber).replace(/\D/g, "").length >= 10)));
    const finalBirthday = existingData.birthday || user.birthday || null;

    const accountData = {
      uid: primaryUid,
      rawUid: primaryUid,
      canonicalId: primaryUid,
      email: cleanEmail,
      displayName: finalDisplayName,
      name: finalDisplayName,
      photoURL: finalPhotoURL,
      phoneNumber: finalPhoneNumber,
      phone: finalPhoneNumber,
      phoneVerified: isPhoneVerified,
      birthday: finalBirthday,
      provider: "google.com",
      firstRegisteredAt,
      lastLoginAt: nowIso,
      lastActiveAt: nowIso,
      isDeveloper: cleanEmail === "amitkumarsingh24688@gmail.com",
      isPaidPremium: cleanEmail === "amitkumarsingh24688@gmail.com" || existingData.isPaidPremium === true,
      membershipTier: cleanEmail === "amitkumarsingh24688@gmail.com" ? "premium" : (existingData.membershipTier || "free"),
      updatedAt: serverTimestamp()
    };

    const finalMergedUser = {
      ...existingData,
      ...accountData,
      uid: primaryUid,
      rawUid: primaryUid,
      canonicalId: primaryUid,
      name: finalDisplayName,
      photoURL: finalPhotoURL,
      phoneVerified: isPhoneVerified,
      phoneNumber: finalPhoneNumber,
      birthday: finalBirthday
    };

    // Save to Firestore in background with timeout safety so auth flow is never stalled
    const savePromise = (async () => {
      try {
        // 1. Save user base document in users collection under primaryUid
        const userRef = doc(db, "users", primaryUid);
        await setDoc(userRef, {
          ...existingData,
          ...accountData,
        }, { merge: true });

        // 2. Also write alias to emailSlug if different
        if (emailSlug && emailSlug !== primaryUid) {
          await setDoc(doc(db, "users", emailSlug), {
            ...existingData,
            ...accountData,
            primaryUid
          }, { merge: true }).catch(() => {});
        }

        // 3. Save to registered_gmail_accounts
        if (emailSlug) {
          await setDoc(doc(db, "registered_gmail_accounts", emailSlug), accountData, { merge: true }).catch(() => {});
          if (primaryUid !== emailSlug) {
            await setDoc(doc(db, "registered_gmail_accounts", primaryUid), accountData, { merge: true }).catch(() => {});
          }
        }
      } catch (saveErr) {
        console.warn("[Auth] Background Firestore user save notice:", saveErr);
      }
    })();

    // Fire and forget background sync, returning final user object immediately
    savePromise.catch((err) => console.warn("[Auth] Background Firestore user sync notice:", err));

    return finalMergedUser;
  } catch (err) {
    console.warn("Error registering Gmail account in Firestore:", err);
    return user || null;
  }
}

// ── Touch User Active Session in Firestore ─────────────────────────────────────
export async function touchUserActiveSession(user) {
  if (!db || !user || user.isGuest) return;
  const cleanEmail = (user.email || "").toLowerCase().trim();
  const canonicalId = user.rawUid || user.canonicalId || (cleanEmail ? toCanonicalUID(user.uid, cleanEmail) : user.uid);
  if (!canonicalId || canonicalId === "anon" || canonicalId.startsWith("guest_")) return;

  try {
    const nowIso = new Date().toISOString();
    const updatePayload = {
      lastLoginAt: nowIso,
      lastActiveAt: nowIso,
      updatedAt: serverTimestamp()
    };
    if (user.birthday) {
      updatePayload.birthday = user.birthday;
    }
    if (user.name || user.displayName) {
      updatePayload.name = user.name || user.displayName;
      updatePayload.displayName = user.name || user.displayName;
    }
    await setDoc(doc(db, "users", canonicalId), updatePayload, { merge: true });
    if (cleanEmail) {
      const emailSlug = cleanEmail.replace(/[^a-zA-Z0-9]/g, "_");
      await setDoc(doc(db, "registered_gmail_accounts", emailSlug), updatePayload, { merge: true });
    }

    // Immediately record active presence with lastSeen timestamp for this UID
    await setDoc(doc(db, "presence", canonicalId), {
      uid: canonicalId,
      email: cleanEmail || "",
      isOnline: true,
      lastHeartbeat: Date.now(),
      lastSeen: nowIso,
      lastActiveAt: nowIso,
      updatedAt: serverTimestamp()
    }, { merge: true }).catch(() => {});
  } catch (err) {
    console.warn("Failed to update active session timestamp:", err);
  }
}

// ── Get All Registered Gmail Accounts (from Firestore) with True Presence ──────
export async function getRegisteredGmailAccounts() {
  if (!db) return [];
  try {
    const { evaluatePresenceStatus } = await import("./presence");
    const [accountsSnap, usersSnap, presenceSnap] = await Promise.all([
      getDocs(collection(db, "registered_gmail_accounts")).catch(() => ({ forEach: () => {} })),
      getDocs(collection(db, "users")).catch(() => ({ forEach: () => {} })),
      getDocs(collection(db, "presence")).catch(() => ({ forEach: () => {} }))
    ]);

    const presenceMap = new Map();
    presenceSnap.forEach(docSnap => {
      const p = docSnap.data();
      if (docSnap.id) presenceMap.set(docSnap.id, p);
      if (p.uid) presenceMap.set(p.uid, p);
      if (p.id) presenceMap.set(p.id, p);
      if (p.email) presenceMap.set(p.email.toLowerCase().trim(), p);
    });

    const emailMap = new Map();

    accountsSnap.forEach(docSnap => {
      const acc = docSnap.data();
      const email = (acc.email || "").toLowerCase().trim();
      if (!email) return;
      const canonicalId = acc.rawUid || acc.uid || toCanonicalUID(docSnap.id, email);

      emailMap.set(email, {
        ...acc,
        id: canonicalId,
        canonicalId,
        uid: canonicalId,
        firstRegisteredAt: acc.firstRegisteredAt || acc.createdAt || null,
        lastLoginAt: acc.lastLoginAt || null,
      });
    });

    usersSnap.forEach(docSnap => {
      const u = docSnap.data();
      const email = (u.email || "").toLowerCase().trim();
      if (!email) return;
      const canonicalId = u.rawUid || u.uid || docSnap.id;

      if (!emailMap.has(email)) {
        emailMap.set(email, {
          ...u,
          id: canonicalId,
          canonicalId,
          uid: canonicalId,
          firstRegisteredAt: u.firstRegisteredAt || u.createdAt || null,
          lastLoginAt: u.lastLoginAt || null,
        });
      } else {
        const existing = emailMap.get(email);
        const regA = existing.firstRegisteredAt ? new Date(existing.firstRegisteredAt).getTime() : 0;
        const regB = u.firstRegisteredAt || u.createdAt ? new Date(u.firstRegisteredAt || u.createdAt).getTime() : 0;
        const earliestReg = (regA > 0 && regB > 0)
          ? new Date(Math.min(regA, regB)).toISOString()
          : (existing.firstRegisteredAt || u.firstRegisteredAt || u.createdAt || null);

        const loginA = existing.lastLoginAt ? new Date(existing.lastLoginAt).getTime() : 0;
        const loginB = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
        const latestLogin = (loginA > 0 && loginB > 0)
          ? new Date(Math.max(loginA, loginB)).toISOString()
          : (u.lastLoginAt || existing.lastLoginAt || null);

        emailMap.set(email, {
          ...existing,
          ...u,
          id: canonicalId,
          canonicalId,
          uid: canonicalId,
          displayName: existing.displayName || existing.name || u.displayName || u.name || email.split("@")[0],
          firstRegisteredAt: earliestReg,
          lastLoginAt: latestLogin
        });
      }
    });

    const list = Array.from(emailMap.values()).map(acc => {
      const cleanEmail = (acc.email || "").toLowerCase().trim();
      const presence = presenceMap.get(acc.uid) ||
                       presenceMap.get(acc.rawUid) ||
                       presenceMap.get(acc.id) ||
                       presenceMap.get(acc.canonicalId) ||
                       (cleanEmail ? presenceMap.get(cleanEmail) : null) ||
                       null;
      const evaluated = evaluatePresenceStatus(presence, acc);
      return {
        ...acc,
        isOnline: evaluated.isOnline,
        statusText: evaluated.statusLabel,
        lastSeen: evaluated.lastSeenLabel,
        badgeColor: evaluated.badgeColor
      };
    });

    list.sort((a, b) => {
      // Online users first, then by latest login
      if (a.isOnline && !b.isOnline) return -1;
      if (!a.isOnline && b.isOnline) return 1;
      return new Date(b.lastLoginAt || 0) - new Date(a.lastLoginAt || 0);
    });

    return list;
  } catch (err) {
    console.warn("Failed to fetch registered Gmail accounts with presence:", err);
    return [];
  }
}

// ── Developer Access: Grant Free Premium Membership in Firestore (UID-Bound) ──
export async function grantDeveloperPremiumInFirestore({
  email,
  targetUid = null,
  tier = "premium",
  planName = "Full Premium",
  durationValue = 7,
  durationUnit = "days",
  grantedBy = "Developer"
}) {
  if (!email) throw new Error("Target user email is required.");
  const cleanEmail = email.toLowerCase().trim();
  const numVal = parseInt(durationValue, 10) || 7;
  const daysToAdd = durationUnit === "months" ? numVal * 30 : durationUnit === "weeks" ? numVal * 7 : numVal;
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + daysToAdd * 86400000).toISOString();
  const granterEmail = typeof grantedBy === "string" ? grantedBy : (grantedBy?.email || "Developer");
  const finalTier = tier === "smart" ? "smart" : "premium";
  const finalPlanName = planName || (finalTier === "smart" ? "AI & Smart" : "Full Premium");

  if (!db) {
    throw new Error("Database connection is not available.");
  }

  // 1. Resolve exact registered Firebase UID for this account
  let resolvedUid = targetUid;
  let targetName = cleanEmail.split("@")[0];

  if (!resolvedUid) {
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("email", "==", cleanEmail));
    const snap = await getDocs(q);

    if (snap.empty) {
      throw new Error(`User account not found for "${cleanEmail}". The user must sign in to Expensy at least once before receiving a grant.`);
    }

    const firstDoc = snap.docs[0];
    resolvedUid = firstDoc.id;
    targetName = firstDoc.data()?.name || firstDoc.data()?.displayName || targetName;
  }

  if (!resolvedUid || resolvedUid === "anon" || resolvedUid.startsWith("guest_")) {
    throw new Error(`Cannot grant membership to unauthenticated or guest account.`);
  }

  const grantRecord = {
    uid: resolvedUid,
    email: cleanEmail,
    name: targetName,
    tier: finalTier,
    planName: finalPlanName,
    status: "active",
    source: "developer_grant",
    grantedBy: granterEmail,
    durationValue: numVal,
    durationUnit,
    grantedAt: nowIso,
    expiresAt,
    statusText: `Given (${finalPlanName} — ${numVal} ${durationUnit})`,
    createdAt: nowIso,
    updatedAt: serverTimestamp()
  };

  try {
    // 2. Write authoritative membership record strictly to memberships/{resolvedUid}
    await setDoc(doc(db, "memberships", resolvedUid), grantRecord, { merge: true });

    // 3. Update user profile document in users/{resolvedUid}
    await setDoc(doc(db, "users", resolvedUid), {
      isPaidPremium: true,
      membershipTier: finalTier,
      membershipSource: "developer_grant",
      premiumExpiresAt: expiresAt,
      updatedAt: serverTimestamp()
    }, { merge: true });

    // 4. Record immutable audit log
    await setDoc(doc(db, "audit_logs", `grant_${resolvedUid}_${Date.now()}`), {
      action: "GRANT_DEVELOPER_PREMIUM",
      targetUid: resolvedUid,
      targetEmail: cleanEmail,
      performedBy: granterEmail,
      tier: finalTier,
      planName: finalPlanName,
      expiresAt: expiresAt,
      duration: `${numVal} ${durationUnit}`,
      timestamp: serverTimestamp()
    }).catch((err) => console.warn("Audit log note:", err));

    return grantRecord;
  } catch (err) {
    console.error("[DEV_GRANT_ERROR] Failed to grant premium:", err);
    throw new Error(`Failed to grant membership: ${err.message}`);
  }
}

// ── Developer Access: Revoke Premium Membership in Firestore (UID-Bound) ─────
export async function revokeDeveloperPremiumInFirestore({ email, targetUid = null, revokedBy = "Developer" }) {
  const cleanEmail = (email || "").toLowerCase().trim();
  const revokerEmail = typeof revokedBy === "string" ? revokedBy : (revokedBy?.email || "Developer");
  const nowIso = new Date().toISOString();

  if (!db) throw new Error("Database connection is not available.");

  let resolvedUid = targetUid;

  if (!resolvedUid && cleanEmail) {
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("email", "==", cleanEmail));
    const snap = await getDocs(q);
    if (!snap.empty) {
      resolvedUid = snap.docs[0].id;
    }
  }

  if (!resolvedUid && !cleanEmail) {
    throw new Error("Target UID or email is required to revoke membership.");
  }

  const downgradePayload = {
    isPaidPremium: false,
    membershipTier: "free",
    membershipSource: "free",
    status: "revoked",
    premiumExpiresAt: null,
    revokedAt: nowIso,
    revokedBy: revokerEmail,
    updatedAt: serverTimestamp()
  };

  try {
    if (resolvedUid) {
      await setDoc(doc(db, "memberships", resolvedUid), downgradePayload, { merge: true });
      await setDoc(doc(db, "users", resolvedUid), downgradePayload, { merge: true });

      // Record immutable audit log
      await setDoc(doc(db, "audit_logs", `revoke_${resolvedUid}_${Date.now()}`), {
        action: "REVOKE_DEVELOPER_PREMIUM",
        targetUid: resolvedUid,
        targetEmail: cleanEmail || "unknown",
        performedBy: revokerEmail,
        timestamp: serverTimestamp()
      }).catch(() => {});
    }

    return { success: true, uid: resolvedUid, email: cleanEmail };
  } catch (err) {
    console.error("[DEV_REVOKE_ERROR] Failed to revoke membership:", err);
    throw new Error(`Failed to revoke membership: ${err.message}`);
  }
}

// ── Developer Access: Real-Time Active Memberships Listener (UID-Bound) ───────
export function listenToActiveMembershipsRealtime(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }

  let latestMemberships = [];

  const masterDev = {
    id: "dev_master",
    uid: "dev_master",
    email: "amitkumarsingh24688@gmail.com",
    name: "Amit Kumar (Dev)",
    type: "given",
    plan: "Full Premium",
    grantedAt: "2026-01-01T00:00:00.000Z",
    expiresAt: null,
    statusText: "Permanent Master Developer Access",
    isMaster: true,
    source: "Developer Access"
  };

  const recompute = () => {
    const now = Date.now();
    const map = new Map();

    // 1. Always present Master Developer
    map.set("dev_master", masterDev);

    // 2. Map Authoritative Memberships strictly from memberships collection
    latestMemberships.forEach(m => {
      const email = (m.email || "").toLowerCase().trim();
      const uid = m.uid || m.id;
      if (!uid || email === "amitkumarsingh24688@gmail.com") return;

      const expMs = m.expiresAt ? new Date(m.expiresAt).getTime() : null;
      if (expMs && expMs <= now) return; // Expired
      if (m.status === "revoked" || m.tier === "free") return;

      // Legitimate source verification: Must be razorpay or developer_grant
      const isPaid = m.source === "razorpay" || m.source === "paid";
      const isDevGrant = m.source === "developer_grant";

      if (!isPaid && !isDevGrant) return; // Reject unverified legacy flags

      map.set(uid, {
        id: uid,
        uid: uid,
        email: email,
        name: m.name || email.split("@")[0],
        type: isPaid ? "paid" : "given",
        plan: m.planName || (m.tier === "smart" ? "AI & Smart" : "Full Premium"),
        grantedAt: m.grantedAt || m.createdAt || new Date().toISOString(),
        expiresAt: m.expiresAt || null,
        durationValue: m.durationValue || 7,
        durationUnit: m.durationUnit || "days",
        statusText: isPaid ? `Paid (${m.planName || "Subscription"})` : `Given (Developer Grant)`,
        grantedBy: m.grantedBy || "Developer",
        isMaster: false,
        source: isPaid ? "Paid Subscription" : "Developer Grant"
      });
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.isMaster) return -1;
      if (b.isMaster) return 1;
      return new Date(b.grantedAt || 0) - new Date(a.grantedAt || 0);
    });

    callback(list);
  };

  const unsubMemberships = onSnapshot(collection(db, "memberships"), (snap) => {
    latestMemberships = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    recompute();
  }, (err) => {
    console.warn("Real-time memberships listener error:", err);
    if (onError) onError(err);
  });

  return () => {
    unsubMemberships();
  };
}

// ── Developer Access: Real-Time Registered Accounts Listener (True Presence) ──
export function listenToRegisteredAccountsRealtime(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }

  let latestRegistered = [];
  let latestUsers = [];
  let latestPresence = [];

  const recomputeAccounts = async () => {
    const { evaluatePresenceStatus } = await import("./presence");
    const emailMap = new Map();
    const presenceMap = new Map();

    latestPresence.forEach(p => {
      if (p.uid) presenceMap.set(p.uid, p);
      if (p.id) presenceMap.set(p.id, p);
      if (p.email) presenceMap.set(p.email.toLowerCase().trim(), p);
    });

    // Process registered_gmail_accounts
    latestRegistered.forEach(acc => {
      const email = (acc.email || "").toLowerCase().trim();
      if (!email) return;
      const canonicalId = acc.rawUid || acc.uid || toCanonicalUID(acc.id, email);

      emailMap.set(email, {
        ...acc,
        id: canonicalId,
        canonicalId,
        uid: canonicalId,
        firstRegisteredAt: acc.firstRegisteredAt || acc.createdAt || null,
        lastLoginAt: acc.lastLoginAt || null,
      });
    });

    // Merge users collection (covers any user who logged in via Auth)
    latestUsers.forEach(u => {
      const email = (u.email || "").toLowerCase().trim();
      if (!email) return;
      const canonicalId = u.rawUid || u.uid || toCanonicalUID(u.uid, email);

      if (!emailMap.has(email)) {
        emailMap.set(email, {
          ...u,
          id: canonicalId,
          canonicalId,
          uid: canonicalId,
          firstRegisteredAt: u.firstRegisteredAt || u.createdAt || null,
          lastLoginAt: u.lastLoginAt || null,
        });
      } else {
        const existing = emailMap.get(email);
        const mergedDisplayName = existing.displayName || existing.name || u.displayName || u.name || email.split("@")[0];
        const mergedPhoto = existing.photoURL || u.photoURL || "";
        const finalBirthday = existing.birthday || u.birthday || null;
        const finalPhone = existing.phoneNumber || u.phoneNumber || existing.phone || u.phone || "";

        const regTimeA = existing.firstRegisteredAt ? new Date(existing.firstRegisteredAt).getTime() : 0;
        const regTimeB = (u.firstRegisteredAt || u.createdAt) ? new Date(u.firstRegisteredAt || u.createdAt).getTime() : 0;
        const earliestReg = (regTimeA > 0 && regTimeB > 0)
          ? new Date(Math.min(regTimeA, regTimeB)).toISOString()
          : (existing.firstRegisteredAt || u.firstRegisteredAt || u.createdAt || null);

        const loginTimeA = existing.lastLoginAt ? new Date(existing.lastLoginAt).getTime() : 0;
        const loginTimeB = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
        const latestLogin = (loginTimeA > 0 && loginTimeB > 0)
          ? new Date(Math.max(loginTimeA, loginTimeB)).toISOString()
          : (u.lastLoginAt || existing.lastLoginAt || null);

        emailMap.set(email, {
          ...existing,
          ...u,
          id: canonicalId,
          canonicalId,
          uid: canonicalId,
          displayName: mergedDisplayName,
          name: mergedDisplayName,
          photoURL: mergedPhoto,
          birthday: finalBirthday,
          phoneNumber: finalPhone,
          phone: finalPhone,
          firstRegisteredAt: earliestReg,
          lastLoginAt: latestLogin
        });
      }
    });

    const list = Array.from(emailMap.values()).map(acc => {
      const cleanEmail = (acc.email || "").toLowerCase().trim();
      const presence = presenceMap.get(acc.uid) ||
                       presenceMap.get(acc.rawUid) ||
                       presenceMap.get(acc.id) ||
                       presenceMap.get(acc.canonicalId) ||
                       (cleanEmail ? presenceMap.get(cleanEmail) : null) ||
                       null;
      const evaluated = evaluatePresenceStatus(presence, acc);
      return {
        ...acc,
        isOnline: evaluated.isOnline,
        statusText: evaluated.statusLabel,
        lastSeen: evaluated.lastSeenLabel,
        badgeColor: evaluated.badgeColor
      };
    });

    // Sort online users first, then by most recent login
    list.sort((a, b) => {
      if (a.isOnline && !b.isOnline) return -1;
      if (!a.isOnline && b.isOnline) return 1;
      return new Date(b.lastLoginAt || 0) - new Date(a.lastLoginAt || 0);
    });

    callback(list);
  };

  const unsubReg = onSnapshot(collection(db, "registered_gmail_accounts"), (snap) => {
    latestRegistered = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    recomputeAccounts();
  }, (err) => {
    console.warn("registered_gmail_accounts listener notice:", err);
    if (onError) onError(err);
  });

  const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
    latestUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    recomputeAccounts();
  }, (err) => {
    console.warn("users listener notice:", err);
    if (onError) onError(err);
  });

  const unsubPresence = onSnapshot(collection(db, "presence"), (snap) => {
    latestPresence = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    recomputeAccounts();
  }, (err) => {
    console.warn("presence listener notice:", err);
  });

  return () => {
    unsubReg();
    unsubUsers();
    unsubPresence();
  };
}

// ── Google Sign-In Handler (Native In-App Picker / Web Popup) ─────────────
export async function signInWithGoogleSafe() {
  console.log("[GOOGLE_AUTH] Login started");

  // 1. Native Mobile App (Capacitor Android / iOS) — Strictly In-App Native Google Play Services
  if (isNative()) {
    try {
      if (typeof window !== "undefined" && window.Capacitor?.Plugins?.NativeGoogleAuthPlugin) {
        console.log("[GOOGLE_AUTH] Invoking NativeGoogleAuthPlugin.signIn()...");
        const res = await window.Capacitor.Plugins.NativeGoogleAuthPlugin.signIn();
        
        if (!res || (!res.idToken && !res.email)) {
          console.log("[GOOGLE_AUTH] Google Sign-In cancelled by user.");
          return null;
        }

        console.log("[GOOGLE_AUTH] Account selected");
        console.log("[GOOGLE_AUTH] Google result received");

        // Authenticate directly with Firebase Auth using the native Google ID token credential
        if (res.idToken && auth) {
          try {
            console.log("[GOOGLE_AUTH] Credential received");
            const credential = GoogleAuthProvider.credential(res.idToken);
            console.log("[GOOGLE_AUTH] Firebase sign-in started");
            const userCred = await signInWithCredential(auth, credential);
            if (userCred && userCred.user) {
              const fbUser = userCred.user;
              console.log("[GOOGLE_AUTH] Firebase sign-in successful");
              console.log("[GOOGLE_AUTH] Firebase UID resolved");
              const cleanEmail = (fbUser.email || res.email || "").toLowerCase().trim();
              const primaryUid = fbUser.uid;
              const isDev = cleanEmail === "amitkumarsingh24688@gmail.com";
              const displayName = fbUser.displayName || res.name || res.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User");
              const photoURL = fbUser.photoURL || res.photoURL || res.imageUrl || "";

              const userObj = {
                uid: primaryUid,
                rawUid: primaryUid,
                canonicalId: primaryUid,
                email: cleanEmail,
                name: displayName,
                displayName,
                photoURL,
                isGuest: false,
                isDeveloper: isDev,
                isPaidPremium: isDev
              };

              const registered = await registerOrUpdateGmailAccount(userObj);
              console.log("[GOOGLE_AUTH] User profile loaded");
              return registered || userObj;
            }
          } catch (credErr) {
            console.error("[GOOGLE_AUTH] Firebase signInWithCredential failed:", credErr);
            throw new Error(credErr?.message || "Firebase credential sign-in failed.");
          }
        }

        // If ID token was missing from Google Play Services
        if (!res.idToken) {
          console.error("[GOOGLE_AUTH] ID token missing from Google Play Services response");
          throw new Error("Google ID token was not returned by Google Play Services. Please ensure Google Play Services is updated.");
        }
      } else {
        throw new Error("Native Google Sign-In plugin is unavailable on this device.");
      }
    } catch (nativeErr) {
      const errMsg = String(nativeErr?.message || nativeErr || "");
      if (errMsg.includes("CANCELLED") || errMsg.includes("cancelled") || errMsg.includes("SIGN_IN_CANCELLED")) {
        console.log("[GOOGLE_AUTH] Google Sign-In cancelled by user.");
        return null;
      }
      if (errMsg.includes("NETWORK") || errMsg.includes("network") || errMsg.includes("NETWORK_ERROR")) {
        throw new Error("No internet connection. Please check your connection and try again.");
      }
      if (errMsg.includes("DEVELOPER_ERROR") || errMsg.includes("Error 10")) {
        throw new Error("Google Sign-In configuration mismatch (Error 10: Check SHA-1/OAuth Client in Firebase).");
      }
      throw new Error(nativeErr?.message || "Google Sign-In failed. Please try again.");
    }

    // STRICTLY return null for native to prevent any web browser/Chrome redirection
    return null;
  }

  // 2. Web Browser Mode (for desktop / mobile browser preview)
  if (!auth) {
    throw new Error("Firebase Auth is not initialized. Please refresh the page.");
  }

  try {
    let result;
    try {
      result = await signInWithPopup(auth, googleProvider);
      console.log("[GOOGLE_AUTH] Account selected");
      console.log("[GOOGLE_AUTH] Google result received");
    } catch (popupErr) {
      const code = popupErr.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        console.log("[GOOGLE_AUTH] Google Sign-In popup closed by user.");
        return null;
      }
      if (code === "auth/popup-blocked") {
        console.warn("[GOOGLE_AUTH] Popup blocked, attempting redirect sign-in fallback...");
        try {
          await signInWithRedirect(auth, googleProvider);
          return null; // Browser is redirecting
        } catch (redirectErr) {
          throw new Error("Google Sign-In popup was blocked by your browser. Please allow popups for this site and try again.");
        }
      }
      if (code === "auth/unauthorized-domain") {
        throw new Error("This domain is not authorized for Google Sign-In in Firebase Console. Please add localhost to authorized domains.");
      }
      if (code === "auth/operation-not-allowed") {
        throw new Error("Google Sign-In provider is disabled in Firebase Console. Please enable it under Authentication > Sign-in method.");
      }
      if (code === "auth/network-request-failed") {
        throw new Error("No internet connection. Please check your connection and try again.");
      }
      throw popupErr;
    }

    if (result && result.user) {
      console.log("[GOOGLE_AUTH] Credential received");
      console.log("[GOOGLE_AUTH] Firebase sign-in started");
      const fbUser = result.user;
      console.log("[GOOGLE_AUTH] Firebase sign-in successful");
      console.log("[GOOGLE_AUTH] Firebase UID resolved");
      const cleanEmail = fbUser.email ? fbUser.email.toLowerCase().trim() : "";
      const primaryUid = fbUser.uid;
      const isDev = cleanEmail === "amitkumarsingh24688@gmail.com";

      const userObj = {
        uid: primaryUid,
        rawUid: primaryUid,
        canonicalId: primaryUid,
        email: cleanEmail,
        name: fbUser.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
        displayName: fbUser.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
        photoURL: fbUser.photoURL || "",
        isGuest: false,
        isDeveloper: isDev,
        isPaidPremium: isDev
      };

      const registered = await registerOrUpdateGmailAccount(userObj);
      console.log("[GOOGLE_AUTH] User profile loaded");
      return registered || userObj;
    }
  } catch (err) {
    console.error("[GOOGLE_AUTH] Google Sign-In Error:", err);
    throw err;
  }
  return null;
}

export async function checkPendingRedirectResult() {
  if (!auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      console.log("[AUTH] Redirect result received, Firebase user authenticated. UID:", result.user.uid);
      const fbUser = result.user;
      const cleanEmail = fbUser.email ? fbUser.email.toLowerCase().trim() : "";
      const primaryUid = fbUser.uid;
      console.log("[AUTH] UID resolved:", primaryUid);
      const isDev = cleanEmail === "amitkumarsingh24688@gmail.com";

      const userObj = {
        uid: primaryUid,
        rawUid: primaryUid,
        canonicalId: primaryUid,
        email: cleanEmail,
        name: fbUser.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
        displayName: fbUser.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User"),
        photoURL: fbUser.photoURL || "",
        isGuest: false,
        isDeveloper: isDev,
        isPaidPremium: isDev
      };

      const registered = await registerOrUpdateGmailAccount(userObj);
      console.log("[AUTH] User profile loaded:", primaryUid);
      console.log("[AUTH] Membership loaded:", registered?.membershipTier || (isDev ? "premium" : "free"));
      return registered || userObj;
    }
  } catch (err) {
    console.warn("[AUTH] Pending redirect result check notice:", err);
  }
  return null;
}

/**
 * Format raw Firebase auth error codes into friendly user messages
 */
export function formatAuthErrorMessage(err) {
  if (!err) return "An unexpected error occurred. Please try again.";
  const code = typeof err === "string" ? err : (err.code || err.message || "");
  
  if (code.includes("auth/invalid-email") || code.includes("invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password") || code.includes("wrong-password")) {
    return "Incorrect email or password. Please check your credentials.";
  }
  if (code.includes("auth/user-not-found") || code.includes("user-not-found")) {
    return "No account found with this email. If you signed up with Google, please tap 'Continue with Google'.";
  }
  if (code.includes("auth/email-already-in-use") || code.includes("email-already-in-use")) {
    return "An account with this email already exists. Please log in or use password reset.";
  }
  if (code.includes("auth/weak-password") || code.includes("weak-password")) {
    return "Password should be at least 6 characters long.";
  }
  if (code.includes("auth/user-disabled") || code.includes("user-disabled")) {
    return "This user account has been disabled. Please contact support.";
  }
  if (code.includes("auth/too-many-requests") || code.includes("too-many-requests")) {
    return "Too many unsuccessful attempts. Please wait a moment and try again.";
  }
  if (code.includes("auth/network-request-failed") || code.includes("network") || code.includes("NETWORK")) {
    return "No internet connection. Please check your network and try again.";
  }
  if (code.includes("auth/popup-closed-by-user") || code.includes("auth/cancelled-popup-request")) {
    return null; // User cancelled
  }
  if (code.includes("auth/popup-blocked")) {
    return "Google Sign-In popup was blocked by your browser. Please enable popups.";
  }
  if (code.includes("auth/unauthorized-domain")) {
    return "This domain is not authorized for Google Sign-In in Firebase Console.";
  }
  return err.message || "Authentication failed. Please try again.";
}

/**
 * Sign in with Email and Password using Firebase Auth
 */
export async function signInWithEmailSafe(email, password) {
  if (!auth) throw new Error("Authentication service is unavailable. Please refresh.");
  const cleanEmail = (email || "").toLowerCase().trim();
  if (!cleanEmail || !password) {
    throw new Error("Please enter both email and password.");
  }

  try {
    const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const fbUser = userCredential.user;
    const primaryUid = fbUser.uid;
    const isDev = cleanEmail === "amitkumarsingh24688@gmail.com";

    const userObj = {
      uid: primaryUid,
      rawUid: primaryUid,
      canonicalId: primaryUid,
      email: cleanEmail,
      name: fbUser.displayName || cleanEmail.split("@")[0] || "User",
      displayName: fbUser.displayName || cleanEmail.split("@")[0] || "User",
      photoURL: fbUser.photoURL || "",
      isGuest: false,
      isDeveloper: isDev,
      isPaidPremium: isDev
    };

    const registered = await registerOrUpdateGmailAccount(userObj);
    return registered || userObj;
  } catch (err) {
    console.warn("[AUTH] Email sign in notice:", err);
    const friendlyMsg = formatAuthErrorMessage(err);
    if (friendlyMsg) throw new Error(friendlyMsg);
    throw err;
  }
}

/**
 * Sign up / Register a new user with Email and Password using Firebase Auth
 */
export async function signUpWithEmailSafe(email, password, displayName = "") {
  if (!auth) throw new Error("Authentication service is unavailable. Please refresh.");
  const cleanEmail = (email || "").toLowerCase().trim();
  if (!cleanEmail || !password) {
    throw new Error("Please enter both email and password.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const fbUser = userCredential.user;
    const primaryUid = fbUser.uid;
    const isDev = cleanEmail === "amitkumarsingh24688@gmail.com";
    const finalName = (displayName || "").trim() || cleanEmail.split("@")[0] || "User";

    if (finalName && auth.currentUser) {
      try {
        await updateProfile(auth.currentUser, { displayName: finalName });
      } catch (_) {}
    }

    const userObj = {
      uid: primaryUid,
      rawUid: primaryUid,
      canonicalId: primaryUid,
      email: cleanEmail,
      name: finalName,
      displayName: finalName,
      photoURL: "",
      isGuest: false,
      isDeveloper: isDev,
      isPaidPremium: isDev
    };

    const registered = await registerOrUpdateGmailAccount(userObj);
    return registered || userObj;
  } catch (err) {
    console.warn("[AUTH] Email sign up notice:", err);
    const friendlyMsg = formatAuthErrorMessage(err);
    if (friendlyMsg) throw new Error(friendlyMsg);
    throw err;
  }
}

function createLocalGuestUser(guestUid) {
  return {
    uid: guestUid,
    rawUid: guestUid,
    canonicalId: guestUid,
    email: "",
    name: "Guest User",
    displayName: "Guest User",
    phone: "",
    phoneNumber: "",
    phoneVerified: false,
    birthday: null,
    zodiacSign: null,
    photoURL: null,
    profileImage: null,
    isGuest: true,
    isDeveloper: false,
    isPaidPremium: false,
    membershipTier: "free"
  };
}

/**
 * Sign in Anonymously (Guest Login) using Firebase Auth, with clean local fallback
 * when Firebase Anonymous Auth is disabled or the device is offline.
 */
export async function signInAnonymouslySafe() {
  const fallbackGuestUid = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  if (!auth) {
    return { ...createLocalGuestUser(fallbackGuestUid), isLocalGuestFallback: true };
  }
  try {
    const userCredential = await signInAnonymously(auth);
    const fbUser = userCredential.user;
    const guestUid = fbUser.uid;

    const guestUser = createLocalGuestUser(guestUid);

    if (db) {
      try {
        await setDoc(doc(db, "users", guestUid), {
          uid: guestUid,
          name: "Guest User",
          displayName: "Guest User",
          isGuest: true,
          membershipTier: "free",
          createdAt: new Date().toISOString(),
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (_) {}
    }

    return guestUser;
  } catch (err) {
    const code = String(err?.code || err?.message || "");
    console.warn("[AUTH] Anonymous sign in notice:", err);
    if (
      code.includes("auth/admin-restricted-operation") ||
      code.includes("auth/operation-not-allowed") ||
      code.includes("auth/network-request-failed") ||
      code.includes("auth/internal-error")
    ) {
      return { ...createLocalGuestUser(fallbackGuestUid), isLocalGuestFallback: true };
    }
    const friendlyMsg = formatAuthErrorMessage(err);
    if (friendlyMsg) throw new Error(friendlyMsg);
    throw err;
  }
}

/**
 * Send Password Reset Email using Firebase Auth
 */
export async function sendPasswordResetSafe(email) {
  if (!auth) throw new Error("Authentication service is unavailable. Please refresh.");
  const cleanEmail = (email || "").toLowerCase().trim();
  if (!cleanEmail) {
    throw new Error("Please enter your email address.");
  }

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return { success: true, email: cleanEmail };
  } catch (err) {
    console.warn("[AUTH] Password reset notice:", err);
    const friendlyMsg = formatAuthErrorMessage(err);
    if (friendlyMsg) throw new Error(friendlyMsg);
    throw err;
  }
}

// ── Fetch Cloud Data from Firestore (All Expenses, Loans, Budget, Settings)
export async function fetchCloudDataFromFirestore(uid, email) {
  if (!db || (!uid && !email)) return null;
  try {
    const cleanEmail = email ? email.toLowerCase().trim() : null;
    const canonicalId = toCanonicalUID(uid, cleanEmail);
    const primaryUid = uid && uid !== "anon" ? uid : canonicalId;

    const uidsToQuery = [];
    if (primaryUid && primaryUid !== "anon") uidsToQuery.push(primaryUid);
    if (canonicalId && canonicalId !== "anon" && !uidsToQuery.includes(canonicalId)) uidsToQuery.push(canonicalId);
    if (cleanEmail) {
      const slug = cleanEmail.replace(/[^a-zA-Z0-9]/g, "_");
      if (!uidsToQuery.includes(slug)) uidsToQuery.push(slug);
    }

    let primaryUserData = null;
    let fallbackUserData = {};
    const expensesMap = new Map();
    const incomesMap = new Map();
    const loansMap = new Map();
    const goalsMap = new Map();
    const investmentsMap = new Map();
    const subscriptionsMap = new Map();

    const fetchSingleUidData = async (targetUid) => {
      try {
        const isPrimary = (targetUid === primaryUid);
        const [
          userDocSnap,
          expSnapshot,
          loanSnapshot,
          goalsSnapshot,
          invSnapshot,
          subsSnapshot,
          incSnapshot
        ] = await Promise.all([
          getDoc(doc(db, "users", targetUid)).catch(() => null),
          getDocs(collection(db, "users", targetUid, "expenses")).catch(() => ({ forEach: () => {} })),
          getDocs(collection(db, "users", targetUid, "loans")).catch(() => ({ forEach: () => {} })),
          getDocs(collection(db, "users", targetUid, "savings_goals")).catch(() => ({ forEach: () => {} })),
          getDocs(collection(db, "users", targetUid, "investments")).catch(() => ({ forEach: () => {} })),
          getDocs(collection(db, "users", targetUid, "subscriptions")).catch(() => ({ forEach: () => {} })),
          getDocs(collection(db, "users", targetUid, "incomes")).catch(() => ({ forEach: () => {} }))
        ]);

        if (userDocSnap && userDocSnap.exists && userDocSnap.exists()) {
          const docData = userDocSnap.data() || {};
          if (isPrimary) {
            primaryUserData = docData;
          } else {
            fallbackUserData = { ...docData, ...fallbackUserData };
          }
        }

        expSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const expKey = String(docSnap.id);
          if (!expensesMap.has(expKey)) {
            expensesMap.set(expKey, { id: docSnap.id, ...data });
          }
        });

        loanSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const loanKey = String(docSnap.id);
          if (!loansMap.has(loanKey)) {
            loansMap.set(loanKey, { id: docSnap.id, ...data });
          }
        });

        goalsSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const key = String(docSnap.id);
          if (!goalsMap.has(key)) goalsMap.set(key, { id: docSnap.id, ...data });
        });

        invSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const key = String(docSnap.id);
          if (!investmentsMap.has(key)) investmentsMap.set(key, { id: docSnap.id, ...data });
        });

        subsSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const key = String(docSnap.id);
          if (!subscriptionsMap.has(key)) subscriptionsMap.set(key, { id: docSnap.id, ...data });
        });

        incSnapshot.forEach(docSnap => {
          const data = docSnap.data();
          const key = String(docSnap.id);
          if (!incomesMap.has(key)) incomesMap.set(key, { id: docSnap.id, ...data });
        });
      } catch (_) {}
    };

    // Parallel fetch across all applicable UIDs with a strict 3.5s timeout
    const fetchAllPromise = Promise.all(uidsToQuery.map(targetUid => fetchSingleUidData(targetUid)));
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 3500));
    await Promise.race([fetchAllPromise, timeoutPromise]);

    // Primary document ALWAYS wins over fallback alias data
    const finalUserData = primaryUserData ? { ...fallbackUserData, ...primaryUserData } : fallbackUserData;

    const cloudBudget = finalUserData.budget !== undefined && finalUserData.budget !== null
      ? Number(finalUserData.budget)
      : null;

    return {
      userProfile: finalUserData,
      budget: cloudBudget,
      expenses: Array.from(expensesMap.values()),
      incomes: Array.from(incomesMap.values()),
      loans: Array.from(loansMap.values()),
      goals: Array.from(goalsMap.values()),
      investments: Array.from(investmentsMap.values()),
      subscriptions: Array.from(subscriptionsMap.values())
    };
  } catch (err) {
    console.error("Error fetching cloud data from Firestore:", err);
    return null;
  }
}

// Backward-compatibility alias
export const fetch1MonthDataFromFirestore = fetchCloudDataFromFirestore;

// ── Developer Inspector: Fetch Complete User App Data & Biodata (High Speed) ─────────────
export async function getUserFullAppData(identifier) {
  if (!db || !identifier) return null;
  const cleanId = String(identifier).trim();
  const isEmail = cleanId.includes("@");
  const cleanEmail = isEmail ? cleanId.toLowerCase() : "";
  const emailSlug = cleanEmail ? cleanEmail.replace(/[^a-zA-Z0-9]/g, "_") : (cleanId.includes("@") ? cleanId.replace(/[^a-zA-Z0-9]/g, "_") : cleanId);
  const directUid = isEmail ? emailSlug : cleanId;

  try {
    const { evaluatePresenceStatus } = await import("./presence.js");

    // Parallel fetch all user documents, membership, presence and financial subcollections simultaneously
    const [
      userSnap1,
      userSnap2,
      regSnap,
      membershipSnap,
      presenceSnap1,
      presenceSnap2,
      aiUsageSnap,
      expensesSnap,
      loansSnap,
      incomesSnap
    ] = await Promise.all([
      getDoc(doc(db, "users", directUid)).catch(() => null),
      emailSlug && emailSlug !== directUid ? getDoc(doc(db, "users", emailSlug)).catch(() => null) : Promise.resolve(null),
      emailSlug ? getDoc(doc(db, "registered_gmail_accounts", emailSlug)).catch(() => null) : Promise.resolve(null),
      getDoc(doc(db, "memberships", directUid)).catch(() => null),
      getDoc(doc(db, "presence", directUid)).catch(() => null),
      emailSlug && emailSlug !== directUid ? getDoc(doc(db, "presence", emailSlug)).catch(() => null) : Promise.resolve(null),
      getDoc(doc(db, "ai_usage", directUid)).catch(() => null),
      getDocs(query(collection(db, "users", directUid, "expenses"), limit(30))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, "users", directUid, "loans"), limit(30))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, "users", directUid, "incomes"), limit(30))).catch(() => ({ docs: [] }))
    ]);

    const u1 = userSnap1 && userSnap1.exists() ? userSnap1.data() : {};
    const u2 = userSnap2 && userSnap2.exists() ? userSnap2.data() : {};
    const reg = regSnap && regSnap.exists() ? regSnap.data() : {};
    const mergedProfile = { ...reg, ...u2, ...u1 };

    const email = cleanEmail || (mergedProfile.email || "").toLowerCase().trim();
    const primaryUid = directUid || mergedProfile.rawUid || mergedProfile.uid || emailSlug;

    // Presence
    let presenceData = (presenceSnap1 && presenceSnap1.exists()) ? presenceSnap1.data() : ((presenceSnap2 && presenceSnap2.exists()) ? presenceSnap2.data() : null);
    const evaluatedPresence = evaluatePresenceStatus(presenceData, mergedProfile);

    // Membership
    const membershipData = membershipSnap && membershipSnap.exists() ? membershipSnap.data() : null;

    // AI Usage
    const aiUsageData = aiUsageSnap && aiUsageSnap.exists() ? aiUsageSnap.data() : {};

    // Financial summaries
    const expenses = [];
    (expensesSnap.docs || []).forEach(d => expenses.push({ id: d.id, ...d.data() }));
    expenses.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

    const totalSpent = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

    const loans = [];
    (loansSnap.docs || []).forEach(d => loans.push({ id: d.id, ...d.data() }));
    const totalBorrowed = loans.filter(l => l.type === "borrowed" || l.isBorrowed).reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const totalLent = loans.filter(l => l.type === "lent" || !l.isBorrowed).reduce((s, l) => s + (Number(l.amount) || 0), 0);

    const incomes = [];
    (incomesSnap.docs || []).forEach(d => incomes.push({ id: d.id, ...d.data() }));
    const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);

    return {
      uid: primaryUid,
      email: email || mergedProfile.email || "N/A",
      displayName: mergedProfile.displayName || mergedProfile.name || (email ? email.split("@")[0] : "User"),
      photoURL: mergedProfile.photoURL || "",
      phoneNumber: mergedProfile.phoneNumber || mergedProfile.phone || "",
      phoneVerified: !!mergedProfile.phoneVerified,
      birthday: mergedProfile.birthday || null,
      firstRegisteredAt: mergedProfile.firstRegisteredAt || mergedProfile.createdAt || null,
      lastLoginAt: mergedProfile.lastLoginAt || null,
      lastActiveAt: mergedProfile.lastActiveAt || null,
      isDeveloper: email === "amitkumarsingh24688@gmail.com",
      
      // Real-time Presence
      presence: {
        isOnline: evaluatedPresence.isOnline,
        statusText: evaluatedPresence.statusLabel,
        lastSeen: evaluatedPresence.lastSeenLabel,
        badgeColor: evaluatedPresence.badgeColor,
        raw: presenceData
      },

      // Authoritative Membership Data
      membership: membershipData ? {
        plan: membershipData.planName || (membershipData.tier === "smart" ? "AI & Smart" : "Full Premium"),
        tier: membershipData.tier || "premium",
        status: membershipData.status || "active",
        source: membershipData.source === "razorpay" ? "Paid Subscription (Razorpay)" : "Developer Grant",
        grantedBy: membershipData.grantedBy || "Developer",
        grantedAt: membershipData.grantedAt || membershipData.createdAt || null,
        expiresAt: membershipData.expiresAt || null,
        duration: `${membershipData.durationValue || 7} ${membershipData.durationUnit || "days"}`
      } : (email === "amitkumarsingh24688@gmail.com" ? {
        plan: "Full Premium",
        tier: "premium",
        status: "active",
        source: "Permanent Master Developer Access",
        grantedBy: "System",
        grantedAt: "2026-01-01T00:00:00.000Z",
        expiresAt: null,
        duration: "Lifetime"
      } : {
        plan: "Free",
        tier: "free",
        status: "active",
        source: "Standard Free Account",
        expiresAt: null
      }),

      // AI Usage Quota Data
      aiUsage: {
        billScansUsed: aiUsageData.billScansUsed || aiUsageData.billScanCount || 0,
        voiceAiUsed: aiUsageData.voiceAiUsed || aiUsageData.voiceCount || 0,
        monthKey: aiUsageData.monthKey || new Date().toISOString().slice(0, 7),
        updatedAt: aiUsageData.updatedAt || null
      },

      // Financial Stats & Totals
      financials: {
        budget: Number(mergedProfile.budget) || 0,
        totalSpent,
        totalIncome,
        totalBorrowed,
        totalLent,
        totalInvested: 0,
        expenseCount: expenses.length,
        loanCount: loans.length,
        investmentCount: 0,
        subscriptionCount: 0
      },

      // Raw datasets
      expenses: expenses.slice(0, 30),
      loans,
      investments: [],
      subscriptions: [],
      incomes
    };
  } catch (err) {
    console.error("Error fetching full user app data:", err);
    return null;
  }
}

