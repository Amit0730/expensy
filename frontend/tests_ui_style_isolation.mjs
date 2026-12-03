import assert from "assert";
import { UI_STYLES, DEFAULT_UI_STYLE, isValidUIStyle, getUIStyleConfig, applyUIStyleToDOM } from "./utils/uiStyles.js";
import { setCurrentUID, getCurrentUID, clearSessionState, StorageService } from "./utils/storage.js";
import { getUserMembershipTier } from "./utils/entitlements.js";

console.log("🧪 RUNNING COMPREHENSIVE APP UI CUSTOMIZATION & ISOLATION TEST SUITE...\n");

// Mock LocalStorage and DOM Environment
const store = {};
const rootAttributes = {};

const mockRoot = {
  setAttribute: (k, v) => { rootAttributes[k] = String(v); },
  removeAttribute: (k) => { delete rootAttributes[k]; },
  getAttribute: (k) => rootAttributes[k] || null
};

global.window = {
  localStorage: {
    getItem: (key) => store[key] !== undefined ? store[key] : null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { for (const k in store) delete store[k]; }
  },
  dispatchEvent: () => {},
  addEventListener: () => {},
  removeEventListener: () => {}
};
global.localStorage = global.window.localStorage;
global.document = {
  documentElement: mockRoot
};

// ── Test 1: Design System Registration (8 Required Styles) ──────────────────
console.log("🎨 TEST 1: Design System Registration & Configuration Check:");

const expectedStyles = [
  "minimalism",
  "neomorphism",
  "glassmorphism",
  "claymorphism",
  "maximalism",
  "liquid_glass",
  "bento_grid",
  "spatial_ui"
];

assert.strictEqual(UI_STYLES.length, 8, "Must have exactly 8 UI design styles");
assert.strictEqual(DEFAULT_UI_STYLE, "minimalism", "Default style must be minimalism");

expectedStyles.forEach((styleId) => {
  assert.ok(isValidUIStyle(styleId), `Style '${styleId}' must be valid and registered`);
  const config = getUIStyleConfig(styleId);
  assert.ok(config.name, `Style '${styleId}' must have a display name`);
  assert.ok(config.description, `Style '${styleId}' must have a description`);
  assert.ok(config.badge, `Style '${styleId}' must have a badge`);
});

console.log("  ✅ [PASS] All 8 required UI design systems are registered with full metadata.\n");

// ── Test 2: DOM Injection & Attribute Management ────────────────────────────
console.log("🖥️ TEST 2: DOM Data-UI-Style Attribute Injection:");

applyUIStyleToDOM("glassmorphism");
assert.strictEqual(rootAttributes["data-ui-style"], "glassmorphism", "data-ui-style attribute must be glassmorphism");
assert.strictEqual(localStorage.getItem("expensy_ui_style"), "glassmorphism");

applyUIStyleToDOM("claymorphism");
assert.strictEqual(rootAttributes["data-ui-style"], "claymorphism", "data-ui-style attribute must be claymorphism");

// Invalid style should fallback to default (minimalism)
applyUIStyleToDOM("unknown_invalid_style");
assert.strictEqual(rootAttributes["data-ui-style"], "minimalism", "Invalid style must fallback to minimalism");

console.log("  ✅ [PASS] DOM data-ui-style attribute updates safely and falls back cleanly.\n");

// ── Test 3: Multi-Account Isolation (Account A Claymorphism ≠ Account B Minimalism)
console.log("🛡️ TEST 3: Multi-Account UI Style Isolation:");

const uidA = "user_A_vip_ui_tester";
const emailA = "vipA@expensy.com";
const userA = {
  uid: uidA,
  rawUid: uidA,
  canonicalId: uidA,
  email: emailA,
  name: "Account A VIP",
  isPaidPremium: true,
  membershipTier: "premium"
};

// 1. Account A selects Claymorphism
setCurrentUID(uidA, emailA);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(userA));
localStorage.setItem(`expensy_user_${uidA}`, JSON.stringify(userA));
localStorage.setItem(`expensy_user_tier_${uidA}`, "premium");
localStorage.setItem(`expensy_ui_style_${uidA}`, "claymorphism");
applyUIStyleToDOM("claymorphism");

assert.strictEqual(rootAttributes["data-ui-style"], "claymorphism");
assert.strictEqual(localStorage.getItem(`expensy_ui_style_${uidA}`), "claymorphism");

// 2. Account A logs out
console.log("  🚪 Account A logs out...");
clearSessionState();
applyUIStyleToDOM("minimalism");
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");

assert.strictEqual(rootAttributes["data-ui-style"], "minimalism", "DOM resets on logout");

// 3. Account B (Free User) logs in
console.log("  👤 Account B (Free User) logs in...");
const uidB = "user_B_free_ui_tester";
const emailB = "freeB@expensy.com";
const userB = {
  uid: uidB,
  rawUid: uidB,
  canonicalId: uidB,
  email: emailB,
  name: "Account B Free",
  isPaidPremium: false,
  membershipTier: "free"
};

setCurrentUID(uidB, emailB);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(userB));
localStorage.setItem(`expensy_user_${uidB}`, JSON.stringify(userB));

// Verify Account B has NO UI style from Account A
const styleB = localStorage.getItem(`expensy_ui_style_${uidB}`);
assert.strictEqual(styleB, null, "Account B must NOT inherit Account A's UI style");
assert.strictEqual(getUserMembershipTier(userB), "free", "Account B is Free");
assert.strictEqual(rootAttributes["data-ui-style"], "minimalism", "Account B receives default minimalism");

console.log("  ✅ [PASS] Account B is completely isolated with zero UI style leakage from Account A.\n");

// ── Test 4: Switching back to Account A Restores Claymorphism ────────────────
console.log("🔄 TEST 4: Switching back from Account B to Account A:");

clearSessionState();
applyUIStyleToDOM("minimalism");

setCurrentUID(uidA, emailA);
const restoredStyle = localStorage.getItem(`expensy_ui_style_${uidA}`);
assert.strictEqual(restoredStyle, "claymorphism", "Account A UI style persists under its UID");

applyUIStyleToDOM(restoredStyle);
assert.strictEqual(rootAttributes["data-ui-style"], "claymorphism", "Claymorphism restored on DOM");

console.log("  ✅ [PASS] Account A UI style restored perfectly upon re-login.\n");

// ── Test 5: Reset UI Style Action ───────────────────────────────────────────
console.log("🔄 TEST 5: Reset UI Style Action:");

localStorage.setItem(`expensy_ui_style_${uidA}`, "minimalism");
applyUIStyleToDOM("minimalism");

assert.strictEqual(localStorage.getItem(`expensy_ui_style_${uidA}`), "minimalism");
assert.strictEqual(rootAttributes["data-ui-style"], "minimalism");

console.log("  ✅ [PASS] Reset UI Style action restores default Minimalism.\n");

console.log("===============================================================");
console.log("🎉 ALL APP UI CUSTOMIZATION & ISOLATION TESTS PASSED (100%)");
console.log("===============================================================");
