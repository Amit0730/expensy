"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, Zap, Mail, Users, Shield, RefreshCw, Split, Bell, Star, Sparkles, Smartphone, Moon, Sun, Camera, Award, Heart, CheckCircle2, Code2, ExternalLink } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { safeBack } from "../../utils/navigation";
import AppHeader from "../../components/AppHeader";

export default function About() {
    const router = useRouter();
    const { user } = useAuth();

    const features = [
        {
            emoji: "🏆",
            title: "Top 3 Champions Podium & Gamified Community Leaderboard",
            desc: "Experience an esports-grade tournament savings leaderboard featuring an elevated 3D Olympic Podium (🥇 Champion, 🥈 Runner-Up, 🥉 3rd Place) with pedestals, crowns, and medals, plus Community Standings with animated savings retention progress bars, multi-period challenges (This Month, This Year, All-Time), and 5 gamified saver tiers (💎 Diamond, ⚡ Elite, ⭐ Pro, 🎯 Rising, 🌱 Smart)."
        },
        {
            emoji: "👤",
            title: "Enhanced Profile Hub & In-Page Details Editor",
            desc: "Intuitive profile management suite featuring in-page edit flows, phone verification badges, celebratory birthday picker with automatic Zodiac calculation, and stacking-context optimized Save Changes actions."
        },
        {
            emoji: "🧭",
            title: "Dynamic Themed Bottom Navigation System",
            desc: "Expensy's bottom navigation dynamically transforms its visual geometry, tokens, and active indicators according to your selected App UI design language (Minimalism, Neomorphism, Glassmorphism, Claymorphism, Maximalism, Liquid Glass, Bento Grid, Spatial UI) with automatic wallpaper blur adaptation and smart route isolation."
        },
        {
            emoji: "⚡",
            title: "Instant Light ↔ Dark Theme Switching Engine",
            desc: "Zero-delay (<16ms) theme switching architecture utilizing CSS custom properties directly on the document root with non-blocking background Firestore persistence and zero re-render cascade."
        },
        {
            emoji: "📊",
            title: "Segmented AI Analytics & Leaderboard Navigation",
            desc: "Clean segmented top header tabs separating comprehensive financial health metrics (Financial Health Score, Spending Heatmap, Daily Burn Velocity, Month-End Linear Forecast) from the community Smart Savings Leaderboard."
        },
        {
            emoji: "✨",
            title: "Calibrated Ambient AI Chat & Single Capsule Composer",
            desc: "Majestic, calm multi-orb orbital canvas animation with normalized multi-refresh rate playback, paired with a solid single-surface rounded capsule composer on its own dedicated surface."
        },
        {
            emoji: "💜",
            title: "Developer Hub Feedbacks Inbox & Weekly User Prompt",
            desc: "Professional developer-only feedback inbox featuring real-time Firestore sync, category filters, text search, unread badges, and deletion confirmation, powered by a non-intrusive weekly user feedback prompt."
        },
        {
            emoji: "⏰",
            title: "Local Timezone Exact Daily Alarms (5:00 AM & 9:30 PM)",
            desc: "Physical device exact alarm managers scheduling morning Safe-to-Spend daily plans and nightly 5-star discipline review notifications based on real calendar boundaries."
        },
        {
            emoji: "📈",
            title: "11-Section Unified AI Analytics Suite",
            desc: "Comprehensive vertical analytics hub featuring Financial Health Score (6-factor assessment), Spending Heatmap with Indian festival badges, Daily Burn Velocity, Category Breakdown Donut, Auto-generated AI Tips, Smart Savings Leaderboard, Linear Month-End Forecast, Category Projections, Health Breakdown, and Spending Anomalies."
        },
        {
            emoji: "🏆",
            title: "Smart Savings Leaderboard & Free Premium Rewards",
            desc: "Real-time community savings rankings based on percentage of monthly budget saved. Includes privacy opt-in toggle and a 1-tap claim card granting 30 Days of Free Full Premium to Top 3 Savers."
        },
        {
            emoji: "🌊",
            title: "Realistic 3D Shallow Water & Liquid Glass Physics",
            desc: "The phone screen behaves like a shallow glass tray holding real liquid. A 64-node coupled wave simulation responds in real-time to physical phone tilt (DeviceOrientationEvent), angular velocity inertia sloshing, accelerometer shake, and capillary touch ripples."
        },
        {
            emoji: "🖼️",
            title: "Global Custom Gallery Wallpapers",
            desc: "Upload any personal photo from your gallery to become your global application background with frosted glassmorphic card translucency, adjustable blur filters, and high-contrast readability overlays."
        },
        {
            emoji: "⚡",
            title: "Zero-Delay Instant Navigation Architecture",
            desc: "Engineered for instantaneous route transitions with frame-0 cached rendering, memoized React context trees, and fire-and-forget background cloud sync."
        },
        {
            emoji: "🎙️",
            title: "Voice & AI Expense Entry",
            desc: "Speak or type expenses naturally (e.g. 'Spent ₹450 at Domino\\'s yesterday via UPI'). Our natural-language engine parses amount, merchant, category, and date instantly without manual input."
        },
        {
            emoji: "📸",
            title: "AI Smart Bill Scanner (Receipt OCR)",
            desc: "Extracts genuine purchased line items with quantities, unit prices, and totals on-device via Google ML Kit OCR and Gemini Vision fallback. Features calendar-month quotas (Free: 3/mo, AI & Smart: 5/mo, Full Premium: 50/mo)."
        },
        {
            emoji: "🎨",
            title: "8 Radical App UI Design Languages",
            desc: "Customizable visual design systems: Minimalism, Neomorphism, Glassmorphism, Claymorphism, Maximalism, Liquid Glass, Bento Grid, and Spatial UI. Seamlessly transform the entire app's look and tactile feel without altering any data, numbers, or features."
        },
        {
            emoji: "👤",
            title: "Smart Profile Customization & Dual Photo Priority",
            desc: "Upload custom high-definition profile pictures with built-in interactive pan/zoom cropping. Automatically preserves your Google profile photo as an intelligent fallback."
        },
        {
            emoji: "📱",
            title: "Mobile Phone Number SMS Verification",
            desc: "Optional 10-digit mobile phone linking with secure one-time password (OTP) verification for enhanced account authenticity and multi-device identity recovery."
        },
        {
            emoji: "🎂",
            title: "Celebratory Birthday Calendar & Zodiac Engine",
            desc: "Interactive Date of Birth wheel picker that automatically computes your astrological Zodiac sign and highlights your birthday with festive cake tiles across your spending heatmap calendar."
        },
        {
            emoji: "🛡️",
            title: "Safe-to-Spend™ Mathematical Pacing",
            desc: "Calculates your exact daily spending allowance dynamically with centered arithmetic breakdown modals, factoring in remaining monthly budget, upcoming subscriptions, and active savings goals."
        },
        {
            emoji: "🔑",
            title: "Single Google Sign-In & Instant Account Restore",
            desc: "Streamlined single Google account chooser without duplicate dialogs. Uses canonical Firebase Auth UID (`users/{firebaseAuthUid}`) to ensure 100% of your cloud records, photos, and budgets restore upon reinstallation."
        },
        {
            emoji: "💳",
            title: "Razorpay Indian UPI & Instant Activation",
            desc: "Seamless UPI Intent, UPI QR, and Netbanking payments with Google Pay, PhonePe, Paytm, and BHIM for instant membership activation."
        },
        {
            emoji: "🚪",
            title: "Deterministic App Startup Gate",
            desc: "Zero-flicker cold launch displaying the animated greeting immediately while background authentication, caches, and high-definition avatars resolve seamlessly."
        },
        {
            emoji: "🛡️",
            title: "Real Native Device Permissions",
            desc: "Direct integration with Android and iOS system permission dialogs for Camera and Notifications — accurately querying and respecting physical device settings."
        },
        {
            emoji: "🧭",
            title: "Interactive Guided Home Tour",
            desc: "One-time guided walkthrough upon first Home entry detailing budget pacing, loan ledgers, visual graphs, and instant entry logging."
        },
        {
            emoji: "🌅",
            title: "5:00 AM Morning AI Daily Budget Plan",
            desc: "Calculates remaining monthly allowance, days left, and Safe-to-Spend pacing directly to your mobile tray so you can plan before spending."
        },
        {
            emoji: "🌙",
            title: "9:30 PM Night Daily Review & Score",
            desc: "Nightly review evaluating daily spending against budget targets with a 5-star financial discipline score and personalized evening reflection."
        },
        {
            emoji: "🤖",
            title: "CFP-Grade Expensy AI Financial Advisor (6 Modes)",
            desc: "Stateless, context-aware financial intelligence with zero fake or fallback demo data. Features 6 specialized advisor modes (💡 Coach, 📊 Analysis, 💰 Affordability, 🤝 Loans & Debt, 📈 Portfolio, 🎯 Planner) with dynamic situational prompts generated directly from your live numbers."
        },
        {
            emoji: "🏛️",
            title: "Total Net Worth & Multi-Asset Hub",
            desc: "Aggregates bank cash reserves, stocks, crypto, mutual funds, and gold, subtracting active loans to compute live Net Worth in real-time."
        },
        {
            emoji: "👥",
            title: "Split Bills, Dodger Groups & UPI Pay",
            desc: "Create shared family & roommate groups with equal split or custom Dodge contributions, with one-tap UPI settlement links."
        },
        {
            emoji: "🎯",
            title: "Category Budgets & Threshold Warnings",
            desc: "Define custom monthly caps per category with visual 80% amber warnings and 100%+ breach alert badges."
        },
        {
            emoji: "☁️",
            title: "Offline-First with Multi-Device Sync",
            desc: "Instant zero-delay local device saves with background Firebase Firestore sync, multi-device consolidation, and pull-to-refresh force sync."
        },
        {
            emoji: "📄",
            title: "Financial PDF Export Engine",
            desc: "Export full financial reports, payment receipts, and payment history ledgers as printable PDFs — all generated locally on your device without any external server."
        },
        {
            emoji: "🔒",
            title: "Privacy & Data Center",
            desc: "Generate clean printable PDF statements, export full JSON data backups, and restore financial records seamlessly with strict account matching isolation."
        },
        {
            emoji: "✨",
            title: "Dynamic Membership App Icons",
            desc: "Active paid members automatically unlock the exclusive Expensy Premium launcher app icon on their device home screen. Seamlessly restores to the standard icon if membership expires."
        },
        {
            emoji: "🎂",
            title: "Birthday & Indian Festival Calendar",
            desc: "Spending heatmap with Indian festival themes and a dual red-blue border for today's date, plus celebratory cake indicators for your birthday."
        },
        {
            emoji: "📳",
            title: "Native LRA Haptic Feedback Engine",
            desc: "Subtle, tactile vibration feedback on meaningful interactions — powered by Android's native Linear Resonant Actuator (LRA) engine and iOS Taptic Engine with user toggle control."
        },
        {
            emoji: "🌊",
            title: "3D Fluid Glass & Liquid Live Background",
            desc: "Ultra-smooth, Apple-grade translucent liquid glass background with multi-layer fluid dynamics, interactive touch ripples, and mobile gyroscope parallax tilt."
        },
        {
            emoji: "🔍",
            title: "Developer App Data Inspector",
            desc: "Master Developer inspector for viewing live registered accounts, real-time presence indicators, financial health summaries, AI quotas, and granting/revoking memberships."
        },
        {
            emoji: "💬",
            title: "Direct 1-on-1 Developer Chat",
            desc: "Premium members get a private encrypted messaging channel directly to the developer with photo sharing support. Contact Expensy support without leaving the app."
        }
    ];

    return (
        <main style={{
            padding: "20px",
            paddingTop: "calc(env(safe-area-inset-top) + 20px)",
            minHeight: "100vh",
            backgroundColor: "var(--bg-color)",
            color: "var(--text-main)",
            paddingBottom: "calc(env(safe-area-inset-bottom, 40px) + 60px)"
        }}>
            {/* Global Rounded Top Header */}
            <AppHeader
                title="About Expensy"
                subtitle="App version & core design architecture"
                backHref="/profile"
                maxWidth="600px"
            />

            {/* App Hero Badge */}
            <div style={{
                background: "linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(139, 92, 246, 0.06))",
                border: "1px solid rgba(99, 102, 241, 0.2)",
                borderRadius: "24px",
                padding: "24px 20px",
                textAlign: "center",
                marginBottom: "24px"
            }}>
                <div style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "18px",
                    background: "linear-gradient(135deg, var(--primary-blue), #8b5cf6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 12px",
                    boxShadow: "0 8px 20px rgba(99, 102, 241, 0.3)"
                }}>
                    <Sparkles size={28} color="#ffffff" />
                </div>

                <h2 style={{ fontSize: "20px", fontWeight: "900", margin: "0 0 4px", color: "var(--text-main)" }}>
                    Expensy
                </h2>
                <p style={{ fontSize: "13px", color: "var(--primary-blue)", fontWeight: "700", margin: "0 0 10px" }}>
                    Your Personal Financial Companion
                </p>
                <div style={{ display: "inline-flex", gap: "8px", alignItems: "center", background: "var(--card-bg)", padding: "4px 12px", borderRadius: "12px", border: "1px solid var(--border-color)" }}>
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)" }}>Version 1.2.9</span>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Production Build 2026.09.05</span>
                </div>
            </div>

            {/* Core Philosophy Section */}
            <div style={{
                background: "var(--card-bg)",
                borderRadius: "20px",
                padding: "18px 20px",
                border: "1px solid var(--border-color)",
                marginBottom: "20px",
                boxShadow: "var(--shadow-sm)"
            }}>
                <h3 style={{ fontSize: "15px", fontWeight: "800", margin: "0 0 10px", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Shield size={18} color="var(--primary-blue)" /> Core Design Philosophy
                </h3>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.6", margin: "0 0 12px" }}>
                    Expensy was crafted to solve the frustration of slow, bloated, ad-ridden expense trackers. We operate on three fundamental principles:
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ background: "var(--bg-secondary)", padding: "12px", borderRadius: "14px" }}>
                        <strong style={{ fontSize: "13px", color: "var(--text-main)" }}>⚡ 1. Local-First & Zero Latency</strong>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>All transactions save directly to your phone first without waiting for network responses.</p>
                    </div>
                    <div style={{ background: "var(--bg-secondary)", padding: "12px", borderRadius: "14px" }}>
                        <strong style={{ fontSize: "13px", color: "var(--text-main)" }}>🔒 2. Privacy by Default</strong>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>Zero SMS parsing, zero contact uploads, zero data selling, and stateless AI receipt processing.</p>
                    </div>
                    <div style={{ background: "var(--bg-secondary)", padding: "12px", borderRadius: "14px" }}>
                        <strong style={{ fontSize: "13px", color: "var(--text-main)" }}>🎯 3. Deterministic Mathematics</strong>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>Safe-to-Spend calculations use exact calendar math — zero guesswork or hallucinated numbers.</p>
                    </div>
                </div>
            </div>

            {/* Key Features Grid */}
            <div style={{ marginBottom: "20px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "800", margin: "0 0 12px", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Zap size={18} color="#f59e0b" /> Key Features
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
                    {features.map((feat, idx) => (
                        <div 
                            key={idx}
                            style={{
                                background: "var(--card-bg)",
                                borderRadius: "16px",
                                padding: "14px 16px",
                                border: "1px solid var(--border-color)",
                                display: "flex",
                                alignItems: "flex-start",
                                gap: "12px"
                            }}
                        >
                            <span style={{ fontSize: "20px", flexShrink: 0 }}>{feat.emoji}</span>
                            <div>
                                <strong style={{ fontSize: "13.5px", color: "var(--text-main)", display: "block", marginBottom: "2px" }}>
                                    {feat.title}
                                </strong>
                                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>
                                    {feat.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Future Updates & Roadmap */}
            <div style={{
                background: "var(--card-bg)",
                borderRadius: "20px",
                padding: "18px 20px",
                border: "1px solid var(--border-color)",
                marginBottom: "20px",
                boxShadow: "var(--shadow-sm)"
            }}>
                <h3 style={{ fontSize: "15px", fontWeight: "800", margin: "0 0 10px", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Sparkles size={18} color="#8b5cf6" /> Upcoming Features &amp; Roadmap
                </h3>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)", lineHeight: "1.5", margin: "0 0 12px" }}>
                    Expensy is continuously evolving. Here is what we are building for future releases:
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {[
                        { title: "📊 Automated CSV & PDF Bank Statement Parser", desc: "Import and auto-categorize month-long bank statements with high-precision on-device heuristics." },
                        { title: "👥 Advanced Group Expense Auto-Settlements", desc: "Automated UPI payment links with deep-linking directly into PhonePe, Google Pay, and Paytm." },
                        { title: "💱 Multi-Currency & Live Exchange Engine", desc: "Seamless real-time cross-border currency conversion across 30+ fiat currencies." },
                        { title: "⌚ WearOS & Apple Watch Quick Tile", desc: "Log one-tap voice expenses and check Safe-to-Spend pacing directly from your wrist." },
                        { title: "👨‍👩‍👧‍👦 Family Sub-Budgets & Shared Ledger 2.0", desc: "Granular allowance controls and shared household budgets with real-time multi-user sync." },
                        { title: "📑 Tax Estimation & Section 80C/D Deductions Planner", desc: "Indian tax regime comparison (Old vs. New) based on logged investments and healthcare." },
                        { title: "🖥️ Desktop Companion & Web Portal", desc: "Full-screen keyboard-accelerated data ledger and deep reporting analytics." }
                    ].map((item, idx) => (
                        <div key={idx} style={{ background: "var(--bg-secondary)", padding: "10px 12px", borderRadius: "12px", border: "1px solid var(--border-color)" }}>
                            <strong style={{ fontSize: "12.5px", color: "var(--text-main)", display: "block" }}>{item.title}</strong>
                            <p style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "2px 0 0" }}>{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Developer & Support Contact */}
            <div style={{
                background: "var(--card-bg)",
                borderRadius: "20px",
                padding: "18px 20px",
                border: "1px solid var(--border-color)",
                marginBottom: "20px",
                textAlign: "center"
            }}>
                <p style={{ fontSize: "13px", fontWeight: "700", margin: "0 0 4px", color: "var(--text-main)" }}>
                    Developed & Maintained by
                </p>
                <p style={{ fontSize: "15px", fontWeight: "900", margin: "0 0 8px", color: "var(--primary-blue)" }}>
                    Amit Kumar Singh
                </p>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 14px" }}>
                    Support: <a href="mailto:expensysupport@gmail.com" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>expensysupport@gmail.com</a>
                </p>
            </div>

            {/* Footer Navigation */}
            <div style={{ textAlign: "center", marginTop: "24px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "center", gap: "16px", fontSize: "12px" }}>
                    <Link href="/support" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Help & Support</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/privacy" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Privacy Policy</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/terms" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Terms of Service</Link>
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                    © {new Date().getFullYear()} Expensy. All rights reserved.
                </p>
            </div>
        </main>
    );
}
