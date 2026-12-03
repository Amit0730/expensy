"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { StorageService } from "../utils/storage";
import { getSynchronousCachedPfp, cacheAndPreloadPfp } from "../utils/pfpCache";

/**
 * Priority-based user name resolver:
 * 1. User-provided display name (e.g. "Amit Kumar" -> "Amit")
 * 2. Profile/account name
 * 3. Derived readable name from email (e.g. "amitkumar@gmail.com" -> "Amit")
 * 4. Fallback (empty -> "Good morning 👋")
 */
export function getGreetingName(user) {
  if (!user) return "";

  // Priority 1 & 2: Display name / profile name
  let raw = (user.displayName || user.name || "").trim();

  // Priority 3: Derived from email
  if (!raw && user.email) {
    const emailPrefix = user.email.split("@")[0] || "";
    raw = emailPrefix.replace(/[0-9._-]+/g, " ").trim();
  }

  if (!raw) return "";

  // Clean and extract first word
  const firstWord = raw.split(/\s+/)[0];
  if (firstWord && firstWord.length >= 2) {
    const lower = firstWord.toLowerCase();
    if (lower === "user" || lower === "guest" || lower === "anonymous") return "";
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
  }

  return "";
}

/**
 * Local device time-based greeting calculation (100% deterministic, 0 AI cost):
 * 5:00 AM – 11:59 AM  → Good morning
 * 12:00 PM – 4:59 PM  → Good afternoon
 * 5:00 PM – 11:59 PM  → Good evening
 * 12:00 AM – 4:59 AM  → Good night
 */
export function getTimeBasedGreeting(userName) {
  const hour = new Date().getHours();
  let greeting = "Good morning";
  let emoji = "☀️";

  if (hour >= 5 && hour < 12) {
    // Morning: 5:00 AM – 11:59 AM
    greeting = "Good morning";
    emoji = "☀️";
  } else if (hour >= 12 && hour < 17) {
    // Afternoon: 12:00 PM – 4:59 PM
    greeting = "Good afternoon";
    emoji = "🌤️";
  } else if (hour >= 17 && hour < 24) {
    // Evening: 5:00 PM – 11:59 PM
    greeting = "Good evening";
    emoji = "🌆";
  } else {
    // Late night: 12:00 AM – 4:59 AM
    greeting = "Good night";
    emoji = "🌙";
  }

  if (userName) {
    return `${greeting} ${emoji}, ${userName}!`;
  }
  return `${greeting} ${emoji}!`;
}

export default function OpeningGreeting({ user, onComplete }) {
  const [isVisible, setIsVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(() => getSynchronousCachedPfp(user));

  const userName = getGreetingName(user);
  const greetingText = getTimeBasedGreeting(userName);

  // Load user profile picture if available
  useEffect(() => {
    let isSubscribed = true;

    const syncCached = getSynchronousCachedPfp(user);
    if (syncCached && isSubscribed) {
      setProfilePhoto(syncCached);
    }

    const pfpSource = user?.profileImage || user?.photoURL;
    const uid = user?.canonicalId || user?.uid;
    const email = user?.email;

    if (pfpSource || uid) {
      cacheAndPreloadPfp(pfpSource || `user_pfp_${uid}`, uid, email).then((dataUrl) => {
        if (dataUrl && isSubscribed) {
          setProfilePhoto(dataUrl);
        }
      });
    }

    const handlePfpCached = (e) => {
      const { uid: eventUid, dataUrl } = e.detail || {};
      const currentUid = user?.canonicalId || user?.uid;
      if ((!eventUid || eventUid === currentUid) && dataUrl && isSubscribed) {
        setProfilePhoto(dataUrl);
      }
    };

    window.addEventListener("expensy-pfp-cached", handlePfpCached);
    return () => {
      isSubscribed = false;
      window.removeEventListener("expensy-pfp-cached", handlePfpCached);
    };
  }, [user]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setMounted(true);

    // Clean, quick greeting duration (800ms) - guaranteed single execution
    const timer = setTimeout(() => {
      setIsVisible(false);
      onCompleteRef.current?.();
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    onComplete?.();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onClick={handleDismiss}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "var(--bg-color, #090e24)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
            cursor: "pointer",
            userSelect: "none"
          }}
        >
          {/* Subtle ambient background glow */}
          <div
            style={{
              position: "absolute",
              width: "280px",
              height: "280px",
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, rgba(99, 102, 241, 0) 70%)",
              filter: "blur(40px)",
              pointerEvents: "none"
            }}
          />

          {/* Expensy App Icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "20px",
              background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 12px 30px rgba(99, 102, 241, 0.35)",
              marginBottom: "20px",
              overflow: "hidden",
              position: "relative"
            }}
          >
            <Image
              src="/logo.png"
              alt="Expensy Logo"
              width={48}
              height={48}
              priority
              style={{ objectFit: "contain" }}
            />
          </motion.div>

          {/* Personalized Greeting with User Avatar (If Set) */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            marginBottom: "6px",
            flexWrap: "wrap"
          }}>
            {profilePhoto && (
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, duration: 0.35, ease: "easeOut" }}
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "2px solid #6366f1",
                  boxShadow: "0 4px 14px rgba(99, 102, 241, 0.4)",
                  background: "#1e1b4b",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <img
                  src={profilePhoto}
                  alt={userName || "Profile"}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={() => setProfilePhoto(null)}
                />
              </motion.div>
            )}

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.45, ease: "easeOut" }}
              style={{
                fontSize: "24px",
                fontWeight: "800",
                color: "var(--text-main, #ffffff)",
                letterSpacing: "-0.4px",
                margin: 0,
                fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif"
              }}
            >
              {greetingText}
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.4 }}
            style={{
              fontSize: "13px",
              color: "var(--text-muted, #94a3b8)",
              margin: 0,
              fontWeight: "500"
            }}
          >
            Preparing your financial insights...
          </motion.p>

          {/* Minimal Subtle Circular Loading Ring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.45, duration: 0.4 }}
            style={{
              marginTop: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              style={{
                animation: "spin 0.9s linear infinite"
              }}
            >
              <circle
                cx="16"
                cy="16"
                r="12"
                fill="none"
                stroke="var(--border-color, rgba(255, 255, 255, 0.15))"
                strokeWidth="2.5"
              />
              <circle
                cx="16"
                cy="16"
                r="12"
                fill="none"
                stroke="#6366f1"
                strokeWidth="2.5"
                strokeDasharray="50"
                strokeDashoffset="35"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>

          <style jsx global>{`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
