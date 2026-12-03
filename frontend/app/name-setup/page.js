"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StorageService } from "../../utils/storage";
import Button from "../../components/Button";
import Input from "../../components/Input";
import { User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";

export default function NameSetup() {
  const { t } = useTranslation();
  const router = useRouter();
  const { updateUserProfile } = useAuth();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setLoading(true);
    try {
      // 1. Save to localStorage (StorageService)
      await StorageService.updateUser({ name: trimmed, displayName: trimmed });

      // 2. Sync name to AuthContext state
      await updateUserProfile({ name: trimmed, displayName: trimmed });

      router.replace("/birthday-setup");
    } catch (error) {
      console.error(error);
      alert("Failed to save name");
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
          <User size={32} />
        </div>
        <h1
          style={{ fontSize: "24px", fontWeight: "800", marginBottom: "8px" }}
        >
          {t('what_should_we_call_you')}
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
          {t('enter_name_desc')}
        </p>
      </div>

      <form onSubmit={handleSave}>
        <Input
          type="text"
          placeholder={t('your_name')}
          icon="user"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <div style={{ marginTop: "24px" }}>
          <Button fullWidth type="submit" disabled={loading}>
            {loading ? t('processing') : t('continue')}
          </Button>
        </div>
      </form>
    </main>
  );
}
