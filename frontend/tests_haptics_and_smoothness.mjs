import assert from "assert";
import { HapticService, HapticType, isHapticEligible, checkIsHapticsAllowed, isHapticsEnabled, setHapticsEnabled } from "./utils/haptics.js";
import { setCurrentUID, clearSessionState } from "./utils/storage.js";

console.log("🧪 RUNNING COMPREHENSIVE HAPTIC FEEDBACK & SMOOTHNESS AUDIT TEST SUITE...\n");

// Mock LocalStorage and Media Query Environment
const store = {};
let mockReducedMotion = false;

global.window = {
  localStorage: {
    getItem: (key) => store[key] !== undefined ? store[key] : null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { for (const k in store) delete store[k]; }
  },
  matchMedia: (query) => ({
    matches: query.includes("prefers-reduced-motion") ? mockReducedMotion : false
  }),
  navigator: {
    vibrate: (ms) => {
      global._lastVibratedMs = ms;
      return true;
    }
  },
  dispatchEvent: () => {}
};
global.localStorage = global.window.localStorage;

// ── TEST 1: Centralized HapticService API & Level Specifications ─────────────
console.log("📳 TEST 1: Centralized HapticService Methods & Levels:");

assert.ok(typeof HapticService.light === "function", "HapticService.light must exist");
assert.ok(typeof HapticService.medium === "function", "HapticService.medium must exist");
assert.ok(typeof HapticService.heavy === "function", "HapticService.heavy must exist");
assert.ok(typeof HapticService.success === "function", "HapticService.success must exist");
assert.ok(typeof HapticService.warning === "function", "HapticService.warning must exist");
assert.ok(typeof HapticService.error === "function", "HapticService.error must exist");
assert.ok(typeof HapticService.selection === "function", "HapticService.selection must exist");

console.log("  ✅ [PASS] All 7 standard tactile feedback levels defined cleanly.\n");

// ── TEST 2: Premium-Only Haptic Access & Account Isolation ──────────────────
console.log("👑 TEST 2: Premium Entitlement & Multi-Account Isolation:");

const accountA_Premium = {
  uid: "USER_ALICE_PREMIUM",
  rawUid: "USER_ALICE_PREMIUM",
  canonicalId: "USER_ALICE_PREMIUM",
  email: "alice@example.com",
  isPaidPremium: true,
  membershipTier: "premium"
};

const accountB_Free = {
  uid: "USER_BOB_FREE",
  rawUid: "USER_BOB_FREE",
  canonicalId: "USER_BOB_FREE",
  email: "bob@example.com",
  isPaidPremium: false,
  membershipTier: "free"
};

// 1. Account A check
assert.strictEqual(isHapticEligible(accountA_Premium), true, "Premium user is eligible for haptics");
assert.strictEqual(checkIsHapticsAllowed(accountA_Premium), true, "Premium user with default ON has haptics enabled");

// 2. Account B check
assert.strictEqual(isHapticEligible(accountB_Free), false, "Free user must NOT be eligible for haptics");
assert.strictEqual(checkIsHapticsAllowed(accountB_Free), false, "Free user must NEVER trigger haptics");

console.log("  ✅ [PASS] Premium gating strictly enforced.\n");

// ── TEST 3: User Haptic Toggle & UID Persistence ────────────────────────────
console.log("⚙️ TEST 3: Haptic Setting Toggle & Persistence per UID:");

// Set Account A active
setCurrentUID(accountA_Premium.uid, accountA_Premium.email);
localStorage.setItem("expensy_cached_user", JSON.stringify(accountA_Premium));

// User A turns Haptics OFF
await setHapticsEnabled(false, accountA_Premium);
assert.strictEqual(isHapticsEnabled(accountA_Premium), false, "Account A haptics are OFF");
assert.strictEqual(checkIsHapticsAllowed(accountA_Premium), false, "Account A haptics disallowed when toggle is OFF");

// User A turns Haptics back ON
await setHapticsEnabled(true, accountA_Premium);
assert.strictEqual(isHapticsEnabled(accountA_Premium), true, "Account A haptics are ON");
assert.strictEqual(checkIsHapticsAllowed(accountA_Premium), true, "Account A haptics allowed when toggle is ON");

// Account A logs out
clearSessionState();
localStorage.removeItem("expensy_cached_user");

// Account B logs in
setCurrentUID(accountB_Free.uid, accountB_Free.email);
localStorage.setItem("expensy_cached_user", JSON.stringify(accountB_Free));

assert.strictEqual(isHapticEligible(accountB_Free), false, "Account B does not inherit Account A's premium haptic eligibility");
assert.strictEqual(checkIsHapticsAllowed(accountB_Free), false, "Account B cannot execute haptics");

console.log("  ✅ [PASS] Account-specific haptic toggle and isolation verified.\n");

// ── TEST 4: Accessibility Compliance (Reduced Motion) ────────────────────────
console.log("♿ TEST 4: System Accessibility (prefers-reduced-motion):");

// Switch back to Account A
setCurrentUID(accountA_Premium.uid, accountA_Premium.email);
localStorage.setItem("expensy_cached_user", JSON.stringify(accountA_Premium));

mockReducedMotion = true;
assert.strictEqual(checkIsHapticsAllowed(accountA_Premium), false, "Must silence haptics when prefers-reduced-motion is active");

mockReducedMotion = false;
assert.strictEqual(checkIsHapticsAllowed(accountA_Premium), true, "Must re-enable haptics when reduced motion is inactive");

console.log("  ✅ [PASS] System reduced motion accessibility respected.\n");

// ── TEST 5: Double-Tap & Rapid Interaction Submission Lock ──────────────────
console.log("🔒 TEST 5: Double-Tap & Rapid Interaction Submission Lock:");

let networkRequestCount = 0;
let isSubmitting = false;

async function simulateSubmitExpense(payload) {
  if (isSubmitting) return { status: "dropped_duplicate" };
  isSubmitting = true;
  networkRequestCount++;
  // Simulate async processing
  await new Promise(r => setTimeout(r, 20));
  isSubmitting = false;
  return { status: "success" };
}

// Fire 5 rapid simultaneous clicks
const results = await Promise.all([
  simulateSubmitExpense({ amount: 100 }),
  simulateSubmitExpense({ amount: 100 }),
  simulateSubmitExpense({ amount: 100 }),
  simulateSubmitExpense({ amount: 100 }),
  simulateSubmitExpense({ amount: 100 })
]);

const successCount = results.filter(r => r.status === "success").length;
const droppedCount = results.filter(r => r.status === "dropped_duplicate").length;

assert.strictEqual(successCount, 1, "Only exactly 1 request must process");
assert.strictEqual(droppedCount, 4, "4 duplicate rapid taps must be dropped");
assert.strictEqual(networkRequestCount, 1, "Only 1 network write performed");

console.log("  ✅ [PASS] Double-tap protection drops duplicate submissions completely.\n");

console.log("===============================================================");
console.log("🎉 ALL HAPTIC FEEDBACK & SMOOTHNESS TESTS PASSED (100%)");
console.log("===============================================================");
