"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Smartphone, CheckCircle, ShieldCheck, MessageSquare, AlertCircle, Edit2, Save, X, Info, Camera, Image as ImageIcon, RefreshCw, Mail, Eye, Trash2, ZoomIn, Calendar, User, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { StorageService } from "../../../utils/storage";
import Button from "../../../components/Button";
import Input from "../../../components/Input";
import AppHeader from "../../../components/AppHeader";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../../../utils/haptics";
import { motion, AnimatePresence } from "framer-motion";
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { auth } from "../../../utils/firebase";
import { getSynchronousCachedPfp, cacheAndPreloadPfp, getOptimizedPhotoUrl } from "../../../utils/pfpCache";
import BirthdayWheelPicker from "../../../components/BirthdayWheelPicker";
import ZodiacCard from "../../../components/ZodiacCard";
import { getZodiacSign, formatDisplayDate, parseCanonicalDate } from "../../../utils/zodiac";

export default function ProfileDetails() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, updateUserProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Profile Edit States
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [birthday, setBirthday] = useState("");
  const [showZodiacPref, setShowZodiacPref] = useState(true);
  const [showBirthdayPickerModal, setShowBirthdayPickerModal] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Phone Verification States
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [otpStep, setOtpStep] = useState("input"); // "input", "otp", "verified"
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [phoneErrorMsg, setPhoneErrorMsg] = useState("");

  const confirmationResultRef = useRef(null);
  const recaptchaVerifierRef = useRef(null);

  const timerRef = useRef(null);

  // ── Dev access: only this email can re-verify multiple times ──
  const DEV_EMAIL = "amitkumarsingh24688@gmail.com";
  const isDev = user?.email === DEV_EMAIL;

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(60);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      // Cleanup reCAPTCHA on unmount
      if (recaptchaVerifierRef.current) {
        try { recaptchaVerifierRef.current.clear(); } catch (_) {}
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  const setupRecaptcha = async () => {
    const { RecaptchaVerifier } = await import("firebase/auth");
    // Clear existing verifier before creating a new one
    if (recaptchaVerifierRef.current) {
      try { recaptchaVerifierRef.current.clear(); } catch (_) {}
      recaptchaVerifierRef.current = null;
    }
    recaptchaVerifierRef.current = new RecaptchaVerifier(auth, "recaptcha-container-profile", {
      size: "invisible",
      callback: () => {},
      "expired-callback": () => {
        setPhoneErrorMsg("reCAPTCHA expired. Please try again.");
      },
    });
    return recaptchaVerifierRef.current;
  };

  const handlePhoneChange = (val) => {
    // Non-dev users: once verified, lock the number — no re-typing allowed
    if (user?.phoneVerified && !isDev) return;
    const cleanVal = val.replace(/\D/g, "");
    setPhoneNumber(cleanVal);
    if (user?.phoneVerified && cleanVal === String(user?.phoneNumber).replace(/\D/g, "")) {
      setOtpStep("verified");
    } else {
      setOtpStep("input");
    }
  };

  const handleSendCode = async (e) => {
    if (e) e.preventDefault();
    const cleanPhone = phoneNumber ? phoneNumber.replace(/\D/g, "").slice(-10) : "";
    if (!cleanPhone || cleanPhone.length < 10) {
      hapticError();
      setPhoneErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }

    setVerificationLoading(true);
    setPhoneErrorMsg("");
    hapticMedium();

    try {
      const { signInWithPhoneNumber } = await import("firebase/auth");
      const appVerifier = await setupRecaptcha();
      const fullPhone = `+91${cleanPhone}`;
      const confirmationResult = await signInWithPhoneNumber(auth, fullPhone, appVerifier);
      confirmationResultRef.current = confirmationResult;
      setOtpStep("otp");
      startTimer();
      hapticSuccess();
    } catch (err) {
      console.error("Firebase Phone Auth error:", err);
      hapticError();
      if (err.code === "auth/billing-not-enabled" || err.message?.includes("billing-not-enabled")) {
        if (isDev) {
          // Dev Mode Fallback: allow immediate testing using code 123456
          confirmationResultRef.current = {
            confirm: async (code) => {
              if (code.trim() === "123456") {
                return { user: { uid: "dev-verified-phone-uid" } };
              }
              const e = new Error("Incorrect OTP. For Dev Mode use 123456.");
              e.code = "auth/invalid-verification-code";
              throw e;
            }
          };
          setOtpStep("otp");
          startTimer();
          setPhoneErrorMsg("DEV MODE: Firebase SMS billing not enabled. Use OTP: 123456");
          hapticSuccess();
          return;
        } else {
          setPhoneErrorMsg("Firebase SMS Auth requires Firebase Blaze Plan setup in console. Please contact admin.");
        }
      } else if (err.code === "auth/invalid-phone-number") {
        setPhoneErrorMsg("Invalid phone number. Please enter a valid 10-digit Indian mobile number.");
      } else if (err.code === "auth/too-many-requests") {
        setPhoneErrorMsg("Too many attempts. Please wait a few minutes and try again.");
      } else if (err.code === "auth/captcha-check-failed") {
        setPhoneErrorMsg("reCAPTCHA verification failed. Please refresh and try again.");
      } else {
        setPhoneErrorMsg(err.message || "Failed to send OTP. Please try again.");
      }
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    if (e) e.preventDefault();
    if (!verificationCode || verificationCode.trim().length < 6) {
      hapticError();
      setPhoneErrorMsg("Please enter the 6-digit OTP sent to your mobile phone.");
      return;
    }
    if (!confirmationResultRef.current) {
      hapticError();
      setPhoneErrorMsg("Session expired. Please go back and request a new OTP.");
      return;
    }
    setVerificationLoading(true);
    setPhoneErrorMsg("");
    hapticMedium();

    try {
      const cleanPhone = phoneNumber ? phoneNumber.replace(/\D/g, "").slice(-10) : "";
      const updatedPhone = `+91${cleanPhone}`;
      const enteredCode = verificationCode.trim();

      // If verifying via real Firebase Phone Auth & user is logged in, link credential instead of sign-in
      if (auth?.currentUser && confirmationResultRef.current?.verificationId) {
        try {
          const { PhoneAuthProvider, linkWithCredential } = await import("firebase/auth");
          const cred = PhoneAuthProvider.credential(confirmationResultRef.current.verificationId, enteredCode);
          await linkWithCredential(auth.currentUser, cred);
        } catch (linkErr) {
          console.warn("Credential link note:", linkErr);
          if (confirmationResultRef.current?.confirm) {
            try { await confirmationResultRef.current.confirm(enteredCode); } catch (_) {}
          }
        }
      } else if (confirmationResultRef.current?.confirm) {
        await confirmationResultRef.current.confirm(enteredCode);
      }

      // Preserve primary logged in user name and email
      const currentName = name?.trim() || user?.name || user?.displayName || "User";
      const currentEmail = email?.trim() || user?.email || "";

      const phoneUpdates = {
        name: currentName,
        displayName: currentName,
        email: currentEmail,
        phone: updatedPhone,
        phoneNumber: updatedPhone,
        phoneVerified: true,
      };

      await StorageService.updateUser(phoneUpdates);
      if (updateUserProfile) {
        await updateUserProfile(phoneUpdates);
      }

      if (typeof window !== "undefined") {
        const uid = user?.canonicalId || user?.uid;
        if (uid && !uid.startsWith("guest_") && uid !== "anon") {
          localStorage.setItem(`expensy_phone_verified_${uid}`, "true");
          localStorage.setItem(`expensy_user_phone_${uid}`, updatedPhone);
        }

        // ── Persist phone into cached user so hydration shows it on next load ─
        try {
          const rawCached = localStorage.getItem("expensy_cached_user");
          if (rawCached) {
            const parsed = JSON.parse(rawCached);
            if (parsed && (parsed.uid === uid || parsed.canonicalId === uid)) {
              parsed.phone = updatedPhone;
              parsed.phoneNumber = updatedPhone;
              parsed.phoneVerified = true;
              localStorage.setItem("expensy_cached_user", JSON.stringify(parsed));
            }
          }
        } catch (_) {}
      }

      // Sync to Firestore immediately
      try {
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        const { db, toCanonicalUID } = await import("../../../utils/firebase");
        const canonicalId = toCanonicalUID(user?.uid, currentEmail);
        if (canonicalId && canonicalId !== "anon" && db) {
          await setDoc(doc(db, "users", canonicalId), {
            ...phoneUpdates,
            canonicalId,
            updatedAt: serverTimestamp()
          }, { merge: true });
          await setDoc(doc(db, "registered_gmail_accounts", canonicalId), {
            ...phoneUpdates,
            canonicalId,
            updatedAt: serverTimestamp()
          }, { merge: true });
        }
      } catch (fsErr) {
        console.warn("Firestore phone verification sync warning:", fsErr);
      }

      confirmationResultRef.current = null;
      hapticSuccess();
      setOtpStep("verified");
    } catch (err) {
      console.error("OTP confirm error:", err);
      hapticError();
      if (err.code === "auth/invalid-verification-code") {
        setPhoneErrorMsg("Incorrect OTP. Please check the SMS and try again.");
      } else if (err.code === "auth/code-expired") {
        setPhoneErrorMsg("OTP has expired. Please request a new one.");
      } else {
        setPhoneErrorMsg(err.message || "Verification failed. Please try again.");
      }
    } finally {
      setVerificationLoading(false);
    }
  };

  // Profile Photo States - Synchronously initialized for 0ms instant display
  const [displayImage, setDisplayImage] = useState(() => getSynchronousCachedPfp(user));
  const [avatarError, setAvatarError] = useState(false);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [showViewPfpModal, setShowViewPfpModal] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isImageHorizontal, setIsImageHorizontal] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const currentOffset = useRef({ x: 0, y: 0 });
  const isSavingRef = useRef(false);

  useEffect(() => {
    let isSubscribed = true;

    // 1. Synchronously resolve cached image if present
    const syncCached = getSynchronousCachedPfp(user);
    if (syncCached && isSubscribed) {
      setDisplayImage(syncCached);
      setAvatarError(false);
    }

    // 2. Asynchronously load/cache in the background
    const pfpSource = user?.profileImage || user?.photoURL;
    const uid = user?.canonicalId || user?.uid;
    const email = user?.email;

    if (pfpSource || uid) {
      cacheAndPreloadPfp(pfpSource || `user_pfp_${uid}`, uid, email).then((dataUrl) => {
        if (dataUrl && isSubscribed) {
          setDisplayImage(dataUrl);
          setAvatarError(false);
        }
      });
    }

    // Listen for PFP cache updates across the app
    const handlePfpCached = (e) => {
      const { uid: eventUid, dataUrl } = e.detail || {};
      const currentUid = user?.canonicalId || user?.uid;
      if ((!eventUid || eventUid === currentUid) && dataUrl && isSubscribed) {
        setDisplayImage(dataUrl);
        setAvatarError(false);
      }
    };

    window.addEventListener("expensy-pfp-cached", handlePfpCached);
    return () => {
      isSubscribed = false;
      window.removeEventListener("expensy-pfp-cached", handlePfpCached);
    };
  }, [user?.canonicalId, user?.uid, user?.photoURL, user?.profileImage]);

  const handlePfpClick = () => {
    hapticMedium();
    setShowPhotoOptions(true);
  };

  const handleRemovePhoto = async () => {
    hapticMedium();
    setDisplayImage(null);
    setAvatarError(false);
    setShowPhotoOptions(false);
    setShowViewPfpModal(false);
    try {
      const updatedProfile = {
        profileImage: null,
        photoURL: null
      };
      await StorageService.updateUser(updatedProfile);
      if (updateUserProfile) {
        await updateUserProfile(updatedProfile);
      }
      try {
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        const { db } = await import("../../../utils/firebase");
        const uid = auth?.currentUser?.uid || user?.uid;
        if (uid && db) {
          await setDoc(doc(db, "users", uid), {
            ...updatedProfile,
            updatedAt: serverTimestamp()
          }, { merge: true });
        }
      } catch (_) {}
      hapticSuccess();
    } catch (e) {
      console.warn("Failed to remove photo:", e);
    }
  };

  const handleWebFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setZoom(1.0);
      setDragOffset({ x: 0, y: 0 });
      currentOffset.current = { x: 0, y: 0 };
      setPendingPhoto(event.target.result);
      setShowPhotoOptions(false);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdatePhoto = async (source) => {
    try {
      if (Capacitor.getPlatform() === 'web') {
        fileInputRef.current?.click();
        return;
      }
      const image = await CapacitorCamera.getPhoto({
        quality: 100,
        width: 2048,
        height: 2048,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: source === "camera" ? CameraSource.Camera : CameraSource.Photos,
      });

      setZoom(1.0);
      setDragOffset({ x: 0, y: 0 });
      currentOffset.current = { x: 0, y: 0 };
      setPendingPhoto(`data:image/jpeg;base64,${image.base64String}`);
      setShowPhotoOptions(false);
    } catch (error) {
      console.log("Photo selection fallback to web picker:", error);
      fileInputRef.current?.click();
    }
  };

  const cropImage = (imageUrl, zoomVal = 1.0, offset = { x: 0, y: 0 }) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imageUrl;
      img.onload = () => {
        try {
          const targetSize = 1000;
          const canvas = document.createElement("canvas");
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext("2d");

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetSize, targetSize);

          const minDim = Math.min(img.naturalWidth, img.naturalHeight);
          const startX = (img.naturalWidth - minDim) / 2 + (offset.x || 0);
          const startY = (img.naturalHeight - minDim) / 2 + (offset.y || 0);

          ctx.drawImage(img, startX, startY, minDim / zoomVal, minDim / zoomVal, 0, 0, targetSize, targetSize);
          resolve(canvas.toDataURL("image/jpeg", 0.92));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = reject;
    });
  };

  useEffect(() => {
    const hydrateUserData = async () => {
      const activeUser = user;
      const fbUser = auth?.currentUser;
      const resolvedEmail = activeUser?.email || fbUser?.email || "";
      const uid = activeUser?.rawUid || activeUser?.canonicalId || activeUser?.uid || fbUser?.uid || null;

      const emailPrefix = resolvedEmail ? resolvedEmail.split("@")[0] : "";
      const savedName = activeUser?.name || activeUser?.displayName;
      const initialGoogleName = (fbUser?.displayName && fbUser.displayName !== emailPrefix) ? fbUser.displayName : null;
      const defaultName = savedName || initialGoogleName || emailPrefix || "User";

      setName(defaultName);
      setEmail(resolvedEmail);

      const resolvedPhone = activeUser?.phoneNumber || activeUser?.phone || fbUser?.phoneNumber || 
        (typeof window !== "undefined" && uid ? localStorage.getItem(`expensy_user_phone_${uid}`) || "" : "") || "";
      const rawDigits = resolvedPhone ? String(resolvedPhone).replace(/\D/g, "") : "";
      const cleanPhone = rawDigits.length === 12 && rawDigits.startsWith("91") ? rawDigits.slice(2) : (rawDigits.length >= 10 ? rawDigits.slice(-10) : rawDigits);
      setPhoneNumber(cleanPhone);
      setBirthday(activeUser?.birthday || "");
      setShowZodiacPref(activeUser?.showZodiac !== false && !!activeUser?.birthday);

      const isPhoneVerified = !!(activeUser?.phoneVerified || 
        (typeof window !== "undefined" && uid && localStorage.getItem(`expensy_phone_verified_${uid}`) === "true") ||
        (cleanPhone && cleanPhone.length === 10));
      if (isPhoneVerified) {
        setOtpStep("verified");
      } else {
        setOtpStep("input");
      }
    };

    hydrateUserData();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      hapticError();
      alert("Name is required");
      return;
    }
    
    setIsSavingProfile(true);
    hapticMedium();
    
    try {
      const cleanDigits = phoneNumber ? phoneNumber.replace(/\D/g, "") : "";
      const tenDigits = cleanDigits.length === 12 && cleanDigits.startsWith("91") ? cleanDigits.slice(2) : (cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits);
      const formattedPhone = tenDigits.length === 10 ? `+91${tenDigits}` : (cleanDigits ? `+${cleanDigits}` : null);
      const uid = user?.canonicalId || user?.uid;
      const isPhoneVerified = otpStep === "verified" || user?.phoneVerified || (typeof window !== "undefined" && uid && localStorage.getItem(`expensy_phone_verified_${uid}`) === "true") || false;

      const parsedBday = birthday ? parseCanonicalDate(birthday) : null;
      const calculatedZodiac = parsedBday ? getZodiacSign(parsedBday.month, parsedBday.day).sign : null;

      const profileUpdates = { 
        name: name.trim(), 
        displayName: name.trim(),
        email: email.trim(),
        phone: formattedPhone,
        phoneNumber: formattedPhone,
        phoneVerified: isPhoneVerified,
        birthday: birthday || null,
        showZodiac: !!showZodiacPref && !!birthday,
        zodiacSign: calculatedZodiac,
        profileImage: user?.profileImage || displayImage || null,
        photoURL: displayImage || user?.photoURL || null
      };

      await StorageService.updateUser(profileUpdates);
      if (updateUserProfile) {
        await updateUserProfile(profileUpdates);
      }

      if (typeof window !== "undefined" && uid && !uid.startsWith("guest_") && uid !== "anon") {
        if (formattedPhone) {
          localStorage.setItem(`expensy_user_phone_${uid}`, formattedPhone);
        }
        if (isPhoneVerified) {
          localStorage.setItem(`expensy_phone_verified_${uid}`, "true");
        }
      }

      // Cloud sync profile & receipts to Firestore for multi-device sync
      try {
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        const { db, toCanonicalUID } = await import("../../../utils/firebase");
        const canonicalId = toCanonicalUID(user?.uid, email.trim() || user?.email);
        if (canonicalId && canonicalId !== "anon" && db) {
          await setDoc(doc(db, "users", canonicalId), {
            ...profileUpdates,
            canonicalId,
            updatedAt: serverTimestamp()
          }, { merge: true });
          await setDoc(doc(db, "registered_gmail_accounts", canonicalId), {
            ...profileUpdates,
            canonicalId,
            updatedAt: serverTimestamp()
          }, { merge: true });
        }
      } catch (fsErr) {
        console.warn("Firestore profile sync warning:", fsErr);
      }

      hapticSuccess();
      alert("✅ Profile details updated & synced across all devices!");
    } catch (err) {
      console.error("Save profile error:", err);
      hapticError();
      alert("Failed to update profile details: " + err.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  if (!isMounted) {
    return (
      <div style={{
        padding: "24px",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-color)",
      }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div style={{
      padding: "24px",
      paddingTop: "calc(env(safe-area-inset-top) + 24px)",
      minHeight: "100vh",
      paddingBottom: "calc(env(safe-area-inset-bottom, 40px) + 80px)"
    }}>
      {/* Invisible reCAPTCHA container — required by Firebase Phone Auth */}
      <div id="recaptcha-container-profile" />
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleWebFileSelect}
      />
      {/* Global Rounded Top Header */}
      <AppHeader
        title="Profile Details"
        subtitle="Personal info & phone verification"
        backHref="/profile"
        maxWidth="640px"
      />

      <div style={{ width: "100%", maxWidth: "560px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "14px" }}>
        {/* Profile Details Card */}
        <section className="glass" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: "12px", borderRadius: "20px", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)", position: "relative" }}>
          
          {/* Profile Photo Spotlight (Horizontal Compact) */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px", paddingBottom: "12px", borderBottom: "1px solid var(--border-color)" }}>
            <div
              onClick={handlePfpClick}
              title="Tap to View or Change Profile Photo"
              style={{
                width: "64px",
                height: "64px",
                minWidth: "64px",
                minHeight: "64px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: "700",
                position: "relative",
                cursor: "pointer",
                aspectRatio: "1 / 1",
                overflow: "hidden",
                border: "2.5px solid var(--border-color, rgba(255,255,255,0.2))",
                boxShadow: "var(--profile-avatar-glow)",
                transition: "transform 0.15s ease",
                flexShrink: 0
              }}
              className="profile-avatar-glow"
            >
              {isMounted && (displayImage || user?.photoURL) && !avatarError ? (
                <img
                  src={displayImage || user?.photoURL}
                  alt="Profile"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    const fallback = getSynchronousCachedPfp(user);
                    if (fallback && fallback !== displayImage) {
                      setDisplayImage(fallback);
                    }
                  }}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: "50%",
                    pointerEvents: "none",
                    zIndex: 1
                  }}
                />
              ) : (
                <span suppressHydrationWarning style={{ userSelect: "none", pointerEvents: "none" }}>
                  {((name || user?.name || user?.email || "U")[0] ?? "U").toUpperCase()}
                </span>
              )}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: "20px",
                  background: "rgba(0,0,0,0.6)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 2,
                }}
              >
                <Camera size={11} color="white" />
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {name || "Your Name"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    const el = document.getElementById("profile-name-input");
                    if (el) {
                      el.focus();
                      el.scrollIntoView({ behavior: "smooth", block: "center" });
                    }
                  }}
                  style={{
                    background: "rgba(99, 102, 241, 0.12)",
                    border: "1px solid rgba(99, 102, 241, 0.25)",
                    borderRadius: "8px",
                    width: "28px",
                    height: "28px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "var(--primary-blue, #6366f1)",
                    transition: "all 0.2s ease",
                    flexShrink: 0
                  }}
                  title="Edit Name"
                  aria-label="Edit Name"
                >
                  <Edit2 size={13} />
                </button>
              </div>
              <p style={{ margin: "0 0 6px", fontSize: "12px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {email || "Guest User"}
              </p>

              {/* Action Pills: View Photo & Change Photo */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setShowViewPfpModal(true);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "3px 8px",
                    borderRadius: "12px",
                    background: "rgba(99, 102, 241, 0.12)",
                    border: "1px solid rgba(99, 102, 241, 0.3)",
                    color: "var(--primary-blue, #6366f1)",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer"
                  }}
                >
                  <Eye size={11} />
                  View
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setShowPhotoOptions(true);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "3px 8px",
                    borderRadius: "12px",
                    background: "var(--bg-secondary, rgba(255,255,255,0.06))",
                    border: "1px solid var(--border-color, rgba(255,255,255,0.12))",
                    color: "var(--text-muted, #94a3b8)",
                    fontSize: "11px",
                    fontWeight: "600",
                    cursor: "pointer"
                  }}
                >
                  <Camera size={11} />
                  Change
                </button>
              </div>
            </div>
          </div>

          {/* Name Field */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", letterSpacing: "0.3px" }}>FULL NAME</label>
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  const el = document.getElementById("profile-name-input");
                  if (el) {
                    el.focus();
                    el.select?.();
                  }
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--primary-blue, #6366f1)",
                  fontSize: "11px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "2px 6px",
                  borderRadius: "6px"
                }}
              >
                <Edit2 size={12} />
                <span>Edit</span>
              </button>
            </div>
            <Input
              id="profile-name-input"
              type="text"
              placeholder="Enter your name"
              icon={User}
              value={name}
              onChange={(e) => setName(e.target.value)}
              containerStyle={{ marginBottom: "6px" }}
            />
          </div>

          {/* Email Field (Non-editable) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", letterSpacing: "0.3px" }}>EMAIL ADDRESS</label>
            <Input
              type="email"
              placeholder={user?.isGuest || !email ? "Guest Account (No email linked)" : "Enter your email address"}
              icon={Mail}
              value={user?.isGuest || !email ? "Guest Account (No email)" : email}
              disabled={true}
              readOnly={true}
              style={{ opacity: 0.6, cursor: "not-allowed" }}
              containerStyle={{ marginBottom: "6px" }}
            />
          </div>

          {/* Phone Number Field (Merged inside Basic Information) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700", letterSpacing: "0.3px" }}>PHONE NUMBER</label>

            {/* Phone input row with inline Verify button */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <div style={{ flex: 1 }}>
                <Input
                  type="tel"
                  placeholder="Enter phone number"
                  icon={Smartphone}
                  value={phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  disabled={otpStep === "otp" || (user?.phoneVerified && !isDev)}
                  readOnly={user?.phoneVerified && !isDev}
                  containerStyle={{ marginBottom: 0 }}
                  style={user?.phoneVerified && !isDev ? { opacity: 0.75, cursor: "not-allowed" } : {}}
                />
              </div>

              {/* Inline Verify / Re-verify button */}
              {otpStep === "input" && phoneNumber && phoneNumber.length >= 10 && (
                <button
                  id="verify-phone-btn"
                  onClick={handleSendCode}
                  disabled={verificationLoading}
                  style={{
                    flexShrink: 0,
                    height: "44px",
                    padding: "0 16px",
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    color: "#fff",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: verificationLoading ? "not-allowed" : "pointer",
                    opacity: verificationLoading ? 0.7 : 1,
                    whiteSpace: "nowrap",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)",
                    transition: "all 0.2s"
                  }}
                >
                  {verificationLoading ? "Sending..." : "Verify"}
                </button>
              )}

              {/* Dev-only Re-verify button shown even after verified */}
              {otpStep === "verified" && isDev && (
                <button
                  id="reverify-phone-btn-dev"
                  onClick={() => { setOtpStep("input"); setVerificationCode(""); }}
                  style={{
                    flexShrink: 0,
                    padding: "8px 12px",
                    borderRadius: "10px",
                    background: "rgba(245, 158, 11, 0.12)",
                    color: "#f59e0b",
                    border: "1.5px solid rgba(245, 158, 11, 0.35)",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.2s"
                  }}
                  title="Dev-only: Re-verify for testing"
                >
                  🛠 Re-verify
                </button>
              )}
            </div>

            {phoneErrorMsg && (
              <div style={{ color: "#ef4444", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                <AlertCircle size={14} />
                {phoneErrorMsg}
              </div>
            )}

            {/* OTP Input Step */}
            {otpStep === "otp" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", background: "var(--bg-secondary)", padding: "16px", borderRadius: "16px", border: "1px solid var(--border-color)", marginTop: "8px" }}>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.4" }}>
                  Check your mobile SMS inbox for the 6-digit code sent to <strong>+91{phoneNumber.replace(/\D/g, "").slice(-10)}</strong>:
                </p>


                <Input
                  type="number"
                  placeholder="Enter 6-digit OTP"
                  icon="lock"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.slice(0, 6))}
                />
                <Button fullWidth onClick={handleVerifyCode} disabled={verificationLoading}>
                  {verificationLoading ? "Verifying..." : "Confirm & Verify OTP"}
                </Button>
                <div style={{ textAlign: "center", marginTop: "4px" }}>
                  {countdown > 0 ? (
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      Resend OTP in {countdown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendCode}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--primary-blue)",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      Resend Verification Code
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Verified Badge — shown for all users once verified */}
            {otpStep === "verified" && phoneNumber ? (
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                background: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.2)",
                padding: "10px 14px",
                borderRadius: "14px",
                marginTop: "6px"
              }}>
                <CheckCircle size={18} color="#10b981" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: "700", color: "#10b981" }}>Phone Number Verified</p>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--text-main)", fontWeight: "600" }}>
                    {phoneNumber.length === 10 ? `+91 ${phoneNumber.slice(0, 5)}-${phoneNumber.slice(5)}` : `+91${phoneNumber}`}
                  </p>
                </div>
                {isDev && (
                  <span style={{ fontSize: "10px", background: "rgba(245,158,11,0.15)", color: "#f59e0b", padding: "3px 8px", borderRadius: "6px", fontWeight: "700" }}>DEV</span>
                )}
              </div>
            ) : null}
          </div>

          {/* Birthday Field */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "10px", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", display: "flex", alignItems: "center", gap: "6px" }}>
                🎂 YOUR BIRTHDAY
              </label>
              {birthday && parseCanonicalDate(birthday) && (
                <span style={{ fontSize: "11.5px", color: "var(--primary-blue)", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>{getZodiacSign(parseCanonicalDate(birthday).month, parseCanonicalDate(birthday).day).symbol}</span>
                  <span>{getZodiacSign(parseCanonicalDate(birthday).month, parseCanonicalDate(birthday).day).sign}</span>
                </span>
              )}
            </div>

            <div
              onClick={() => {
                hapticLight();
                setShowBirthdayPickerModal(true);
              }}
              style={{
                background: "var(--bg-secondary, #f8fafc)",
                border: "1.5px solid var(--border-color, #e2e8f0)",
                borderRadius: "18px",
                padding: "14px 16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transition: "all 0.2s"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "12px",
                    background: "rgba(99, 102, 241, 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--primary-blue)"
                  }}
                >
                  <Calendar size={18} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: birthday ? "var(--text-main)" : "var(--text-muted)" }}>
                    {birthday ? formatDisplayDate(birthday, "dayFirst") : "Set your date of birth"}
                  </p>
                  {birthday && (
                    <p style={{ margin: "2px 0 0 0", fontSize: "11.5px", color: "var(--text-muted)" }}>
                      {formatDisplayDate(birthday, "slash")}
                    </p>
                  )}
                </div>
              </div>
              <div
                style={{
                  background: "rgba(99, 102, 241, 0.1)",
                  color: "var(--primary-blue)",
                  padding: "6px 12px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                <Edit2 size={12} />
                <span>Edit</span>
              </div>
            </div>

            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
              Sets a celebratory birthday cake tile in your calendar and spending heatmap!
            </p>
          </div>

          {/* Primary Save Changes Option directly down of Birthday */}
          <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid var(--border-color)", position: "relative", zIndex: 10 }}>
            <button
              id="save-profile-btn"
              type="button"
              onClick={handleSaveProfile}
              disabled={isSavingProfile}
              style={{
                width: "100%",
                background: "linear-gradient(135deg, var(--primary-blue, #6366f1), var(--primary-blue-hover, #4f46e5))",
                color: "#ffffff",
                fontWeight: "700",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                height: "50px",
                borderRadius: "16px",
                border: "none",
                boxShadow: "0 6px 20px rgba(99, 102, 241, 0.35)",
                cursor: isSavingProfile ? "not-allowed" : "pointer",
                transition: "all 0.2s ease",
                position: "relative",
                zIndex: 10
              }}
            >
              {isSavingProfile ? (
                <>
                  <RefreshCw size={18} className="spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Photo Options Bottom Sheet Modal */}
      {showPhotoOptions && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "flex-end",
            zIndex: 1000,
          }}
          onClick={() => setShowPhotoOptions(false)}
        >
          <div
            style={{
              background: "var(--card-bg, #1e293b)",
              padding: "24px",
              borderTopLeftRadius: "28px",
              borderTopRightRadius: "28px",
              width: "100%",
              boxShadow: "0 -10px 40px rgba(0,0,0,0.4)",
              border: "1px solid var(--border-color, rgba(255,255,255,0.1))"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: "17px", fontWeight: "800", marginBottom: "20px", textAlign: "center", color: "var(--text-main, #fff)" }}>
              Profile Photo Options
            </h3>

            {/* View Profile Photo Option */}
            <button
              onClick={() => {
                setShowPhotoOptions(false);
                setShowViewPfpModal(true);
                hapticLight();
              }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "14px 18px",
                background: "linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.15))",
                border: "1px solid rgba(99, 102, 241, 0.35)",
                borderRadius: "16px",
                cursor: "pointer",
                color: "var(--text-main, #fff)",
                marginBottom: "14px",
                textAlign: "left"
              }}
            >
              <div style={{
                width: "38px",
                height: "38px",
                borderRadius: "12px",
                background: "rgba(99, 102, 241, 0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--primary-blue, #6366f1)"
              }}>
                <Eye size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "var(--text-main, #fff)" }}>View Profile Picture</p>
                <p style={{ margin: 0, fontSize: "11.5px", color: "var(--text-muted, #94a3b8)" }}>Open high resolution full preview</p>
              </div>
            </button>

            {/* Camera & Gallery Grid */}
            <div style={{ display: "flex", gap: "14px", marginBottom: "14px" }}>
              <button
                onClick={() => handleUpdatePhoto("camera")}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "8px",
                  padding: "16px",
                  background: "var(--bg-secondary, rgba(255,255,255,0.06))",
                  border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                  borderRadius: "16px",
                  cursor: "pointer",
                }}
              >
                <Camera size={24} color="var(--primary-blue, #6366f1)" />
                <span style={{ fontSize: "13.5px", fontWeight: "600", color: "var(--text-main, #fff)" }}>Camera</span>
              </button>
              <button
                onClick={() => handleUpdatePhoto("gallery")}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "8px",
                  padding: "16px",
                  background: "var(--bg-secondary, rgba(255,255,255,0.06))",
                  border: "1px solid var(--border-color, rgba(255,255,255,0.1))",
                  borderRadius: "16px",
                  cursor: "pointer",
                }}
              >
                <ImageIcon size={24} color="var(--primary-blue, #6366f1)" />
                <span style={{ fontSize: "13.5px", fontWeight: "600", color: "var(--text-main, #fff)" }}>Gallery</span>
              </button>
            </div>

            {/* Remove Photo (if image is set) */}
            {displayImage && (
              <button
                onClick={handleRemovePhoto}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "12px",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: "14px",
                  color: "#ef4444",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  marginBottom: "12px"
                }}
              >
                <Trash2 size={16} />
                Remove Profile Photo
              </button>
            )}

            <button
              onClick={() => setShowPhotoOptions(false)}
              style={{
                width: "100%",
                padding: "12px",
                background: "none",
                border: "none",
                color: "var(--text-muted, #94a3b8)",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen View Profile Picture Modal (Lightbox) */}
      <AnimatePresence>
        {showViewPfpModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0, 0, 0, 0.92)",
              backdropFilter: "blur(20px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1200,
              padding: "24px"
            }}
            onClick={() => setShowViewPfpModal(false)}
          >
            {/* Top Bar */}
            <div style={{
              position: "absolute",
              top: "calc(env(safe-area-inset-top, 24px) + 20px)",
              left: "20px",
              right: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              color: "#ffffff",
              zIndex: 1205
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#fff" }}>
                  {name || user?.name || user?.email || "Profile Photo"}
                </h3>
                <p style={{ margin: 0, fontSize: "12px", color: "rgba(255,255,255,0.7)" }}>
                  {email || user?.email || "Expensy Profile Photo"}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setShowViewPfpModal(false); hapticLight(); }}
                style={{
                  background: "rgba(255,255,255,0.15)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  borderRadius: "50%",
                  width: "38px",
                  height: "38px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  cursor: "pointer"
                }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* High-Res Image Container */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "280px",
                height: "280px",
                maxWidth: "80vw",
                maxHeight: "80vw",
                borderRadius: "50%",
                overflow: "hidden",
                border: "4px solid rgba(255, 255, 255, 0.4)",
                boxShadow: "0 25px 60px rgba(0,0,0,0.8)",
                background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative"
              }}
            >
              {displayImage && !avatarError ? (
                <img
                  src={getOptimizedPhotoUrl(user?.photoURL, 1200) || displayImage}
                  alt="Profile Full View"
                  referrerPolicy="no-referrer"
                  crossOrigin="anonymous"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover"
                  }}
                />
              ) : (
                <span style={{ fontSize: "100px", fontWeight: "800", color: "#ffffff", userSelect: "none" }}>
                  {((name || user?.name || user?.email || "U")[0] ?? "U").toUpperCase()}
                </span>
              )}
            </motion.div>

            {/* Bottom Actions */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                marginTop: "36px",
                display: "flex",
                gap: "14px",
                alignItems: "center"
              }}
            >
              <button
                onClick={() => {
                  setShowViewPfpModal(false);
                  setShowPhotoOptions(true);
                  hapticLight();
                }}
                style={{
                  background: "rgba(255,255,255,0.18)",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: "24px",
                  padding: "10px 22px",
                  color: "#fff",
                  fontSize: "13.5px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer"
                }}
              >
                <Camera size={16} />
                Change Photo
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Photo Modal */}
      {pendingPhoto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "24px"
          }}
          onClick={() => !isSavingPhoto && setPendingPhoto(null)}
        >
          <div
            style={{
              background: "var(--card-bg)",
              padding: "24px",
              borderRadius: "32px",
              width: "100%",
              maxWidth: "360px",
              textAlign: "center",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "8px" }}>Looks good?</h3>
            <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "16px" }}>
              Drag to position & zoom to crop your pfp
            </p>

            <div 
              onMouseDown={(e) => {
                setIsDragging(true);
                dragStart.current = { x: e.clientX - currentOffset.current.x, y: e.clientY - currentOffset.current.y };
              }}
              onMouseMove={(e) => {
                if (!isDragging) return;
                const newX = e.clientX - dragStart.current.x;
                const newY = e.clientY - dragStart.current.y;
                currentOffset.current = { x: newX, y: newY };
                setDragOffset({ x: newX, y: newY });
              }}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
              onTouchStart={(e) => {
                if (e.touches.length > 0) {
                  setIsDragging(true);
                  const touch = e.touches[0];
                  dragStart.current = { x: touch.clientX - currentOffset.current.x, y: touch.clientY - currentOffset.current.y };
                }
              }}
              onTouchMove={(e) => {
                if (!isDragging || e.touches.length === 0) return;
                const touch = e.touches[0];
                const newX = touch.clientX - dragStart.current.x;
                const newY = touch.clientY - dragStart.current.y;
                currentOffset.current = { x: newX, y: newY };
                setDragOffset({ x: newX, y: newY });
              }}
              onTouchEnd={() => setIsDragging(false)}
              style={{
                width: "200px",
                height: "200px",
                margin: "0 auto 16px",
                borderRadius: "50%",
                overflow: "hidden",
                position: "relative",
                border: "4px solid var(--primary-blue)",
                boxShadow: "0 8px 16px rgba(0,0,0,0.1)",
                cursor: "move",
                userSelect: "none"
              }}
            >
              <img
                src={pendingPhoto}
                alt="Selected"
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.target;
                  setIsImageHorizontal(naturalWidth > naturalHeight);
                }}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: isImageHorizontal ? "auto" : "100%",
                  height: isImageHorizontal ? "100%" : "auto",
                  transform: `translate(-50%, -50%) translate(${dragOffset.x}px, ${dragOffset.y}px) scale(${zoom})`,
                  cursor: "move",
                  userSelect: "none",
                  pointerEvents: "none",
                }}
              />
            </div>

            {/* Zoom Slider */}
            <div style={{ marginBottom: "20px", padding: "0 8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px", fontWeight: "600" }}>
                <span>Zoom</span>
                <span>{Math.round(zoom * 100)}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                style={{
                  width: "100%",
                  accentColor: "var(--primary-blue)",
                  cursor: "pointer"
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <Button
                fullWidth
                onClick={handleConfirmPhoto}
                disabled={isSavingPhoto}
                style={{
                  background: "var(--primary-blue)",
                  color: "white",
                  height: "54px",
                  fontSize: "16px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px"
                }}
              >
                {isSavingPhoto ? (
                  <>
                    <RefreshCw size={20} className="spin" />
                    Saving...
                  </>
                ) : (
                  "Yes, Save Photo"
                )}
              </Button>
              <button
                onClick={() => setPendingPhoto(null)}
                disabled={isSavingPhoto}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: "8px",
                  opacity: isSavingPhoto ? 0.5 : 1
                }}
              >
                No, Change it
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── Wheel Birthday Picker Modal ── */}
      <AnimatePresence>
        {showBirthdayPickerModal && (
          <>
            <div
              onClick={() => setShowBirthdayPickerModal(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.55)",
                backdropFilter: "blur(6px)",
                WebkitBackdropFilter: "blur(6px)",
                zIndex: 99998
              }}
            />
            <motion.div
              initial={{ opacity: 0, y: 100, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 100, scale: 0.96 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                right: 0,
                maxWidth: "460px",
                margin: "0 auto",
                background: "var(--card-bg-solid, #ffffff)",
                borderTopLeftRadius: "32px",
                borderTopRightRadius: "32px",
                padding: "24px 20px 32px 20px",
                zIndex: 99999,
                boxShadow: "0 -10px 40px rgba(0,0,0,0.2)",
                maxHeight: "90vh",
                overflowY: "auto"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "20px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                  Date of birth?
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBirthdayPickerModal(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: "4px" }}
                >
                  <X size={24} />
                </button>
              </div>

              <BirthdayWheelPicker
                value={birthday || "2000-01-01"}
                onChange={({ canonicalDate }) => setBirthday(canonicalDate)}
              />

              {birthday && parseCanonicalDate(birthday) ? (() => {
                const p = parseCanonicalDate(birthday);
                const z = getZodiacSign(p.month, p.day);
                return (
                  <ZodiacCard
                    sign={z.sign}
                    dates={z.dates}
                    showZodiac={showZodiacPref}
                    onToggle={(val) => setShowZodiacPref(val)}
                  />
                );
              })() : null}

              <div style={{ marginTop: "20px" }}>
                <Button
                  fullWidth
                  onClick={() => {
                    hapticSuccess();
                    setShowBirthdayPickerModal(false);
                  }}
                  style={{
                    background: "var(--primary-blue)",
                    color: "white",
                    fontWeight: "700",
                    height: "48px"
                  }}
                >
                  Done
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* recaptcha-container removed — using Email OTP instead */}
    </div>
  );
}  const handleCropSave = async () => {
    if (!pendingPhoto) return;
    setIsSavingPhoto(true);
    hapticMedium();

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = pendingPhoto;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const targetSize = 1000;
      const canvas = document.createElement("canvas");
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetSize, targetSize);

      const minDim = Math.min(img.naturalWidth, img.naturalHeight);
      const startX = (img.naturalWidth - minDim) / 2;
      const startY = (img.naturalHeight - minDim) / 2;

      ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, targetSize, targetSize);
      const base64Data = canvas.toDataURL("image/jpeg", 0.92);

      const uid = user?.canonicalId || user?.uid;
      cacheAndPreloadPfp(uid, base64Data);
      setDisplayImage(base64Data);
      setAvatarError(false);
      setPendingPhoto(null);

      await StorageService.updateUser({ customPhotoURL: base64Data, photoURL: base64Data });
      if (updateUserProfile) {
        await updateUserProfile({ customPhotoURL: base64Data, photoURL: base64Data });
      }

      hapticSuccess();
    } catch (err) {
      console.error("Failed to crop and save image:", err);
      hapticError();
    } finally {
      setIsSavingPhoto(false);
    }
  };

  
