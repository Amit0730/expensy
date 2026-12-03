"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { StorageService } from "../../utils/storage";
import BirthdayWheelPicker from "../../components/BirthdayWheelPicker";
import ZodiacCard from "../../components/ZodiacCard";
import { getZodiacSign, parseCanonicalDate, formatCanonicalDate } from "../../utils/zodiac";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../../utils/haptics";

export default function BirthdaySetup() {
  const router = useRouter();
  const { user, updateUserProfile } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [backTo, setBackTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Default Birthday: June 14, 2006 (Canonical: "2006-06-14")
  const [birthdayDate, setBirthdayDate] = useState("2006-06-14");
  const [showZodiac, setShowZodiac] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setIsEdit(params.get("edit") === "true");
      setBackTo(params.get("backTo") || "");

      // Load existing saved birthday if present
      let existingBday = user?.birthday;
      let existingZodiacPref = user?.showZodiac;

      if (!existingBday) {
        try {
          const cached = localStorage.getItem("expensy_cached_user");
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.birthday) existingBday = parsed.birthday;
            if (parsed?.showZodiac !== undefined) existingZodiacPref = parsed.showZodiac;
          }
        } catch (_) {}
      }

      if (existingBday && parseCanonicalDate(existingBday)) {
        setBirthdayDate(existingBday);
      }
      if (existingZodiacPref !== undefined) {
        setShowZodiac(existingZodiacPref !== false);
      }
    }
  }, [user]);

  // Derived Zodiac Sign based on current day and month
  const parsed = useMemo(() => {
    return parseCanonicalDate(birthdayDate) || { year: 2006, month: 6, day: 14 };
  }, [birthdayDate]);

  const zodiacInfo = useMemo(() => {
    return getZodiacSign(parsed.month, parsed.day);
  }, [parsed.month, parsed.day]);

  const handleDateChange = ({ year, month, day, canonicalDate }) => {
    setBirthdayDate(canonicalDate);
    setErrorMsg("");
  };

  const handleContinue = async () => {
    if (loading) return;

    // Date Validation
    const parsedDate = parseCanonicalDate(birthdayDate);
    if (!parsedDate) {
      hapticError();
      setErrorMsg("Please select a valid birth date.");
      return;
    }

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();

    if (
      parsedDate.year > currentYear ||
      (parsedDate.year === currentYear && parsedDate.month > currentMonth) ||
      (parsedDate.year === currentYear && parsedDate.month === currentMonth && parsedDate.day > currentDay)
    ) {
      hapticError();
      setErrorMsg("Birth date cannot be in the future.");
      return;
    }

    setLoading(true);
    hapticMedium();

    try {
      const canonicalBirthday = formatCanonicalDate(parsedDate.year, parsedDate.month, parsedDate.day);
      const calculatedZodiac = getZodiacSign(parsedDate.month, parsedDate.day).sign;

      const profileUpdates = {
        birthday: canonicalBirthday,
        showZodiac: !!showZodiac,
        zodiacSign: calculatedZodiac // cached for convenience; canonical birthday remains truth
      };

      // 1. Update in local storage
      await StorageService.updateUser(profileUpdates);

      // 2. Update in AuthContext state
      if (updateUserProfile) {
        await updateUserProfile(profileUpdates);
      }

      // 3. Sync to Firestore directly
      if (user?.uid && !user.isGuest) {
        try {
          const { db } = await import("../../utils/firebase.js");
          const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
          if (db) {
            const canonicalUid = user.canonicalId || user.uid;
            await setDoc(
              doc(db, "users", canonicalUid),
              {
                ...profileUpdates,
                updatedAt: serverTimestamp()
              },
              { merge: true }
            );

            if (user.email) {
              const emailSlug = user.email.toLowerCase().trim().replace(/[^a-zA-Z0-9]/g, "_");
              await setDoc(
                doc(db, "registered_gmail_accounts", emailSlug),
                {
                  birthday: canonicalBirthday,
                  showZodiac: !!showZodiac,
                  updatedAt: serverTimestamp()
                },
                { merge: true }
              );
            }
          }
        } catch (cloudErr) {
          console.warn("Birthday cloud sync notice:", cloudErr);
        }
      }

      hapticSuccess();

      // Navigation
      if (backTo) {
        router.replace(backTo);
      } else if (isEdit) {
        router.replace("/profile/details");
      } else {
        router.replace("/budget-setup");
      }
    } catch (err) {
      console.error("Failed to save birthday:", err);
      hapticError();
      setErrorMsg("Failed to save birthday. Please try again.");
      setLoading(false);
    }
  };

  const handleBack = () => {
    hapticLight();
    if (backTo) {
      router.push(backTo);
    } else if (isEdit) {
      router.push("/profile/details");
    } else {
      router.push("/name-setup");
    }
  };

  if (!mounted) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "var(--bg-color, #f8f6f0)"
        }}
      >
        <div style={{ color: "var(--text-muted)", fontSize: "14px", fontWeight: "600" }}>
          Loading...
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "24px 20px 32px 20px",
        backgroundColor: "var(--bg-color, #f8f6f0)",
        color: "var(--text-main, #0f172a)",
        position: "relative"
      }}
    >
      {/* ── Top Header & Navigation ────────────────────────────────────── */}
      <div>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: "28px"
          }}
        >
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back"
            style={{
              background: "none",
              border: "none",
              padding: "4px",
              color: "var(--text-main, #0f172a)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <ChevronLeft size={28} strokeWidth={2.5} />
          </button>
        </header>

        {/* ── Page Title ────────────────────────────────────────────────── */}
        <h1
          style={{
            fontSize: "32px",
            fontWeight: "800",
            letterSpacing: "-0.6px",
            margin: "0 0 32px 4px",
            color: "var(--text-main, #0f172a)",
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif"
          }}
        >
          Date of birth?
        </h1>

        {/* ── 3-Column Birthday Wheel Picker ────────────────────────────── */}
        <BirthdayWheelPicker
          value={birthdayDate}
          onChange={handleDateChange}
        />

        {/* ── Dynamic Zodiac Result Card ────────────────────────────────── */}
        <ZodiacCard
          sign={zodiacInfo.sign}
          dates={zodiacInfo.dates}
          showZodiac={showZodiac}
          onToggle={setShowZodiac}
        />

        {/* ── Validation / Error Alert ──────────────────────────────────── */}
        {errorMsg && (
          <div
            style={{
              marginTop: "16px",
              padding: "10px 14px",
              borderRadius: "14px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              fontSize: "13px",
              fontWeight: "600",
              textAlign: "center"
            }}
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* ── Bottom Floating Continue Button ─────────────────────────────── */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          marginTop: "32px"
        }}
      >
        <button
          type="button"
          onClick={handleContinue}
          disabled={loading}
          aria-label="Continue"
          style={{
            width: "62px",
            height: "62px",
            borderRadius: "20px",
            background: "var(--text-main, #18181b)",
            border: "none",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)",
            transition: "transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease",
            opacity: loading ? 0.7 : 1
          }}
        >
          <ChevronRight size={28} strokeWidth={2.8} />
        </button>
      </div>
    </main>
  );
}
