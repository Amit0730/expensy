"use client";

import { Download, Smartphone, Shield, Zap } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function DownloadPage() {
  const { t } = useTranslation();
  const apkHref = process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || "/Expensy_v1.2.9.apk";
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f8fafc 0%, var(--primary-blue-light) 100%)",
        color: "#1e293b",
      }}
    >
      {/* Navbar */}
      <nav
        style={{
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              background: "var(--primary-blue)",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
            }}
          >
            <Smartphone size={24} />
          </div>
          <span
            style={{
              fontSize: "24px",
              fontWeight: "800",
              letterSpacing: "-0.02em",
            }}
          >
            Expensy
          </span>
        </div>
      </nav>

      {/* Hero Section */}
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "60px 24px",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <span
          style={{
            background: "var(--primary-blue-light)",
            color: "var(--primary-blue)",
            padding: "8px 16px",
            borderRadius: "999px",
            fontSize: "14px",
            fontWeight: "600",
            marginBottom: "24px",
            display: "inline-block",
          }}
        >
          {t('v1_now_available')}
        </span>

        <h1
          style={{
            fontSize: "clamp(40px, 8vw, 72px)",
            fontWeight: "900",
            lineHeight: "1.1",
            marginBottom: "24px",
            background: "linear-gradient(to right, var(--primary-blue), var(--primary-purple))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {t('track_expenses_save_money')}
        </h1>

        <p
          style={{
            fontSize: "20px",
            color: "#64748b",
            maxWidth: "600px",
            marginBottom: "48px",
            lineHeight: "1.6",
          }}
        >
          {t('marketing_desc')}
        </p>

        <div
          style={{
            display: "flex",
            gap: "16px",
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          <a
            href={apkHref}
            download="Expensy_v1.2.9.apk"
            style={{
              padding: "16px 32px",
              background: "var(--primary-blue)",
              color: "white",
              borderRadius: "999px",
              textDecoration: "none",
              fontWeight: "600",
              fontSize: "18px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              boxShadow: "0 10px 25px -5px rgba(var(--primary-blue-rgb), 0.4)",
              transition: "transform 0.2s",
            }}
          >
            <Download size={24} />
            {t('download_android')} (v1.2.9)
          </a>
        </div>
      </div>

      {/* Features Grid */}
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          padding: "60px 24px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "32px",
        }}
      >
        <FeatureCard
          icon={<Zap size={32} color="#f59e0b" />}
          title={t('lightning_fast')}
          description={t('speed_desc')}
        />
        <FeatureCard
          icon={<Shield size={32} color="#10b981" />}
          title={t('secure_private')}
          description={t('privacy_desc')}
        />
        <FeatureCard
          icon={<Smartphone size={32} color="var(--primary-purple)" />}
          title={t('beautiful_design')}
          description={t('design_desc')}
        />
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div
      style={{
        background: "white",
        padding: "32px",
        borderRadius: "24px",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
        border: "1px solid rgba(255,255,255,0.5)",
      }}
    >
      <div style={{ marginBottom: "20px" }}>{icon}</div>
      <h3 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "12px" }}>
        {title}
      </h3>
      <p style={{ color: "#64748b", lineHeight: "1.6" }}>{description}</p>
    </div>
  );
}
