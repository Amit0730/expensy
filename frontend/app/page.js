"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, Sparkles, AlertCircle, User, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../utils/haptics";
import { StorageService } from "../utils/storage";
import { resolveAppHref } from "../utils/navigation";

export default function Home() {
  const router = useRouter();
  const { 
    user, 
    loginAsGuest, 
    loginWithGoogle, 
    loginWithEmail, 
    signUpWithEmail, 
    sendPasswordReset, 
    loading: authLoading 
  } = useAuth();
  const [mounted, setMounted] = useState(false);

  // Auth Form State
  const [isSignUp, setIsSignUp] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authProvider, setAuthProvider] = useState(null); // 'google' | 'email' | 'guest' | 'reset'
  const [errorMsg, setErrorMsg] = useState("");
  const [resetSuccessMsg, setResetSuccessMsg] = useState("");
  const isRoutingRef = useRef(false);

  const navigateWithCapacitorFallback = (targetPath) => {
    router.replace(targetPath);
    if (typeof window !== "undefined") {
      setTimeout(() => {
        const p = window.location.pathname;
        if (p === "/" || p === "/index.html") {
          window.location.replace(resolveAppHref(targetPath));
        }
      }, 700);
    }
  };

  const routeUserAfterAuth = async (targetUser) => {
    if (!targetUser || isRoutingRef.current) return;
    isRoutingRef.current = true;
    try {
      const primaryUid = targetUser.rawUid || targetUser.uid || targetUser.canonicalId;
      console.log("[AUTH] Navigation started for UID:", primaryUid);

      // Guest users always go to name onboarding setup
      if (targetUser.isGuest) {
        navigateWithCapacitorFallback("/name-setup");
        return;
      }

      const isRegistered = await StorageService.isUserRegistered(primaryUid, targetUser.email);
      const hasDonePermissions = typeof window !== "undefined" && (
        localStorage.getItem(`expensy_onboarding_complete_${primaryUid}`) === "true" ||
        localStorage.getItem(`expensy_permissions_onboarding_done_${primaryUid}`) === "true" ||
        localStorage.getItem("expensy_onboarding_complete") === "true"
      );

      if (!isRegistered) {
        // Brand New User -> Name -> Birthday -> Budget -> Permissions -> Dashboard
        console.log("[AUTH] Routing to /name-setup (New user)");
        navigateWithCapacitorFallback("/name-setup");
      } else if (!hasDonePermissions) {
        // Existing User Reinstalling -> Permission Onboarding -> Dashboard
        console.log("[AUTH] Routing to /permissions-setup (Permissions needed)");
        navigateWithCapacitorFallback("/permissions-setup");
      } else {
        // Normal Reopen -> Dashboard
        console.log("[AUTH] Routing to /dashboard (Registered user)");
        navigateWithCapacitorFallback("/dashboard");
      }
      console.log("[AUTH] Navigation complete");
    } catch (e) {
      console.error("[AUTH] Routing error:", e);
      navigateWithCapacitorFallback("/dashboard");
    } finally {
      setTimeout(() => {
        isRoutingRef.current = false;
      }, 1000);
    }
  };

  // ── Handle Google Sign In ──────────────────────────────────────────────────
  const handleGoogleLogin = async () => {
    if (loading) return;
    setErrorMsg("");
    setResetSuccessMsg("");
    setLoading(true);
    setAuthProvider("google");
    hapticMedium();

    try {
      console.log("[AUTH] Google login started from UI");
      const gUser = await loginWithGoogle();
      if (gUser && (gUser.uid || gUser.email)) {
        hapticSuccess();
        await routeUserAfterAuth(gUser);
        return;
      }
    } catch (err) {
      console.warn("[AUTH] Google login notice:", err);
      hapticError();
      const msg = String(err?.message || err || "");
      if (msg.includes("No internet connection") || msg.includes("network")) {
        setErrorMsg("No internet connection. Please check your connection and try again.");
      } else if (msg.includes("blocked")) {
        setErrorMsg("Google Sign-In popup was blocked by your browser. Please allow popups for this site and try again.");
      } else if (msg.includes("unauthorized-domain") || msg.includes("authorized domains")) {
        setErrorMsg("This domain is not authorized for Google Sign-In in Firebase Console. Please add localhost to authorized domains.");
      } else if (!msg.includes("cancelled") && !msg.includes("CANCELLED") && !msg.includes("closed") && !msg.includes("AUTH_IN_PROGRESS")) {
        setErrorMsg(err?.message || "Google authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
      setAuthProvider(null);
    }
  };

  // ── Handle Email / Password Login & Sign Up ────────────────────────────────
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg("");
    setResetSuccessMsg("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail) {
      hapticError();
      setErrorMsg("Please enter your email address.");
      return;
    }
    if (!cleanPass) {
      hapticError();
      setErrorMsg("Please enter your password.");
      return;
    }
    if (isSignUp && cleanPass.length < 6) {
      hapticError();
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    setAuthProvider("email");
    hapticMedium();

    try {
      let authUser = null;
      if (isSignUp) {
        authUser = await signUpWithEmail(cleanEmail, cleanPass, displayName.trim());
      } else {
        authUser = await loginWithEmail(cleanEmail, cleanPass);
      }

      if (authUser && (authUser.uid || authUser.email)) {
        hapticSuccess();
        await routeUserAfterAuth(authUser);
        return;
      }
    } catch (err) {
      console.warn("[AUTH] Email auth notice:", err);
      hapticError();
      setErrorMsg(err?.message || "Authentication failed. Please check your details and try again.");
    } finally {
      setLoading(false);
      setAuthProvider(null);
    }
  };

  // ── Handle Guest Login ─────────────────────────────────────────────────────
  const handleGuestLogin = async () => {
    if (loading) return;
    setErrorMsg("");
    setResetSuccessMsg("");
    setLoading(true);
    setAuthProvider("guest");
    hapticMedium();

    try {
      const guestUser = await loginAsGuest();
      if (guestUser && guestUser.uid) {
        hapticSuccess();
        navigateWithCapacitorFallback("/name-setup");
      }
    } catch (err) {
      console.error("[AUTH] Guest login error:", err);
      hapticError();
      setErrorMsg(err?.message || "Guest authentication failed. Please try again.");
    } finally {
      setLoading(false);
      setAuthProvider(null);
    }
  };

  // ── Handle Forgot Password ──────────────────────────────────────────────────
  const handleForgotPassword = async () => {
    setErrorMsg("");
    setResetSuccessMsg("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      hapticError();
      setErrorMsg("Please enter your email address in the field above to reset your password.");
      return;
    }

    setLoading(true);
    setAuthProvider("reset");
    hapticMedium();

    try {
      await sendPasswordReset(cleanEmail);
      hapticSuccess();
      setResetSuccessMsg(`Password reset email sent to ${cleanEmail}. Please check your Inbox and Spam / Junk folders.`);
    } catch (err) {
      console.warn("[AUTH] Password reset notice:", err);
      hapticError();
      setErrorMsg(err?.message || "Failed to send password reset email. Please verify the email address.");
    } finally {
      setLoading(false);
      setAuthProvider(null);
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let active = true;
    const checkRedirect = async () => {
      if (!mounted || authLoading || !user) return;
      const isSessionActive = typeof window !== "undefined" && localStorage.getItem("expensy_session_authenticated") === "true";
      if (!isSessionActive) return; // Fresh install or logged out -> STAY on Welcome/Login page!

      if (!active) return;
      await routeUserAfterAuth(user);
    };
    checkRedirect();
    return () => { active = false; };
  }, [mounted, authLoading, user]);

  // If user already has an active authenticated session, show quick transition while routing
  const isSessionActive = mounted && typeof window !== "undefined" && localStorage.getItem("expensy_session_authenticated") === "true";
  if (mounted && user && isSessionActive) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--bg-color, #f8fafc)" }}>
        <div style={{ color: "var(--text-muted, #64748b)", fontSize: "15px", fontWeight: "600" }}>Opening Expensy...</div>
      </div>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        background: "var(--bg-color, #f8fafc)",
        position: "relative",
        zIndex: 1
      }}
    >
      {/* ── Top Logo & Tagline ────────────────────────────────────────── */}
      <div style={{ textAlign: "center", marginBottom: "24px" }}>
        <div
          style={{
            width: "82px",
            height: "82px",
            margin: "0 auto 12px auto",
            borderRadius: "24px",
            background: "#000000",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 14px 34px rgba(0, 0, 0, 0.16)",
            overflow: "hidden"
          }}
        >
          <img src="/logo.png" alt="Expensy Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <h1 style={{ fontSize: "20px", fontWeight: "800", color: "var(--text-main, #0f172a)", margin: "0 0 4px 0", letterSpacing: "-0.3px" }}>
          Expensy
        </h1>
        <p style={{ color: "var(--text-muted, #64748b)", fontSize: "13.5px", fontWeight: "600", margin: 0 }}>
          Snap Your Expenses, Track Smarter
        </p>
      </div>

      {/* ── Main Auth Card Container ───────────────────────────────────── */}
      <div
        style={{
          background: "var(--card-bg-solid, #ffffff)",
          padding: "32px 24px",
          borderRadius: "28px",
          boxShadow: "var(--shadow-lg, 0 20px 45px rgba(15, 23, 42, 0.08))",
          border: "1.5px solid var(--border-color, #e2e8f0)",
          width: "100%",
          maxWidth: "400px",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)"
        }}
      >
        <h2
          style={{
            fontSize: "20px",
            fontWeight: "800",
            textAlign: "center",
            color: "var(--text-main, #0f172a)",
            marginBottom: "18px",
            letterSpacing: "-0.3px",
          }}
        >
          {isSignUp ? "Create Account" : "Welcome Back"}
        </h2>

        {/* ── 1. Sign in with Google Button ────────────────────────────── */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{
            width: "100%",
            background: "#ffffff",
            border: "1.5px solid #d1d5db",
            borderRadius: "999px",
            padding: "13px",
            fontSize: "14.5px",
            fontWeight: "700",
            color: "#1f2937",
            cursor: loading ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
            marginBottom: "16px",
            transition: "all 0.2s ease",
            opacity: loading && authProvider !== "google" ? 0.6 : 1
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          {loading && authProvider === "google" ? "Connecting to Google..." : "Continue with Google"}
        </button>

        {/* ── OR Divider ────────────────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ flex: 1, height: "1px", background: "var(--border-color, #e2e8f0)" }} />
          <span style={{ padding: "0 12px", fontSize: "11.5px", color: "var(--text-muted, #64748b)", fontWeight: "700" }}>OR</span>
          <div style={{ flex: 1, height: "1px", background: "var(--border-color, #e2e8f0)" }} />
        </div>

        {/* ── 2. Email / Password Form ──────────────────────────────── */}
        <form onSubmit={handleEmailAuth} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Full Name Input (Sign Up mode only) */}
          {isSignUp && (
            <div style={{ position: "relative" }}>
              <div style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted, #64748b)", pointerEvents: "none" }}>
                <User size={18} />
              </div>
              <input
                type="text"
                placeholder="Full Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required={isSignUp}
                style={{
                  width: "100%",
                  background: "var(--input-bg, var(--bg-secondary, #f8fafc))",
                  border: "1.5px solid var(--border-color, #e2e8f0)",
                  borderRadius: "16px",
                  padding: "13px 16px 13px 46px",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "var(--text-main, #0f172a)",
                  outline: "none",
                  transition: "all 0.2s"
                }}
              />
            </div>
          )}

          {/* Email Input Field */}
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted, #64748b)", pointerEvents: "none" }}>
              <Mail size={18} />
            </div>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                background: "var(--input-bg, var(--bg-secondary, #f8fafc))",
                border: "1.5px solid var(--border-color, #e2e8f0)",
                borderRadius: "16px",
                padding: "13px 16px 13px 46px",
                fontSize: "14px",
                fontWeight: "600",
                color: "var(--text-main, #0f172a)",
                outline: "none",
                transition: "all 0.2s"
              }}
            />
          </div>

          {/* Password Input Field */}
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted, #64748b)", pointerEvents: "none" }}>
              <Lock size={18} />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: "100%",
                background: "var(--input-bg, var(--bg-secondary, #f8fafc))",
                border: "1.5px solid var(--border-color, #e2e8f0)",
                borderRadius: "16px",
                padding: "13px 46px 13px 46px",
                fontSize: "14px",
                fontWeight: "600",
                color: "var(--text-main, #0f172a)",
                outline: "none",
                transition: "all 0.2s"
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: "absolute", right: "16px", top: "50%", transform: "translateY(-50%)",
                background: "none", border: "none", color: "var(--text-muted, #64748b)", cursor: "pointer", padding: 0
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Login / Sign Up Primary Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              background: "linear-gradient(135deg, var(--primary-blue, #6366f1) 0%, var(--primary-purple, #8b5cf6) 100%)",
              border: "none",
              borderRadius: "999px",
              padding: "14px",
              fontSize: "15px",
              fontWeight: "700",
              color: "#ffffff",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 8px 22px rgba(99, 102, 241, 0.35)",
              marginTop: "4px",
              transition: "transform 0.2s, opacity 0.2s",
              opacity: loading && authProvider !== "email" ? 0.6 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px"
            }}
          >
            {loading && authProvider === "email" ? (
              <span>{isSignUp ? "Creating Account..." : "Logging in..."}</span>
            ) : (
              <>
                <span>{isSignUp ? "Create Account" : "Login"}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Toggle Login vs Sign Up */}
        <div style={{ textAlign: "center", marginTop: "14px" }}>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setIsSignUp(!isSignUp);
              setErrorMsg("");
              setResetSuccessMsg("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "var(--primary-blue, #6366f1)",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer"
            }}
          >
            {isSignUp ? "Already have an account? Sign In" : "New to Expensy? Create an account"}
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div
            style={{
              marginTop: "14px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: "14px",
              padding: "11px 13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#991b1b",
              fontSize: "12px",
              fontWeight: "600",
              lineHeight: "1.4"
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, color: "#ef4444" }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Reset Password Success Banner */}
        {resetSuccessMsg && (
          <div
            style={{
              marginTop: "14px",
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: "14px",
              padding: "11px 13px",
              color: "#065f46",
              fontSize: "12px",
              fontWeight: "600",
              lineHeight: "1.4"
            }}
          >
            {resetSuccessMsg}
          </div>
        )}

        {/* ── 3. Bottom Options: Continue as Guest & Forgot Password ────── */}
        <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={loading}
            style={{
              width: "100%",
              background: "var(--bg-secondary, #f1f5f9)",
              border: "1.5px solid var(--border-color, #cbd5e1)",
              borderRadius: "999px",
              padding: "12px",
              fontSize: "14px",
              fontWeight: "700",
              color: "var(--text-main, #0f172a)",
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
              transition: "all 0.2s",
              opacity: loading && authProvider !== "guest" ? 0.6 : 1
            }}
          >
            <User size={17} style={{ color: "var(--text-main, #0f172a)" }} />
            <span>{loading && authProvider === "guest" ? "Opening Guest Mode..." : "Continue as Guest"}</span>
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
              style={{
                background: "none",
                border: "none",
                color: "var(--primary-blue, #6366f1)",
                fontSize: "12.5px",
                fontWeight: "700",
                cursor: "pointer"
              }}
            >
              {loading && authProvider === "reset" ? "Sending Reset Link..." : "Forgot Password?"}
            </button>

            <span style={{ color: "var(--text-muted, #94a3b8)", fontSize: "12px" }}>•</span>

            <button
              type="button"
              onClick={() => router.push("/reset-password")}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-muted, #64748b)",
                fontSize: "12.5px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Reset Page
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

