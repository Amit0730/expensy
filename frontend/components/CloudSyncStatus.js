"use client";

import { useState, useEffect } from "react";
import { Cloud, CloudOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { hapticLight, hapticSuccess } from "../utils/haptics";

export default function CloudSyncStatus({ isOffline, onForceSync, style = {} }) {
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  const handleSyncClick = async () => {
    if (syncing || isOffline) return;
    hapticLight();
    setSyncing(true);
    try {
      if (onForceSync) {
        await onForceSync();
      } else if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage-updated"));
        window.dispatchEvent(new Event("data-updated"));
      }
      setJustSynced(true);
      hapticSuccess();
      setTimeout(() => setJustSynced(false), 2500);
    } catch (err) {
      console.warn("Manual sync error:", err);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={handleSyncClick}
      title={isOffline ? "Saved Offline (Sync pending)" : "Synced to Cloud"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "600",
        border: "1px solid",
        borderColor: isOffline
          ? "rgba(245, 158, 11, 0.3)"
          : justSynced
          ? "rgba(16, 185, 129, 0.4)"
          : "rgba(99, 102, 241, 0.2)",
        backgroundColor: isOffline
          ? "rgba(245, 158, 11, 0.1)"
          : justSynced
          ? "rgba(16, 185, 129, 0.12)"
          : "var(--bg-secondary, rgba(255,255,255,0.05))",
        color: isOffline
          ? "#f59e0b"
          : justSynced
          ? "#10b981"
          : "var(--text-muted, #8e8e93)",
        cursor: isOffline ? "default" : "pointer",
        backdropFilter: "blur(8px)",
        transition: "all 0.2s ease",
        ...style
      }}
    >
      {isOffline ? (
        <>
          <CloudOff size={13} style={{ flexShrink: 0 }} />
          <span>Offline</span>
        </>
      ) : syncing ? (
        <>
          <RefreshCw size={13} className="animate-spin" style={{ flexShrink: 0 }} />
          <span>Syncing...</span>
        </>
      ) : justSynced ? (
        <>
          <CheckCircle2 size={13} style={{ flexShrink: 0, color: "#10b981" }} />
          <span>Synced</span>
        </>
      ) : (
        <>
          <Cloud size={13} style={{ flexShrink: 0, color: "var(--primary-blue, #6366f1)" }} />
          <span>Cloud Active</span>
        </>
      )}
    </motion.button>
  );
}
