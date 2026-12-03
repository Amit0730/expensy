"use client";

import Link from "next/link";
import { ArrowLeft, BookOpen, AlertCircle, FileText, Settings, ShieldAlert, Mail, Crown, Bell, Smartphone, Users, Cpu, RefreshCw, Sparkles, Camera, CheckCircle2, Shield } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { safeBack } from "../../utils/navigation";
import AppHeader from "../../components/AppHeader";

export default function Terms() {
    const router = useRouter();
    const { user } = useAuth();

    const sections = [
        {
            icon: <BookOpen size={20} color="var(--primary-blue)" />,
            title: "1. Acceptance of Terms",
            content: (
                <p>
                    By downloading, installing, accessing, or using the Expensy application, you agree to be legally bound by these Terms of Service and our Privacy Policy. If you do not agree to these terms, please do not use the application. These terms apply to all users across all tiers (Free, AI & Smart, and Full Premium).
                </p>
            )
        },
        {
            icon: <FileText size={20} color="var(--primary-blue)" />,
            title: "2. Description of Service",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Expensy provides a personal finance management, budgeting, and planning toolkit designed for clarity, speed, and customization. Core services include:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li>Manual and AI-assisted expense and income tracking with customizable categories.</li>
                        <li><strong>Realistic 3D Liquid Glass Physics</strong> — shallow-water simulation driven by physical gravity sensors, fluid inertia, viscosity damping, and capillary ripples.</li>
                        <li><strong>Custom Gallery Wallpapers</strong> — upload personal photos for frosted glassmorphic background rendering.</li>
                        <li><strong>8 App UI Design Systems</strong> — customizable visual languages (Minimalism, Neomorphism, Glassmorphism, Claymorphism, Maximalism, Liquid Glass, Bento Grid, Spatial UI) altering visual aesthetics without modifying data or features.</li>
                        <li><strong>Custom Profile Photo & Dual-Photo Hierarchy</strong> — upload personal avatars with interactive crop tool and Google profile picture fallback.</li>
                        <li><strong>Mobile Phone Number Verification</strong> — optional 10-digit phone linking with one-time SMS verification.</li>
                        <li><strong>Safe to Spend Daily Pacing</strong> — deterministic mathematical calculation of remaining daily spend allowance.</li>
                        <li><strong>AI Smart Bill Scanner</strong> — itemized receipt table extraction isolating purchased items from totals and tax lines, with auto-scrolling long names.</li>
                        <li><strong>Real Device Permissions</strong> — explicit operating-system permission requests for Camera and Notifications, scoped strictly to their respective functions.</li>
                        <li><strong>Dynamic Themed Bottom Navigation</strong> — visual geometry, active tab styling, and floating pills dynamically adapt to your selected App UI design language with automatic wallpaper translucency adaptation.</li>
                        <li><strong>Segmented AI Analytics &amp; Leaderboard Hub</strong> — separate top-level views for deep personal financial health analytics and the gamified community Smart Savings Leaderboard featuring an elevated 3D Champions Podium (🥇, 🥈, 🥉), dynamic progress bars, and 5 saver tiers.</li>
                        <li><strong>Ambient AI Chat &amp; Financial Advisor</strong> — 6 context-aware guidance modes on a calibrated atmospheric canvas with single-surface input ergonomics.</li>
                        <li><strong>Developer Hub &amp; In-App User Feedback System</strong> — direct developer private messaging channel and weekly in-app user feedback submission pipeline.</li>
                        <li>Split bills, debt ledgers, savings goals, and live Total Net Worth asset tracking.</li>
                        <li>Local-first offline storage with Google Firebase cloud multi-device backup.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <AlertCircle size={20} color="#ef4444" />,
            title: "3. Important AI & Financial Advice Disclaimer",
            content: (
                <div style={{ background: "rgba(239, 68, 68, 0.08)", padding: "14px 16px", borderRadius: "14px", border: "1px solid rgba(239, 68, 68, 0.2)" }}>
                    <p style={{ margin: "0 0 8px", color: "var(--text-main)", fontWeight: "700" }}>
                        ⚠️ Informational & Educational Purposes Only
                    </p>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted)", lineHeight: "1.6" }}>
                        Expensy's AI-generated insights, CFP-grade advisor analyses (Coach, Analysis, Affordability, Loans, Portfolio, Planner), daily spending limits, categorization suggestions, and chat responses are provided strictly for general informational and personal record-keeping purposes. <strong>Expensy is not a registered financial advisor, certified accountant, tax consultant, or investment broker.</strong> AI outputs may contain occasional inaccuracies. You remain solely responsible for evaluating your financial situation and verifying all calculations and tax obligations.
                    </p>
                </div>
            )
        },
        {
            icon: <Crown size={20} color="#f59e0b" />,
            title: "4. Membership Subscriptions & Billing",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Expensy offers optional paid membership tiers to unlock enhanced monthly AI quotas, ad-free experience, and advanced tools:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>Free Tier (₹0):</strong> Complete manual expense and income tracking, visual charts, split bills, basic loan ledger, bank cash tracking, 100% offline data storage, 3 AI Bill Scans/month, and 2 Voice &amp; AI Expense Entries/month.</li>
                        <li><strong>AI &amp; Smart Tier (₹29/month):</strong> Everything in Free plus 100% Ad-Free Experience (NO ADS), 5 AI Bill Scans/month, 30 AI chats/month, 5:00 AM Daily Plan &amp; Safe-to-Spend limit, night review discipline scores, smart alerts, and bank/UPI intelligence. (Voice &amp; AI Expense Entry is locked and exclusive to Full Premium).</li>
                        <li><strong>Full Premium Tier (₹249/year):</strong> Everything in AI &amp; Smart plus 50 AI Bill Scans/month, 30 Voice &amp; AI Expense Entries/month, 100 AI chats/month, Total Net Worth &amp; Multi-Asset Hub, multi-device cloud backup &amp; sync, 8 customizable UI design languages, personal AI notifications &amp; advice, and direct developer support.</li>
                        <li><strong>Calendar-Month AI Quota Reset:</strong> All monthly AI quotas (Bill Scans, Voice Entries, AI Chats) reset automatically on the 1st of every calendar month. Unused quotas do not roll over to subsequent months. Quota is consumed only upon successful completion of the operation.</li>
                        <li><strong>Cancellation Policy:</strong> You may cancel membership renewal at any time directly in the app. Upon cancellation, you retain full access to all your paid benefits until the end of your prepaid billing period.</li>
                        <li><strong>Refunds:</strong> Payments are processed via third-party certified gateways (e.g. Razorpay). Refund requests are evaluated in accordance with payment processor terms and applicable local consumer protection laws.</li>
                        <li><strong>Zero Data Loss Guarantee:</strong> Changing plans or cancelling subscription renewal will never delete your historical transactions, exported PDFs, loans, or custom preferences.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Bell size={20} color="var(--primary-blue)" />,
            title: "5. Premium Features Usage Terms",
            content: (
                <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <li><strong>Dynamic Membership Launcher Icons:</strong> Active paid members (AI & Smart and Full Premium) automatically receive the exclusive Expensy Premium launcher app icon on their device home screen. If a subscription expires or is cancelled and the prepaid period ends, the app icon automatically reverts to the standard Expensy icon.</li>
                    <li><strong>Premium Haptic Feedback:</strong> Available exclusively to active AI & Smart and Full Premium members. Respects device system accessibility settings. Haptic feedback is automatically disabled when membership expires, but your preference is preserved and restored upon renewal.</li>
                    <li><strong>Birthday Calendar &amp; Zodiac:</strong> Setting your birthday in Profile → Profile Details is entirely optional. This data is processed locally on your device to display festive calendar highlights and calculate your astrological Zodiac sign. It is never shared with advertisers or third parties.</li>
                    <li><strong>Smart Savings Leaderboard, Champions Podium &amp; Free Premium Rewards:</strong> Top 3 ranked savers on the Smart Savings Leaderboard for any active period are entitled to claim 30 Days of Free Full Premium membership. Rankings are determined mathematically based on genuine budget preservation rate: ((Budget - Spending) / Budget) × 100. Claiming rewards is processed directly in-app and is subject to verification of a valid budget and genuine non-fraudulent transaction logs. Expensy reserves the right to disqualify accounts manipulating rankings through artificial transactions or budget inflation. Participation is 100% voluntary, and users may opt out at any time using the privacy toggle, which immediately deletes their public leaderboard entry.</li>
                    <li><strong>Direct Developer Chat:</strong> Available to AI & Smart and Full Premium members. Messages are stored encrypted in Firebase under your account. Misuse, spam, or abusive communications may result in revocation of chat access and membership suspension without refund.</li>
                    <li><strong>Financial Statements, Spreadsheet CSV &amp; Data Export:</strong> All PDF documents (Financial Reports, Statement Ledgers, Payment Receipts), Spreadsheet (.csv) exports, and JSON backup files are generated entirely on your device. Local backups and automatic in-app sync operations are protected by strict account isolation and can only be synchronized with the matching authenticated account.</li>
                    <li><strong>User Feedback Submissions &amp; Suggestions:</strong> Feedback, ratings, and feature requests submitted voluntarily through Expensy in-app prompts, the Developer Hub, or direct support channels are provided without expectation of compensation. By submitting feedback, you grant Expensy a perpetual, irrevocable, worldwide license to utilize, analyze, and implement such ideas for app enhancement and maintenance. Expensy guarantees that feedback is used strictly for product improvement and never sold or shared with third-party advertisers.</li>
                </ul>
            )
        },
        {
            icon: <Shield size={20} color="var(--primary-blue)" />,
            title: "6. User Responsibilities & Account Security",
            content: (
                <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <li>You are responsible for maintaining the accuracy of data you enter into the application.</li>
                    <li>You are responsible for safeguarding your device and Google account credentials.</li>
                    <li>You agree not to misuse, reverse-engineer, overload, or attempt unauthorized access to Expensy APIs, AI infrastructure, or payment systems.</li>
                </ul>
            )
        },
        {
            icon: <Cpu size={20} color="var(--primary-blue)" />,
            title: "7. Service Availability & Limitations",
            content: (
                <p>
                    While Expensy is designed with local-first resilience to operate offline, cloud synchronization and AI features depend on active internet connectivity and third-party infrastructure (Google Firebase, Google Gemini, Razorpay). We strive for maximum reliability, but do not warrant uninterrupted, error-free, or 100% uptime service.
                </p>
            )
        },
        {
            icon: <Settings size={20} color="var(--primary-blue)" />,
            title: "8. Intellectual Property",
            content: (
                <p>
                    All Expensy software, application designs, interfaces, logos, brand assets, and algorithms are the proprietary property of Expensy and its developer. <strong>You retain 100% ownership over all personal financial records and data you input into the application.</strong>
                </p>
            )
        },
        {
            icon: <Mail size={20} color="var(--primary-blue)" />,
            title: "9. Contact Information",
            content: (
                <p>
                    If you have questions regarding these Terms of Service, please reach out to our team at:{" "}
                    <a href="mailto:expensysupport@gmail.com" style={{ color: "var(--primary-blue)", fontWeight: "700", textDecoration: "none" }}>
                        expensysupport@gmail.com
                    </a>.
                </p>
            )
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
                title="Terms of Service"
                subtitle="Rules, subscriptions, and terms of application usage"
                backHref="/profile"
                maxWidth="600px"
            />

            {/* Terms Sections */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {sections.map((section, idx) => (
                    <div 
                        key={idx}
                        style={{
                            background: "var(--card-bg)",
                            borderRadius: "20px",
                            padding: "18px 20px",
                            border: "1px solid var(--border-color)",
                            boxShadow: "var(--shadow-sm)"
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                            {section.icon}
                            <h2 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                                {section.title}
                            </h2>
                        </div>
                        <div style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.6" }}>
                            {section.content}
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer */}
            <div style={{ textAlign: "center", marginTop: "32px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "center", gap: "16px", fontSize: "12px" }}>
                    <Link href="/support" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Help & Support</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/privacy" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Privacy Policy</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/about" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>About Expensy</Link>
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                    Last Updated: September 5, 2026 · Expensy Legal Operations (v1.2.9)
                </p>
            </div>
        </main>
    );
}
