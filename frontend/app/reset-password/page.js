"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendPasswordResetSafe } from "../../utils/firebase";
import Button from "../../components/Button";
import Input from "../../components/Input";
import { Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ResetPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successSent, setSuccessSent] = useState(false);
  const [status, setStatus] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setStatus("");

    try {
      await sendPasswordResetSafe(trimmedEmail);
      setStatus("Password reset email sent successfully! Please check your Inbox AND Spam / Junk folder (sent via Firebase).");
      setSuccessSent(true);
    } catch (error) {
      console.error("Reset password error:", error);
      setStatus(error?.message || "Failed to send reset email. Please verify your email and network connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "24px",
        backgroundColor: "transparent",
      }}
    >
      <Link
        href="/"
        style={{
          position: "absolute",
          top: "24px",
          left: "24px",
          color: "var(--text-color)",
        }}
      >
        <ArrowLeft size={24} />
      </Link>

      <div style={{ textAlign: "center", marginBottom: "32px" }}>
        <div
          style={{
            background: "var(--primary-blue)",
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px auto",
            color: "white",
          }}
        >
          <Lock size={32} />
        </div>
        <h1
          style={{ fontSize: "24px", fontWeight: "800", marginBottom: "8px" }}
        >
          Reset Password
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
          Enter your email to receive a password reset link.
        </p>
      </div>

      <form onSubmit={handleReset}>
        <Input
          type="email"
          placeholder="Email Address"
          icon="mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div style={{ marginTop: "24px" }}>
          <Button fullWidth type="submit" disabled={loading}>
            {loading ? "Sending..." : successSent ? "Resend Reset Link" : "Send Reset Link"}
          </Button>
        </div>

        {status && (
          <div
            style={{
              marginTop: "20px",
              padding: "14px 16px",
              borderRadius: "12px",
              backgroundColor: status.includes("Failed") || status.includes("No account") || status.includes("valid")
                ? "rgba(239, 68, 68, 0.12)"
                : "rgba(34, 197, 94, 0.12)",
              border: `1px solid ${status.includes("Failed") || status.includes("No account") || status.includes("valid") ? "rgba(239, 68, 68, 0.3)" : "rgba(34, 197, 94, 0.3)"}`,
              color: status.includes("Failed") || status.includes("No account") || status.includes("valid") ? "#ef4444" : "#22c55e",
              textAlign: "center",
              fontSize: "14px",
              lineHeight: "1.5",
            }}
          >
            {status}
          </div>
        )}

        <div style={{ marginTop: "24px", padding: "16px", background: "rgba(255, 255, 255, 0.04)", borderRadius: "12px", border: "1px solid var(--border-color)", fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.6" }}>
          <strong>💡 Tips:</strong>
          <ul style={{ margin: "8px 0 0 0", paddingLeft: "20px" }}>
            <li>Check your <strong>Spam / Junk</strong> folder if you don't see the email within 1-2 minutes.</li>
            <li>Password reset emails are sent from <code>noreply@expensy-37516.firebaseapp.com</code>.</li>
            <li>If you created your account with <strong>Google Sign-In</strong>, click Back and tap <em>Sign in with Google</em>.</li>
          </ul>
        </div>
      </form>
    </main>
  );
}
