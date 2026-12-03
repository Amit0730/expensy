"use client";

import { useState, useEffect } from "react";
import { Smartphone, X, Download } from "lucide-react";
import { checkAppUpdate, openAppUpdateStore } from "../utils/version";
import { hapticLight } from "../utils/haptics";

export default function UpdateBanner() {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function verifyVersion() {
      const info = await checkAppUpdate();
      if (isMounted && info && info.hasUpdate) {
        setUpdateInfo(info);
      }
    }
    verifyVersion();

    // Re-check version periodically (every 10 minutes)
    const interval = setInterval(verifyVersion, 10 * 60 * 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Hide banner if no update, or user dismissed for current session
  if (!updateInfo || !updateInfo.hasUpdate || dismissed) {
    return null;
  }

  const handleUpdateClick = () => {
    hapticLight();
    openAppUpdateStore(updateInfo.updateUrl);
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    hapticLight();
    setDismissed(true);
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "76px", // Positioned cleanly above bottom navigation bar
        left: "16px",
        right: "16px",
        maxWidth: "480px",
        margin: "0 auto",
        background: "var(--card-bg-solid, #ffffff)",
        borderRadius: "18px",
        padding: "12px 16px",
        border: "1px solid var(--border-color)",
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        zIndex: 990,
        transition: "all 0.3s ease"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "12px",
            background: "rgba(16, 185, 129, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#10b981",
            flexShrink: 0
          }}
        >
          <Smartphone size={20} />
        </div>
        <div>
          <h4 style={{ margin: 0, fontSize: "14px", fontWeight: "800", color: "var(--text-main)" }}>
            Update your Expensy app
          </h4>
          <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--text-muted)", fontWeight: "500" }}>
            v{updateInfo.latestVersion} is available with new AI updates!
          </p>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <button
          onClick={handleUpdateClick}
          style={{
            background: "var(--primary-green, #10b981)",
            color: "#ffffff",
            border: "none",
            borderRadius: "12px",
            padding: "8px 18px",
            fontSize: "13px",
            fontWeight: "800",
            cursor: "pointer",
            boxShadow: "0 3px 10px rgba(16, 185, 129, 0.3)",
            transition: "transform 0.15s ease"
          }}
        >
          Update
        </button>
        <button
          onClick={handleDismiss}
          title="Dismiss update banner"
          style={{
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            padding: "4px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center"
          }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
