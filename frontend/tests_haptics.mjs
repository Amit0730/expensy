import assert from "assert";
import HapticService, {
  HapticType,
  isHapticEligible,
  checkIsHapticsAllowed,
  isHapticsEnabled,
  setHapticsEnabled,
  hapticLight,
  hapticMedium,
  hapticHeavy,
  hapticSuccess,
  hapticWarning,
  hapticError,
  hapticSelection
} from "./utils/haptics.js";

console.log("🧪 RUNNING HAPTIC SERVICE & PREMIUM ENTITLEMENT TEST SUITE...\n");

// Mock localStorage and window for Node environment
const store = {};
global.window = {
  localStorage: {
    getItem: (key) => store[key] || null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { for (const k in store) delete store[k]; }
  },
  matchMedia: () => ({ matches: false }),
  navigator: {
    vibrate: (pattern) => {
      global.__vibrateCalledWith = pattern;
      return true;
    }
  }
};
global.localStorage = global.window.localStorage;

// ── 1. Entitlement Verification Tests ─────────────────────────────────────────
console.log("👑 1. Premium & AI Smart Entitlement Tests:");

const freeUser = { isPaidPremium: false, membershipTier: "free" };
const smartUser = { isPaidPremium: true, membershipTier: "smart", premiumExpiresAt: new Date(Date.now() + 86400000).toISOString() };
const premiumUser = { isPaidPremium: true, membershipTier: "premium", premiumExpiresAt: new Date(Date.now() + 86400000).toISOString() };
const devUser = { email: "amitkumarsingh24688@gmail.com", isDeveloper: true };
const expiredUser = { isPaidPremium: true, membershipTier: "premium", premiumExpiresAt: new Date(Date.now() - 86400000).toISOString() };

assert.strictEqual(isHapticEligible(freeUser), false, "Free users must NOT be eligible for premium haptics");
assert.strictEqual(isHapticEligible(smartUser), true, "AI Smart users MUST be eligible for premium haptics");
assert.strictEqual(isHapticEligible(premiumUser), true, "Full Premium users MUST be eligible for premium haptics");
assert.strictEqual(isHapticEligible(devUser), true, "Developer account MUST be eligible for premium haptics");
assert.strictEqual(isHapticEligible(expiredUser), false, "Expired subscription users must NOT be eligible");

console.log("  ✅ [PASS] All membership tiers correctly evaluated for haptic eligibility\n");

// ── 2. User Toggle Setting Tests ──────────────────────────────────────────────
console.log("⚙️ 2. User Setting Toggle Persistence Tests:");

// Reset storage
localStorage.clear();
assert.strictEqual(isHapticsEnabled(), true, "Default haptics setting must be enabled (true)");

// Turn OFF
setHapticsEnabled(false);
assert.strictEqual(isHapticsEnabled(), false, "Haptics setting must reflect false after setHapticsEnabled(false)");
assert.strictEqual(localStorage.getItem("expensy_haptics_enabled"), "false", "Setting must persist to localStorage");

// Check allowance with toggle OFF for a premium user
assert.strictEqual(checkIsHapticsAllowed(premiumUser), false, "When toggle is OFF, haptics must be blocked even for premium users");

// Turn ON
setHapticsEnabled(true);
assert.strictEqual(isHapticsEnabled(), true, "Haptics setting must reflect true after setHapticsEnabled(true)");
assert.strictEqual(checkIsHapticsAllowed(premiumUser), true, "When toggle is ON and user is premium, haptics must be allowed");
assert.strictEqual(checkIsHapticsAllowed(freeUser), false, "When toggle is ON but user is free, haptics must be blocked");

console.log("  ✅ [PASS] User toggle persists and strictly controls haptic generation\n");

// ── 3. Haptic Execution & Intensity Tests ─────────────────────────────────────
console.log("⚡ 3. Haptic Trigger & Intensity Tests:");

// Setup premium user in cache
localStorage.setItem("expensy_cached_user", JSON.stringify(premiumUser));
localStorage.setItem("expensy_haptics_enabled", "true");

global.__vibrateCalledWith = null;
hapticLight();
assert.strictEqual(global.__vibrateCalledWith, 8, "Light haptic must trigger subtle 8ms vibration");

// Wait 50ms to bypass throttle
await new Promise(r => setTimeout(r, 50));
hapticMedium();
assert.strictEqual(global.__vibrateCalledWith, 18, "Medium haptic must trigger 18ms vibration");

await new Promise(r => setTimeout(r, 50));
hapticHeavy();
assert.strictEqual(global.__vibrateCalledWith, 30, "Heavy haptic must trigger 30ms vibration");

await new Promise(r => setTimeout(r, 90));
hapticSuccess();
assert.deepStrictEqual(global.__vibrateCalledWith, [12, 35, 12], "Success haptic must trigger confirmation pattern [12, 35, 12]");

console.log("  ✅ [PASS] All haptic intensity levels and patterns fire accurately\n");

// ── 4. Rapid Duplicate Throttling Test ────────────────────────────────────────
console.log("🛡️ 4. Anti-Duplicate Burst Throttling Test:");

global.__vibrateCalledWith = null;
hapticLight();
const firstCall = global.__vibrateCalledWith;
assert.strictEqual(firstCall, 8);

// Immediately fire second light haptic without delay
global.__vibrateCalledWith = "SHOULD_BE_THROTTLED";
hapticLight();
assert.strictEqual(global.__vibrateCalledWith, "SHOULD_BE_THROTTLED", "Rapid duplicate burst must be throttled and dropped");

console.log("  ✅ [PASS] Rapid duplicate taps dropped with zero stutter or buzzing\n");

// ── 5. Free User Non-Vibration Test ──────────────────────────────────────────
console.log("🚫 5. Free User Non-Vibration Enforcement Test:");

localStorage.setItem("expensy_cached_user", JSON.stringify(freeUser));
global.__vibrateCalledWith = "NO_VIBRATION";
await new Promise(r => setTimeout(r, 50));
hapticMedium();
assert.strictEqual(global.__vibrateCalledWith, "NO_VIBRATION", "Free user must NOT trigger any vibration");

console.log("  ✅ [PASS] Non-premium user strictly receives no haptic feedback\n");

console.log("========================================");
console.log("🎉 ALL HAPTIC SERVICE TESTS PASSED (100%)");
console.log("========================================");
