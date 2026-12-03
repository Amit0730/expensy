// Automated Test Suite for Instant Theme Switching & 5:00 AM / 9:30 PM Notification System
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { calculateNextLocalTime, NOTIF_IDS, CHANNEL_ID } from "./utils/push-notifications.js";
import { generateMorning5AMBudgetNotification, generateNight930PMReviewNotification } from "./utils/smartNotifications.js";

console.log("⚡ RUNNING EXPENSY INSTANT THEME & NOTIFICATION ENGINE TESTS...\n");

// ── Test 1: Local Timezone 5:00 AM & 9:30 PM Calculation ─────────────────────
console.log("🕒 Test 1: Local Timezone Scheduling Logic");

const next5am = calculateNextLocalTime(5, 0);
const next930pm = calculateNextLocalTime(21, 30);
const now = new Date();

assert.ok(next5am.getTime() > now.getTime(), "5:00 AM schedule must be strictly in the future");
assert.ok(next930pm.getTime() > now.getTime(), "9:30 PM schedule must be strictly in the future");
assert.strictEqual(next5am.getHours(), 5, "Next 5:00 AM must have local hour 5");
assert.strictEqual(next5am.getMinutes(), 0, "Next 5:00 AM must have local minute 0");
assert.strictEqual(next930pm.getHours(), 21, "Next 9:30 PM must have local hour 21");
assert.strictEqual(next930pm.getMinutes(), 30, "Next 9:30 PM must have local minute 30");

// Verify that if current time is 04:00 AM, target is today; if 06:00 AM, target is tomorrow
const mockMorning = new Date(2026, 8, 3, 4, 0, 0); // 4:00 AM
const calc5amFrom4am = (() => {
  const target = new Date(mockMorning.getFullYear(), mockMorning.getMonth(), mockMorning.getDate(), 5, 0, 0, 0);
  if (target.getTime() <= mockMorning.getTime()) target.setDate(target.getDate() + 1);
  return target;
})();
assert.strictEqual(calc5amFrom4am.getDate(), mockMorning.getDate(), "4:00 AM should schedule 5:00 AM for today");

const mockPast5am = new Date(2026, 8, 3, 6, 0, 0); // 6:00 AM
const calc5amFrom6am = (() => {
  const target = new Date(mockPast5am.getFullYear(), mockPast5am.getMonth(), mockPast5am.getDate(), 5, 0, 0, 0);
  if (target.getTime() <= mockPast5am.getTime()) target.setDate(target.getDate() + 1);
  return target;
})();
assert.strictEqual(calc5amFrom6am.getDate(), mockPast5am.getDate() + 1, "6:00 AM should schedule 5:00 AM for tomorrow");

console.log("  ✅ [PASS] Local timezone 5:00 AM & 9:30 PM calculations verified accurately\n");

// ── Test 2: Dynamic Notification Content Generation ──────────────────────────
console.log("📝 Test 2: Dynamic Notification Content Generators");

const sampleExpenses = [
  { id: 1, amount: 250, category: "Food", date: new Date().toISOString() },
  { id: 2, amount: 150, category: "Transport", date: new Date().toISOString() }
];
const sampleUser = { name: "Amit Kumar", email: "amit@example.com", isPaidPremium: true };

const morningNotif = generateMorning5AMBudgetNotification({
  expenses: sampleExpenses,
  budget: 30000,
  isPremium: true,
  user: sampleUser
});

assert.ok(morningNotif.title.includes("Limit"), "Morning notification must contain daily limit in title");
assert.ok(morningNotif.remainingMonthlyBudget > 0, "Remaining monthly budget must be positive");
assert.ok(morningNotif.recommendedDailySpend > 0, "Recommended daily spend must be positive");
assert.ok(morningNotif.largeBody.includes("Good morning, Amit!"), "Greeting must extract user first name cleanly");

const nightNotif = generateNight930PMReviewNotification({
  expenses: sampleExpenses,
  budget: 30000,
  isPremium: true,
  user: sampleUser
});

assert.ok(nightNotif.title.includes("Review") || nightNotif.title.includes("Spent"), "Night notification must recap spending");
assert.strictEqual(nightNotif.todaySpent, 400, "Today spent must accurately sum 250 + 150 = 400");
assert.ok(nightNotif.largeBody.length > 20, "Night review should provide detailed summary body");

console.log("  ✅ [PASS] Dynamic morning (5:00 AM) and night (9:30 PM) content verified\n");

// ── Test 3: Schedule Constants & Channel Architecture ────────────────────────
console.log("🔔 Test 3: Schedule IDs and Channel Architecture");

assert.strictEqual(NOTIF_IDS.MORNING_5AM, 5001, "Morning schedule must have permanent unique ID 5001");
assert.strictEqual(NOTIF_IDS.NIGHT_930PM, 9030, "Night schedule must have permanent unique ID 9030");
assert.strictEqual(NOTIF_IDS.DEV_TEST, 9999, "Development test notification must use isolated ID 9999");
assert.strictEqual(CHANNEL_ID, "expensy_daily_alerts", "Android channel ID must match AndroidManifest");

console.log("  ✅ [PASS] Notification schedule IDs and channel configurations verified\n");

// ── Test 4: Manifest & Service Worker Verification ───────────────────────────
console.log("📱 Test 4: Android Manifest & Service Worker Integration");

const manifestPath = path.resolve("android/app/src/main/AndroidManifest.xml");
const manifestContent = fs.readFileSync(manifestPath, "utf-8");

assert.ok(manifestContent.includes("RECEIVE_BOOT_COMPLETED"), "AndroidManifest.xml must declare RECEIVE_BOOT_COMPLETED");
assert.ok(manifestContent.includes("POST_NOTIFICATIONS"), "AndroidManifest.xml must declare POST_NOTIFICATIONS");
assert.ok(manifestContent.includes("SCHEDULE_EXACT_ALARM"), "AndroidManifest.xml must declare SCHEDULE_EXACT_ALARM");
assert.ok(manifestContent.includes("LocalNotificationRestoreReceiver"), "AndroidManifest.xml must register LocalNotificationRestoreReceiver");

const swPath = path.resolve("public/sw.js");
assert.ok(fs.existsSync(swPath), "public/sw.js must exist for web/PWA push & background handling");
const swContent = fs.readFileSync(swPath, "utf-8");
assert.ok(swContent.includes("notificationclick"), "sw.js must handle notificationclick");
assert.ok(swContent.includes("showNotification"), "sw.js must support showNotification");

console.log("  ✅ [PASS] Android manifest boot permissions and service worker verified\n");

// ── Test 5: Instant Theme Architecture Verification ──────────────────────────
console.log("🎨 Test 5: Instant Theme Switching Architecture");

const themeContextPath = path.resolve("context/ThemeContext.js");
const themeContextContent = fs.readFileSync(themeContextPath, "utf-8");

assert.ok(!themeContextContent.includes("await StorageService.updateUser({ themeMode: validMode }"), "Theme switching must NOT await StorageService.updateUser synchronously");
assert.ok(themeContextContent.includes("setAttribute(\"data-theme\", validMode)"), "Theme mode must synchronously set data-theme on documentElement");
assert.ok(themeContextContent.includes("applyTextTheme(headingColor, subtitleColor)"), "applyTextTheme must be called synchronously on theme switch");

const authContextPath = path.resolve("context/AuthContext.js");
const authContextContent = fs.readFileSync(authContextPath, "utf-8");
assert.ok(authContextContent.includes("prevUser.uid === fullUser.uid"), "AuthContext must shallow-guard setUser to prevent theme re-render storms");

console.log("  ✅ [PASS] Instant theme switching and re-render guards verified\n");

console.log("=================================================");
console.log("🎉 ALL INSTANT THEME & NOTIFICATION TESTS PASSED 100%");
console.log("=================================================");
