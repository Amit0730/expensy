"use client";
import { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from "react";
import { setCurrentUID, getCanonicalUID, recordDeviceAccount, StorageService, safeLocalStorageSet } from "../utils/storage";
import { getSynchronousCachedPfp, cacheAndPreloadPfp, clearPfpMemoryCache } from "../utils/pfpCache";
import { syncAppIcon } from "../utils/dynamicIcon";
import { getUserMembershipTier, isDeveloperAccount, DEVELOPER_EMAILS } from "../utils/entitlements";
import { logoutFromFirebase } from "../utils/firebase";
import { startPresenceHeartbeat, stopPresenceHeartbeat } from "../utils/presence";

export const FREE_PREMIUM_EMAILS = DEVELOPER_EMAILS;

export function sanitizeUserForStorage(u) {
  if (!u) return u;
  const copy = { ...u };
  if (copy.photoURL && typeof copy.photoURL === "string" && copy.photoURL.startsWith("data:") && copy.photoURL.length > 500) {
    copy.photoURL = "";
  }
  return copy;
}

export function isUserDeveloper(user) {
  return isDeveloperAccount(user);
}

export function isUserPremium(user) {
  if (!user || user.isGuest) return false;
  const tier = getUserMembershipTier(user);
  return tier === "premium" || tier === "smart" || isDeveloperAccount(user);
}

export const AuthContext = createContext({
  user: null,
  loading: true,
  isPremium: false,
  isDeveloper: false,
  logoSrc: "/logo.png",
  loginAsGuest: async () => {},
  loginWithGoogle: async () => {},
  loginWithEmail: async () => {},
  signUpWithEmail: async () => {},
  sendPasswordReset: async () => {},
  logout: async () => {},
  updateUserProfile: async () => {}
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        // 1. Guest session check (Guest must NEVER fall back to cached authenticated user)
        const guest = localStorage.getItem("expensy_guest_session");
        if (guest) {
          const parsed = JSON.parse(guest);
          if (parsed && parsed.isGuest) {
            return {
              uid: parsed.uid || "guest_session",
              canonicalId: parsed.uid || "guest_session",
              name: parsed.name || "Guest User",
              displayName: parsed.displayName || "Guest User",
              email: "",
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
        }

        // 2. Authenticated user
        const isSessionActive = localStorage.getItem("expensy_session_authenticated") === "true";
        if (isSessionActive) {
          const cached = localStorage.getItem("expensy_cached_user");
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && (parsed.uid || parsed.email)) {
              const cleanEmail = (parsed.email || "").toLowerCase().trim();
              const canonicalId = parsed.rawUid || parsed.uid || getCanonicalUID(parsed.uid, cleanEmail);
              const defaultName = parsed.name || parsed.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User");
              const rawPhoto = parsed.photoURL || "";
              const cachedPhoto = getSynchronousCachedPfp({ rawUid: canonicalId, canonicalId, uid: canonicalId, email: cleanEmail, photoURL: rawPhoto }) || rawPhoto;

              return { 
                ...parsed, 
                uid: canonicalId, 
                canonicalId, 
                name: parsed.name || defaultName, 
                displayName: parsed.displayName || defaultName,
                photoURL: cachedPhoto
              };
            }
          }
        }
      } catch (_) {}
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const activeSessionUidRef = useRef(null);

  useEffect(() => {
    activeSessionUidRef.current = user?.rawUid || user?.canonicalId || user?.uid || null;
  }, [user]);

  // ── Local Session & Firebase Auth Listener ─────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;

    let unsubscribe = () => {};

    const initializeAuthSession = async () => {
      try {
        const { checkPendingRedirectResult, auth, db } = await import("../utils/firebase.js");
        const { onAuthStateChanged } = await import("firebase/auth");
        const { doc, onSnapshot } = await import("firebase/firestore");

        let userDocUnsub = () => {};
        let membershipDocUnsub = () => {};

        // 1. Attach real-time Firebase Auth listener FIRST (Primary Auth Authority)
        if (auth) {
          unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
            userDocUnsub();
            membershipDocUnsub();

            if (fbUser) {
              const isAnon = !!fbUser.isAnonymous;
              const cleanEmail = isAnon ? "" : (fbUser.email || "").toLowerCase().trim();
              const primaryUid = fbUser.uid;
              console.log("[AUTH] Auth state updated for UID:", primaryUid, "isAnonymous:", isAnon);
              
              let storedUser = null;
              try {
                const raw = isAnon 
                  ? localStorage.getItem("expensy_guest_session")
                  : localStorage.getItem(`expensy_user_${primaryUid}`);
                if (raw) storedUser = JSON.parse(raw);
              } catch (_) {}

              let firestoreData = {};
              let membershipData = {};

              // Guard against race conditions if user switched before snapshot resolved
              const currentAuthUid = auth.currentUser?.uid;
              if (currentAuthUid && currentAuthUid !== primaryUid) {
                return;
              }

              const applyUserUpdate = (incomingFirestore = {}, incomingMembership = {}) => {
                const mergedFirestore = { ...firestoreData, ...(incomingFirestore || {}) };
                const mergedMembership = { ...membershipData, ...(incomingMembership || {}) };

                const savedName = mergedFirestore.name || storedUser?.name || mergedFirestore.displayName || storedUser?.displayName;
                const finalName = isAnon 
                  ? (savedName || "Guest User")
                  : (savedName || (fbUser.displayName && fbUser.displayName !== cleanEmail.split("@")[0] ? fbUser.displayName : null) || (cleanEmail ? cleanEmail.split("@")[0] : "User"));
                const customPhoto = isAnon ? null : (mergedFirestore.customPhotoURL || storedUser?.customPhotoURL || null);
                const googlePhoto = isAnon ? null : (fbUser.photoURL || mergedFirestore.googlePhotoURL || storedUser?.googlePhotoURL || null);
                const rawPhoto = isAnon ? "" : (customPhoto || googlePhoto || mergedFirestore.photoURL || storedUser?.photoURL || "");
                const cachedPhoto = (!isAnon && rawPhoto) 
                  ? (getSynchronousCachedPfp({ rawUid: primaryUid, canonicalId: primaryUid, uid: primaryUid, email: cleanEmail, customPhotoURL: customPhoto, googlePhotoURL: googlePhoto, photoURL: rawPhoto }) || rawPhoto)
                  : "";
                const finalPhone = isAnon ? "" : (mergedFirestore.phoneNumber || mergedFirestore.phone || storedUser?.phoneNumber || storedUser?.phone || fbUser.phoneNumber || "");
                const isPhoneVerified = !isAnon && !!(
                  mergedFirestore.phoneVerified ||
                  storedUser?.phoneVerified ||
                  (typeof window !== "undefined" && localStorage.getItem(`expensy_phone_verified_${primaryUid}`) === "true") ||
                  (finalPhone && String(finalPhone).replace(/\D/g, "").length >= 10)
                );

                const isDev = !isAnon && isUserDeveloper({ email: cleanEmail, isDeveloper: mergedFirestore.isDeveloper || storedUser?.isDeveloper });
                
                // Authoritative Membership Determination
                let isPaid = false;
                let tier = "free";
                let expiresAt = null;

                if (!isAnon) {
                  if (isDev) {
                    isPaid = true;
                    tier = "premium";
                  } else if (mergedMembership.status === "active" && mergedMembership.tier && mergedMembership.tier !== "free") {
                    const expMs = mergedMembership.expiresAt ? new Date(mergedMembership.expiresAt).getTime() : null;
                    if (!expMs || expMs > Date.now()) {
                      isPaid = true;
                      tier = mergedMembership.tier;
                      expiresAt = mergedMembership.expiresAt;
                    }
                  } else if (mergedFirestore.isPaidPremium === true) {
                    const expMs = mergedFirestore.premiumExpiresAt ? new Date(mergedFirestore.premiumExpiresAt).getTime() : null;
                    if (!expMs || expMs > Date.now()) {
                      isPaid = true;
                      tier = mergedFirestore.membershipTier || "premium";
                      expiresAt = mergedFirestore.premiumExpiresAt;
                    }
                  }
                }

                const fullUser = {
                  ...storedUser,
                  ...mergedFirestore,
                  uid: primaryUid,
                  rawUid: primaryUid,
                  canonicalId: primaryUid,
                  email: cleanEmail,
                  name: finalName,
                  displayName: finalName,
                  customPhotoURL: customPhoto,
                  googlePhotoURL: googlePhoto,
                  photoURL: cachedPhoto,
                  phoneNumber: finalPhone,
                  phone: finalPhone,
                  phoneVerified: isPhoneVerified,
                  birthday: mergedFirestore.birthday || storedUser?.birthday || null,
                  isGuest: isAnon,
                  isDeveloper: isDev,
                  isPaidPremium: isPaid,
                  membershipTier: tier,
                  premiumExpiresAt: expiresAt
                };

                setCurrentUID(primaryUid, cleanEmail);
                const sanitized = sanitizeUserForStorage(fullUser);
                safeLocalStorageSet("expensy_session_authenticated", "true");
                
                if (isAnon) {
                  safeLocalStorageSet("expensy_guest_session", JSON.stringify(sanitized));
                  localStorage.removeItem("expensy_cached_user");
                } else {
                  safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
                  safeLocalStorageSet(`expensy_user_${primaryUid}`, JSON.stringify(sanitized));
                  localStorage.removeItem("expensy_guest_session");
                  recordDeviceAccount(sanitized);
                }
                
                if (tier && tier !== "free") {
                  safeLocalStorageSet(`expensy_user_tier_${primaryUid}`, tier);
                  if (expiresAt) safeLocalStorageSet(`expensy_tier_expires_at_${primaryUid}`, expiresAt);
                } else {
                  localStorage.removeItem(`expensy_user_tier_${primaryUid}`);
                  localStorage.removeItem(`expensy_tier_expires_at_${primaryUid}`);
                }
                
                if (isPhoneVerified) {
                  safeLocalStorageSet(`expensy_phone_verified_${primaryUid}`, "true");
                  if (finalPhone) safeLocalStorageSet(`expensy_user_phone_${primaryUid}`, finalPhone);
                }

                setUser((prevUser) => {
                  if (
                    prevUser &&
                    prevUser.uid === fullUser.uid &&
                    prevUser.canonicalId === fullUser.canonicalId &&
                    prevUser.email === fullUser.email &&
                    prevUser.name === fullUser.name &&
                    prevUser.displayName === fullUser.displayName &&
                    prevUser.photoURL === fullUser.photoURL &&
                    prevUser.phoneNumber === fullUser.phoneNumber &&
                    prevUser.phoneVerified === fullUser.phoneVerified &&
                    prevUser.birthday === fullUser.birthday &&
                    prevUser.isGuest === fullUser.isGuest &&
                    prevUser.isDeveloper === fullUser.isDeveloper &&
                    prevUser.isPaidPremium === fullUser.isPaidPremium &&
                    prevUser.membershipTier === fullUser.membershipTier &&
                    prevUser.premiumExpiresAt === fullUser.premiumExpiresAt
                  ) {
                    return prevUser; // Stable object reference prevents global re-render cascades
                  }
                  return fullUser;
                });
                setLoading(false);
                
                if (!isAnon && rawPhoto) {
                  cacheAndPreloadPfp(rawPhoto, primaryUid, cleanEmail);
                }

                // Start active real-time presence heartbeat immediately
                if (!isAnon) {
                  startPresenceHeartbeat(fullUser);
                }
              };

              applyUserUpdate(firestoreData, membershipData);

              // Attach Live Real-time Firestore Listeners for User & Membership documents strictly by UID
              if (db && !isAnon) {
                try {
                  userDocUnsub = onSnapshot(doc(db, "users", primaryUid), (snapshot) => {
                    if (snapshot.exists()) {
                      firestoreData = snapshot.data() || {};
                      applyUserUpdate(firestoreData, membershipData);
                    }
                  }, (err) => console.warn("Live user doc error:", err));

                  membershipDocUnsub = onSnapshot(doc(db, "memberships", primaryUid), (snapshot) => {
                    if (snapshot.exists()) {
                      membershipData = snapshot.data() || {};
                      applyUserUpdate(firestoreData, membershipData);
                    } else {
                      membershipData = {};
                      applyUserUpdate(firestoreData, {});
                    }
                  }, (err) => console.warn("Live membership doc error:", err));
                } catch (_) {}
              }

              StorageService.syncFromFirebase(primaryUid, cleanEmail).catch(() => {});
              
              // Touch active session in Firestore in background
              try {
                const { touchUserActiveSession } = await import("../utils/firebase");
                touchUserActiveSession(fullUser).catch(() => {});
              } catch (_) {}
              return;
            } else {
              // Firebase Auth says no user is signed in
              const guestRaw = localStorage.getItem("expensy_guest_session");
              if (!guestRaw) {
                const isSessionActive = localStorage.getItem("expensy_session_authenticated") === "true";
                if (!isSessionActive) {
                  setUser(null);
                }
              }
              setLoading(false);
            }
          });
        }

        // 2. Check if returning from Google OAuth Redirect
        const redirectUser = await checkPendingRedirectResult();
        if (redirectUser && (redirectUser.uid || redirectUser.email)) {
          const cleanEmail = (redirectUser.email || "").toLowerCase().trim();
          const canonicalId = redirectUser.rawUid || redirectUser.uid || getCanonicalUID(redirectUser.uid, cleanEmail);

          let storedUser = null;
          try {
            const raw = localStorage.getItem(`expensy_user_${canonicalId}`);
            if (raw) storedUser = JSON.parse(raw);
          } catch (_) {}

          const savedName = storedUser?.name || storedUser?.displayName;
          const finalName = savedName || (redirectUser.displayName && redirectUser.displayName !== cleanEmail.split("@")[0] ? redirectUser.displayName : null) || redirectUser.name || (cleanEmail ? cleanEmail.split("@")[0] : "User");
          const finalPhone = storedUser?.phoneNumber || storedUser?.phone || redirectUser.phoneNumber || "";
          const isPhoneVerified = !!(storedUser?.phoneVerified || (typeof window !== "undefined" && localStorage.getItem(`expensy_phone_verified_${canonicalId}`) === "true") || (finalPhone && String(finalPhone).replace(/\D/g, "").length >= 10));

          const rawPhoto = redirectUser.photoURL || storedUser?.photoURL || "";
          const cachedPhoto = getSynchronousCachedPfp({ canonicalId, uid: canonicalId, email: cleanEmail, photoURL: rawPhoto }) || rawPhoto;

          const isDev = isUserDeveloper({ email: cleanEmail, isDeveloper: redirectUser.isDeveloper || storedUser?.isDeveloper });
          let isPaid = isDev || (redirectUser.isPaidPremium === true);
          let tier = isDev ? "premium" : (redirectUser.membershipTier || "free");
          const expiresAt = redirectUser.premiumExpiresAt || null;
          if (!isDev && isPaid && expiresAt && new Date(expiresAt) <= new Date()) {
            isPaid = false;
            tier = "free";
          }
          if (!isDev && !isPaid) {
            tier = "free";
          }

          const formattedUser = {
            ...redirectUser,
            ...storedUser,
            uid: canonicalId,
            rawUid: canonicalId,
            canonicalId,
            email: cleanEmail,
            name: finalName,
            displayName: finalName,
            photoURL: cachedPhoto,
            phoneNumber: finalPhone,
            phone: finalPhone,
            phoneVerified: isPhoneVerified,
            isDeveloper: isDev,
            isPaidPremium: isPaid,
            membershipTier: tier,
            premiumExpiresAt: expiresAt
          };
          setCurrentUID(canonicalId, cleanEmail);
          const sanitized = sanitizeUserForStorage(formattedUser);
          safeLocalStorageSet("expensy_session_authenticated", "true");
          safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
          safeLocalStorageSet(`expensy_user_${canonicalId}`, JSON.stringify(sanitized));
          if (isPhoneVerified) {
            safeLocalStorageSet(`expensy_phone_verified_${canonicalId}`, "true");
            if (finalPhone) safeLocalStorageSet(`expensy_user_phone_${canonicalId}`, finalPhone);
          }
          localStorage.removeItem("expensy_guest_session");
          recordDeviceAccount(sanitized);
          setUser(formattedUser);
          setLoading(false);
          StorageService.syncFromFirebase(canonicalId, cleanEmail).catch(() => {});
          cacheAndPreloadPfp(rawPhoto, canonicalId, cleanEmail);
          return;
        }

        // 3. Check local cached session fallback
        const guestRaw = localStorage.getItem("expensy_guest_session");
        if (guestRaw) {
          try {
            const parsed = JSON.parse(guestRaw);
            if (parsed && parsed.uid) {
              const cleanGuest = {
                uid: parsed.uid,
                canonicalId: parsed.uid,
                name: parsed.name || "Guest User",
                displayName: parsed.displayName || "Guest User",
                email: "",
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
              setCurrentUID(parsed.uid);
              setUser(cleanGuest);
              setLoading(false);
              return;
            }
          } catch (_) {}
        }

        const cached = localStorage.getItem("expensy_cached_user");
        const isSessionActive = localStorage.getItem("expensy_session_authenticated") === "true";
        if (cached && isSessionActive) {
          const parsed = JSON.parse(cached);
          if (parsed && (parsed.uid || parsed.email)) {
            const cleanEmail = (parsed.email || "").toLowerCase().trim();
            const canonicalId = parsed.rawUid || parsed.uid || getCanonicalUID(parsed.uid, cleanEmail);
            const defaultName = parsed.name || parsed.displayName || (cleanEmail ? cleanEmail.split("@")[0] : "User");
            const finalPhone = parsed.phoneNumber || parsed.phone || (typeof window !== "undefined" ? localStorage.getItem(`expensy_user_phone_${canonicalId}`) : "") || "";
            const isPhoneVerified = !!(parsed.phoneVerified || (typeof window !== "undefined" && localStorage.getItem(`expensy_phone_verified_${canonicalId}`) === "true") || (finalPhone && String(finalPhone).replace(/\D/g, "").length >= 10));
            const rawPhoto = parsed.photoURL || "";
            const cachedPhoto = getSynchronousCachedPfp({ canonicalId, uid: canonicalId, email: cleanEmail, photoURL: rawPhoto }) || rawPhoto;

            const fullParsed = { 
              ...parsed, 
              uid: canonicalId, 
              canonicalId, 
              name: parsed.name || defaultName, 
              displayName: parsed.displayName || defaultName,
              photoURL: cachedPhoto,
              phoneNumber: finalPhone,
              phone: finalPhone,
              phoneVerified: isPhoneVerified
            };
            setCurrentUID(canonicalId, cleanEmail);
            recordDeviceAccount(fullParsed);
            setUser(fullParsed);
            setLoading(false);
            if (!fullParsed.isGuest) {
              StorageService.syncFromFirebase(canonicalId, fullParsed.email).catch(() => {});
              cacheAndPreloadPfp(rawPhoto, canonicalId, cleanEmail);
            }
            return;
          }
        }
      } catch (e) {
        console.warn("Auth initialization error:", e);
      }

      setLoading(false);
    };

    initializeAuthSession();
    return () => unsubscribe();
  }, []);

  // Synchronize dynamic launcher app icon safely whenever user/membership state updates
  useEffect(() => {
    if (!loading) {
      syncAppIcon(user);
    }
  }, [user, loading]);

  // ── Google Login ──────────────────────────────────────────────────────────
  const loginWithGoogle = useCallback(async () => {
    const { signInWithGoogleSafe } = await import("../utils/firebase");
    const userObj = await signInWithGoogleSafe();

    if (userObj && (userObj.uid || userObj.email)) {
      const cleanEmail = (userObj.email || "").toLowerCase().trim();
      const primaryUid = userObj.rawUid || userObj.uid || (cleanEmail ? cleanEmail.replace(/[^a-zA-Z0-9]/g, "_") : "anon");

      let storedUser = null;
      try {
        const raw = localStorage.getItem(`expensy_user_${primaryUid}`);
        if (raw) storedUser = JSON.parse(raw);
      } catch (_) {}

      const savedName = storedUser?.name || storedUser?.displayName;
      const finalName = savedName || (userObj.displayName && userObj.displayName !== cleanEmail.split("@")[0] ? userObj.displayName : null) || userObj.name || (cleanEmail ? cleanEmail.split("@")[0] : "User");
      const finalPhone = storedUser?.phoneNumber || storedUser?.phone || userObj.phoneNumber || "";
      const isPhoneVerified = !!(storedUser?.phoneVerified || (typeof window !== "undefined" && localStorage.getItem(`expensy_phone_verified_${primaryUid}`) === "true") || (finalPhone && String(finalPhone).replace(/\D/g, "").length >= 10));
      const customPhoto = storedUser?.customPhotoURL || null;
      const googlePhoto = userObj.photoURL || storedUser?.googlePhotoURL || null;
      const rawPhoto = customPhoto || googlePhoto || userObj.photoURL || storedUser?.photoURL || "";
      const cachedPhoto = getSynchronousCachedPfp({ rawUid: primaryUid, canonicalId: primaryUid, uid: primaryUid, email: cleanEmail, customPhotoURL: customPhoto, googlePhotoURL: googlePhoto, photoURL: rawPhoto }) || rawPhoto;

      const isDev = isUserDeveloper({ email: cleanEmail, isDeveloper: userObj.isDeveloper || storedUser?.isDeveloper });
      let isPaid = isDev || (userObj.isPaidPremium === true);
      let tier = isDev ? "premium" : (userObj.membershipTier || "free");
      const expiresAt = userObj.premiumExpiresAt || null;
      if (!isDev && isPaid && expiresAt && new Date(expiresAt) <= new Date()) {
        isPaid = false;
        tier = "free";
      }
      if (!isDev && !isPaid) {
        tier = "free";
      }

      const fullUser = {
        ...userObj,
        ...storedUser,
        uid: primaryUid,
        rawUid: primaryUid,
        canonicalId: primaryUid,
        email: cleanEmail,
        name: finalName,
        displayName: finalName,
        customPhotoURL: customPhoto,
        googlePhotoURL: googlePhoto,
        photoURL: cachedPhoto,
        phoneNumber: finalPhone,
        phone: finalPhone,
        phoneVerified: isPhoneVerified,
        isDeveloper: isDev,
        isPaidPremium: isPaid,
        membershipTier: tier,
        premiumExpiresAt: expiresAt
      };
      setCurrentUID(primaryUid, cleanEmail);
      if (typeof window !== "undefined") {
        const sanitized = sanitizeUserForStorage(fullUser);
        safeLocalStorageSet("expensy_session_authenticated", "true");
        safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
        safeLocalStorageSet(`expensy_user_${primaryUid}`, JSON.stringify(sanitized));
        if (tier && tier !== "free") {
          safeLocalStorageSet(`expensy_user_tier_${primaryUid}`, tier);
          if (expiresAt) safeLocalStorageSet(`expensy_tier_expires_at_${primaryUid}`, expiresAt);
        }
        if (isPhoneVerified) {
          safeLocalStorageSet(`expensy_phone_verified_${primaryUid}`, "true");
          if (finalPhone) safeLocalStorageSet(`expensy_user_phone_${primaryUid}`, finalPhone);
        }
        localStorage.removeItem("expensy_guest_session");
      }
      recordDeviceAccount(sanitizeUserForStorage(fullUser));
      setUser(fullUser);
      setLoading(false);
      // Run cloud sync in background non-blockingly
      StorageService.syncFromFirebase(primaryUid, cleanEmail).catch(() => {});
      cacheAndPreloadPfp(rawPhoto, primaryUid, cleanEmail);
      syncAppIcon(fullUser);
      return fullUser;
    }
    return null;
  }, []);

  // ── Guest Login (Firebase Anonymous Auth) ──────────────────────────────────
  const loginAsGuest = useCallback(async () => {
    const { signInAnonymouslySafe } = await import("../utils/firebase");
    const guestUser = await signInAnonymouslySafe();
    const guestUID = guestUser.uid;

    // 1. Purge in-memory caches from previous user
    clearPfpMemoryCache();
    StorageService.clearSessionState();
    setCurrentUID(guestUID);

    // 2. Set guest session locally
    if (typeof window !== "undefined") {
      safeLocalStorageSet("expensy_session_authenticated", "true");
      safeLocalStorageSet("expensy_guest_session", JSON.stringify(guestUser));
      localStorage.removeItem("expensy_cached_user");
      localStorage.removeItem("expensy_user_phone");
      localStorage.removeItem("expensy_phone_verified");
      localStorage.removeItem("expensy_user_birthday");
      localStorage.removeItem("expensy_pfp_cache");
      window.dispatchEvent(new Event("user-switched"));
      window.dispatchEvent(new Event("storage-updated"));
      window.dispatchEvent(new Event("data-updated"));
    }

    setUser(guestUser);
    syncAppIcon(guestUser);
    return guestUser;
  }, []);

  // ── Email / Password Login ────────────────────────────────────────────────
  const loginWithEmail = useCallback(async (email, password) => {
    const { signInWithEmailSafe } = await import("../utils/firebase");
    const userObj = await signInWithEmailSafe(email, password);
    if (userObj && (userObj.uid || userObj.email)) {
      const cleanEmail = (userObj.email || "").toLowerCase().trim();
      const primaryUid = userObj.rawUid || userObj.uid;

      let storedUser = null;
      try {
        const raw = localStorage.getItem(`expensy_user_${primaryUid}`);
        if (raw) storedUser = JSON.parse(raw);
      } catch (_) {}

      const savedName = storedUser?.name || storedUser?.displayName;
      const finalName = savedName || userObj.displayName || userObj.name || (cleanEmail ? cleanEmail.split("@")[0] : "User");
      const isDev = isUserDeveloper({ email: cleanEmail, isDeveloper: userObj.isDeveloper || storedUser?.isDeveloper });
      let isPaid = isDev || (userObj.isPaidPremium === true);
      let tier = isDev ? "premium" : (userObj.membershipTier || "free");
      const expiresAt = userObj.premiumExpiresAt || null;

      const fullUser = {
        ...userObj,
        ...storedUser,
        uid: primaryUid,
        rawUid: primaryUid,
        canonicalId: primaryUid,
        email: cleanEmail,
        name: finalName,
        displayName: finalName,
        isGuest: false,
        isDeveloper: isDev,
        isPaidPremium: isPaid,
        membershipTier: tier,
        premiumExpiresAt: expiresAt
      };

      setCurrentUID(primaryUid, cleanEmail);
      if (typeof window !== "undefined") {
        const sanitized = sanitizeUserForStorage(fullUser);
        safeLocalStorageSet("expensy_session_authenticated", "true");
        safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
        safeLocalStorageSet(`expensy_user_${primaryUid}`, JSON.stringify(sanitized));
        localStorage.removeItem("expensy_guest_session");
      }
      recordDeviceAccount(sanitizeUserForStorage(fullUser));
      setUser(fullUser);
      setLoading(false);
      StorageService.syncFromFirebase(primaryUid, cleanEmail).catch(() => {});
      syncAppIcon(fullUser);
      return fullUser;
    }
    return null;
  }, []);

  // ── Email / Password Sign Up ──────────────────────────────────────────────
  const signUpWithEmail = useCallback(async (email, password, displayName = "") => {
    const { signUpWithEmailSafe } = await import("../utils/firebase");
    const userObj = await signUpWithEmailSafe(email, password, displayName);
    if (userObj && (userObj.uid || userObj.email)) {
      const cleanEmail = (userObj.email || "").toLowerCase().trim();
      const primaryUid = userObj.rawUid || userObj.uid;
      const finalName = (displayName || "").trim() || userObj.displayName || cleanEmail.split("@")[0] || "User";
      const isDev = isUserDeveloper({ email: cleanEmail });

      const fullUser = {
        ...userObj,
        uid: primaryUid,
        rawUid: primaryUid,
        canonicalId: primaryUid,
        email: cleanEmail,
        name: finalName,
        displayName: finalName,
        photoURL: "",
        isGuest: false,
        isDeveloper: isDev,
        isPaidPremium: isDev,
        membershipTier: isDev ? "premium" : "free"
      };

      setCurrentUID(primaryUid, cleanEmail);
      if (typeof window !== "undefined") {
        const sanitized = sanitizeUserForStorage(fullUser);
        safeLocalStorageSet("expensy_session_authenticated", "true");
        safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
        safeLocalStorageSet(`expensy_user_${primaryUid}`, JSON.stringify(sanitized));
        localStorage.removeItem("expensy_guest_session");
      }
      recordDeviceAccount(sanitizeUserForStorage(fullUser));
      setUser(fullUser);
      setLoading(false);
      StorageService.syncFromFirebase(primaryUid, cleanEmail).catch(() => {});
      syncAppIcon(fullUser);
      return fullUser;
    }
    return null;
  }, []);

  // ── Send Password Reset ───────────────────────────────────────────────────
  const sendPasswordReset = useCallback(async (email) => {
    const { sendPasswordResetSafe } = await import("../utils/firebase");
    return await sendPasswordResetSafe(email);
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    const prevUid = activeSessionUidRef.current;
    activeSessionUidRef.current = null;

    // 1. Sign out from Firebase Auth and stop presence heartbeat
    try {
      await stopPresenceHeartbeat(prevUid);
    } catch (_) {}

    try {
      await logoutFromFirebase();
    } catch (err) {
      console.warn("[AUTH] Firebase signOut warning:", err);
    }

    // 2. Sign out from Native Google Auth Plugin if available
    try {
      if (typeof window !== "undefined" && window.Capacitor?.Plugins?.NativeGoogleAuthPlugin) {
        await window.Capacitor.Plugins.NativeGoogleAuthPlugin.signOut();
      }
    } catch (_) {}

    // 3. Purge all in-memory caches and session pointers
    clearPfpMemoryCache();
    setCurrentUID(null);
    StorageService.clearSessionState();

    // 4. Remove active session keys & clean previous UID scoped keys
    if (typeof window !== "undefined") {
      if (prevUid) {
        localStorage.removeItem(`expensy_user_premium_${prevUid}`);
        localStorage.removeItem(`expensy_user_tier_${prevUid}`);
        localStorage.removeItem(`expensy_tier_expires_at_${prevUid}`);
        localStorage.removeItem(`expensy_subscription_cancelled_${prevUid}`);
        localStorage.removeItem(`expensy_dev_simulate_free_${prevUid}`);
        localStorage.removeItem(`expensy_ai_usage_${prevUid}`);
      }
      localStorage.removeItem("expensy_session_authenticated");
      localStorage.removeItem("expensy_cached_user");
      localStorage.removeItem("expensy_guest_session");
      localStorage.removeItem("expensy_onboarding_complete");
      localStorage.removeItem("expensy_phone_verified");
      localStorage.removeItem("expensy_user_phone");
      localStorage.removeItem("expensy_user_premium");
      localStorage.removeItem("expensy_user_tier");
      localStorage.removeItem("expensy_tier_expires_at");
      localStorage.removeItem("expensy_subscription_cancelled");
      localStorage.removeItem("expensy_dev_simulate_free");
      localStorage.removeItem("expensy_pfp_cache");
      localStorage.removeItem("expensy_active_app_icon");
      localStorage.removeItem("expensy_active_group_id");
      sessionStorage.clear();
    }

    setUser(null);
    setLoading(false);
    syncAppIcon(null);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("user-switched"));
      window.dispatchEvent(new Event("data-updated"));
      window.dispatchEvent(new Event("storage-updated"));
    }
  }, []);

  // ── Update Profile ────────────────────────────────────────────────────────
  const updateUserProfile = useCallback(async (updates) => {
    let targetCanonicalId = null;
    let targetEmail = null;
    let updatedUserSnapshot = null;

    setUser(prev => {
      const cleanEmail = (updates.email || prev?.email || "").toLowerCase().trim();
      const canonicalId = updates.rawUid || updates.uid || (cleanEmail ? getCanonicalUID(null, cleanEmail) : prev?.uid);
      targetCanonicalId = canonicalId;
      targetEmail = cleanEmail;

      const isDev = isUserDeveloper({ ...prev, ...updates, email: cleanEmail });
      const next = { 
        ...prev, 
        ...updates, 
        uid: canonicalId || prev?.uid, 
        canonicalId,
        isDeveloper: isDev,
        isPaidPremium: isDev || updates.isPaidPremium !== undefined ? updates.isPaidPremium : prev?.isPaidPremium
      };
      updatedUserSnapshot = next;
      
      try {
        if (typeof window !== "undefined") {
          const sanitized = sanitizeUserForStorage(next);
          if (prev?.isGuest || next?.isGuest) {
            safeLocalStorageSet("expensy_guest_session", JSON.stringify(sanitized));
          } else {
            safeLocalStorageSet("expensy_cached_user", JSON.stringify(sanitized));
            if (canonicalId) {
              safeLocalStorageSet(`expensy_user_${canonicalId}`, JSON.stringify(sanitized));
            }
          }
          const finalPhone = next.phoneNumber || next.phone;
          if (finalPhone && canonicalId) {
            safeLocalStorageSet(`expensy_user_phone_${canonicalId}`, finalPhone);
          }
          if (next.phoneVerified && canonicalId) {
            safeLocalStorageSet(`expensy_phone_verified_${canonicalId}`, "true");
          }
          if (canonicalId) {
            setCurrentUID(canonicalId, cleanEmail);
            recordDeviceAccount(sanitized);
          }
        }
      } catch (_) {}
      return next;
    });

    try {
      if (targetCanonicalId && !targetCanonicalId.startsWith("guest_")) {
        await StorageService.updateUser(updates);
      }
      if (updates.photoURL || updates.profileImage) {
        cacheAndPreloadPfp(updates.photoURL || updates.profileImage, targetCanonicalId, targetEmail);
      }
      if (updates.isPaidPremium !== undefined || updates.membershipTier !== undefined || updates.premiumExpiresAt !== undefined) {
        syncAppIcon(updatedUserSnapshot);
      }
    } catch (e) {
      console.warn("StorageService.updateUser sync notice:", e);
    }
  }, []);

  const isDeveloper = isUserDeveloper(user);
  const isPremium = isUserPremium(user);
  const logoSrc = isPremium ? "/logo-premium.png" : "/logo.png";

  const contextValue = useMemo(() => ({
    user,
    loading,
    isPremium,
    isDeveloper,
    logoSrc,
    loginAsGuest,
    loginWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    logout,
    updateUserProfile,
  }), [
    user,
    loading,
    isPremium,
    isDeveloper,
    logoSrc,
    loginAsGuest,
    loginWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    logout,
    updateUserProfile,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthContext;


