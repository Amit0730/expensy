"use client";

import Link from "next/link";
import { ArrowLeft, Shield, Eye, Database, Lock, Trash2, Mail, Bell, Smartphone, CloudOff, Users, Cpu, Sparkles, Camera, Zap, CheckCircle2, Download, HelpCircle, CreditCard } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { safeBack } from "../../utils/navigation";
import AppHeader from "../../components/AppHeader";

export default function Privacy() {
    const router = useRouter();
    const { user } = useAuth();

    const sections = [
        {
            icon: <Shield size={20} color="var(--primary-blue)" />,
            title: "1. Information We Collect & Why",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Expensy is built on a <strong>privacy-first, transparent philosophy</strong>. We collect only the minimum information necessary to deliver a fast, reliable, and multi-device financial management experience:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>Account Profile & Canonical UID:</strong> Name, email address, and profile photo authenticated via Google Sign-In or manual account creation. We utilize your permanent Firebase Auth UID (<code>users/[firebaseAuthUid]</code>) as the sole primary key to ensure your data seamlessly restores upon reinstallation without creating duplicate profiles.</li>
                        <li><strong>Custom Profile Photos:</strong> You can upload custom profile avatars which are stored in on-device storage and backed up securely to your private Firestore account document. Your original Google profile photo is always preserved as a seamless fallback.</li>
                        <li><strong>Mobile Phone Number Verification:</strong> You can optionally link and verify your 10-digit mobile phone number using one-time SMS verification (OTP). Phone numbers are stored securely under your authenticated profile and are used strictly for account security and verification purposes. Expensy never sells or shares your phone number with telemarketers or third-party advertisers.</li>
                        <li><strong>Birthday & Zodiac Calculation:</strong> Your date of birth can be saved to schedule festive celebratory calendar tiles and calculate your astrological Zodiac sign. This calculation is processed 100% locally on your device and is never shared publicly.</li>
                        <li><strong>User-Entered Financial Records:</strong> Expenses, income entries, category budgets, personal loans, investment portfolios, and recurring subscription reminders that you log manually or via bill scanner.</li>
                        <li><strong>App UI & 3D Liquid Glass Physics:</strong> Your chosen UI visual system (Minimalism, Neomorphism, Glassmorphism, Claymorphism, etc.) and 3D Live Background toggles are stored locally. <strong>Device motion and orientation sensors (gyroscope/accelerometer)</strong> are processed 100% locally in volatile RAM to simulate physical gravity and shallow-water fluid slosh. Sensor readings are <strong>never recorded, stored, or transmitted</strong> to any remote server.</li>
                        <li><strong>Custom Gallery Wallpapers:</strong> Personal wallpaper photos you upload are stored strictly locally in on-device IndexedDB storage. Photos are rendered client-side behind the frosted glass UI and are <strong>never uploaded to public Expensy servers</strong> or shared externally.</li>
                        <li><strong>Safe-to-Spend™ Budget Pacing:</strong> Mathematical pacing allowance computed dynamically on your device based on remaining monthly allowance, upcoming subscriptions, and active savings goals.</li>
                        <li><strong>On-Device Receipt Scan Processing:</strong> Receipt photos you choose to snap are processed locally via on-device Google ML Kit OCR or statelessly via cloud AI to extract genuine purchased line items. Raw images are stored locally on your device and are never stored on public Expensy media servers.</li>
                        <li><strong>Subscription & Razorpay Payment Data:</strong> Membership tier (Free, AI & Smart, Full Premium), subscription expiry dates, and Razorpay payment reference IDs. We support UPI Intent, UPI QR, and Netbanking through Razorpay without ever handling or storing your private banking credentials or UPI PINs.</li>
                        <li><strong>Device Permissions & System Transparency:</strong> Camera and notification permissions are requested explicitly via standard operating-system dialogs on your device and are used exclusively for user-initiated bill scans and daily budget pacing alerts.</li>
                        <li><strong>Dynamic Launcher App Icon:</strong> Your active membership status automatically determines whether your device displays the standard Expensy icon or the exclusive Expensy Premium launcher icon. No personal browsing or device telemetry is collected during icon transitions.</li>
                        <li><strong>Device & Notification Settings:</strong> Local notification preferences to schedule 5:00 AM Morning Plans and 9:30 PM Night Reviews directly on your phone.</li>
                        <li><strong>Haptic Feedback Preference:</strong> Your haptic feedback toggle preference is stored locally on your device and in your account profile, utilizing subtle native Android vibrator and iOS Taptic Engine bridges.</li>
                        <li><strong>Smart Savings Leaderboard &amp; Champions Podium (100% Opt-In):</strong> Participation on the community savings leaderboard and Top 3 Champions Podium is strictly optional. If enabled via the privacy toggle, only your public display name, avatar, aggregate savings rate percentage, and total period spend are visible to other participants. Your individual transaction descriptions, merchants, income sources, category allocations, and private notes are <strong>strictly confidential and NEVER revealed</strong> on the leaderboard. Toggling visibility off immediately deletes your public record from Firestore. Top 3 saver rewards are verified against valid non-fraudulent records without exposing your private history.</li>
                        <li><strong>Multi-Account Security &amp; Complete UI Isolation:</strong> When signing out or switching between accounts on the same device, Expensy completely purges all local session caches, financial datasets, and custom UI style preferences. There is <strong>zero cross-account data leakage</strong> or style bleed between multiple users on a single smartphone.</li>
                        <li><strong>Direct Developer Chat (Premium):</strong> If you use Direct Developer Chat, messages and shared attachments are stored encrypted in Firebase under your account, accessible only to you and the developer.</li>
                        <li><strong>In-App User Feedback Submissions:</strong> When you voluntarily submit feedback, bug reports, feature requests, or star ratings through our in-app prompts or Developer Hub, your feedback message, chosen category, rating, and account email are stored securely in Firestore under your authenticated UID. This feedback is used strictly and exclusively by our development team to resolve bugs and build upcoming features. Your feedback is never shared with third parties, advertisers, or marketing aggregators.</li>
                        <li><strong>Dynamic Themed Navigation &amp; Instant Theme Tokens:</strong> Your visual theme preferences (Light/Dark mode, 8 UI design styles, dynamic bottom navigation tokens) are stored locally on your device via LocalStorage and IndexedDB with decoupled non-blocking cloud persistence. No behavioral tracking or cosmetic telemetry is collected during theme switches.</li>
                        <li><strong>Local Scheduled Daily Briefings (5:00 AM &amp; 9:30 PM):</strong> Daily budget morning plans and nightly reviews are calculated and scheduled 100% locally on your device using native Android and iOS alarm managers. No sensitive financial logs or transaction details are transmitted externally to trigger these alarms.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Lock size={20} color="#10b981" />,
            title: "2. Information We DO NOT Collect",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        To protect your personal privacy, Expensy operates with strict data boundaries:
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px", background: "var(--bg-secondary)", padding: "16px", borderRadius: "16px", border: "1px solid var(--border-color)" }}>
                        {[
                            { title: "❌ No SMS Reading", desc: "Expensy does not read, parse, or access your personal text messages." },
                            { title: "❌ No Phone Contacts Access", desc: "Expensy never reads or uploads your device contacts." },
                            { title: "❌ No Call Logs Access", desc: "Expensy has zero access to your phone call history or dialer." },
                            { title: "❌ No Bank Login Credentials or UPI PINs", desc: "Expensy never asks for, handles, or stores bank account passwords, net-banking PINs, or UPI MPINs." },
                            { title: "❌ No Continuous GPS Location Tracking", desc: "Expensy does not track or log your continuous physical location." }
                        ].map((item, idx) => (
                            <div key={idx}>
                                <strong style={{ color: "var(--text-main)", fontSize: "13px" }}>{item.title}</strong>
                                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </>
            )
        },
        {
            icon: <Cpu size={20} color="var(--primary-blue)" />,
            title: "3. AI Features & Data Transparency",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Expensy uses artificial intelligence (Google Gemini API & Google ML Kit) for smart features in a strictly transparent and privacy-conscious manner:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>On-Device ML Kit OCR:</strong> Receipt text recognition runs 100% locally on your smartphone with zero latency and zero data transmission.</li>
                        <li><strong>Cloud Gemini Vision (Scanner Fallback):</strong> In cloud fallback mode, receipt images are sent securely to Google Gemini API over encrypted TLS. Images are processed statelessly in real-time — Expensy does not store receipt photos on external media servers.</li>
                        <li><strong>CFP-Grade AI Financial Advisor (6 Modes):</strong> Queries across all 6 advisor modes (Coach, Analysis, Affordability, Loans &amp; Debt, Portfolio, Planner) transmit only summarized financial aggregates statelessly to generate context-aware guidance. No raw credentials, passwords, or persistent chat logs are shared with external AI model providers.</li>
                        <li><strong>Voice &amp; AI Expense Entry:</strong> Spoken or typed natural-language expense entries are parsed locally or statelessly via lightweight AI to extract the amount, merchant, date, and category into a preview before you save.</li>
                        <li><strong>Account-Scoped Monthly Quotas:</strong> AI usage counters (e.g. 3/5/50 scans, 2/0/30 voice entries, 5/30/100 AI queries) are stored under your UID (<code>users/[uid]/usage/ai</code>) to enforce calendar-month quotas with multi-device consistency. Quotas reset on the 1st of every month and count only successful operations.</li>
                        <li><strong>No AI Model Training on User Data:</strong> Your personal transaction details are never used by Expensy to train public generative AI models.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <CreditCard size={20} color="#f59e0b" />,
            title: "4. Payment & Billing Data (Razorpay UPI)",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Payments for paid subscriptions (AI & Smart, Full Premium) are processed securely through certified payment gateways including <strong>Razorpay</strong>:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>UPI Intent & UPI QR:</strong> Supports instant checkout via Google Pay, PhonePe, Paytm, BHIM, and other Indian UPI applications.</li>
                        <li><strong>Zero Raw Card Storage:</strong> Expensy <strong>never</strong> collects, sees, or stores your credit/debit card numbers, CVVs, expiry dates, or net-banking credentials. All payment processing occurs on Razorpay's PCI-DSS compliant checkout.</li>
                        <li><strong>Subscription Records:</strong> Expensy only receives payment verification tokens, plan status (Active, Cancelled, Expired), and renewal dates to unlock your purchased entitlements.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Database size={20} color="var(--primary-blue)" />,
            title: "5. Data Storage, Security & Multi-Device Sync",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        Your financial records are protected by multiple layers of defense:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>Local-First Storage:</strong> Transactions are saved instantly to your device's IndexedDB and LocalStorage, giving you zero-latency offline access.</li>
                        <li><strong>Google Firebase Firestore:</strong> Cloud-synced data is encrypted in transit via TLS and at rest via Google Cloud AES-256 encryption under your canonical Firebase UID.</li>
                        <li><strong>User Isolation:</strong> Strict Firestore Security Rules enforce that each user can only read, write, and delete their own financial records under their canonical account ID.</li>
                        <li><strong>Zero Data Selling:</strong> We do not sell, rent, monetize, or share your financial records with advertisers or third-party data brokers.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Users size={20} color="var(--primary-blue)" />,
            title: "6. Third-Party Service Providers",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>Expensy works with trusted infrastructure providers to deliver core services:</p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>Google Firebase:</strong> Account authentication, cloud database, and multi-device real-time sync.</li>
                        <li><strong>Google Gemini AI & ML Kit:</strong> Stateless neural receipt OCR document processing and context-aware financial advice.</li>
                        <li><strong>Razorpay:</strong> Secure UPI Intent, UPI QR, and Netbanking payment processing for membership subscriptions.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Trash2 size={20} color="#ef4444" />,
            title: "7. Data Retention & Account Deletion",
            content: (
                <>
                    <p style={{ marginBottom: "12px" }}>
                        You retain 100% control over your personal information:
                    </p>
                    <ul style={{ paddingLeft: "20px", listStyleType: "circle", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <li><strong>Data Retention:</strong> Your financial data is retained for as long as your account remains active so you can review historical spending.</li>
                        <li><strong>Privacy &amp; Data Center:</strong> Directly accessible under Profile → Privacy &amp; Data. Allows you to generate printable PDF Statements, download complete JSON backups, export CSV spreadsheets, and auto-sync data effortlessly.</li>
                        <li><strong>Printable Financial PDF Statements:</strong> Generate formatted, itemized Financial Statement PDFs with summary metrics, category breakdowns, and full transaction ledgers directly on your device.</li>
                        <li><strong>Full Portable Backup (.json) &amp; Spreadsheet (.csv):</strong> Export your complete financial history for offline archiving or tax review via standard system file sharing or direct download.</li>
                        <li><strong>Automatic In-App Cloud &amp; Device Sync:</strong> Seamlessly consolidate all your local and cloud records in-app with a single tap without requiring manual file picker navigation.</li>
                        <li><strong>Strict Identity Account Isolation:</strong> Cloud records and local backups are linked directly to your authenticated UID, preventing cross-account contamination.</li>
                        <li><strong>Permanent Account Deletion:</strong> You can purge all account data under Profile → Delete Account Data or inside Privacy &amp; Data. Upon confirmation, all local caches and Firestore cloud records are permanently destroyed.</li>
                    </ul>
                </>
            )
        },
        {
            icon: <Mail size={20} color="var(--primary-blue)" />,
            title: "8. Contact Our Privacy Team",
            content: (
                <p>
                    If you have any questions, concerns, or requests regarding this Privacy Policy or your personal data, please contact our official support team at:{" "}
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
                title="Privacy Policy"
                subtitle="How your personal and financial data is protected"
                backHref="/profile"
                maxWidth="600px"
            />

            {/* Quick Privacy Summary Badge */}
            <div style={{
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(5, 150, 105, 0.04))",
                border: "1.5px solid rgba(16, 185, 129, 0.3)",
                borderRadius: "20px",
                padding: "16px 18px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "flex-start",
                gap: "12px"
            }}>
                <Shield size={22} color="#10b981" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                    <strong style={{ fontSize: "14px", color: "#10b981", display: "block", marginBottom: "2px" }}>
                        Privacy-First & Zero Data Selling Guarantee
                    </strong>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: "1.5" }}>
                        Expensy does not read SMS, access contacts, or sell financial information. Your records are local-first, encrypted in transit and at rest, and owned 100% by you.
                    </p>
                </div>
            </div>

            {/* Privacy Policy Sections */}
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
                    <Link href="/terms" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>Terms of Service</Link>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <Link href="/about" style={{ color: "var(--primary-blue)", textDecoration: "none", fontWeight: "600" }}>About Expensy</Link>
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                    Last Updated: September 5, 2026 · Expensy Privacy &amp; Data Trust Department (v1.2.9)
                </p>
            </div>
        </main>
    );
}
