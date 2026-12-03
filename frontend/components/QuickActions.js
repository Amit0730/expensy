import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { BarChart2, Bell, Target, Globe, ChevronRight, Smartphone, BookOpen } from "lucide-react";
import { useAuth, isUserDeveloper } from "../context/AuthContext";
import { isDeveloperAccount } from "../utils/entitlements";
import AppTutorialModal from "./AppTutorialModal";

import { hapticLight } from "../utils/haptics";

export default function QuickActions() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const [showTutorial, setShowTutorial] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDeveloper = mounted && isDeveloperAccount(user);

  const rawActions = [
    { label: t('notification_settings'), desc: t('notification_settings_desc'), icon: Bell, color: "rgba(236, 72, 153, 0.15)", iconColor: "#f472b6", path: "/notifications" },
    { label: t('budget_settings', 'Budget Settings'), desc: t('budget_settings_desc', 'Set & update your monthly budget'), icon: Target, color: "rgba(16, 185, 129, 0.15)", iconColor: "#10b981", path: "/budget-setup?edit=true&backTo=/profile" },
    { label: t('language_settings'), desc: t('language_settings_desc'), icon: Globe, color: "rgba(14, 165, 233, 0.15)", iconColor: "#38bdf8", path: "/languages" },
    { 
      label: t('app_tutorial', 'Show App Tutorial'), 
      desc: t('app_tutorial_desc', 'Explore key tabs, Safe-to-Spend, & AI scanner'), 
      icon: BookOpen, 
      color: "rgba(99, 102, 241, 0.15)", 
      iconColor: "#6366f1", 
      onClick: () => setShowTutorial(true) 
    },
    {
      label: t('our_other_apps'),
      desc: t('our_other_apps_desc'),
      icon: Smartphone,
      color: "rgba(168, 85, 247, 0.15)",
      iconColor: "#a855f7",
      path: "/our-other-apps",
      isDevOnly: true
    }
  ];

  const actions = rawActions.filter(act => !act.isDevOnly || isDeveloper);

  const handleClick = (act) => {
    hapticLight();
    if (act.onClick) {
      act.onClick();
    } else if (act.openNewTab) {
      window.open(act.path, "_blank");
    } else {
      router.push(act.path);
    }
  };

  return (
    <div style={{ background: "var(--card-bg)", borderRadius: "var(--radius-lg, 20px)", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-md)", overflow: "hidden", marginBottom: "16px" }}>
      {actions.map((act, i) => {
        const Icon = act.icon;
        return (
          <div key={act.label}>
            {i > 0 && <div style={{ height: "1px", background: "var(--border-color)", margin: "0 16px" }} />}
            <div
              onClick={() => handleClick(act)}
              style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
            >
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: act.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                <Icon size={20} color={act.iconColor} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>{act.label}</p>
                  {act.isDevOnly && (
                    <span style={{ fontSize: "9px", fontWeight: "800", background: "linear-gradient(135deg, #8b5cf6, #6366f1)", color: "#ffffff", padding: "1px 6px", borderRadius: "6px", letterSpacing: "0.5px" }}>
                      DEV
                    </span>
                  )}
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>{act.desc}</p>
              </div>
              <ChevronRight size={18} color="var(--text-muted)" />
            </div>
          </div>
        );
      })}
      {showTutorial && (
        <AppTutorialModal isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
      )}
    </div>
  );
}
