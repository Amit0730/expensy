"use client";
import { useState, useEffect } from "react";
import { X, UserPlus, Check } from "lucide-react";
import { getDeviceAccounts } from "../utils/storage";

export default function GoogleAccountPickerModal({ isOpen, onClose, onSelectAccount }) {
  const [customEmail, setCustomEmail] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadAccounts = async () => {
      setLoadingAccounts(true);
      try {
        const localAccounts = getDeviceAccounts();
        const emailMap = new Map();

        // 1. Add local known accounts first
        localAccounts.forEach(acc => {
          const email = (acc.email || "").toLowerCase().trim();
          if (email) {
            emailMap.set(email, {
              email,
              name: acc.name || acc.displayName || email.split("@")[0],
              displayName: acc.displayName || acc.name || email.split("@")[0],
              photoURL: acc.photoURL || ""
            });
          }
        });

        // 2. Fetch from registered cloud accounts
        try {
          const { getRegisteredGmailAccounts } = await import("../utils/firebase");
          const cloudAccounts = await getRegisteredGmailAccounts();
          cloudAccounts.forEach(acc => {
            const email = (acc.email || "").toLowerCase().trim();
            if (email && !emailMap.has(email)) {
              emailMap.set(email, {
                email,
                name: acc.displayName || acc.name || email.split("@")[0],
                displayName: acc.displayName || acc.name || email.split("@")[0],
                photoURL: acc.photoURL || ""
              });
            } else if (email && emailMap.has(email)) {
              const existing = emailMap.get(email);
              if (!existing.photoURL && acc.photoURL) {
                existing.photoURL = acc.photoURL;
              }
              if (acc.displayName && acc.displayName !== email.split("@")[0]) {
                existing.name = acc.displayName;
                existing.displayName = acc.displayName;
              }
            }
          });
        } catch (_) {}

        // Fallback default dev account if empty
        if (emailMap.size === 0) {
          emailMap.set("amitkumarsingh24688@gmail.com", {
            email: "amitkumarsingh24688@gmail.com",
            name: "Amit Kumar Singh",
            displayName: "Amit Kumar Singh",
            photoURL: ""
          });
        }

        if (active) {
          setAccounts(Array.from(emailMap.values()));
        }
      } catch (e) {
        console.warn("Error loading accounts for picker:", e);
      } finally {
        if (active) setLoadingAccounts(false);
      }
    };

    loadAccounts();
    return () => { active = false; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelect = (account) => {
    const email = (account.email || "").toLowerCase().trim();
    const name = account.name || account.displayName || email.split("@")[0];
    onSelectAccount({
      email,
      name,
      displayName: name,
      photoURL: account.photoURL || ""
    });
    onClose();
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customEmail.trim() || !customEmail.includes("@")) return;
    const clean = customEmail.trim().toLowerCase();
    handleSelect({
      email: clean,
      name: clean.split("@")[0],
      displayName: clean.split("@")[0],
      photoURL: ""
    });
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(8px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "16px"
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card-bg-solid, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "28px 28px 24px 24px",
          width: "100%",
          maxWidth: "420px",
          padding: "24px",
          color: "var(--text-main, #0f172a)",
          boxShadow: "0 -10px 40px rgba(0,0,0,0.2)",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800" }}>Choose an account</h3>
              <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted, #64748b)" }}>to continue to Expensy</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px", overflowY: "auto", maxHeight: "300px" }}>
          {loadingAccounts && (
            <div style={{ textAlign: "center", padding: "16px", color: "var(--text-muted, #64748b)", fontSize: "13px" }}>
              Loading accounts...
            </div>
          )}

          {!loadingAccounts && accounts.map((acc) => (
            <button
              key={acc.email}
              onClick={() => handleSelect(acc)}
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: "16px",
                border: "1px solid var(--border-color, #e2e8f0)",
                background: "var(--bg-secondary, #f8fafc)",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                cursor: "pointer",
                textAlign: "left",
                transition: "background 0.15s"
              }}
            >
              <div style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "700",
                fontSize: "15px",
                overflow: "hidden",
                flexShrink: 0,
                position: "relative"
              }}>
                <span>{acc.name.charAt(0).toUpperCase()}</span>
                {acc.photoURL && (
                  <img
                    src={acc.photoURL}
                    alt=""
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
                  />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "13.5px", fontWeight: "700", color: "var(--text-main, #0f172a)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {acc.name}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {acc.email}
                </div>
              </div>
            </button>
          ))}
        </div>

        <form onSubmit={handleCustomSubmit} style={{ display: "flex", gap: "8px" }}>
          <input
            type="email"
            placeholder="Or enter Google email..."
            value={customEmail}
            onChange={(e) => setCustomEmail(e.target.value)}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: "14px",
              border: "1px solid var(--border-color, #cbd5e1)",
              fontSize: "13px",
              outline: "none",
              background: "var(--bg-color, #ffffff)",
              color: "var(--text-main, #0f172a)"
            }}
          />
          <button
            type="submit"
            style={{
              padding: "10px 16px",
              borderRadius: "14px",
              border: "none",
              background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
              color: "#fff",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              whiteSpace: "nowrap"
            }}
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
