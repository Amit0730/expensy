# Expensy — Master App Notes & Architecture Reference

**Version**: `1.2.9` (Production Release)  
**Build Date**: September 5, 2026  
**Platform**: Android & iOS (Capacitor Native v5.7) + Next.js 14 Web  
**Primary Developer & Creator**: Amit Kumar Singh  
**Support & Inquiries**: `expensysupport@gmail.com` | `amitkumarsingh24688@gmail.com`  

---

## 🎯 Executive Overview
Expensy is a privacy-first, offline-first personal financial management platform designed for zero-latency expense tracking, deterministic mathematical budgeting, an 11-section unified AI Analytics engine with segmented leaderboard tabs, an Olympic Champions Podium with 5 gamified saver tiers, on-device OCR receipt parsing, natural-language voice entry, 8 radical UI design languages with a dynamic theme-aware bottom navigation system, instant 0ms Light/Dark switching, local timezone scheduled notifications (5:00 AM & 9:30 PM), a calibrated ambient AI Chat advisor, and a professional Developer Hub Feedbacks Inbox with weekly in-app user feedback gathering.

---

## 🆕 Latest v1.2.9 Major System Updates

### 1. Championship Olympic Podium & Gamified Community Leaderboard
- **3D Championship Olympic Podium**:
  - Elevated 3D tournament stage featuring pedestals arranged in the classic **🥈 2nd – 🥇 1st – 🥉 3rd** formation.
  - **🥇 1st Place (Gold Champion)**: Centered, elevated 96px gold pedestal (`#f59e0b` gradient), glowing golden Crown 👑 with ambient drop shadow, 58px avatar with gold ring, "CHAMPION" tag, and ₹ spent metric.
  - **🥈 2nd Place (Silver Runner-Up)**: 72px silver pedestal (`#94a3b8` gradient), silver medal 🥈, and silver-ringed avatar.
  - **🥉 3rd Place (Bronze)**: 56px warm bronze pedestal (`#d97706` gradient), bronze medal 🥉, and bronze-ringed avatar.
- **100% Genuine Community Data (Zero Fake / Mock Users)**:
  - Synchronizes real registered accounts directly from Firestore (`users` collection) into `public_leaderboard`.
  - Testing accounts deduplicated by email so each genuine community member occupies exactly one slot.
- **Community Standings (Ranks 4+) with Gamified Saver Tiers**:
  - Modern esports/FinTech card design with rank badges (`#4`, `#5`, `#6`...).
  - **5 Gamified Saver Tiers**:
    - `💎 Diamond Saver` ($\ge 95\%$ saved)
    - `⚡ Elite Saver` ($\ge 80\%$ saved)
    - `⭐ Pro Saver` ($\ge 60\%$ saved)
    - `🎯 Rising Saver` ($\ge 40\%$ saved)
    - `🌱 Smart Saver` ($< 40\%$ saved)
  - **Animated Savings Retention Progress Bar**: Dynamic 5px smooth gradient bar under each participant visually charting their budget retention percentage.
- **Multi-Period Challenge Support**:
  - Real-time ranking synchronization across **This Month**, **This Year**, and **All-Time** without data dropouts.
- **Unblocked Public Access**:
  - Removed client-side blocking checks so guests and unauthenticated visitors can view the community rankings immediately.
- **Active User Spotlight**:
  - When the authenticated user appears on the leaderboard, their entry is highlighted with an active indigo border, soft glow, and a vibrant `YOU` pill.

### 2. Enhanced Profile Management & Stacking Context Fix
- **Dedicated In-Page Edit Architecture**:
  - Profile details editor (`/profile/details`) displays all editable fields directly inside the page without confusing nested modals.
  - **Layout Hierarchy**: Full Name → Email → Phone Number with Verified Phone Badge → Celebratory Birthday & Zodiac card → Prominent bottom Save Changes button.
- **Chromium Stacking Context Fix**:
  - Added explicit `position: relative` to glass cards (`.glass`, `section.glass`, and neomorphic cards) in `globals.css` to prevent native GPU form controls from obscuring static text and labels.
  - 100% verified across all 16 theme combinations (8 UI design systems in both Light and Dark modes).

### 3. Dynamic Themed Bottom Navigation System
- **Theme-Aware Geometry**: The navigation bar dynamically transforms its layout, shape, and active indicators based on the user's selected App UI design language:
  - *Minimalism*: Sharp borders, flat resting elevation, pill indicator.
  - *Neomorphism*: Extruded dual-source drop shadow, inset pressed state, monochromatic matte feel.
  - *Glassmorphism*: Deep background blur (`24px`), glowing specular reflection border, frosted translucent slab.
  - *Claymorphism*: Pillowy corners (`30px`), inner bevel illumination, tactile spring bounce.
  - *Maximalism*: 2.5px solid dark border, unblurred offset solid block drop shadow.
  - *Liquid Glass*: Refractive sheen gradients, optical fluid refraction.
  - *Bento Grid*: Compartmentalized double-layer stroke framing.
  - *Spatial UI*: Elevated floating spatial aura with VisionOS-inspired ambient elevation.
- **Dynamic Wallpaper Adaptation**: When a custom gallery wallpaper is active, bottom navigation automatically boosts backdrop blur and translucency for maximum readability.
- **Route Isolation**: Automatically suppresses bottom navigation on conversational routes like `/chat` to maximize vertical viewport space.

### 2. Instant 0ms Theme Switching Engine
- **Zero-Latency Execution**: Eliminates the previous ~1 second switching delay. Transitions between Light Theme and Dark Theme occur in under 16ms.
- **Root CSS Variable Inversion**: Directly toggles `data-theme="light"` / `data-theme="dark"` on `document.documentElement`, allowing browser rendering engines to repaint instantly without unmounting React context trees.
- **Decoupled Persistence**: Theme selection updates LocalStorage synchronously for 0ms cold-boot restore, while persisting to cloud Firestore in a non-blocking background queue.

### 3. Local Timezone Deterministic Scheduled Alarms (5:00 AM & 9:30 PM)
- **Local Timezone Boundaries**: Notifications calculate exact local device boundaries rather than UTC offsets.
- **5:00 AM Morning AI Daily Budget Plan**:
  - Calculates remaining monthly budget, days remaining in the month, and deterministic Safe-to-Spend™ allowance.
  - Delivered directly to notification tray so users plan before spending.
- **9:30 PM Night Daily Review & 5-Star Discipline Score**:
  - Evening reflection evaluating daily spending against daily targets.
  - Delivers a 1 to 5-star financial discipline rating.
- **Reliable Hardware Execution**: Utilizes Capacitor Local Notifications with native Android permissions (`RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`) and a web Service Worker fallback to ensure 100% arrival reliability.

### 4. Segmented AI Analytics & Leaderboard Navigation Tabs
- **Clean Split Header**: The previous mixed single-page scroll has been partitioned into two dedicated views via a top segmented tab control on `/analytics`:
  - `[ 📊 AI Analytics ]`: Focuses exclusively on personal financial health metrics (Financial Health Score, Spending Heatmap, Daily Burn Velocity, Category Donut, Month-End Linear Forecast, Spending Outliers).
  - `[ 🏆 Leaderboard ]`: Houses the community Smart Savings Leaderboard, Podium cards (#1, #2, #3), opt-in privacy visibility toggle, and the 1-tap claim card granting 30 Days of Free Full Premium to top savers.

### 5. Calibrated Ambient AI Chat Background & Single Capsule Composer
- **Slow Atmospheric Canvas Animation**:
  - Multi-orb floating canvas loop calibrated to a majestic, ambient speed (< 0.001 rad/s).
  - Delta-time normalization ensures identical fluid motion across 60Hz, 90Hz, and 120Hz displays.
  - Smooth particle edge fading eliminates abrupt pop-ins or visible loop resets.
- **Single-Surface Rounded Composer**:
  - Clipped input container to a single solid rounded capsule (`border-radius: 28px`).
  - Completely removed full-width horizontal background bars and gradient bleeding.

### 6. Developer Hub Feedbacks Inbox & Weekly User Feedback Pipeline
- **Developer Hub Navigation**: Segmented tabs inside Developer Hub:
  `[ 💬 Conversations ({count}) ]   [ 💜 Feedbacks ({totalCount}) {unreadBadge} ]`
- **Developer Feedbacks Inbox Features**:
  - Real-time Firestore synchronization with local caching for 0ms instant display.
  - Search bar filtering by user display name, email, or message content.
  - Single-surface capsule search bar (`.dev-search-capsule`) with zero double background.
  - Status filters: *All*, *New*, *Read*.
  - Category filters: *Bug*, *Feature Request*, *UI/Design*, *Performance*, *AI/Suggestions*, *Expense Tracking*, *Other*.
  - Sort order toggle: *Newest First* vs. *Oldest First*.
  - User feedback cards with avatar initials, star ratings, timestamps, and full text.
  - Actions: *Mark as Read / Unread*, and *Delete* with custom confirmation modal.
  - Developer Test Action: `[ 🧪 Test Feedback Prompt ]` button to trigger in-app prompt simulation without consuming weekly timers.
- **Weekly In-App Feedback Prompt**:
  - Staggered pseudorandom lottery distribution based on UID hash across a 5-day spread.
  - Rules: Max 1 prompt per 7-day cycle, silenced for 7 days upon *Skip* or submission, silenced for 24h upon *Remind Me Later*.
  - Session safety: Requires 35+ seconds of calm session, never interrupts onboarding or auth routes.
  - Interactive submission form: 1-5 star rating, 7 category chips, message textarea.
  - Success message: *"Thank you! Your feedback helps us improve Expensy. 💜"*.
- **Firestore Security Rules**: Protected `/feedbacks/{feedbackId}` ensuring users can only create and read their own records, while the master developer retains administrative read, update, and delete access.

---

## 📊 11-Section Unified AI Analytics Suite

The Analytics hub (`/analytics`) delivers comprehensive real-time financial intelligence:

1. **Financial Health Score Card**: Dynamic composite score (0–100 pts) and letter grade (A+ to F) evaluating 6 distinct pillars: Budget Adherence (30 pts), Savings Rate (25 pts), Spending Consistency (15 pts), Expense-to-Income Ratio (15 pts), Subscription Burden (10 pts), and Debt & Loan Health (5 pts).
2. **Spending Heatmap Calendar**: Interactive 7-day calendar matrix displaying daily spending intensities, month navigation, dual red-blue border indicator for today, Indian festival icons, and celebratory birthday cake badges.
3. **Total Spent Summary Card**: Gradient summary card showing aggregate period spending, percentage comparison against previous period, and total transaction volume.
4. **Spending by Date (Daily Burn Velocity)**: Interactive SVG daily velocity line/bar graph with touch tooltips and per-day burn calculations.
5. **Category Breakdown (Donut Chart)**: Visual segment distribution of spending across categories with percentage allocations and item counts.
6. **AI Tips & Actionable Insights**: Auto-generated personalized financial coaching covering safe daily pacing, recurring subscription audits, and debt management advice.
7. **Smart Savings Leaderboard & Free Premium Rewards**: Real-time community savings rankings based on percentage of monthly budget saved with privacy opt-in toggle and a 1-tap claim card granting 30 Days of Free Full Premium to Top 3 Savers.
8. **Month-End Spend Forecast**: Linear daily burn velocity model predicting projected month-end savings or budget overrun.
9. **Category-Wise Spending Projections**: Category-by-category daily burn velocity and estimated month-end totals.
10. **Financial Health Score Breakdown**: Detailed points breakdown across all 6 financial health factors with tailored improvement advice.
11. **Unusual Spending Outliers / Anomalies**: Outlier detection identifying large or irregular transactions that deviate significantly from average spending habits.

---

## 🎨 8 Complete App UI Design Systems

1. **Neomorphism (Default Expensy Identity)**: Monochromatic soft matte canvas (`#e0e5ec` / `#141a24`), dual-source extruded drop shadows (`8px 8px 16px #b8c1ce, -8px -8px 16px #ffffff`), sunken inset input cavities, and convex tactile buttons that physically indent on tap.
2. **Minimalism**: Flat razor-sharp stark cards, razor-thin 1px micro-borders (`#e4e4e7` / `#27272a`), flat resting shadows (`0 1px 2px rgba(0,0,0,0.03)`), crisp `12px-16px` geometry, and rich high-contrast typography.
3. **Glassmorphism**: Multi-layered frosted glass with deep `backdrop-filter: blur(24px) saturate(200%)`, glowing specular reflection top/left borders, diffuse chromatic glow, and floating frosted navigation slabs.
4. **Claymorphism**: Chunky, puffy 3D inflated clay objects with massive pillowy corners (`30px`), dual inner bevel illumination, and bubbly tactile controls with spring bounce.
5. **Maximalism**: High-energy Neo-Brutalist design language with bold 2.5px solid black borders, unblurred offset solid block shadows (`5px 5px 0px`), crisp geometry, and mechanical snap buttons.
6. **Liquid Glass**: Fluid iridescent liquid glass with dynamic multi-stop sheen gradients, deep `blur(28px) saturate(220%)` optical refraction, and luminous chromatic drop shadows.
7. **Bento Grid**: Modular dashboard compartment framing, double-layer stroke framing with micro-beveled highlights, crisp `20px` radii, and clean segmented dividing rules.
8. **Spatial UI**: VisionOS-inspired floating aerial elevation, deep multi-tier spatial ambient shadows, z-depth layering, elevated header, and floating navigation with spatial aura.

---

## 👑 Membership Tiers & Monthly AI Quotas

| Tier | Price | AI Bill Scans | Voice & AI Entries | AI Chats | Ads & Highlights |
|---|---|---|---|---|---|
| **Free / Normal** | ₹0 (Forever) | **3** / month | **2** / month | **5** / month | Standard Ads & Banners |
| **AI & Smart** | ₹29 / month | **5** / month | **LOCKED** (0/mo) | **30** / month | **100% Ad-Free (NO ADS)**, Smart Alerts, 5 AM Plan |
| **Full Premium** | ₹249 / year | **50** / month | **30** / month | **100** / month | **100% Ad-Free**, Net Worth Hub, Cloud Sync, 8 UI Themes, Direct Dev Support |

> **Calendar-Month Reset**: All monthly quotas reset automatically on the 1st of every calendar month (`YYYY-MM`).  
> **Count on Success ONLY**: Cancelled scans, OCR failures, or image dropouts never consume user credits.  
> **Developer Whitelist**: `amitkumarsingh24688@gmail.com` receives lifetime Full Premium with 0 ads, developer hub, and inspector tools.

---

## 🗺️ Complete Inventory of 45 Routes

| Route Path | Subsystem & Functionality |
| :--- | :--- |
| `/` | Landing page, guest login, and primary Google/Email authentication |
| `/dashboard` | Main financial dashboard with balance, monthly spending, and quick actions |
| `/expenses` | Full transaction ledger with filters, search, and voice entry |
| `/expense-details` | Individual transaction breakdown, receipt viewer, and edit flows |
| `/income` | Income tracker with source breakdown and salary scheduling |
| `/loans` | Loan ledger, interest calculator, and settlement tracker |
| `/loan-details` | Comprehensive loan repayment schedule and history |
| `/analytics` | Segmented AI financial health analytics & savings leaderboard |
| `/chat` | CFP-grade Expensy AI financial assistant (6 distinct advisory modes) |
| `/split-bills` | Group bill splitting, Dodger calculations, and UPI payment deep links |
| `/family` | Shared household expense ledger and family member roles |
| `/savings` | Goal tracking, target completion dates, and automatic progress bars |
| `/investments` | Multi-asset portfolio tracker (stocks, crypto, mutual funds, gold) |
| `/networth` | Live consolidated net worth calculator |
| `/subscriptions` | Recurring subscription manager and auto-renewal alerts |
| `/budget-settings` | Overall and category-wise spending limit management |
| `/budget-setup` | First-time onboarding budget configuration wizard |
| `/name-setup` | First-time onboarding display name selector |
| `/phone-setup` | First-time onboarding phone verification flow |
| `/birthday-setup` | First-time onboarding Date of Birth & Zodiac selector |
| `/permissions-setup` | Native Android/iOS permission consent flow |
| `/notifications` | Notification history, budget alerts, and 5:00 AM / 9:30 PM schedules |
| `/profile` | Centralized profile and settings hub |
| `/profile/details` | Personal information, custom avatar cropping, and phone verification |
| `/theme-settings` | Theme management portal |
| `/theme-settings/app-theme` | Wallpaper customization, instant dark/light toggle, and color accents |
| `/theme-settings/app-ui` | 8 radical UI design language selector with sticky apply bar |
| `/languages` | Multi-language localization hub (English, Hindi, etc.) |
| `/developer-access` | Developer control panel and quota grants |
| `/developer-access/registered-accounts` | Live database accounts inspector and presence metrics |
| `/developer-access/registered-accounts/details` | Deep user account inspection and direct chat |
| `/privacy-center` | Privacy controls, data deletion, and full JSON/CSV export |
| `/privacy` | Public Privacy Policy |
| `/terms` | Terms of Service & acceptable use agreement |
| `/about` | Master about page & feature breakdown |
| `/support` | Help center, interactive FAQ, feedback guides, and direct email dispatch |
| `/download` | Mobile APK download and installation instructions |
| `/our-other-apps` | Ecosystem apps portfolio and cross-promotions |
| `/reset-password` | Firebase password reset and email verification |
| `/api/payment/create-order` | Server-side Razorpay order generation |
| `/api/payment/verify-payment` | Server-side Razorpay signature verification |
| `/api/payment/check-status` | Server-side subscription validation |

---

## 🚀 Future Roadmap & Planned Upgrades (v1.3.0 & v1.4.0)

### 📌 Milestone v1.3.0 (Next Minor Release)
- [ ] **Multi-Currency Automatic FX Engine**: Real-time foreign exchange rate conversion for international travel with offline currency caching and historical rate tracking.
- [ ] **Family & Shared Household Sync 2.0**: Multi-user shared budgets with granular permissions (Admin, Editor, Viewer) and joint household savings challenges.
- [ ] **Smart Receipt Line-Item Splitter**: Advanced AI tool that extracts individual items from restaurant/grocery bills and enables 1-tap item assignment to split members.
- [ ] **Smartwatch Companion (Wear OS & Apple Watch)**: Quick voice expense logging, safe-to-spend glances, and daily budget complication tiles.
- [ ] **Automatic Sunset/Sunrise Theme Scheduler**: Automatically shifts between Light and Dark themes based on local dusk/dawn astronomical coordinates.

### 📌 Milestone v1.4.0 (Major Platform Evolution)
- [ ] **Automated Bank Statement PDF Importer**: On-device AES-256 encrypted parsing of monthly bank e-statements (HDFC, SBI, ICICI, Axis, Kotak) with automatic categorization.
- [ ] **Direct UPI Deep-Linking for Settlements**: 1-tap settlement triggers that launch Google Pay, PhonePe, or Paytm with pre-populated VPAs and exact amounts.
- [ ] **Interactive Savings Milestones with Confetti Physics**: Celebratory particle physics and achievement badge unlocks as users reach financial milestones.
- [ ] **Android 14/15 Material You Dynamic Home Screen Widgets**: Interactive glanceable widgets for daily Safe-to-Spend pacing, quick '+' entry, and recent transactions.
- [ ] **Indian Income Tax Estimator (Old vs New Regime)**: Automated calculation of Section 80C/80D deductions and optimal tax regime recommendations based on logged investments and expenses.
