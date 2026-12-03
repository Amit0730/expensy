"use client";

import { useEffect } from "react";
import { hapticSuccess, hapticError, hapticWarning, hapticLight } from "../utils/haptics";

export default function NotificationToast({ message, type = "info", onClose }) {
  useEffect(() => {
    if (!message) return;
    if (type === "success") {
      hapticSuccess();
    } else if (type === "error") {
      hapticError();
    } else if (type === "warning") {
      hapticWarning();
    } else {
      hapticLight();
    }
  }, [message, type]);

  if (!message) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "calc(env(safe-area-inset-top, 12px) + 78px)",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10060,
        padding: "12px 20px",
        borderRadius: "16px",
        background: type === "error" ? "#ef4444" : type === "success" ? "#10b981" : "var(--primary-blue)",
        color: "white",
        fontSize: "13px",
        fontWeight: "600",
        boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
        maxWidth: "calc(100% - 32px)",
        textAlign: "center"
      }}
    >
      {message}
    </div>
  );
}
