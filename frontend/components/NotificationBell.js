"use client";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";

export default function NotificationBell({ unreadCount = 0 }) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push("/notifications")}
      style={{
        position: "relative",
        background: "var(--bg-secondary)",
        border: "1px solid var(--border-color)",
        borderRadius: "50%",
        width: "38px",
        height: "38px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        color: "var(--text-main)",
        boxShadow: "var(--shadow-sm)"
      }}
    >
      <Bell size={18} />
      {unreadCount > 0 && (
        <span
          style={{
            position: "absolute",
            top: "-2px",
            right: "-2px",
            width: "14px",
            height: "14px",
            borderRadius: "50%",
            background: "var(--primary-red, #ef4444)",
            color: "white",
            fontSize: "9px",
            fontWeight: "800",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          {unreadCount}
        </span>
      )}
    </div>
  );
}
