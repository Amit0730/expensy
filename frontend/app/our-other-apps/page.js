"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Clock, Download, Smartphone, CheckCircle, Zap, Shield, Globe,
  ArrowLeft, Timer, BellRing, Moon, Users, Sparkles, Star, ChevronRight,
  Radio, Layers, ArrowRight, X
} from "lucide-react";
import Link from "next/link";
import { hapticLight, hapticMedium, hapticSuccess } from "../../utils/haptics";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

const ECOSYSTEM_APPS = [
  {
    id: "clock-app",
    name: "Clock App Pro",
    version: "v1.0.0 Stable",
    status: "Available",
    apkName: "ClockApp_v1.0.0.apk",
    apkUrl: "/ClockApp_v1.0.0.apk",
    apkSize: "14.8 MB",
    iconBg: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
    icon: <Clock size={36} color="#ffffff" />,
    tagline: "World Clock, Smart Alarm, Precision Lap Stopwatch & Focus Timer.",
    overview: "Clock App Pro is built to redefine how you manage time across global time zones, daily morning routines, and deep focus sessions. Designed with an ultra-smooth 60fps UI and customizable OLED dark mode, it integrates seamlessly into daily productivity workflows.",
    overviewExtra: "Equipped with smart snooze algorithms, location-aware world clocks, and high-frequency millisecond stopwatch tracking, it empowers students, remote workers, and athletes to maintain accurate timing precision.",
    userTypes: [
      { icon: <Sparkles size={18} color="#38bdf8" />, title: "Remote Workers & Travelers", desc: "Instant multi-city world clock comparison for global meeting schedules." },
      { icon: <Zap size={18} color="#f59e0b" />, title: "Students & Developers", desc: "Built-in Pomodoro focus timer to boost study efficiency & coding sessions." },
      { icon: <Timer size={18} color="#10b981" />, title: "Athletes & Trainers", desc: "Precision millisecond lap recorder with instant split timing exports." },
      { icon: <Moon size={18} color="#c084fc" />, title: "Heavy Sleepers", desc: "Gradual sunrise sound alarms with math challenge wake-up locks." }
    ],
    features: [
      { icon: <Globe size={22} color="#38bdf8" />, title: "World Clock & GMT Sync", desc: "Live time-zone conversion for over 500+ global financial capitals and cities." },
      { icon: <BellRing size={22} color="#f472b6" />, title: "Smart Gentle Alarms", desc: "Custom ringtones, progressive volume increase, and snooze limiter controls." },
      { icon: <Timer size={22} color="#34d399" />, title: "Lap Stopwatch", desc: "Millisecond accuracy with lap history comparison and export features." },
      { icon: <Moon size={22} color="#a855f7" />, title: "Focus & Sleep Tracker", desc: "Bedtime reminders, sleep duration analytics, and ambient noise generator." }
    ]
  }
];

export default function OurOtherApps() {
  const router = useRouter();
  const { isDeveloper, loading } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !isDeveloper) {
      router.replace("/profile");
    }
  }, [mounted, isDeveloper, loading, router]);

  if (!mounted || loading || !isDeveloper) {
    return null;
  }

  const handleDownload = (app) => {
    if (!app.apkUrl || app.apkUrl === "#") {
      alert(`${app.name} is currently in developer preview! Download link will be available upon full release.`);
      return;
    }
    hapticSuccess();
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
    }, 3000);
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--bg-color)",
        color: "var(--text-main)",
        padding: "24px",
        paddingTop: "calc(env(safe-area-inset-top) + 24px)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 40px) + 60px)",
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      {/* Global Rounded Top Header */}
      <AppHeader
        title={selectedApp ? selectedApp.name : "Our Ecosystem Apps"}
        subtitle={selectedApp ? "App Details & Package Specs" : "Exclusive Developer Suite"}
        onBack={() => {
          if (selectedApp) setSelectedApp(null);
          else router.push("/profile");
        }}
        badge={
          <span
            style={{
              background: "rgba(99, 102, 241, 0.15)",
              border: "1px solid rgba(99, 102, 241, 0.3)",
              color: "var(--primary-blue)",
              padding: "4px 10px",
              borderRadius: "999px",
              fontSize: "11px",
              fontWeight: "700",
              letterSpacing: "0.5px",
            }}
          >
            DEV SUITE
          </span>
        }
        maxWidth="1000px"
      />

      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        
        {/* GRID VIEW (All Ecosystem Apps List) */}
        {!selectedApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                Explore Applications ({ECOSYSTEM_APPS.length})
              </h2>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Select an app icon below to view detailed specifications, features, and direct APK download links.
              </p>
            </div>

            {/* Apps Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: "20px",
              }}
            >
              {ECOSYSTEM_APPS.map((app) => (
                <div
                  key={app.id}
                  onClick={() => {
                    hapticMedium();
                    setSelectedApp(app);
                  }}
                  style={{
                    background: "var(--card-bg-solid)",
                    borderRadius: "24px",
                    border: "1px solid var(--border-color)",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    boxShadow: "var(--shadow-sm)",
                    transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "16px" }}>
                    {/* App Icon */}
                    <div
                      style={{
                        width: "64px",
                        height: "64px",
                        borderRadius: "18px",
                        background: app.iconBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
                        flexShrink: 0,
                      }}
                    >
                      {app.icon}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "4px" }}>
                        <h3 style={{ fontSize: "17px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                          {app.name}
                        </h3>
                      </div>
                      <span
                        style={{
                          display: "inline-block",
                          background: app.status === "Available" ? "rgba(16, 185, 129, 0.12)" : "rgba(99, 102, 241, 0.12)",
                          color: app.status === "Available" ? "#10b981" : "var(--primary-blue)",
                          border: app.status === "Available" ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(99, 102, 241, 0.3)",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "10px",
                          fontWeight: "700",
                        }}
                      >
                        {app.version}
                      </span>
                    </div>
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      color: "var(--text-secondary)",
                      lineHeight: "1.5",
                      margin: "0 0 20px 0",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {app.tagline}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: "14px",
                      borderTop: "1px solid var(--border-color)",
                      fontSize: "12px",
                      fontWeight: "700",
                      color: "var(--primary-blue)",
                    }}
                  >
                    <span>View App Details</span>
                    <ChevronRight size={18} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DETAIL VIEW (Specific App Details Page) */}
        {selectedApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            
            {/* App Hero Header Card */}
            <section
              style={{
                background: "var(--card-bg-solid)",
                borderRadius: "28px",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-md)",
                padding: "36px 28px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* App Icon */}
              <div
                style={{
                  width: "88px",
                  height: "88px",
                  borderRadius: "24px",
                  background: selectedApp.iconBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 12px 30px rgba(0, 0, 0, 0.15)",
                  marginBottom: "20px",
                }}
              >
                {selectedApp.icon}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                <h2 style={{ fontSize: "28px", fontWeight: "900", margin: 0, letterSpacing: "-0.02em", color: "var(--text-main)" }}>
                  {selectedApp.name}
                </h2>
                <span
                  style={{
                    background: selectedApp.status === "Available" ? "rgba(16, 185, 129, 0.15)" : "rgba(99, 102, 241, 0.15)",
                    color: selectedApp.status === "Available" ? "#10b981" : "var(--primary-blue)",
                    border: selectedApp.status === "Available" ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(99, 102, 241, 0.3)",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: "700",
                  }}
                >
                  {selectedApp.version}
                </span>
              </div>

              <p
                style={{
                  fontSize: "15px",
                  color: "var(--text-secondary)",
                  maxWidth: "620px",
                  lineHeight: "1.6",
                  margin: "0 0 28px 0",
                }}
              >
                {selectedApp.tagline}
              </p>

              {/* Download Button */}
              {selectedApp.apkUrl && selectedApp.apkUrl !== "#" ? (
                <a
                  href={selectedApp.apkUrl}
                  download={selectedApp.apkName}
                  onClick={() => handleDownload(selectedApp)}
                  style={{
                    padding: "16px 36px",
                    background: "linear-gradient(135deg, var(--primary-blue) 0%, #8b5cf6 100%)",
                    color: "white",
                    borderRadius: "999px",
                    textDecoration: "none",
                    fontWeight: "700",
                    fontSize: "16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    boxShadow: "0 10px 24px rgba(99, 102, 241, 0.3)",
                    cursor: "pointer",
                  }}
                >
                  <Download size={22} />
                  {downloading ? `Downloading ${selectedApp.name}...` : `Download ${selectedApp.name} APK (${selectedApp.version})`}
                </a>
              ) : (
                <button
                  onClick={() => handleDownload(selectedApp)}
                  style={{
                    padding: "16px 36px",
                    background: "var(--bg-secondary)",
                    color: "var(--text-muted)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "999px",
                    fontWeight: "700",
                    fontSize: "15px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    cursor: "pointer",
                  }}
                >
                  <Clock size={20} />
                  Developer Preview (Release Coming Soon)
                </button>
              )}

              <span style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "12px" }}>
                Size: {selectedApp.apkSize} • Compatible with Android 8.0+
              </span>
            </section>

            {/* App Explanation & Overview */}
            <section
              style={{
                background: "var(--card-bg-solid)",
                borderRadius: "24px",
                border: "1px solid var(--border-color)",
                padding: "28px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <h3 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "16px", color: "var(--text-main)" }}>
                📖 App Explanation & Overview
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px", color: "var(--text-secondary)", lineHeight: "1.7", fontSize: "14.5px" }}>
                <p style={{ margin: 0 }}>
                  <strong style={{ color: "var(--text-main)" }}>{selectedApp.name}</strong> {selectedApp.overview}
                </p>
                {selectedApp.overviewExtra && (
                  <p style={{ margin: 0 }}>
                    {selectedApp.overviewExtra}
                  </p>
                )}
              </div>
            </section>

            {/* Target Users */}
            {selectedApp.userTypes && selectedApp.userTypes.length > 0 && (
              <section
                style={{
                  background: "var(--card-bg-solid)",
                  borderRadius: "24px",
                  border: "1px solid var(--border-color)",
                  padding: "28px",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <h3 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "20px", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "10px" }}>
                  <Users size={22} color="var(--primary-blue)" /> Target Users & Audience
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "16px",
                  }}
                >
                  {selectedApp.userTypes.map((usr, i) => (
                    <div
                      key={i}
                      style={{
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "16px",
                        padding: "18px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        {usr.icon}
                        <h4 style={{ fontSize: "15px", fontWeight: "700", margin: 0, color: "var(--text-main)" }}>{usr.title}</h4>
                      </div>
                      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>{usr.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Features */}
            {selectedApp.features && selectedApp.features.length > 0 && (
              <section
                style={{
                  background: "var(--card-bg-solid)",
                  borderRadius: "24px",
                  border: "1px solid var(--border-color)",
                  padding: "28px",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <h3 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "20px", color: "var(--text-main)" }}>
                  ✨ Core Feature Suite
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "20px",
                  }}
                >
                  {selectedApp.features.map((feat, i) => (
                    <div
                      key={i}
                      style={{
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "20px",
                        padding: "20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "var(--card-bg-solid)", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {feat.icon}
                      </div>
                      <h4 style={{ fontSize: "16px", fontWeight: "700", margin: 0, color: "var(--text-main)" }}>{feat.title}</h4>
                      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Return to App Directory button */}
            <button
              onClick={() => {
                hapticLight();
                setSelectedApp(null);
              }}
              style={{
                padding: "14px",
                borderRadius: "16px",
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                color: "var(--text-main)",
                fontWeight: "700",
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <ArrowLeft size={18} />
              Back to Ecosystem Apps List
            </button>

          </div>
        )}

        {/* Footer */}
        <footer style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "13px", padding: "32px 0 20px 0" }}>
          Expensy Developer Suite • All Ecosystem Apps • All Rights Reserved
        </footer>

      </div>
    </main>
  );
}
