# Expensy — App Changelog & Release Notes

## v1.2.3 — August 21, 2026

### Major Features & Architectural Overhauls
- **High-Precision AI Smart Bill Scanner** — Only extracts genuine purchased line items from receipt tables. Subtotals, GST/taxes, payment methods, and written amounts are cleanly segregated into receipt summaries. Long product names display with smooth auto-scrolling marquee animation without UI truncation.
- **Deterministic App Startup Gate** — Zero-flicker cold launches displaying the animated greeting immediately while background auth, caches, and high-definition avatars resolve seamlessly without Home screen flashing.
- **Real Operating-System Device Permissions** — Direct integration with Android and iOS native permission dialogs for Camera, Notifications, and SMS tracking — accurately querying and respecting physical device settings.
- **Interactive Guided Home Tour** — One-time guided walkthrough upon first Home entry detailing budget pacing, loan ledgers, visual graphs, and instant entry logging.
- **Multi-Device Account Synchronization** — Single source of truth anchored in Firebase Auth UID, safely pulling down all cloud data for returning users on new devices without risk of empty database overwrites.
- **Hardware-Level Premium Haptic Feedback** — Native Android `Vibrator` and iOS `Taptic Engine` bridge with multi-level intensity hierarchy (Light, Medium, Heavy, Success, Warning, Error, Selection) and anti-spam debouncing.
- **Spending Heatmap Calendar Dual Border** — Styled today's date tile in `ExpenseHeatmap.js` with an eye-catching dual red and blue border (`#ef4444` and `#3b82f6`) with ambient glow.

---

## v1.2.2 — August 19, 2026

### New Features
- **Premium Haptic Feedback** — Restrained, Apple-like subtle vibration feedback on meaningful interactions (tap, save, confirm, navigate). Exclusively for AI & Smart and Full Premium members. Anti-spam throttled (55ms burst suppression). Respects system accessibility `prefers-reduced-motion`.
- **Birthday Calendar Integration** — Set your birthday in Profile → Edit Profile. A 🎂 cake tile appears on the spending heatmap calendar on your birthday each year. Birthday is also visible to developer in the admin dashboard.
- **Direct 1-on-1 Developer Chat — Photo Sharing** — AI & Smart and Full Premium members can now share screenshots and images directly in the private Developer Chat. Images are compressed client-side (max 1000px, JPEG 0.82 quality) and stored encrypted in Firebase.
- **Financial PDF Export Engine** — Generate and download formatted Financial Reports, Payment History Ledgers, and individual Tax Invoice Receipts — fully client-side, zero server uploads.
- **Export Financial Data — Date Range Filter** — The Export Financial Data modal now supports date filters: This Month, Last Month, Last 3 Months, This Year, All Data, and Custom Range. Supports both CSV and PDF format.
- **Payment History Ledger** — View a full history of all past Expensy subscription payments with reference IDs, plan names, dates, amounts, and status in the Membership & Billing section.
- **Budget Card — Page-Specific Styles** — Home/Dashboard shows the new interactive ring-style budget card. Profile page retains the classic horizontal bar style. Both share the same live financial data engine.
- **Developer Access Dashboard — Birthday Column** — Registered user accounts now show birthday field in the admin developer dashboard.
- **Developer Access Dashboard — Message Button** — Quick action to open a direct private chat with any registered Premium user.

### Bug Fixes & Improvements
- **Phone Number Not Showing After Verification** — Fixed: After completing OTP phone verification, the verified number now persists correctly on the next page load. The cached user object and localStorage are updated immediately after successful verification.
- **Greeting Time Periods Fixed** — Corrected greetings to match exact time windows:
  - Morning: 5:00 AM – 11:59 AM
  - Afternoon: 12:00 PM – 4:59 PM
  - Evening: 5:00 PM – 11:59 PM
  - Late Night: 12:00 AM – 4:59 AM
- **Online/Offline Presence Sync** — Fixed real-time presence detection. Active users (last seen < 5 minutes) now correctly show "Active now" instead of "Last online yesterday".
- **Removed: Download Settings Summary PDF** — Removed redundant PDF download buttons from Profile/Details and Notification Settings pages.
- **Haptics — Entitlement Expiry** — When paid membership expires, haptic feedback is automatically disabled. Preference is preserved and restored if subscription is renewed.
- **Privacy Policy Updated** — Added data transparency notes for Birthday, Haptic Feedback preference, Developer Chat messages, and PDF exports.
- **Terms of Service Updated** — Added Section 5 for Premium Features usage terms (haptics, birthday, developer chat, PDF exports). Updated membership tier descriptions.
- **About Expensy Updated** — Added 4 new feature cards: PDF Export Engine, Birthday Calendar, Premium Haptic Feedback, Direct Developer Chat.
- **Help & Support Updated** — Added new FAQ category "Premium Features ✨" with 6 detailed FAQs covering Haptic Feedback, PDF exports, payment receipts, Developer Chat, and Birthday Calendar.

---

## v1.2.1 — August 2026

### New Features
- **AI Receipt Bill Scanner** — Dual-engine: on-device Google ML Kit OCR + cloud Gemini Vision fallback.
- **5:00 AM Morning Budget Plan Notifications** — Daily proactive Safe-to-Spend limit delivered to device tray.
- **9:30 PM Night Review Notifications** — Evening discipline score (1–5 stars) with spending recap.
- **Safe-to-Spend Daily Intelligence** — Exact calendar math pacing engine accounting for leap years, subscriptions, and remaining days.
- **Total Net Worth Hub** — Aggregates bank savings, stocks, crypto, mutual funds, gold, and subtracts active loans.
- **Split Bills & Dodger Groups** — Family and roommate expense splitting with UPI settlement links.
- **Subscription Leak Detector** — AI-powered subscription audit card flagging under-used recurring payments.
- **Multi-Theme Support** — Light/dark plus 6 custom color themes (Midnight Blue, Emerald, Rose Gold, etc.).
- **Interactive App Tutorial** — Step-by-step onboarding guide for new users with PDF User Guide download.
- **Direct 1-on-1 Developer Chat** — Private messaging channel for AI & Smart and Full Premium members.
- **Category Budget Thresholds** — Per-category monthly caps with 80% amber and 100% red breach indicators.
- **Loan & EMI Tracker** — Track active loans with principal, interest, EMI, and remaining balance.
- **Investment Portfolio** — Log stock holdings, mutual funds, crypto, gold, and bank FDs.
- **Offline-First Architecture** — All transactions save to IndexedDB instantly. Firebase Firestore sync runs in background.

---

## Upcoming Features (Roadmap)

### Q3 2026
- [ ] **Recurring Expense Templates** — Save frequently-used expenses as one-tap templates (Coffee ₹150, Petrol ₹500, etc.).
- [ ] **Smart Category Auto-Suggest** — AI learns from past spending patterns to suggest the right category when adding new expenses.
- [ ] **Weekly Spending Insights Email** — Optional weekly financial health email digest for Premium members.
- [ ] **Shared Budget Mode** — Joint monthly budget view for couples or roommates within a split group.

### Q4 2026
- [ ] **UPI Payment Integration** — Detect and import expenses directly from UPI payment confirmation screens (opt-in, privacy-first).
- [ ] **Tax Season Export** — Generate a formatted annual financial summary PDF optimized for income tax filing (ITR-1 reference).
- [ ] **Widget Support (Android)** — Home screen widget showing daily Safe-to-Spend balance.
- [ ] **Advanced Analytics — Spending Velocity Chart** — Visualize how fast you're spending per hour/day across the month.

### 2027
- [ ] **iOS App Release**
- [ ] **Family Finance Hub** — Shared family budget with individual member sub-accounts and consolidated reporting.
- [ ] **Bank Statement Auto-Import** — PDF bank statement parser to auto-populate historical transactions (local-only processing).
