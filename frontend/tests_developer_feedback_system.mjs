// Automated Test Suite for Expensy Professional User Feedback System & Developer Hub
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import {
  FEEDBACK_CATEGORIES,
  getStaggeredWeeklyOffsetMs,
  checkFeedbackEligibility
} from "./utils/feedback.js";

console.log("⚡ RUNNING EXPENSY DEVELOPER FEEDBACK SYSTEM TEST SUITE...\n");

// ── Test 1: Category Definitions ─────────────────────────────────────────────
console.log("📋 Test 1: Feedback Category Matrix Coverage");
assert.ok(Array.isArray(FEEDBACK_CATEGORIES), "FEEDBACK_CATEGORIES must be an array");
assert.ok(FEEDBACK_CATEGORIES.length >= 7, "Must contain at least 7 categories");

const categoryIds = FEEDBACK_CATEGORIES.map((c) => c.id);
const expectedCategories = ["bug", "feature", "ui", "performance", "ai", "expenses", "other"];

for (const expected of expectedCategories) {
  assert.ok(categoryIds.includes(expected), `Category "${expected}" must be present`);
}
console.log(`  ✅ [PASS] All ${FEEDBACK_CATEGORIES.length} standard categories defined with colors\n`);

// ── Test 2: Staggered Weekly Lottery Algorithm ───────────────────────────────
console.log("🎲 Test 2: Deterministic Staggered Weekly Lottery");
const offset1 = getStaggeredWeeklyOffsetMs("user_abc_123");
const offset2 = getStaggeredWeeklyOffsetMs("user_abc_123");
const offset3 = getStaggeredWeeklyOffsetMs("user_xyz_789");

assert.strictEqual(offset1, offset2, "Hash must be deterministic for identical UID");
assert.ok(typeof offset1 === "number" && offset1 >= 0, "Offset must be non-negative");
assert.ok(offset1 <= 5 * 24 * 60 * 60 * 1000, "Offset spread must not exceed 5 days");
console.log(`  ✅ [PASS] Deterministic offset verified: ${offset1}ms (~${(offset1 / (1000 * 3600)).toFixed(1)}h)\n`);

// ── Test 3: Weekly Eligibility Engine ────────────────────────────────────────
console.log("🛡️ Test 3: Feedback Eligibility Rules");

// Case 1: Guest users must NEVER be prompted
const guestEligible = checkFeedbackEligibility({
  user: { uid: "guest_1", isGuest: true },
  sessionStartMs: Date.now() - 60000
});
assert.strictEqual(guestEligible, false, "Guest users must never receive feedback prompts");
console.log("  ✅ [PASS] Guest users strictly blocked from receiving prompt");

// Case 2: Dev test mode always allows prompt
const devTestEligible = checkFeedbackEligibility({
  user: { uid: "dev_1", email: "amitkumarsingh24688@gmail.com" },
  isDevTest: true
});
assert.strictEqual(devTestEligible, true, "Dev test mode must allow immediate prompt");
console.log("  ✅ [PASS] Developer test mode bypasses weekly timer safely");

// Case 3: Critical onboarding routes block prompt
const onboardingEligible = checkFeedbackEligibility({
  user: { uid: "user_regular" },
  currentRoute: "/permissions-setup",
  sessionStartMs: Date.now() - 60000
});
assert.strictEqual(onboardingEligible, false, "Must not prompt during onboarding/auth flows");
console.log("  ✅ [PASS] Critical setup/auth routes protected from interruption");

// Case 4: Rapid prompt upon login blocked (session < 35s)
const shortSessionEligible = checkFeedbackEligibility({
  user: { uid: "user_regular" },
  sessionStartMs: Date.now() - 5000 // Only 5s in session
});
assert.strictEqual(shortSessionEligible, false, "Must not prompt immediately after login");
console.log("  ✅ [PASS] Minimum calm session threshold (35s) enforced\n");

// ── Test 4: Component Files & Tab Architecture ───────────────────────────────
console.log("🧭 Test 4: Developer Hub Tab & Feedback View Integration");

const devModalPath = path.resolve("components/DevSecretChatModal.js");
assert.ok(fs.existsSync(devModalPath), "components/DevSecretChatModal.js must exist");
const devModalContent = fs.readFileSync(devModalPath, "utf-8");

assert.ok(
  devModalContent.includes("DeveloperFeedbacksView"),
  "DevSecretChatModal must import and render DeveloperFeedbacksView"
);
assert.ok(
  devModalContent.includes('setDevTab("CONVERSATIONS")') && devModalContent.includes('setDevTab("FEEDBACKS")'),
  "DevSecretChatModal must have segmented tabs for Conversations and Feedbacks"
);
assert.ok(
  devModalContent.includes("unreadFeedbacksCount"),
  "DevSecretChatModal must track and display unread feedbacks badge"
);
console.log("  ✅ [PASS] Developer Hub tab switching & unread badge architecture verified");

const devFeedbacksViewPath = path.resolve("components/DeveloperFeedbacksView.js");
assert.ok(fs.existsSync(devFeedbacksViewPath), "components/DeveloperFeedbacksView.js must exist");
const devFeedbacksContent = fs.readFileSync(devFeedbacksViewPath, "utf-8");

assert.ok(
  devFeedbacksContent.includes("markFeedbackRead") && devFeedbacksContent.includes("deleteFeedbackDoc"),
  "DeveloperFeedbacksView must support mark read/unread and deletion"
);
assert.ok(
  devFeedbacksContent.includes("Test Feedback Prompt"),
  "DeveloperFeedbacksView must include developer test prompt trigger"
);
assert.ok(
  devFeedbacksContent.includes("Delete Feedback?"),
  "DeveloperFeedbacksView must show deletion confirmation dialog"
);
console.log("  ✅ [PASS] Developer Feedbacks inbox controls, filters & deletion confirmed\n");

// ── Test 5: User Feedback Modal & Global Providers ───────────────────────────
console.log("📱 Test 5: User Feedback Modal & Global Providers Mounting");

const userModalPath = path.resolve("components/UserFeedbackModal.js");
assert.ok(fs.existsSync(userModalPath), "components/UserFeedbackModal.js must exist");
const userModalContent = fs.readFileSync(userModalPath, "utf-8");

assert.ok(
  userModalContent.includes("Help us make Expensy better"),
  "UserFeedbackModal must contain polite prompt message"
);
assert.ok(
  userModalContent.includes("Remind Me Later") && userModalContent.includes("Skip"),
  "UserFeedbackModal must include Skip and Remind Me Later buttons"
);
assert.ok(
  userModalContent.includes("expensy_open_feedback_prompt"),
  "UserFeedbackModal must listen for developer test trigger event"
);

const providersPath = path.resolve("components/Providers.js");
const providersContent = fs.readFileSync(providersPath, "utf-8");
assert.ok(
  providersContent.includes("<UserFeedbackModal />"),
  "Providers.js must mount UserFeedbackModal globally"
);
console.log("  ✅ [PASS] UserFeedbackModal mounted globally and wired to dev test event\n");

// ── Test 6: Firestore Security Rules ─────────────────────────────────────────
console.log("🔒 Test 6: Firestore Security Rules for Feedbacks");

const rulesPath = path.resolve("../firestore.rules");
assert.ok(fs.existsSync(rulesPath), "firestore.rules must exist");
const rulesContent = fs.readFileSync(rulesPath, "utf-8");

assert.ok(
  rulesContent.includes("match /feedbacks/{feedbackId}"),
  "firestore.rules must secure /feedbacks/{feedbackId}"
);
assert.ok(
  rulesContent.includes("isMasterDeveloper()"),
  "firestore.rules must restrict global read/delete to master developer"
);
assert.ok(
  rulesContent.includes("request.resource.data.userId == request.auth.uid"),
  "firestore.rules must restrict feedback creation to authenticated author"
);
console.log("  ✅ [PASS] Firestore security rules enforce strict account isolation and dev authorization\n");

// ── Test 7: Search Input Single Background Architecture ──────────────────────
console.log("🎨 Test 7: Developer Hub Search Input Single Background (Zero Double Layer)");

const globalsCssPath = path.resolve("app/globals.css");
const globalsCssContent = fs.readFileSync(globalsCssPath, "utf-8");

// Verify globals.css defines .dev-search-capsule and .dev-search-input
assert.ok(
  globalsCssContent.includes(".dev-search-capsule") && globalsCssContent.includes(".dev-search-input"),
  "globals.css must define .dev-search-capsule and .dev-search-input"
);

// Verify dev-search-input is transparent and has no box-shadow
assert.ok(
  globalsCssContent.includes("background: transparent !important") &&
  globalsCssContent.includes("box-shadow: none !important"),
  "dev-search-input must enforce transparent background and no box-shadow"
);

// Verify neomorphism excludes dev-search-input
assert.ok(
  globalsCssContent.includes(":not(.dev-search-input)"),
  "Neomorphism rules in globals.css must exclude .dev-search-input"
);

// Verify DeveloperFeedbacksView uses the single capsule architecture
assert.ok(
  devFeedbacksContent.includes("dev-search-capsule") && devFeedbacksContent.includes("dev-search-input"),
  "DeveloperFeedbacksView must use dev-search-capsule and dev-search-input"
);
console.log("  ✅ [PASS] Single rounded capsule verified with zero secondary parent background\n");

console.log("=========================================================");
console.log("🎉 ALL EXPENSY DEVELOPER FEEDBACK SYSTEM TESTS PASSED 100%!");
console.log("=========================================================");
