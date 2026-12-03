"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { 
  ArrowLeft, Mail, HelpCircle, Sparkles, Bell, Calendar, User, Shield, 
  CreditCard, RefreshCw, Camera, Users, Landmark, Search, Copy, Check, 
  Crown, Bug, MessageSquare, ExternalLink, ChevronDown, ChevronUp, AlertCircle, Lock
} from "lucide-react";
import Button from "../../components/Button";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useRouter } from "next/navigation";
import { safeBack } from "../../utils/navigation";
import { getUserSubscriptionDetails } from "../../utils/entitlements";
import AppHeader from "../../components/AppHeader";

export default function Support() {
    const router = useRouter();
    const { user } = useAuth();
    const { showToast } = useData();
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedEmail, setCopiedEmail] = useState("");
    const [expandedFaqIndex, setExpandedFaqIndex] = useState(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Subscription status
    const subDetails = useMemo(() => getUserSubscriptionDetails(user), [user]);
    const isPremiumActive = mounted && subDetails.tier === "premium" && !subDetails.isCancelled;

    const handleEmailClick = (email, subject = "", body = "") => {
        try {
            navigator.clipboard.writeText(email);
            setCopiedEmail(email);
            setTimeout(() => setCopiedEmail(""), 3000);
            if (showToast) showToast("Email Copied", `${email} copied to clipboard.`);
        } catch (_) {}

        let mailtoUrl = `mailto:${email}`;
        const params = [];
        if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
        if (body) params.push(`body=${encodeURIComponent(body)}`);
        if (params.length > 0) mailtoUrl += `?${params.join("&")}`;
        
        window.location.href = mailtoUrl;
    };

    // Premium Direct Support Email Composer
    const handlePremiumSupportClick = () => {
        const email = "expensysupport@gmail.com";
        const subject = "Expensy Priority Premium Support — [Issue / Inquiry]";
        const userEmail = user?.email || "Not specified";
        const now = new Date().toISOString();
        const body = `Hi Expensy Team,\n\n[Please describe your issue, question, or feature inquiry here]\n\n───────────────────────────────────\nDiagnostic Context (Safe & Non-Sensitive):\n• App Version: v1.2.9 (Latest)\n• Membership Tier: Full Premium (Active)\n• Account Email: ${userEmail}\n• Device Platform: Web / Android\n• Timestamp: ${now}\n───────────────────────────────────`;
        handleEmailClick(email, subject, body);
    };

    // General Bug Report Email Composer
    const handleBugReportClick = () => {
        const email = "expensysupport@gmail.com";
        const subject = "Expensy Bug Report — [Brief Description]";
        const now = new Date().toISOString();
        const body = `Hi Expensy Support Team,\n\nIssue Summary:\n[What happened?]\n\nSteps to Reproduce:\n1. \n2. \n3. \n\nExpected Behavior:\n[What did you expect to happen?]\n\n───────────────────────────────────\nDevice Diagnostics:\n• App Version: v1.2.9 (Latest)\n• Platform: ${typeof navigator !== "undefined" ? navigator.userAgent : "Mobile"}\n• Timestamp: ${now}\n───────────────────────────────────`;
        handleEmailClick(email, subject, body);
    };

    // Feedback & Feature Request Composer
    const handleFeedbackClick = () => {
        const email = "expensysupport@gmail.com";
        const subject = "Expensy Feedback / Feature Request";
        const body = `Hi Expensy Team,\n\nI would love to share the following feedback / feature request:\n\n• What I like: \n• What could be improved: \n• Feature I'd love to see: \n`;
        handleEmailClick(email, subject, body);
    };

    const categories = [
        { id: "all", label: "All Topics" },
        { id: "getting-started", label: "Getting Started 🚀" },
        { id: "analytics", label: "AI Analytics & Leaderboard 📊" },
        { id: "ui-customization", label: "UI Design & Styles 🎨" },
        { id: "safe-to-spend", label: "Safe to Spend 🛡️" },
        { id: "ai", label: "Expensy AI 🤖" },
        { id: "notifications", label: "Daily Plans & Alarms 🔔" },
        { id: "membership", label: "Membership & Plans 👑" },
        { id: "premium-features", label: "Premium Features ✨" },
        { id: "feedback", label: "Feedback & Developer Hub 💜" },
        { id: "privacy", label: "Privacy & Data 🔒" },
    ];

    const faqItems = [
        // ── Getting Started ──
        {
            category: "getting-started",
            q: "How do I add an expense?",
            a: "Tap the elevated floating '+' button on the navigation bar. Enter the item name, amount, category, and date. You can also tap the camera icon to snap a physical receipt for instant auto-fill."
        },
        {
            category: "getting-started",
            q: "How do I add income?",
            a: "Navigate to Profile > Income Tracker or tap on the Income section on your Dashboard. Tap '+ Add Income', choose the source (Salary, Freelance, Business, Investment, Gift, or Other), specify the amount, and tap Save."
        },
        {
            category: "getting-started",
            q: "How do I edit or delete a transaction?",
            a: "Go to the Expenses tab. Tap the pencil icon ✏️ on any transaction to rename it, or swipe / tap the red trash can 🗑️ icon to delete it. Deleted transactions immediately recalculate your monthly budget."
        },
        {
            category: "getting-started",
            q: "How do category budgets work?",
            a: "You can assign custom monthly spend limits to categories like Food, Travel, Shopping, Bills, and Fuel. When your spending reaches 80%, you get a warning alert; at 100%, the category turns red."
        },
        {
            category: "getting-started",
            q: "How do I create a savings goal?",
            a: "Go to the Savings tab from your Dashboard. Tap '+ New Savings Goal', enter the target amount, target deadline, and monthly deposit goal. Expensy calculates your required monthly and daily savings pacing automatically."
        },
        {
            category: "getting-started",
            q: "How do I set my birthday in the app?",
            a: "Go to Profile → Edit Profile (or Account & Settings → Manage Profile). Scroll down below the phone number verification field to find 'Your Birthday'. Set the date and tap 'Save Changes'. A 🎂 cake tile will appear on your spending calendar on your birthday every year."
        },

        // ── AI Analytics & Leaderboard ──
        {
            category: "analytics",
            q: "What is included on the AI Analytics page?",
            a: "The AI Analytics page is a complete 11-section financial intelligence dashboard: 1. Financial Health Score (6-factor evaluation), 2. Spending Heatmap with Indian festival and birthday badges, 3. Total Spent Summary Card with period comparisons, 4. Spending by Date (Daily Burn Velocity), 5. Category Breakdown Donut, 6. Auto-generated AI Tips & Insights, 7. Smart Savings Leaderboard, 8. Month-End Linear Spend Forecast, 9. Category-Wise Spending Projections, 10. Financial Health Score Detailed Points Breakdown, and 11. Unusual Spending Outliers."
        },
        {
            category: "analytics",
            q: "How is the Financial Health Score calculated?",
            a: "Your Financial Health Score (0-100 pts) assesses 6 key pillars: Budget Adherence (30 pts), Savings Rate (25 pts), Spending Consistency (15 pts), Expense-to-Income Ratio (15 pts), Subscription Burden (10 pts), and Debt/Loan Health (5 pts). Tapping the card opens a detailed breakdown with actionable advice."
        },
        {
            category: "analytics",
            q: "How does the Smart Savings Leaderboard work?",
            a: "The Leaderboard ranks participating Expensy users based on the percentage of their budget saved during the selected period. Ranking is 100% privacy-safe: your private transaction descriptions, notes, and individual merchant details are never shared. You can enable or disable your leaderboard presence at any time using the opt-in toggle."
        },
        {
            category: "analytics",
            q: "What is the Top 3 Champions Olympic Podium?",
            a: "The Top 3 Champions Podium is an esports-grade tournament stage at the top of the Leaderboard. The #1 Gold Champion is elevated on a 96px pedestal with a glowing crown 👑, flanked by the #2 Silver Runner-Up 🥈 (72px pedestal) and #3 Bronze 🥉 (56px pedestal). It displays each champion's savings rate and spending."
        },
        {
            category: "analytics",
            q: "Are the participants on the Leaderboard real users?",
            a: "Yes, 100%! All participants on the Leaderboard are genuine, registered Expensy community accounts synchronized directly in real-time from our database. Expensy strictly never uses fake, bot, or fabricated mock user data. Accounts are deduplicated by email to ensure accurate community representation."
        },
        {
            category: "analytics",
            q: "What do the Gamified Saver Tiers and Progress Bars represent?",
            a: "Savers in the Community Standings earn recognized tier badges: 💎 Diamond Saver (≥95% saved), ⚡ Elite Saver (≥80%), ⭐ Pro Saver (≥60%), 🎯 Rising Saver (≥40%), and 🌱 Smart Saver (<40%). The smooth gradient progress bar under each user visually charts their budget retention rate in real-time."
        },
        {
            category: "analytics",
            q: "How do I claim 30 Days of Free Full Premium from the Leaderboard?",
            a: "If you rank in the Top 3 Savers (#1, #2, or #3) on the Smart Savings Leaderboard for the active period, a glowing '🎁 You've Earned Free Premium!' card will appear automatically above the leaderboard list. Simply tap 'Claim Free Membership — 30 Days' to instantly activate Full Premium status on your account!"
        },
        {
            category: "getting-started",
            q: "How do I edit my Name, verify Phone, and set Birthday in Profile Details?",
            a: "Open Profile and tap your user profile card or navigate to Profile Details. Here you can edit your Full Name, link and verify your 10-digit mobile number with SMS OTP, and pick your Date of Birth to calculate your astrological Zodiac sign. Tap the prominent 'Save Changes' button at the bottom of the card to save."
        },
        {
            category: "analytics",
            q: "What is the Month-End Spend Forecast?",
            a: "The Month-End Forecast uses a linear velocity model based on your daily burn rate (total spending ÷ current day of the month) projected over the total days in the month. It tells you whether you are on track to save money or likely to exceed your budget, along with category-by-category projections."
        },

        // ── UI Design & Styles ──
        {
            category: "ui-customization",
            q: "What is App UI Customization?",
            a: "App UI Customization allows you to transform the visual presentation and tactile design language of Expensy into one of 8 distinct design systems: Minimalism (Default), Neomorphism, Glassmorphism, Claymorphism, Maximalism, Liquid Glass, Bento Grid, and Spatial UI. It reskins all cards, surfaces, buttons, and navigation without altering any data, numbers, or features."
        },
        {
            category: "ui-customization",
            q: "How do I preview and apply a UI design style?",
            a: "Go to Profile → Personalization Hub → App UI Customization. Tap any design style to preview it live. Non-members can preview all 8 styles; active Premium members can tap 'Apply UI Style' to persist their selection across all app screens."
        },
        {
            category: "ui-customization",
            q: "How does the 3D Live Background (Liquid Glass) work?",
            a: "The 3D Live Background turns your device into a shallow glass tray holding real water. Using your phone's gyroscope (DeviceOrientationEvent) and accelerometer, the water flows towards the low side when tilted, sloshes with physical inertia upon rotation, shakes with device motion, and produces expanding capillary ripples when you tap the glass."
        },
        {
            category: "ui-customization",
            q: "How do I set a Custom Gallery Wallpaper?",
            a: "Go to Profile → Personalization Hub → Theme & Custom Wallpaper. Tap 'Upload Photo from Gallery' to select your photo. It instantly applies behind the frosted glass interface. You can also toggle the 'Wallpaper Glass Blur' switch for enhanced readability."
        },
        {
            category: "ui-customization",
            q: "How do I reset my UI style to default?",
            a: "In Profile → Personalization Hub → App UI Customization, tap the 'Reset to Default' button in the header (or select Minimalism and tap Apply) to instantly restore the default visual system."
        },
        {
            category: "ui-customization",
            q: "Does changing the UI style affect my expenses or account?",
            a: "Never! The UI customization engine operates 100% on the presentation layer. Your transactions, categories, budgets, cloud synchronization, and account settings remain completely untouched."
        },
        {
            category: "ui-customization",
            q: "How does the Dynamic Themed Bottom Navigation work?",
            a: "Expensy's bottom navigation changes its visual layout, active indicators, and glassmorphic translucency dynamically based on your chosen App UI design language in Profile → Personalization Hub → App UI Customization. On screens like AI Chat, the bottom navigation automatically hides for a distraction-free conversational experience."
        },
        {
            category: "ui-customization",
            q: "How fast is Light and Dark theme switching?",
            a: "Theme switching in Expensy is effectively instantaneous (less than 16ms). Because styles are applied directly to root CSS variables without re-mounting the component tree or waiting for network round-trips, there is zero screen delay, flicker, or lag."
        },
        {
            category: "analytics",
            q: "Why are AI Analytics and the Leaderboard divided into header tabs?",
            a: "To ensure an uncluttered experience, the header at the top of /analytics features two segmented tabs: [ 📊 AI Analytics ] for your private financial health metrics (score, spending heatmap, daily burn velocity, month-end forecast) and [ 🏆 Leaderboard ] for community savings rankings and claiming 30 Days of Free Full Premium."
        },

        // ── User Feedback & Developer Hub ──
        {
            category: "feedback",
            q: "How do I send feedback, bug reports, or feature requests?",
            a: "You can send feedback at any time! Expensy prompts users once weekly with a polite in-app feedback dialog, or you can submit directly whenever you encounter an issue. Tap 'Write Feedback', pick a category (Bug, Feature Request, UI/Design, Performance, AI, Expense Tracking, or Other), provide a 1-5 star rating, and describe your thoughts. Submissions are delivered straight to the developer's inbox in real-time."
        },
        {
            category: "feedback",
            q: "What is the Developer Hub and how does it work?",
            a: "The Developer Hub is an administrative portal and direct support interface. For users, it connects you to private 1-on-1 developer messaging (Full Premium). For the master developer, it provides a comprehensive live inbox to review user feedback, mark items as read, filter by category, and review bug reports."
        },

        // ── Safe to Spend ──
        {
            category: "safe-to-spend",
            q: "What is Safe to Spend?",
            a: "Safe to Spend is a deterministic financial pacing indicator. It calculates exactly how much money you can spend each day for the rest of the month without exceeding your monthly budget or neglecting upcoming subscriptions."
        },
        {
            category: "safe-to-spend",
            q: "How is my daily Safe-to-Spend amount calculated?",
            a: "Formula: (Remaining Budget - Upcoming Subscriptions - Savings Obligations) ÷ Remaining Days in the Month. All calculations use exact calendar math (accounting for leap years and 28, 29, 30, or 31 day months)."
        },
        {
            category: "safe-to-spend",
            q: "Why did my Safe-to-Spend amount change?",
            a: "Your daily limit adjusts dynamically when you log an expense, add an upcoming subscription, change your monthly budget, or as each day passes."
        },
        {
            category: "safe-to-spend",
            q: "Does Safe to Spend guarantee that I can afford something?",
            a: "No. Safe to Spend is a budgeting and planning guide based strictly on the numbers you enter. It is not financial or accounting advice and does not account for external bank transactions not logged in the app."
        },

        // ── Expensy AI ──
        {
            category: "ai",
            q: "What does Expensy AI do?",
            a: "Expensy AI provides AI Smart Bill & Receipt Scanning (OCR + line-item extraction), Voice & AI Expense Entry (natural language speech/text), CFP-Grade Financial Advisor (6 specialized modes), smart categorization, and spending pacing summaries."
        },
        {
            category: "ai",
            q: "What are the 6 CFP-Grade AI Advisor Modes?",
            a: "Expensy includes 6 specialized advisor modes: 💡 Coach (discipline & habit building), 📊 Analysis (spending breakdown & velocity), 💰 Affordability (purchasing decisions based on Safe-to-Spend), 🤝 Loans & Debt (payoff strategies & interest impact), 📈 Portfolio (asset allocation & net worth pacing), and 🎯 Planner (milestone savings & runway projections). Each mode provides dynamic situational prompts generated directly from your live financial numbers."
        },
        {
            category: "ai",
            q: "How does the AI Bill Scanner work?",
            a: "When you snap a receipt, on-device Google ML Kit OCR extracts text rows locally. Google Gemini Vision processes the receipt statelessly to parse purchased items, unit prices, quantities, and line totals into an editable form."
        },
        {
            category: "ai",
            q: "How does Voice & AI Expense Entry work?",
            a: "You can speak or type in natural language (e.g. 'Spent ₹450 at Domino\\'s yesterday via UPI'). The AI extracts the merchant, amount, category, payment method, and date automatically. Available for Free (2 entries/month) and Full Premium (30 entries/month)."
        },
        {
            category: "ai",
            q: "What are the monthly AI usage limits and when do they reset?",
            a: "AI Bill Scanner: Free = 3/month, AI & Smart = 5/month, Full Premium = 50/month. Voice & AI Expense Entry: Free = 2/month, AI & Smart = Locked (0/month), Full Premium = 30/month. AI Chats: Free = 5/month, AI & Smart = 30/month, Full Premium = 100/month. All quotas reset automatically on the 1st of every calendar month."
        },
        {
            category: "ai",
            q: "Does a failed scan or cancelled entry consume my quota?",
            a: "Never! Expensy counts ONLY successful operations. If you cancel, if the camera fails, or if a receipt cannot be recognized, 0 quota is deducted."
        },
        {
            category: "ai",
            q: "Can Expensy AI make mistakes?",
            a: "Yes. While arithmetic calculations in Expensy are 100% mathematical, AI natural-language suggestions and receipt extractions may occasionally misread blurry bills. You can always review and edit parsed items before saving."
        },
        {
            category: "ai",
            q: "What financial information is processed by AI?",
            a: "Only summarized aggregates (totals, category counts) and the receipt images you choose to scan are processed statelessly. Passwords, bank credentials, or sensitive secrets are never requested or processed."
        },

        // ── Notifications ──
        {
            category: "notifications",
            q: "How do 5:00 AM Morning Budget Plans work?",
            a: "At 5:00 AM, Expensy evaluates your remaining budget and remaining days to send an actionable daily spend cap directly to your notification tray so you can plan your day before making purchases."
        },
        {
            category: "notifications",
            q: "How does the 9:30 PM Night Daily Review work?",
            a: "At 9:30 PM, you receive a nightly recap comparing today's spending against your daily cap, along with a 5-star discipline rating and a peaceful good-night message."
        },
        {
            category: "notifications",
            q: "How do I customize or disable notifications?",
            a: "Go to Profile > Notification Settings. You can toggle 5:00 AM Morning Plans, 9:30 PM Night Reviews, Weekly Summaries, and Threshold Warnings on or off individually."
        },

        // ── Membership ──
        {
            category: "membership",
            q: "What is included in Free (₹0)?",
            a: "Full manual expense and income tracking, visual charts, category breakdowns, split bills with friends, basic loan ledger, bank cash tracking, offline data storage, 3 AI Bill Scans/month, and 2 Voice & AI Expense Entries/month."
        },
        {
            category: "membership",
            q: "What is included in AI & Smart (₹29/month)?",
            a: "Everything in Free plus 100% Ad-Free Experience (NO ADS), 5 AI Bill Scans/month, 30 AI chats/month, 5:00 AM Daily Plan & Safe-to-Spend limit, night review scores, proactive budget breach alerts, and Smart SMS & Bank/UPI Intelligence."
        },
        {
            category: "membership",
            q: "What is included in Full Premium (₹249/year)?",
            a: "Everything in AI & Smart plus 50 AI Bill Scans/month, 30 Voice & AI Expense Entries/month, 100 AI chats/month, Total Net Worth & Multi-Asset Hub, multi-device cloud backup & sync, 8 customizable UI design languages, and priority direct developer support."
        },
        {
            category: "membership",
            q: "How do I pay with UPI (Google Pay, PhonePe, Paytm)?",
            a: "Go to Profile → Membership Plans, select your desired tier, and tap 'Proceed to Payment'. The Razorpay checkout will present UPI Intent (one-tap open in GPay, PhonePe, Paytm) and UPI QR options alongside Netbanking."
        },
        {
            category: "membership",
            q: "How do I cancel my membership renewal?",
            a: "Go to Profile > Membership Plans. Scroll down to 'Cancel Membership Renewal' and tap Cancel. Your renewal is stopped, and you retain 100% of your paid benefits until your billing expiry date."
        },
        {
            category: "membership",
            q: "Will cancelling or changing plans delete my data?",
            a: "Never! Expensy guarantees Zero Data Loss. Cancelling renewal or changing tiers will NEVER delete your logged expenses, income, categories, loans, birthday settings, or history."
        },

        // ── Privacy & Data ──
        {
            category: "privacy",
            q: "Will my data come back if I uninstall and reinstall the app?",
            a: "Yes! As long as you sign in with the exact same Google/Firebase account, 100% of your cloud-saved expenses, budgets, profile photo, categories, and settings will automatically restore seamlessly."
        },
        {
            category: "privacy",
            q: "How does Google Sign-In work in Expensy?",
            a: "Expensy uses a streamlined Google Sign-In flow with exactly ONE account chooser dialog. After selecting your account, you are securely authenticated via Firebase with zero duplicate dialogs or popups."
        },
        {
            category: "privacy",
            q: "Does Expensy read SMS, access contacts, or read call logs?",
            a: "No! Expensy NEVER reads your personal SMS messages, NEVER accesses your phone contacts, and NEVER accesses call logs. We collect only what you explicitly enter."
        },
        {
            category: "privacy",
            q: "Where is my financial data stored?",
            a: "Your data is stored locally on your device (IndexedDB & LocalStorage) for instant zero-latency access, and securely synchronized to Google Firebase Firestore under your encrypted account."
        },
        {
            category: "privacy",
            q: "How do I export my financial data or generate a PDF report?",
            a: "Go to Profile → Privacy & Data. Tap 'Export Printable PDF Statement' to preview, print, or share a clean financial statement. You can also export a Full Portable Backup (.json) or a Spreadsheet (.csv) directly to your device downloads or cloud drive with native share support."
        },
        {
            category: "privacy",
            q: "How does In-App Auto-Sync work?",
            a: "In Profile → Privacy & Data, tap 'Auto-Sync & Restore Data Now'. Expensy automatically synchronizes and consolidates all your offline device transactions with your cloud account in a single tap without requiring manual file picker navigation."
        },
        {
            category: "privacy",
            q: "How does Haptic Feedback work?",
            a: "Haptic feedback provides subtle, tactile vibration feedback on button taps, theme changes, expense saving, and scanner results. You can toggle it ON or OFF anytime in Profile → Haptic Feedback."
        },
        {
            category: "privacy",
            q: "How do I permanently delete my account data?",
            a: "Go to Profile → Delete Account Data (or inside Privacy & Data). Confirming deletion permanently wipes all local storage, IndexedDB caches, and Firestore cloud records."
        },
        {
            category: "privacy",
            q: "Is my birthday data private?",
            a: "Your birthday is stored in your account profile and is only visible to you and the app developer (in the developer admin dashboard). It is never shared with advertisers or third-party data brokers."
        }
    ];

    const filteredFaqs = useMemo(() => {
        return faqItems.filter(item => {
            const matchesCat = selectedCategory === "all" || item.category === selectedCategory;
            const matchesSearch = searchQuery.trim() === "" || 
                item.q.toLowerCase().includes(searchQuery.toLowerCase()) || 
                item.a.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCat && matchesSearch;
        });
    }, [selectedCategory, searchQuery]);

    const toggleFaq = (index) => {
        setExpandedFaqIndex(expandedFaqIndex === index ? null : index);
    };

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
                title="Help & Support Center"
                subtitle="FAQs, developer contact & bug reports"
                backHref="/profile"
                maxWidth="600px"
            />

            {/* ── 1. SUPPORT CONTACT CHANNELS ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
                
                {/* 👑 PREMIUM DIRECT SUPPORT CARD (Shown only for Active Premium members) */}
                {isPremiumActive && (
                    <div style={{
                        padding: "18px 20px",
                        background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)",
                        borderRadius: "20px",
                        border: "1.5px solid #f59e0b",
                        boxShadow: "0 8px 24px rgba(245, 158, 11, 0.15)",
                        color: "#ffffff"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                            <Crown size={20} color="#f59e0b" />
                            <h3 style={{ fontSize: "16px", fontWeight: "800", margin: 0, color: "#ffffff" }}>
                                👑 Premium Direct Support
                            </h3>
                        </div>
                        <p style={{ fontSize: "12px", color: "#cbd5e1", margin: "0 0 14px", lineHeight: "1.5" }}>
                            As an active Full Premium member, you have direct priority access to the developer for 1-on-1 assistance and expedited feature requests.
                        </p>
                        <button
                            onClick={handlePremiumSupportClick}
                            style={{
                                width: "100%",
                                padding: "12px",
                                borderRadius: "14px",
                                background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                                color: "#ffffff",
                                fontWeight: "800",
                                fontSize: "13px",
                                border: "none",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "8px",
                                boxShadow: "0 4px 14px rgba(245, 158, 11, 0.3)"
                            }}
                        >
                            <Mail size={16} />
                            Contact Premium Support (Developer Direct)
                        </button>
                    </div>
                )}

                {/* GENERAL OFFICIAL SUPPORT CARD (Free & Smart Users) */}
                <div style={{
                    padding: "18px 20px",
                    background: "var(--card-bg)",
                    borderRadius: "20px",
                    border: "1px solid var(--border-color)",
                    boxShadow: "var(--shadow-sm)"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                        <Mail size={18} color="var(--primary-blue)" />
                        <h3 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                            Expensy Support Team
                        </h3>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 14px", lineHeight: "1.5" }}>
                        Need help with expense tracking, budgets, or syncing? Our team is ready to assist you.
                    </p>
                    <button
                        onClick={() => handleEmailClick("expensysupport@gmail.com", "Expensy Support Request")}
                        style={{
                            width: "100%",
                            padding: "12px",
                            borderRadius: "14px",
                            background: "var(--bg-secondary)",
                            border: "1px solid var(--border-color)",
                            color: "var(--text-main)",
                            fontWeight: "700",
                            fontSize: "13px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px"
                        }}
                    >
                        {copiedEmail === "expensysupport@gmail.com" ? <Check size={16} color="#10b981" /> : <Mail size={16} color="var(--primary-blue)" />}
                        Email Support (expensysupport@gmail.com)
                    </button>
                </div>
            </div>

            {/* ── 2. QUICK ACTIONS: REPORT BUG & SEND FEEDBACK ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "24px" }}>
                <button
                    onClick={handleBugReportClick}
                    style={{
                        padding: "14px",
                        borderRadius: "16px",
                        background: "var(--card-bg)",
                        border: "1px solid var(--border-color)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "6px",
                        cursor: "pointer",
                        textAlign: "center"
                    }}
                >
                    <Bug size={20} color="#ef4444" />
                    <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>Report a Bug</span>
                    <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Includes safe device info</span>
                </button>

                <button
                    onClick={handleFeedbackClick}
                    style={{
                        padding: "14px",
                        borderRadius: "16px",
                        background: "var(--card-bg)",
                        border: "1px solid var(--border-color)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "6px",
                        cursor: "pointer",
                        textAlign: "center"
                    }}
                >
                    <MessageSquare size={20} color="#6366f1" />
                    <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-main)" }}>Send Feedback</span>
                    <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Feature requests & ideas</span>
                </button>
            </div>

            {/* ── 3. FAQS SEARCH & CATEGORIES ── */}
            <div style={{ position: "relative", marginBottom: "14px" }}>
                <Search size={18} color="var(--text-muted)" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }} />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search FAQs, Safe to Spend, AI, Billing..."
                    style={{
                        width: "100%",
                        padding: "12px 14px 12px 42px",
                        borderRadius: "14px",
                        border: "1px solid var(--border-color)",
                        background: "var(--card-bg)",
                        color: "var(--text-main)",
                        fontSize: "13px",
                        outline: "none"
                    }}
                />
            </div>

            {/* Category Filter Chips */}
            <div style={{ marginBottom: "18px", display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px", scrollbarWidth: "none" }}>
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        style={{
                            padding: "8px 14px",
                            borderRadius: "20px",
                            border: selectedCategory === cat.id ? "1.5px solid var(--primary-blue)" : "1px solid var(--border-color)",
                            background: selectedCategory === cat.id ? "rgba(99, 102, 241, 0.12)" : "var(--card-bg)",
                            color: selectedCategory === cat.id ? "var(--primary-blue)" : "var(--text-muted)",
                            fontSize: "12px",
                            fontWeight: "700",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                            transition: "all 0.2s"
                        }}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* FAQ List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "800", margin: "4px 0 8px", color: "var(--text-main)" }}>
                    Frequently Asked Questions ({filteredFaqs.length})
                </h3>

                {filteredFaqs.length === 0 ? (
                    <div style={{ padding: "30px 16px", textAlign: "center", background: "var(--card-bg)", borderRadius: "18px", border: "1px solid var(--border-color)" }}>
                        <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>No matching help topics found.</p>
                    </div>
                ) : (
                    filteredFaqs.map((faq, i) => {
                        const isExpanded = expandedFaqIndex === i;
                        return (
                            <div
                                key={i}
                                onClick={() => toggleFaq(i)}
                                style={{
                                    background: "var(--card-bg)",
                                    borderRadius: "18px",
                                    padding: "16px 18px",
                                    border: isExpanded ? "1.5px solid var(--primary-blue)" : "1px solid var(--border-color)",
                                    cursor: "pointer",
                                    transition: "all 0.2s"
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
                                    <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                                        <HelpCircle size={18} color="var(--primary-blue)" style={{ marginTop: "2px", flexShrink: 0 }} />
                                        <strong style={{ fontSize: "13.5px", color: "var(--text-main)", lineHeight: 1.4 }}>{faq.q}</strong>
                                    </div>
                                    <div style={{ color: "var(--text-muted)", flexShrink: 0, marginTop: "2px" }}>
                                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                </div>

                                {isExpanded && (
                                    <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "10px 0 0", paddingLeft: "28px", lineHeight: 1.6 }}>
                                        {faq.a}
                                    </p>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer Legal Note */}
            <div style={{ textAlign: "center", marginTop: "32px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "center", gap: "16px", fontSize: "12px" }}>
                    <Link href="/privacy" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Privacy Policy</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/terms" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Terms of Service</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/about" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>About Expensy</Link>
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }} suppressHydrationWarning>
                    © {mounted ? new Date().getFullYear() : 2026} Expensy · Built for privacy, speed, and financial clarity.
                </p>
            </div>
        </main>
    );
}
