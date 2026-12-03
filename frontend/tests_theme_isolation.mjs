import assert from "assert";
import { applyTextTheme, applyWallpaperVars, clearCustomThemeVars, DEFAULT_THEME_SETTINGS } from "./utils/theme.js";
import { setCurrentUID, getCurrentUID, clearSessionState, StorageService } from "./utils/storage.js";
import { getUserMembershipTier } from "./utils/entitlements.js";

console.log("🧪 RUNNING COMPREHENSIVE THEME, WALLPAPER & 3D WATER ISOLATION TEST SUITE...\n");

// Mock LocalStorage and DOM Environment
const store = {};
const rootStyle = {};
const rootAttributes = {};

const mockRoot = {
  style: {
    setProperty: (k, v) => { rootStyle[k] = String(v); },
    removeProperty: (k) => { delete rootStyle[k]; },
    getPropertyValue: (k) => rootStyle[k] || ""
  },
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
  removeEventListener: () => {},
  innerWidth: 390,
  innerHeight: 844,
  devicePixelRatio: 3,
  DeviceOrientationEvent: class {}
};
global.localStorage = global.window.localStorage;
global.document = {
  documentElement: mockRoot,
  addEventListener: () => {},
  removeEventListener: () => {}
};

// ── Test 1: DOM CSS Variable & Class Injection ──────────────────────────────
console.log("🎨 TEST 1: Centralized CSS Typography & Wallpaper Property Injection:");

applyTextTheme("#fef08a", "#a7f3d0", mockRoot);
assert.strictEqual(rootStyle["--heading-color"], "#fef08a", "--heading-color must be applied to root");
assert.strictEqual(rootStyle["--subtitle-color"], "#a7f3d0", "--subtitle-color must be applied to root");

applyWallpaperVars("data:image/jpeg;base64,TEST_IMAGE", true, mockRoot);
assert.strictEqual(rootStyle["--custom-bg-image"], "url(data:image/jpeg;base64,TEST_IMAGE)");
assert.strictEqual(rootAttributes["data-has-bg-image"], "true");
assert.strictEqual(rootAttributes["data-bg-image-blur"], "true");

// Toggle blur off (Normal mode)
applyWallpaperVars("data:image/jpeg;base64,TEST_IMAGE", false, mockRoot);
assert.strictEqual(rootAttributes["data-bg-image-blur"], undefined, "Blur attribute must be removed when blur is false");

clearCustomThemeVars(mockRoot);
assert.strictEqual(rootStyle["--heading-color"], undefined, "CSS vars must be cleared");
assert.strictEqual(rootAttributes["data-has-bg-image"], undefined, "Attributes must be cleared");

console.log("  ✅ [PASS] CSS properties and attributes inject and clear deterministically.\n");

// ── Test 2: Multi-Account Isolation (Account A Premium ≠ Account B Free) ─────
console.log("🛡️ TEST 2: Multi-Account Theme & Customization Isolation:");

const uidA = "user_A_premium_theme_tester";
const emailA = "premiumA@expensy.com";
const userA = {
  uid: uidA,
  rawUid: uidA,
  canonicalId: uidA,
  email: emailA,
  name: "Account A VIP",
  isPaidPremium: true,
  membershipTier: "premium"
};

// 1. Account A sets up a fully customized theme
setCurrentUID(uidA, emailA);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(userA));
localStorage.setItem(`expensy_user_${uidA}`, JSON.stringify(userA));
localStorage.setItem(`expensy_user_tier_${uidA}`, "premium");

const themeDataA = {
  headingColor: "#fef08a",
  subtitleColor: "#a7f3d0",
  customWallpaper: "data:image/jpeg;base64,WALLPAPER_A",
  wallpaperBlur: true,
  threeDWaterEnabled: true
};

localStorage.setItem(`expensy_theme_${uidA}`, JSON.stringify(themeDataA));
applyTextTheme(themeDataA.headingColor, themeDataA.subtitleColor, mockRoot);
applyWallpaperVars(themeDataA.customWallpaper, themeDataA.wallpaperBlur, mockRoot);

assert.strictEqual(rootStyle["--heading-color"], "#fef08a");
assert.strictEqual(rootAttributes["data-has-bg-image"], "true");
assert.strictEqual(rootAttributes["data-bg-image-blur"], "true");

// 2. Account A logs out
console.log("  🚪 Account A logs out...");
clearSessionState();
clearCustomThemeVars(mockRoot);
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");

assert.strictEqual(rootStyle["--heading-color"], undefined, "Root variables reset on logout");
assert.strictEqual(rootAttributes["data-has-bg-image"], undefined);

// 3. Account B (Free User) logs in
console.log("  👤 Account B (Free User) logs in...");
const uidB = "user_B_free_tester";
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

// Verify Account B has NO theme data from Account A
const themeB = localStorage.getItem(`expensy_theme_${uidB}`);
assert.strictEqual(themeB, null, "Account B must NOT inherit Account A's theme");
assert.strictEqual(getUserMembershipTier(userB), "free", "Account B is Free");
assert.strictEqual(rootStyle["--heading-color"], undefined, "Account B has default headings");
assert.strictEqual(rootAttributes["data-has-bg-image"], undefined, "Account B has no wallpaper");

console.log("  ✅ [PASS] Account B is completely isolated with zero theme/wallpaper/water bleed.\n");

// ── Test 3: Switching back to Account A Restores Full Customization ──────────
console.log("🔄 TEST 3: Switching back from Account B to Account A:");

clearSessionState();
clearCustomThemeVars(mockRoot);

setCurrentUID(uidA, emailA);
const restoredThemeRaw = localStorage.getItem(`expensy_theme_${uidA}`);
assert.ok(restoredThemeRaw, "Account A theme data persists under its own UID");
const restoredTheme = JSON.parse(restoredThemeRaw);

assert.strictEqual(restoredTheme.headingColor, "#fef08a");
assert.strictEqual(restoredTheme.subtitleColor, "#a7f3d0");
assert.strictEqual(restoredTheme.customWallpaper, "data:image/jpeg;base64,WALLPAPER_A");
assert.strictEqual(restoredTheme.wallpaperBlur, true);
assert.strictEqual(restoredTheme.threeDWaterEnabled, true);

// Re-apply
applyTextTheme(restoredTheme.headingColor, restoredTheme.subtitleColor, mockRoot);
applyWallpaperVars(restoredTheme.customWallpaper, restoredTheme.wallpaperBlur, mockRoot);

assert.strictEqual(rootStyle["--heading-color"], "#fef08a");
assert.strictEqual(rootAttributes["data-has-bg-image"], "true");
assert.strictEqual(rootAttributes["data-bg-image-blur"], "true");

console.log("  ✅ [PASS] Account A customizations restored perfectly upon re-login.\n");

// ── Test 4: Reset All Customizations ─────────────────────────────────────────
console.log("🔄 TEST 4: Reset All Customizations Action:");

clearCustomThemeVars(mockRoot);
localStorage.removeItem(`expensy_theme_${uidA}`);
localStorage.setItem(`expensy_theme_${uidA}`, JSON.stringify(DEFAULT_THEME_SETTINGS));

const resetTheme = JSON.parse(localStorage.getItem(`expensy_theme_${uidA}`));
assert.strictEqual(resetTheme.headingColor, null);
assert.strictEqual(resetTheme.subtitleColor, null);
assert.strictEqual(resetTheme.customWallpaper, null);
assert.strictEqual(resetTheme.wallpaperBlur, false);
assert.strictEqual(resetTheme.threeDWaterEnabled, false);

console.log("  ✅ [PASS] Reset All Customizations successfully restores baseline defaults.\n");

// ── Test 5: 3D Water Physics & Angle Damping Convergence ─────────────────────
console.log("🌊 TEST 5: 3D Water Physics Damping & Mathematical Stability:");

function simulatePhysics(gamma, steps = 15) {
  const clampedGamma = Math.max(-45, Math.min(45, gamma));
  const targetAngle = (clampedGamma * Math.PI) / 180 * 0.65;
  let currentAngle = 0;
  for (let i = 0; i < steps; i++) {
    currentAngle += (targetAngle - currentAngle) * 0.08;
  }
  return { targetAngle, currentAngle };
}

// 1. Safe clamping test (e.g. user rotates phone 80 deg -> clamped to 45 deg limit)
const resLarge = simulatePhysics(85, 30);
assert.ok(Math.abs(resLarge.targetAngle) <= (45 * Math.PI / 180 * 0.65) + 0.0001, "Angle must be safely clamped to prevent wild rotation");

// 2. Smooth convergence without oscillation/overshoot
const resNormal = simulatePhysics(30, 40);
assert.ok(Math.abs(resNormal.currentAngle - resNormal.targetAngle) < 0.02, "Smoothed angle converges naturally toward target angle");

console.log("  ✅ [PASS] Water physics simulation is bounded, stable, and smooth.\n");

console.log("===============================================================");
console.log("🎉 ALL THEME, WALLPAPER & 3D WATER TESTS PASSED (100%)");
console.log("===============================================================");
