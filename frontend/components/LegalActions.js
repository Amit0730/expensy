"use client";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { Shield, FileText, HelpCircle, Info, ChevronRight } from "lucide-react";

export default function LegalActions() {
  const { t } = useTranslation();
  const router = useRouter();

  const links = [
    { label: t('help_support'), desc: t('help_support_desc'), icon: HelpCircle, color: "rgba(16, 185, 129, 0.15)", iconColor: "#34d399", path: "/support" },
    { label: t('privacy_policy'), desc: t('privacy_policy_desc'), icon: Shield, color: "rgba(139, 92, 246, 0.15)", iconColor: "#a78bfa", path: "/privacy" },
    { label: t('terms_service'), desc: t('terms_service_desc'), icon: FileText, color: "rgba(245, 158, 11, 0.15)", iconColor: "#fbbf24", path: "/terms" },
    { label: t('about_expensy'), desc: t('about_expensy_desc'), icon: Info, color: "rgba(59, 130, 246, 0.15)", iconColor: "#60a5fa", path: "/about" },
  ];

  return (
    <div style={{ background: "var(--card-bg)", borderRadius: "var(--radius-lg, 20px)", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-md)", overflow: "hidden", marginBottom: "16px" }}>
      {links.map((item, i) => {
        const Icon = item.icon;
        return (
          <div key={item.label}>
            {i > 0 && <div style={{ height: "1px", background: "var(--border-color)", margin: "0 16px" }} />}
            <div
              onClick={() => router.push(item.path)}
              style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
            >
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: item.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                <Icon size={20} color={item.iconColor} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{item.label}</p>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>{item.desc}</p>
              </div>
              <ChevronRight size={18} color="var(--text-muted)" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
