"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Palette, Layers, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { hapticLight } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";

export default function CustomizationHubPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { isPremiumThemeAllowed } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (router) {
      router.prefetch("/theme-settings/app-theme");
      router.prefetch("/theme-settings/app-ui");
      router.prefetch("/profile");
    }
  }, [router]);

  const isPremium = isPremiumThemeAllowed;

  return (
    <div style={{ 
      padding: "20px", 
      minHeight: "100vh", 
      backgroundColor: "var(--bg-color)", 
      color: "var(--text-main)", 
      fontFamily: "'Inter', sans-serif",
      paddingBottom: "120px"
    }}>
      
      {/* Global Rounded Top Header */}
      <AppHeader
        title="Personalization Hub"
        subtitle="Choose how you want to customize your Expensy workspace"
        backHref="/profile"
        badge={
          mounted && isPremium ? (
            <span style={{ 
              fontSize: "10px", 
              fontWeight: "800", 
              color: "#d97706", 
              padding: "3px 8px", 
              background: "rgba(217, 119, 6, 0.15)", 
              borderRadius: "12px", 
              border: "1px solid rgba(217, 119, 6, 0.3)" 
            }}>👑 PREMIUM</span>
          ) : null
        }
        maxWidth="500px"
      />

      {/* Options List */}
      <div style={{ 
        display: "flex", 
        flexDirection: "column", 
        gap: "18px",
        maxWidth: "500px",
        margin: "0 auto"
      }}>
        
        {/* Option 1: App Theme Customization */}
        <motion.div
          whileHover={{ scale: 1.015, y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => {
            hapticLight();
            router.push("/theme-settings/app-theme");
          }}
          style={{
            background: "var(--card-bg, rgba(255, 255, 255, 0.03))",
            borderRadius: "24px",
            padding: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "20px",
            position: "relative",
            overflow: "hidden"
          }}
        >
          <div style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "linear-gradient(135deg, #4f46e5, #8b5cf6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 16px rgba(79, 70, 229, 0.25)",
            flexShrink: 0
          }}>
            <Palette size={26} color="white" />
          </div>
          
          <div style={{ flex: 1, minWidth: "0" }}>
            <h3 style={{ 
              fontSize: "16px", 
              fontWeight: "800", 
              margin: "0 0 4px 0",
              color: "var(--text-main)"
            }}>App Theme Customization</h3>
            <p style={{ 
              fontSize: "12px", 
              color: "var(--text-muted)", 
              margin: 0,
              lineHeight: "1.4"
            }}>Customize branding accents, main text styling, background drop colors, and upload your custom gallery wallpapers.</p>
          </div>
          
          <ChevronRight size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        </motion.div>

        {/* Option 2: App UI Customization */}
        <motion.div
          whileHover={{ scale: 1.015, y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => {
            hapticLight();
            router.push("/theme-settings/app-ui");
          }}
          style={{
            background: "var(--card-bg, rgba(255, 255, 255, 0.03))",
            borderRadius: "24px",
            padding: "24px",
            border: "1px solid var(--border-color)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "20px",
            position: "relative",
            overflow: "hidden"
          }}
        >
          <div style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "linear-gradient(135deg, #06b6d4, #3b82f6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 16px rgba(6, 182, 212, 0.25)",
            flexShrink: 0
          }}>
            <Layers size={26} color="white" />
          </div>
          
          <div style={{ flex: 1, minWidth: "0" }}>
            <h3 style={{ 
              fontSize: "16px", 
              fontWeight: "800", 
              margin: "0 0 4px 0",
              color: "var(--text-main)"
            }}>App UI Customization</h3>
            <p style={{ 
              fontSize: "12px", 
              color: "var(--text-muted)", 
              margin: 0,
              lineHeight: "1.4"
            }}>Choose the visual design language of your Expensy workspace</p>
          </div>
          
          <ChevronRight size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        </motion.div>

      </div>
    </div>
  );
}
