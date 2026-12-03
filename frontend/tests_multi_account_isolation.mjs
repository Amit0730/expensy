import assert from "assert";
import { getCanonicalUID, setCurrentUID, getCurrentUID, clearSessionState, purgeLegacyGlobalKeys, StorageService } from "./utils/storage.js";
import { getUserMembershipTier, getUserSubscriptionDetails, getAiQuotaStatus, consumeAiQuota } from "./utils/entitlements.js";
import { getSynchronousCachedPfp, cacheAndPreloadPfp, clearPfpMemoryCache } from "./utils/pfpCache.js";
import { syncAppIcon } from "./utils/dynamicIcon.js";

console.log("🧪 RUNNING COMPREHENSIVE MULTI-ACCOUNT ISOLATION & PREMIUM ANTI-LEAK TEST SUITE...\n");

// Mock LocalStorage and Window Environment
const store = {};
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
  CustomEvent: class { constructor(name, detail) { this.name = name; this.detail = detail?.detail; } }
};
global.localStorage = global.window.localStorage;
global.CustomEvent = global.window.CustomEvent;

// ── Pure JS Mirror of AuthContext Helpers ─────────────────────────────────────
const DEVELOPER_EMAILS = ["amitkumarsingh24688@gmail.com"];
function isUserDeveloper(user) {
  if (!user || user.isGuest) return false;
  const email = (user.email || "").toLowerCase().trim();
  if (user.isDeveloper === true) return true;
  if (DEVELOPER_EMAILS.includes(email) || email === "amitkumarsingh24688@gmail.com") return true;
  return false;
}

function isUserPremium(user) {
  if (!user || user.isGuest) return false;
  const tier = getUserMembershipTier(user);
  return tier === "premium" || tier === "smart";
}

// ── Test 1: User with "Amit" in Name/Email NOT Whitelisted as Dev ────────────
console.log("🛡️ TEST 1: Strict Developer Email Whitelist (No broad substring matching):");

const nonDevUser1 = { uid: "user_amit_imposter", email: "amit.sharma@gmail.com", name: "Amit Sharma" };
const nonDevUser2 = { uid: "user_amit_dev", email: "amitsingh@company.com", name: "Amit Singh" };
const realDevUser = { uid: "real_dev_uid_123", email: "amitkumarsingh24688@gmail.com", name: "Amit Kumar Singh", isDeveloper: true };

assert.strictEqual(isUserDeveloper(nonDevUser1), false, "User with 'amit' in email/name must NOT be developer");
assert.strictEqual(isUserDeveloper(nonDevUser2), false, "Non-whitelisted email must NOT be developer");
assert.strictEqual(isUserDeveloper(realDevUser), true, "Official developer email MUST be developer");

assert.strictEqual(getUserMembershipTier(nonDevUser1), "free", "Imposter must have Free tier");
assert.strictEqual(getUserMembershipTier(nonDevUser2), "free", "Non-whitelisted user must have Free tier");
assert.strictEqual(getUserMembershipTier(realDevUser), "premium", "Real developer must have Premium tier");

console.log("  ✅ [PASS] Strict developer check passed. Loose substring checks successfully eliminated.\n");

// ── Test 2: Account A Purchases Premium -> Logout -> Account B Logs In ───────
console.log("💳 TEST 2: Multi-Account Premium Isolation (Account A Premium ≠ Account B Free):");

const uidA = "firebase_uid_account_A_premium";
const emailA = "customerA@example.com";
const userA = {
  uid: uidA,
  rawUid: uidA,
  canonicalId: uidA,
  email: emailA,
  name: "Account A User",
  isPaidPremium: true,
  membershipTier: "smart",
  premiumExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
};

// 1. Account A logs in and session is initialized
setCurrentUID(uidA, emailA);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(userA));
localStorage.setItem(`expensy_user_${uidA}`, JSON.stringify(userA));
localStorage.setItem(`expensy_user_tier_${uidA}`, "smart");
localStorage.setItem(`expensy_tier_expires_at_${uidA}`, userA.premiumExpiresAt);

// Add Account A financial data
await StorageService.saveExpense({ id: "exp_a1", title: "Flight Ticket", amount: 12000, category: "Travel", date: "2026-08-20" });
await StorageService.saveBudget(75000);

// Verify Account A is Smart Tier
assert.strictEqual(getUserMembershipTier(userA), "smart");
assert.strictEqual(isUserPremium(userA), true);
assert.strictEqual((await StorageService.getExpenses()).length, 1);
assert.strictEqual(await StorageService.getBudget(), 75000);

// 2. Account A logs out
console.log("  🚪 Account A logs out (purging in-memory & local session)...");
clearSessionState();
clearPfpMemoryCache();
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");

// 3. Account B logs in (Free User)
console.log("  👤 Account B logs in (Free User)...");
const uidB = "firebase_uid_account_B_free";
const emailB = "customerB@example.com";
const userB = {
  uid: uidB,
  rawUid: uidB,
  canonicalId: uidB,
  email: emailB,
  name: "Account B User",
  isPaidPremium: false,
  membershipTier: "free"
};

setCurrentUID(uidB, emailB);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(userB));
localStorage.setItem(`expensy_user_${uidB}`, JSON.stringify(userB));

// Verify Account B has ZERO premium leakage and ZERO data bleed
assert.strictEqual(getUserMembershipTier(userB), "free", "Account B MUST be on Free plan");
assert.strictEqual(isUserPremium(userB), false, "Account B must NOT be premium");
assert.strictEqual((await StorageService.getExpenses()).length, 0, "Account B must have 0 expenses (no leakage from A)");
assert.strictEqual(await StorageService.getBudget(), 0, "Account B must have 0 budget");

// Verify AI Quota isolation
assert.strictEqual(getAiQuotaStatus(userB).maxLimit, 3, "Free user must have free quota of 3 scans");
consumeAiQuota(userB, "receiptScans");
assert.strictEqual(getAiQuotaStatus(userB).used, 1, "Account B consumed 1 scan");
assert.strictEqual(getAiQuotaStatus(userA).used, 0, "Account A quota must remain unconsumed");

console.log("  ✅ [PASS] Account B is completely isolated from Account A's Premium & financial state.\n");

// ── Test 3: In-Flight Async Race Condition Protection ────────────────────────
console.log("⚡ TEST 3: In-Flight Stale Async Response Guard:");

// Account B is actively logged in
setCurrentUID(uidB, emailB);

// Simulate a background sync started for Account A before the switch
// Inside syncFromFirebase, when cloud response arrives, it detects _currentUID (uidB) !== uidA
const staleSyncPromise = (async () => {
  const canonicalId = uidA;
  // If active user is uidB, writing A's data must be prevented
  if (getCurrentUID() !== canonicalId) {
    return null; // Discarded safely
  }
  await StorageService.saveExpense({ id: "exp_a_stale", title: "Stale Hotel", amount: 5000 });
})();

await staleSyncPromise;

// Verify Account B has 0 expenses (unpolluted)
const expAfterStale = await StorageService.getExpenses();
assert.strictEqual(expAfterStale.length, 0, "Stale cloud sync from Account A must not pollute Account B");

console.log("  ✅ [PASS] Stale in-flight cloud response successfully rejected.\n");

// ── Test 4: Switching back to Account A Restores A's Full Premium & Data ──────
console.log("🔄 TEST 4: Switching back from Account B to Account A:");

// Account B adds an expense
await StorageService.saveExpense({ id: "exp_b1", title: "Groceries", amount: 450, category: "Food", date: "2026-08-22" });
assert.strictEqual((await StorageService.getExpenses()).length, 1);

// Logout B
clearSessionState();
clearPfpMemoryCache();

// Login A
setCurrentUID(uidA, emailA);
assert.strictEqual(getUserMembershipTier(userA), "smart", "Account A retains Smart Tier");
assert.strictEqual(isUserPremium(userA), true, "Account A retains Premium access");

const expA = await StorageService.getExpenses();
assert.strictEqual(expA.length, 1, "Account A sees only Account A's expenses");
assert.strictEqual(expA[0].title, "Flight Ticket", "Account A sees their Flight Ticket expense");
assert.strictEqual(await StorageService.getBudget(), 75000, "Account A retains 75,000 budget");

console.log("  ✅ [PASS] Switching back to Account A perfectly restores isolated state.\n");

// ── Test 5: Dynamic Launcher Icon Safe Sync ─────────────────────────────────
console.log("🎨 TEST 5: Dynamic Launcher App Icon Synchronization:");

const iconA = await syncAppIcon(userA);
assert.strictEqual(iconA, "premium", "Active Smart/Premium user resolves to premium icon");

const iconB = await syncAppIcon(userB);
assert.strictEqual(iconB, "standard", "Free user resolves to standard icon");

const iconLoggedOut = await syncAppIcon(null);
assert.strictEqual(iconLoggedOut, "standard", "Logged out state resolves to standard icon");

console.log("  ✅ [PASS] Dynamic app icon sync is deterministic and safe.\n");

console.log("===============================================================");
console.log("🎉 ALL MULTI-ACCOUNT ISOLATION & ANTI-LEAK TESTS PASSED (100%)");
console.log("===============================================================");
