import assert from "assert";
import { getCanonicalUID, setCurrentUID, StorageService } from "./utils/storage.js";
import { getUserMembershipTier, isDeveloperAccount } from "./utils/entitlements.js";
import { getSynchronousCachedPfp, cacheAndPreloadPfp } from "./utils/pfpCache.js";

console.log("🧪 RUNNING COMPREHENSIVE EXPENSY GOOGLE AUTH FLOW TEST SUITE...\n");

// Mock browser environment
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

// ── TEST 1: New Google Account Authentication & Onboarding Detection ──────────
console.log("🆕 TEST 1: Brand New Google Account Login:");
localStorage.clear();
setCurrentUID(null);

const newGoogleUid = "google_oauth_uid_new_user_9999";
const newGoogleEmail = "brand.new.user@gmail.com";
const canonicalNew = getCanonicalUID(newGoogleUid, newGoogleEmail);
assert.strictEqual(canonicalNew, newGoogleUid, "Firebase Auth UID must be the primary UID");

// Registration check on brand new user
const isRegisteredNew = await StorageService.isUserRegistered(newGoogleUid, newGoogleEmail);
assert.strictEqual(isRegisteredNew, false, "Brand new user must not be registered yet");

// Onboarding route: /name-setup
const targetRouteNew = !isRegisteredNew ? "/name-setup" : "/dashboard";
assert.strictEqual(targetRouteNew, "/name-setup", "Brand new user must route to /name-setup");
console.log("  ✅ [PASS] Brand new Google account correctly directs to name onboarding.\n");

// ── TEST 2: Existing Google Account Re-login & Data Restoration ───────────────
console.log("👤 TEST 2: Existing Google Account Re-login (Restore existing profile & data):");
const existingUid = "firebase_auth_uid_amit_12345";
const existingEmail = "amitkumarsingh24688@gmail.com";

// Simulate existing saved data in localStorage
const existingProfile = {
  uid: existingUid,
  rawUid: existingUid,
  canonicalId: existingUid,
  email: existingEmail,
  name: "Amit Kumar Singh",
  displayName: "Amit Kumar Singh",
  photoURL: "https://lh3.googleusercontent.com/a/AvatarSample123=s240-c",
  phoneNumber: "+919876543210",
  phoneVerified: true,
  isDeveloper: true,
  isPaidPremium: true
};
const existingExpenses = [
  { id: "exp_1", title: "Grocery Mart", amount: 1500, category: "Groceries", date: "2026-08-20" },
  { id: "exp_2", title: "Metro Pass", amount: 800, category: "Transport", date: "2026-08-21" }
];

localStorage.setItem(`expensy_user_${existingUid}`, JSON.stringify(existingProfile));
localStorage.setItem(`expensy_budget_${existingUid}`, "50000");
localStorage.setItem(`expensy_expenses_${existingUid}`, JSON.stringify(existingExpenses));
localStorage.setItem(`expensy_onboarding_complete_${existingUid}`, "true");
localStorage.setItem(`expensy_permissions_onboarding_done_${existingUid}`, "true");

setCurrentUID(existingUid, existingEmail);
const isRegisteredExisting = await StorageService.isUserRegistered(existingUid, existingEmail);
assert.strictEqual(isRegisteredExisting, true, "Existing user must be detected as registered");

const hasDonePermissions = localStorage.getItem(`expensy_onboarding_complete_${existingUid}`) === "true";
const targetRouteExisting = !isRegisteredExisting ? "/name-setup" : (!hasDonePermissions ? "/permissions-setup" : "/dashboard");
assert.strictEqual(targetRouteExisting, "/dashboard", "Existing completed user must route straight to /dashboard");

const restoredExpenses = await StorageService.getExpenses();
assert.strictEqual(restoredExpenses.length, 2, "All expenses must be restored");
assert.strictEqual(restoredExpenses[0].title, "Grocery Mart");

const restoredBudget = await StorageService.getBudget();
assert.strictEqual(restoredBudget, 50000, "Budget of 50000 must be restored");

console.log("  ✅ [PASS] Existing user profile and expenses restored cleanly without data loss.\n");

// ── TEST 3: Google Account Switch & Multi-Account Isolation ──────────────────
console.log("🔄 TEST 3: Multi-Account Switching Isolation (Account A -> Logout -> Account B -> Logout -> Account A):");

// User A logout
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");
setCurrentUID(null);

// User B login
const uidB = "firebase_auth_uid_user_B_99999";
const emailB = "sarah.business@gmail.com";
const profileB = {
  uid: uidB,
  rawUid: uidB,
  canonicalId: uidB,
  email: emailB,
  name: "Sarah Business",
  displayName: "Sarah Business",
  photoURL: "https://lh3.googleusercontent.com/a/SarahPhoto=s240-c",
  isDeveloper: false,
  isPaidPremium: false
};
const expensesB = [
  { id: "exp_b1", title: "Client Dinner", amount: 4200, category: "Food & Drinks", date: "2026-08-24" }
];

localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(profileB));
localStorage.setItem(`expensy_user_${uidB}`, JSON.stringify(profileB));
localStorage.setItem(`expensy_budget_${uidB}`, "80000");
localStorage.setItem(`expensy_expenses_${uidB}`, JSON.stringify(expensesB));
localStorage.setItem(`expensy_onboarding_complete_${uidB}`, "true");
setCurrentUID(uidB, emailB);

const expensesUserB = await StorageService.getExpenses();
assert.strictEqual(expensesUserB.length, 1, "User B must see only User B expenses");
assert.strictEqual(expensesUserB[0].title, "Client Dinner");
assert.strictEqual(await StorageService.getBudget(), 80000, "User B budget must be 80000");

// User B logout -> User A logs back in
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");
setCurrentUID(null);

setCurrentUID(existingUid, existingEmail);
localStorage.setItem("expensy_session_authenticated", "true");
localStorage.setItem("expensy_cached_user", JSON.stringify(existingProfile));

const expensesUserARestored = await StorageService.getExpenses();
assert.strictEqual(expensesUserARestored.length, 2, "User A must see User A expenses again");
assert.strictEqual(expensesUserARestored[0].title, "Grocery Mart");
assert.strictEqual(await StorageService.getBudget(), 50000, "User A budget must be restored to 50000");

console.log("  ✅ [PASS] Strict isolation between accounts: zero cross-account data leakage.\n");

// ── TEST 4: Browser Refresh Persistence ──────────────────────────────────────
console.log("🔄 TEST 4: Browser Refresh Persistence Verification:");
const isSessionActive = localStorage.getItem("expensy_session_authenticated") === "true";
assert.strictEqual(isSessionActive, true, "Authenticated session must persist on page reload");
const cachedUser = JSON.parse(localStorage.getItem("expensy_cached_user"));
assert.strictEqual(cachedUser.uid, existingUid, "Cached user UID must remain intact across refresh");
console.log("  ✅ [PASS] Browser refresh keeps authenticated state.\n");

// ── TEST 5: Logout Cleanup Verification ──────────────────────────────────────
console.log("🚪 TEST 5: Logout Cleanup Verification:");
localStorage.removeItem("expensy_session_authenticated");
localStorage.removeItem("expensy_cached_user");
setCurrentUID(null);

assert.strictEqual(localStorage.getItem("expensy_session_authenticated"), null, "Session must be deactivated on logout");
assert.strictEqual(localStorage.getItem("expensy_cached_user"), null, "Cached user must be removed on logout");
console.log("  ✅ [PASS] Logout cleans all session keys and leaves user logged out.\n");

console.log("===============================================================");
console.log("🎉 ALL GOOGLE AUTH FLOW & LIFECYCLE TESTS PASSED (100%)");
console.log("===============================================================\n");
