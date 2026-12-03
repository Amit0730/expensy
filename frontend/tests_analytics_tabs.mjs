// Automated Unit & Integration Tests for Analytics Header Tabs & Dedicated Leaderboard View
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { calculateUserLeaderboardStats, getCurrentPeriodKey } from "./utils/leaderboard.js";

console.log("⚡ RUNNING EXPENSY ANALYTICS & LEADERBOARD TABS TEST SUITE...\n");

// ── Test 1: Deterministic Savings Calculation ────────────────────────────────
console.log("🧮 Test 1: Deterministic Leaderboard Savings Calculation");

const testExpenses = [
  { id: 1, amount: 2000, date: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01` },
  { id: 2, amount: 3000, date: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-05` }
];
const testBudget = 20000;

const stats = calculateUserLeaderboardStats(testExpenses, testBudget, "month");

assert.strictEqual(stats.spent, 5000, "Total spent must be exactly 2000 + 3000 = 5000");
assert.strictEqual(stats.budget, 20000, "Effective budget must be 20000");
assert.strictEqual(stats.usedPct, 25, "Used percentage must be (5000 / 20000) * 100 = 25%");
assert.strictEqual(stats.savedPct, 75, "Saved percentage must be 100 - 25 = 75%");
assert.strictEqual(stats.hasValidBudget, true, "Should have valid budget flag");

// Test zero budget edge case
const zeroBudgetStats = calculateUserLeaderboardStats(testExpenses, 0, "month");
assert.strictEqual(zeroBudgetStats.hasValidBudget, false, "Zero budget should report hasValidBudget = false");
assert.strictEqual(zeroBudgetStats.savedPct, 0, "Zero budget savedPct must be 0");

console.log("  ✅ [PASS] Leaderboard mathematical calculations verified\n");

// ── Test 2: Period Keys ──────────────────────────────────────────────────────
console.log("📅 Test 2: Current Period Keys");

const monthKey = getCurrentPeriodKey("month");
const yearKey = getCurrentPeriodKey("year");
const now = new Date();
const expectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const expectedYear = String(now.getFullYear());

assert.strictEqual(monthKey, expectedMonth, `Month key should be ${expectedMonth}`);
assert.strictEqual(yearKey, expectedYear, `Year key should be ${expectedYear}`);

console.log("  ✅ [PASS] Period keys verified for Month and Year\n");

// ── Test 3: Segmented Header Component Verification ──────────────────────────
console.log("🧭 Test 3: AnalyticsSegmentedHeader Component Structure");

const headerPath = path.resolve("components/AnalyticsSegmentedHeader.js");
assert.ok(fs.existsSync(headerPath), "components/AnalyticsSegmentedHeader.js must exist");
const headerContent = fs.readFileSync(headerPath, "utf-8");

assert.ok(headerContent.includes("AI Analytics"), "Segmented header must include 'AI Analytics' tab");
assert.ok(headerContent.includes("Leaderboard"), "Segmented header must include 'Leaderboard' tab");
assert.ok(headerContent.includes("role=\"tablist\""), "Segmented header must declare role=tablist for accessibility");
assert.ok(headerContent.includes("aria-selected"), "Segmented header must track aria-selected state");
assert.ok(headerContent.includes("hapticLight"), "Segmented header must provide haptic feedback on tab change");

console.log("  ✅ [PASS] AnalyticsSegmentedHeader accessibility & structure verified\n");

// ── Test 4: LeaderboardView Component Verification ───────────────────────────
console.log("🏆 Test 4: LeaderboardView Component Structure & Sections");

const leaderboardPath = path.resolve("components/LeaderboardView.js");
assert.ok(fs.existsSync(leaderboardPath), "components/LeaderboardView.js must exist");
const leaderboardContent = fs.readFileSync(leaderboardPath, "utf-8");

assert.ok(leaderboardContent.includes("Smart Savings Leaderboard"), "Must contain introduction banner");
assert.ok(leaderboardContent.includes("Show me on Leaderboard"), "Must contain privacy opt-in toggle");
assert.ok(leaderboardContent.includes("Your Ranking"), "Must contain user's own ranking card");
assert.ok(leaderboardContent.includes("Community Rankings"), "Must contain community rankings list");
assert.ok(leaderboardContent.includes("How Ranking Works"), "Must contain 'How Ranking Works' explanation");
assert.ok(leaderboardContent.includes("Savings % = ((Budget - Spending) / Budget) × 100"), "Must display exact formula");
assert.ok(leaderboardContent.includes("Monthly Full Premium Rewards"), "Must display rewards info card");
assert.ok(leaderboardContent.includes("Claim Free Membership"), "Must support Top 3 Free Premium claim card");

console.log("  ✅ [PASS] LeaderboardView structure and complete section list verified\n");

// ── Test 5: Analytics Page Integration Verification ──────────────────────────
console.log("📄 Test 5: Analytics Page Clean Separation & Zero Regressions");

const pagePath = path.resolve("app/analytics/page.js");
const pageContent = fs.readFileSync(pagePath, "utf-8");

assert.ok(pageContent.includes("AnalyticsSegmentedHeader"), "Analytics page must import and use AnalyticsSegmentedHeader");
assert.ok(pageContent.includes("LeaderboardView"), "Analytics page must import and use LeaderboardView");
assert.ok(pageContent.includes("const [activeTab, setActiveTab] = useState(\"analytics\")"), "Analytics page must have activeTab state");
assert.ok(pageContent.includes("activeTab === \"leaderboard\""), "Analytics page must conditionally render LeaderboardView");

// Verify all 10 Analytics sections are preserved in the file
assert.ok(pageContent.includes("FinancialHealthCard"), "Section 1: FinancialHealthCard must be present");
assert.ok(pageContent.includes("ExpenseHeatmap"), "Section 2: ExpenseHeatmap must be present");
assert.ok(pageContent.includes("Total Spent Summary"), "Section 3: Total Spent Summary must be present");
assert.ok(pageContent.includes("Spending by Date"), "Section 4: Spending by Date must be present");
assert.ok(pageContent.includes("Category Breakdown"), "Section 5: Category Breakdown must be present");
assert.ok(pageContent.includes("AI Tips & Actionable Insights"), "Section 6: AI Tips must be present");
assert.ok(pageContent.includes("Month-End Spend Forecast"), "Section 7: Month-End Spend Forecast must be present");
assert.ok(pageContent.includes("Category-Wise Spending Projections"), "Section 8: Category Projections must be present");
assert.ok(pageContent.includes("Financial Health Score Breakdown"), "Section 9: Health Breakdown must be present");
assert.ok(pageContent.includes("Unusual Spending Outliers"), "Section 10: Unusual Spending Outliers must be present");

console.log("  ✅ [PASS] All 10 Analytics sections preserved and Leaderboard partitioned cleanly\n");

console.log("=========================================================");
console.log("🎉 ALL ANALYTICS HEADER TABS & LEADERBOARD TESTS PASSED!");
console.log("=========================================================");
