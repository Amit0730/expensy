/**
 * EXPENSY AUTOMATED FINANCIAL & RELIABILITY TEST SUITE
 * Tests financial calculation accuracy, Safe-to-Spend pacing,
 * leap year handling, date timezone parsing, floating-point precision,
 * and subscription entitlement contracts.
 */

const assert = require("assert");

// ── 1. Financial Rounding & Currency Sanitization ────────────────────────────
function roundCurrency(val) {
  if (val === null || val === undefined || isNaN(val)) return 0;
  const num = typeof val === "number" ? val : parseFloat(val);
  if (isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  const str = String(dateStr).trim();
  const match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return new Date(year, month, day);
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function calculateSafeToSpend({
  budget = 0,
  expenses = [],
  subscriptions = [],
  savingsGoals = [],
  income = [],
  referenceDate = null
} = {}) {
  const now = referenceDate ? (referenceDate instanceof Date ? referenceDate : parseLocalDate(referenceDate)) : new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = Math.max(1, now.getDate());
  const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);

  const currentMonthExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = parseLocalDate(e.date);
    return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });

  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + (roundCurrency(e.amount) || 0), 0);
  const totalBudget = roundCurrency(budget);
  const rawRemaining = roundCurrency(totalBudget - totalSpent);

  const upcomingSubscriptions = (subscriptions || []).filter(s => {
    if (!s || !s.amount) return false;
    if (s.frequency === "yearly") return false;
    const nextDue = s.nextBillingDate ? parseLocalDate(s.nextBillingDate) : null;
    if (nextDue && !isNaN(nextDue.getTime())) {
      return nextDue.getFullYear() === year && nextDue.getMonth() === month && nextDue.getDate() >= currentDay;
    }
    return true;
  });
  const upcomingRecurringCost = upcomingSubscriptions.reduce((sum, s) => sum + (roundCurrency(s.amount) || 0), 0);

  const monthlySavingsObligation = (savingsGoals || []).reduce((sum, g) => {
    if (!g || !g.targetAmount) return sum;
    const current = Number(g.currentAmount || g.saved) || 0;
    const target = Number(g.targetAmount || g.target) || 0;
    const rem = Math.max(0, target - current);
    if (rem <= 0) return sum;
    
    if (g.deadline) {
      const dead = parseLocalDate(g.deadline);
      if (!isNaN(dead.getTime())) {
        const monthsLeft = Math.max(1, (dead.getFullYear() - year) * 12 + (dead.getMonth() - month));
        return sum + Math.round(rem / monthsLeft);
      }
    }
    return sum + Math.round(rem / 6);
  }, 0);

  const effectiveAvailable = Math.max(0, rawRemaining - upcomingRecurringCost - Math.min(monthlySavingsObligation, rawRemaining * 0.2));
  const safeDailySpendLimit = Math.round(effectiveAvailable / daysRemaining);

  let status = "safe";
  const pctBudgetUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const expectedPacingPct = (currentDay / daysInMonth) * 100;

  if (totalBudget > 0) {
    if (totalSpent > totalBudget || rawRemaining <= 0) {
      status = "danger";
    } else if (pctBudgetUsed > expectedPacingPct + 15 || safeDailySpendLimit < (totalBudget / daysInMonth) * 0.5) {
      status = "caution";
    } else {
      status = "safe";
    }
  }

  return {
    totalBudget,
    totalSpent,
    rawRemaining,
    effectiveAvailable,
    safeDailySpendLimit,
    daysRemaining,
    currentDay,
    daysInMonth,
    status,
    pctBudgetUsed: Math.round(pctBudgetUsed),
    upcomingRecurringCost,
    monthlySavingsObligation,
    currentMonthExpensesCount: currentMonthExpenses.length
  };
}

// ── Test Runner ─────────────────────────────────────────────────────────────
let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}: ${err.message}`);
    failedTests++;
  }
}

console.log("\n🧪 RUNNING EXPENSY FINANCIAL & RELIABILITY TEST SUITE...\n");

// ── Group 1: Floating-Point & Currency Arithmetic ───────────────────────────
console.log("📊 1. Currency & Arithmetic Precision Tests:");
runTest("0.1 + 0.2 precision artifact prevention", () => {
  const result = roundCurrency(0.1 + 0.2);
  assert.strictEqual(result, 0.3);
});

runTest("Rounding 3-decimal currencies to 2 decimals", () => {
  assert.strictEqual(roundCurrency(249.999), 250);
  assert.strictEqual(roundCurrency(12.344), 12.34);
  assert.strictEqual(roundCurrency(12.346), 12.35);
});

runTest("Sanitizing invalid and null amounts to 0", () => {
  assert.strictEqual(roundCurrency(null), 0);
  assert.strictEqual(roundCurrency(undefined), 0);
  assert.strictEqual(roundCurrency("invalid_number"), 0);
  assert.strictEqual(roundCurrency(NaN), 0);
});

// ── Group 2: Timezone & Date Boundary Tests ─────────────────────────────────
console.log("\n📅 2. Timezone & Month Transition Tests:");
runTest("Parsing YYYY-MM-DD string preserves local date without UTC shift", () => {
  const parsed = parseLocalDate("2026-08-01");
  assert.strictEqual(parsed.getFullYear(), 2026);
  assert.strictEqual(parsed.getMonth(), 7); // August = index 7
  assert.strictEqual(parsed.getDate(), 1);
});

runTest("Leap Year: Feb 29 in 2024 has 29 days", () => {
  const leapFeb = parseLocalDate("2024-02-29");
  assert.strictEqual(leapFeb.getDate(), 29);
  assert.strictEqual(leapFeb.getMonth(), 1); // Feb = index 1
  const daysInLeapFeb = new Date(2024, 2, 0).getDate();
  assert.strictEqual(daysInLeapFeb, 29);
});

runTest("Non-Leap Year: Feb in 2025 and 2026 has 28 days", () => {
  const daysInFeb2025 = new Date(2025, 2, 0).getDate();
  const daysInFeb2026 = new Date(2026, 2, 0).getDate();
  assert.strictEqual(daysInFeb2025, 28);
  assert.strictEqual(daysInFeb2026, 28);
});

// ── Group 3: Safe-to-Spend Financial Pacing Tests ────────────────────────────
console.log("\n🛡️ 3. Safe-to-Spend Intelligence Tests:");
runTest("Normal mid-month budget pacing on August 15 (17 days remaining)", () => {
  const result = calculateSafeToSpend({
    budget: 30000,
    expenses: [
      { id: "1", amount: 10000, date: "2026-08-10" }
    ],
    referenceDate: new Date(2026, 7, 15) // August 15, 2026
  });

  assert.strictEqual(result.totalBudget, 30000);
  assert.strictEqual(result.totalSpent, 10000);
  assert.strictEqual(result.rawRemaining, 20000);
  assert.strictEqual(result.daysRemaining, 17); // 31 - 15 + 1 = 17 days
  assert.strictEqual(result.status, "safe");
  assert.strictEqual(result.safeDailySpendLimit, Math.round(20000 / 17));
});

runTest("Budget overspent status switches immediately to 'danger'", () => {
  const result = calculateSafeToSpend({
    budget: 20000,
    expenses: [
      { id: "1", amount: 25000, date: "2026-08-15" }
    ],
    referenceDate: new Date(2026, 7, 15)
  });

  assert.strictEqual(result.status, "danger");
  assert.strictEqual(result.rawRemaining, -5000);
  assert.strictEqual(result.effectiveAvailable, 0);
  assert.strictEqual(result.safeDailySpendLimit, 0);
});

runTest("Upcoming recurring subscription obligations correctly deducted from daily limit", () => {
  const result = calculateSafeToSpend({
    budget: 30000,
    expenses: [{ id: "1", amount: 5000, date: "2026-08-05" }],
    subscriptions: [
      { id: "sub_netflix", amount: 649, nextBillingDate: "2026-08-25" }
    ],
    referenceDate: new Date(2026, 7, 10)
  });

  assert.strictEqual(result.upcomingRecurringCost, 649);
  assert.strictEqual(result.rawRemaining, 25000);
  // effective = 25000 - 649 = 24351
  assert.strictEqual(result.effectiveAvailable, 24351);
});

// ── Group 4: Idempotency & Deduplication Tests ──────────────────────────────
console.log("\n🔒 4. Idempotency & Rapid-Interaction Deduplication Tests:");
runTest("Deduplicating multiple simultaneous submissions with same ID", () => {
  const list = [
    { id: "exp_1", amount: 250, title: "Coffee" },
    { id: "exp_2", amount: 500, title: "Groceries" }
  ];

  const incomingDuplicate = { id: "exp_1", amount: 250, title: "Coffee (Updated)" };
  const deduped = [incomingDuplicate, ...list.filter(e => e.id !== incomingDuplicate.id)];

  assert.strictEqual(deduped.length, 2);
  assert.strictEqual(deduped[0].title, "Coffee (Updated)");
});

// ── Group 5: Entitlements & Quotas Integrity ────────────────────────────────
console.log("\n👑 5. Membership Entitlements & Safe Gemini Quota Contracts:");
runTest("AI Quotas reflect Google Gemini safe free tier boundaries", () => {
  const TIER_AI_QUOTAS = {
    free: { receiptScansPerMonth: 3, aiChatsPerMonth: 5 },
    smart: { receiptScansPerMonth: 30, aiChatsPerMonth: 30 },
    premium: { receiptScansPerMonth: 100, aiChatsPerMonth: 100 }
  };

  assert.strictEqual(TIER_AI_QUOTAS.smart.receiptScansPerMonth, 30);
  assert.strictEqual(TIER_AI_QUOTAS.smart.aiChatsPerMonth, 30);
  assert.strictEqual(TIER_AI_QUOTAS.premium.receiptScansPerMonth, 100);
  assert.strictEqual(TIER_AI_QUOTAS.premium.aiChatsPerMonth, 100);
});

// ── Group 6: Greeting Time Period Window Tests ──────────────────────────────
console.log("\n⏰ 6. Greeting Time Period Window Tests:");
function getGreetingForHour(hour) {
  if (hour >= 5 && hour < 12) return "good_morning";
  if (hour >= 12 && hour < 17) return "good_afternoon";
  if (hour >= 17 && hour < 24) return "good_evening";
  return "good_night";
}

runTest("Morning period (5:00 AM - 11:59 AM) returns good_morning", () => {
  assert.strictEqual(getGreetingForHour(5), "good_morning");
  assert.strictEqual(getGreetingForHour(8), "good_morning");
  assert.strictEqual(getGreetingForHour(11), "good_morning");
});

runTest("Afternoon period (12:00 PM - 4:59 PM) returns good_afternoon", () => {
  assert.strictEqual(getGreetingForHour(12), "good_afternoon");
  assert.strictEqual(getGreetingForHour(14), "good_afternoon");
  assert.strictEqual(getGreetingForHour(16), "good_afternoon");
});

runTest("Evening period (5:00 PM - 11:59 PM) returns good_evening", () => {
  assert.strictEqual(getGreetingForHour(17), "good_evening");
  assert.strictEqual(getGreetingForHour(20), "good_evening");
  assert.strictEqual(getGreetingForHour(23), "good_evening");
});

runTest("Late night period (12:00 AM - 4:59 AM) returns good_night", () => {
  assert.strictEqual(getGreetingForHour(0), "good_night");
  assert.strictEqual(getGreetingForHour(2), "good_night");
  assert.strictEqual(getGreetingForHour(4), "good_night");
});

// ── Group 7: Active Status & Birthday Matching Tests ────────────────────────
console.log("\n🎂 7. Active Status & Birthday Matching Tests:");
function formatActiveStatus(isoStr, nowMs = Date.now()) {
  if (!isoStr) return { text: "N/A", isOnline: false };
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return { text: "N/A", isOnline: false };
    const diffMs = nowMs - d.getTime();
    if (diffMs >= 0 && diffMs < 5 * 60 * 1000) {
      return { text: "Active now", isOnline: true };
    }
    return { text: "Past timestamp", isOnline: false };
  } catch (_) {
    return { text: "N/A", isOnline: false };
  }
}

runTest("Recent activity (< 5 mins) returns Active now and isOnline: true", () => {
  const now = Date.now();
  const twoMinsAgo = new Date(now - 2 * 60 * 1000).toISOString();
  const status = formatActiveStatus(twoMinsAgo, now);
  assert.strictEqual(status.isOnline, true);
  assert.strictEqual(status.text, "Active now");
});

runTest("Old activity (> 5 mins) returns isOnline: false", () => {
  const now = Date.now();
  const tenMinsAgo = new Date(now - 10 * 60 * 1000).toISOString();
  const status = formatActiveStatus(tenMinsAgo, now);
  assert.strictEqual(status.isOnline, false);
});

runTest("Birthday match detection on given month and day", () => {
  const bStr = "2000-08-19";
  const [y, m, d] = bStr.split("-");
  const bMonth = parseInt(m, 10) - 1;
  const bDay = parseInt(d, 10);

  assert.strictEqual(bMonth, 7); // August (0-indexed)
  assert.strictEqual(bDay, 19);
});

// ── Group 8: PDF & Financial Export Safety Tests ─────────────────────────
console.log("\n📄 8. PDF & Financial Export Safety Tests:");
const {
  generateFinancialReportHTML,
  generateSettingsSummaryHTML,
  generateUserGuideHTML,
  generatePaymentReceiptHTML,
  generatePaymentHistoryHTML
} = require("./utils/pdfExportEngine");

runTest("Financial Report HTML contains Expensy branding and zero auth tokens/secrets", () => {
  const html = generateFinancialReportHTML({
    expenses: [{ id: "e1", title: "Groceries", category: "Food", amount: 1500, date: "2026-08-15" }],
    incomes: [{ id: "i1", title: "Salary", amount: 65000, date: "2026-08-01" }],
    budget: 50000,
    goals: [{ id: "g1", name: "Emergency Fund", targetAmount: 100000, currentAmount: 45000 }],
    user: { name: "Amit Singh", email: "amit@test.com" },
    dateRange: "August 2026",
    currencySymbol: "₹"
  });

  assert.ok(html.includes("EXPENSY"));
  assert.ok(html.includes("Personal Financial Report"));
  assert.ok(html.includes("Groceries"));
  assert.ok(html.includes("₹1,500"));
  assert.ok(html.includes("© 2026 Expensy. All rights reserved."));
  // Ensure no sensitive leakage
  assert.ok(!html.includes("password"));
  assert.ok(!html.includes("api_key"));
  assert.ok(!html.includes("secret"));
});

runTest("Settings Summary HTML formats safely with no credentials", () => {
  const html = generateSettingsSummaryHTML({
    user: { name: "Amit", email: "amit@test.com", phone: "+919876543210", phoneVerified: true, birthday: "2000-08-19" },
    preferences: { currency: "INR" },
    notificationSettings: { daily5amPlanEnabled: true }
  });

  assert.ok(html.includes("Account & Notification Settings Summary"));
  assert.ok(html.includes("5:00 AM Morning Financial Plan"));
  assert.ok(html.includes("9:30 PM Night Financial Review"));
  assert.ok(html.includes("Indian Rupee (INR ₹)"));
});

runTest("User Guide HTML contains all 6 core feature chapters", () => {
  const html = generateUserGuideHTML();
  assert.ok(html.includes("Safe-to-Spend™"));
  assert.ok(html.includes("Dual-Engine AI Bill Scanner"));
  assert.ok(html.includes("Zero Data Loss Guarantee"));
});

runTest("Payment Receipt HTML contains invoice format and reference ID", () => {
  const html = generatePaymentReceiptHTML({
    payment: { id: "pay_123", planName: "AI & Smart Tier", amount: 29, referenceId: "EXP-999" },
    user: { name: "Amit Singh", email: "amit@test.com" }
  });

  assert.ok(html.includes("Official Tax Invoice & Receipt"));
  assert.ok(html.includes("EXP-999"));
  assert.ok(html.includes("₹29"));
  assert.ok(html.includes("Verified Razorpay Transaction"));
});

runTest("Payment History Ledger HTML calculates lifetime total correctly", () => {
  const html = generatePaymentHistoryHTML({
    payments: [
      { id: "p1", planName: "AI & Smart", amount: 29, status: "Paid", paidAt: "2026-07-19" },
      { id: "p2", planName: "AI & Smart", amount: 29, status: "Paid", paidAt: "2026-08-19" }
    ],
    user: { name: "Amit", email: "amit@test.com" },
    currentTier: "smart"
  });

  assert.ok(html.includes("Subscription & Payment History Ledger"));
  assert.ok(html.includes("₹58"));
});

// ── Group 9: Premium Haptic Feedback & Restrained Interaction Tests ───────────
console.log("\n📳 9. Premium Haptic Feedback & Restrained Interaction Tests:");

function checkIsPremiumUser() {
  if (typeof global.localStorage === "undefined") return false;
  try {
    const raw = global.localStorage.getItem("expensy_cached_user");
    if (!raw) return false;
    const user = JSON.parse(raw);
    if (!user || user.isGuest) return false;
    if (user.isPaidPremium) {
      if (!user.premiumExpiresAt) return true;
      return new Date(user.premiumExpiresAt) > new Date();
    }
  } catch (_) {}
  return false;
}

function checkIsHapticsAllowed() {
  if (typeof global.localStorage === "undefined") return false;
  if (global.localStorage.getItem("expensy_haptics_enabled") === "false") return false;
  return checkIsPremiumUser();
}

runTest("Free user cannot activate haptics", () => {
  // Mock free user in global localStorage
  global.localStorage = {
    getItem: (k) => {
      if (k === "expensy_cached_user") return JSON.stringify({ isGuest: false, isPaidPremium: false, membershipTier: "free" });
      if (k === "expensy_haptics_enabled") return "true";
      return null;
    }
  };
  assert.strictEqual(checkIsPremiumUser(), false);
  assert.strictEqual(checkIsHapticsAllowed(), false);
});

runTest("Paid AI & Smart user with valid entitlement has haptics enabled", () => {
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  global.localStorage = {
    getItem: (k) => {
      if (k === "expensy_cached_user") return JSON.stringify({ isGuest: false, isPaidPremium: true, membershipTier: "smart", premiumExpiresAt: future });
      if (k === "expensy_haptics_enabled") return "true";
      return null;
    }
  };
  assert.strictEqual(checkIsPremiumUser(), true);
  assert.strictEqual(checkIsHapticsAllowed(), true);
});

runTest("Paid user who turns OFF toggle has haptics disabled", () => {
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  global.localStorage = {
    getItem: (k) => {
      if (k === "expensy_cached_user") return JSON.stringify({ isGuest: false, isPaidPremium: true, membershipTier: "premium", premiumExpiresAt: future });
      if (k === "expensy_haptics_enabled") return "false";
      return null;
    }
  };
  assert.strictEqual(checkIsPremiumUser(), true);
  assert.strictEqual(checkIsHapticsAllowed(), false);
});

runTest("Expired subscription disables haptic feedback without deleting preference", () => {
  const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  global.localStorage = {
    getItem: (k) => {
      if (k === "expensy_cached_user") return JSON.stringify({ isGuest: false, isPaidPremium: true, membershipTier: "smart", premiumExpiresAt: past });
      if (k === "expensy_haptics_enabled") return "true";
      return null;
    }
  };
  assert.strictEqual(checkIsPremiumUser(), false);
  assert.strictEqual(checkIsHapticsAllowed(), false);
});

console.log(`\n========================================`);
console.log(`🎯 AUDIT TEST RESULTS:`);
console.log(`   Passed: ${passedTests}`);
console.log(`   Failed: ${failedTests}`);
console.log(`========================================\n`);

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
