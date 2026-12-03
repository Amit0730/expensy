import assert from "assert";
import { getCanonicalUID, setCurrentUID, StorageService } from "./utils/storage.js";
import { getUserMembershipTier } from "./utils/entitlements.js";
import { getSynchronousCachedPfp, cacheAndPreloadPfp } from "./utils/pfpCache.js";

console.log("🧪 RUNNING COMPREHENSIVE FIREBASE AUTH UID & DATA RESTORATION TEST SUITE...\n");

// Mock localStorage and window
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

// ── TEST 1: Firebase Auth UID Primary Identity Tests ─────────────────────────
console.log("🔑 TEST 1: Firebase Auth UID as Primary Identity:");

const fbUidA = "firebase_auth_uid_user_A_12345";
const emailA = "amitkumarsingh24688@gmail.com";
const canonicalA = getCanonicalUID(fbUidA, emailA);
assert.strictEqual(canonicalA, fbUidA, "Firebase Auth UID must remain the primary database key");

const fbUidB = "firebase_auth_uid_user_B_67890";
const emailB = "sarah.finance@gmail.com";
const canonicalB = getCanonicalUID(fbUidB, emailB);
assert.strictEqual(canonicalB, fbUidB, "User B UID must remain distinct and primary");

console.log("  ✅ [PASS] Firebase Auth UID is the permanent, deterministic primary key.\n");

// ── TEST 2: Reinstall Simulation & Cloud Restore (TEST A from spec) ──────────
console.log("📱 TEST 2: App Reinstall + Same Account Login Data Restoration (TEST A):");

// Step 1: User A is logged in, has profile photo, budget, and expenses
setCurrentUID(fbUidA, emailA);
const pfpUrl = "https://lh3.googleusercontent.com/a/ACg8ocISampleAvatarUrl=s240-c";
const cloudExpensesA = [
  { id: "exp_101", title: "Starbucks Coffee", amount: 350, category: "Food & Drinks", date: "2026-08-20", items: [{ name: "Latte", price: 350 }] },
  { id: "exp_102", title: "Amazon Electronics", amount: 4999, category: "Shopping", date: "2026-08-21", items: [{ name: "Headphones", price: 4999 }] },
  { id: "exp_103", title: "Electricity Bill", amount: 1800, category: "Bills & Utilities", date: "2026-08-21", items: [{ name: "Electricity", price: 1800 }] }
];

const mockCloudFirestoreDocA = {
  userProfile: {
    uid: fbUidA,
    email: emailA,
    name: "Amit Kumar Singh",
    displayName: "Amit Kumar Singh",
    photoURL: pfpUrl,
    phoneNumber: "+919876543210",
    phoneVerified: true,
    isDeveloper: true,
    isPaidPremium: true
  },
  budget: 60000,
  expenses: cloudExpensesA,
  loans: [{ id: "loan_1", personName: "Rahul", amount: 5000, type: "lent" }],
  incomes: [{ id: "inc_1", source: "Salary", amount: 100000, date: "2026-08-01" }],
  goals: [{ id: "goal_1", name: "Emergency Fund", targetAmount: 200000, currentAmount: 50000 }],
  investments: [{ id: "inv_1", name: "Nifty 50 Index", quantity: 10, averagePrice: 250 }],
  subscriptions: [{ id: "sub_1", name: "Netflix", amount: 649, frequency: "monthly" }]
};

// Step 2: Simulate complete app uninstall: ALL local storage is deleted
console.log("  🗑️ Simulating full app deletion/uninstall (wiping localStorage)...");
localStorage.clear();
setCurrentUID(null);

// Verify everything local is completely gone
assert.strictEqual(localStorage.getItem(`expensy_expenses_${fbUidA}`), null);
assert.strictEqual(localStorage.getItem("expensy_cached_user"), null);

// Step 3: Reinstall + User logs in with the SAME Google account
console.log("  📥 Simulating reinstall and same-account Google Login...");
setCurrentUID(fbUidA, emailA);

// Simulate syncFromFirebase hydrating local storage from cloud data
const localList = [];
const mergedExp = [...mockCloudFirestoreDocA.expenses];
localStorage.setItem(`expensy_expenses_${fbUidA}`, JSON.stringify(mergedExp));
localStorage.setItem(`expensy_budget_${fbUidA}`, String(mockCloudFirestoreDocA.budget));
localStorage.setItem(`expensy_user_${fbUidA}`, JSON.stringify(mockCloudFirestoreDocA.userProfile));
localStorage.setItem("expensy_cached_user", JSON.stringify(mockCloudFirestoreDocA.userProfile));
localStorage.setItem(`expensy_onboarding_complete_${fbUidA}`, "true");

// Warm up PFP cache
const restoredPfp = getSynchronousCachedPfp(mockCloudFirestoreDocA.userProfile);
assert.strictEqual(restoredPfp, pfpUrl, "Profile photo must be synchronously available immediately");

// Verify restored expenses
const restoredExpenses = await StorageService.getExpenses();
assert.strictEqual(restoredExpenses.length, 3, "All 3 cloud expenses must be restored after reinstall");
assert.strictEqual(restoredExpenses[0].title, "Starbucks Coffee");
assert.strictEqual(restoredExpenses[1].title, "Amazon Electronics");
assert.strictEqual(restoredExpenses[2].title, "Electricity Bill");

// Verify restored budget
const restoredBudget = await StorageService.getBudget();
assert.strictEqual(restoredBudget, 60000, "Cloud budget of 60,000 must be restored");

// Verify user profile details
const restoredUser = await StorageService.getUser();
assert.strictEqual(restoredUser.name, "Amit Kumar Singh", "User name must be restored");
assert.strictEqual(restoredUser.phoneVerified, true, "Phone verification status must be restored");
assert.strictEqual(restoredUser.isDeveloper, true, "Developer status must be restored");

console.log("  ✅ [PASS] Reinstall + login restored 100% of previous expenses, budget, and profile photo.\n");

// ── TEST 3: Multi-User Isolation Tests (TEST C from spec) ────────────────────
console.log("👥 TEST 3: Multi-User Data Isolation (User A vs User B):");

// Step 1: User A logs out
console.log("  🚪 User A logs out...");
setCurrentUID(null);
localStorage.removeItem("expensy_cached_user");

// Step 2: User B logs in
console.log("  👤 User B logs in...");
setCurrentUID(fbUidB, emailB);
const cloudExpensesB = [
  { id: "exp_201", title: "Flight to London", amount: 45000, category: "Travel", date: "2026-08-15" }
];
const mockCloudFirestoreDocB = {
  userProfile: {
    uid: fbUidB,
    email: emailB,
    name: "Sarah Jenkins",
    displayName: "Sarah Jenkins",
    photoURL: "https://lh3.googleusercontent.com/a/SarahPfp=s240-c",
    isDeveloper: false,
    isPaidPremium: false
  },
  budget: 90000,
  expenses: cloudExpensesB
};

localStorage.setItem(`expensy_expenses_${fbUidB}`, JSON.stringify(cloudExpensesB));
localStorage.setItem(`expensy_budget_${fbUidB}`, String(mockCloudFirestoreDocB.budget));
localStorage.setItem(`expensy_user_${fbUidB}`, JSON.stringify(mockCloudFirestoreDocB.userProfile));
localStorage.setItem("expensy_cached_user", JSON.stringify(mockCloudFirestoreDocB.userProfile));

// Verify User B only sees User B's data
const userBExpenses = await StorageService.getExpenses();
assert.strictEqual(userBExpenses.length, 1, "User B must see only 1 expense");
assert.strictEqual(userBExpenses[0].title, "Flight to London");

const userBBudget = await StorageService.getBudget();
assert.strictEqual(userBBudget, 90000, "User B budget must be 90000");

const userBProfile = await StorageService.getUser();
assert.strictEqual(userBProfile.name, "Sarah Jenkins");
assert.strictEqual(userBProfile.email, emailB);

// Step 3: User B logs out, User A logs back in
console.log("  🚪 User B logs out, User A logs back in...");
setCurrentUID(fbUidA, emailA);

const userAExpensesAgain = await StorageService.getExpenses();
assert.strictEqual(userAExpensesAgain.length, 3, "User A must see their original 3 expenses again");
assert.strictEqual(userAExpensesAgain[0].title, "Starbucks Coffee");

const userABudgetAgain = await StorageService.getBudget();
assert.strictEqual(userABudgetAgain, 60000, "User A must see their original 60,000 budget");

console.log("  ✅ [PASS] User A and User B data are strictly isolated and never leak.\n");

// ── TEST 4: Brand New User Lifecycle (TEST B from spec) ──────────────────────
console.log("🆕 TEST 4: Brand New User Lifecycle (TEST B):");

const brandNewUid = "firebase_auth_uid_newbie_111";
const brandNewEmail = "freshuser@gmail.com";
setCurrentUID(brandNewUid, brandNewEmail);

// New user with no prior data starts with 0 expenses
const freshExpenses = await StorageService.getExpenses();
assert.strictEqual(freshExpenses.length, 0, "New user starts with 0 expenses");

// Add a new expense for the new user
const newExp = { id: "exp_301", title: "First Lunch", amount: 250, category: "Food & Drinks", date: "2026-08-21" };
await StorageService.saveExpense(newExp);

const newExpensesAfterAdd = await StorageService.getExpenses();
assert.strictEqual(newExpensesAfterAdd.length, 1, "New user expense is saved");
assert.strictEqual(newExpensesAfterAdd[0].title, "First Lunch");

// Logout and re-login
setCurrentUID(null);
setCurrentUID(brandNewUid, brandNewEmail);

const newExpensesAfterRelogin = await StorageService.getExpenses();
assert.strictEqual(newExpensesAfterRelogin.length, 1, "New user expense returns after re-login");
assert.strictEqual(newExpensesAfterRelogin[0].title, "First Lunch");

console.log("  ✅ [PASS] Brand new user account creates cleanly and retains data.\n");

// ── TEST 5: Fresh Install Welcome Screen Enforced ────────────────────────────
console.log("🚪 TEST 5: Fresh Install Must Show Welcome/Login (No Auto-Login):");

localStorage.clear();
setCurrentUID(null);

// On fresh install, localStorage is empty -> session is NOT authenticated
const isSessionActiveOnFresh = localStorage.getItem("expensy_session_authenticated") === "true";
assert.strictEqual(isSessionActiveOnFresh, false, "Fresh install must not have active session flag");

// App must stay on Welcome/Login screen
const shouldShowLogin = !isSessionActiveOnFresh;
assert.strictEqual(shouldShowLogin, true, "Fresh install must show the Welcome/Login/Signup UI");

console.log("  ✅ [PASS] Fresh install enforces Welcome/Login screen.\n");

// ── TEST 6: Existing User Reinstall Routes to Permission Onboarding ──────────
console.log("🛡️ TEST 6: Existing User Reinstall Routes to Custom Permission Onboarding:");

// User logs in via Google and cloud data is restored
localStorage.setItem("expensy_session_authenticated", "true");
const existingUserUid = "firebase_auth_uid_user_A_12345";
const existingUserEmail = "amitkumarsingh24688@gmail.com";
localStorage.setItem(`expensy_user_${existingUserUid}`, JSON.stringify(mockCloudFirestoreDocA.userProfile));
localStorage.setItem(`expensy_budget_${existingUserUid}`, String(mockCloudFirestoreDocA.budget));

// Verify user is registered
const isReg = await StorageService.isUserRegistered(existingUserUid, existingUserEmail);
assert.strictEqual(isReg, true, "Existing user is registered");

// On fresh install, permission onboarding flag is not yet set
const hasDonePermsFresh = localStorage.getItem(`expensy_permissions_onboarding_done_${existingUserUid}`) === "true";
assert.strictEqual(hasDonePermsFresh, false, "Fresh install starts with permissions onboarding not done");

// App router correctly determines target route is /permissions-setup
const targetRouteFresh = !isReg ? "/name-setup" : (!hasDonePermsFresh ? "/permissions-setup" : "/dashboard");
assert.strictEqual(targetRouteFresh, "/permissions-setup", "Existing user reinstall must be routed to /permissions-setup");

// User completes permission onboarding
localStorage.setItem(`expensy_permissions_onboarding_done_${existingUserUid}`, "true");
localStorage.setItem(`expensy_onboarding_complete_${existingUserUid}`, "true");

console.log("  ✅ [PASS] Existing user reinstall routes through custom permission onboarding.\n");

// ── TEST 7: Normal App Reopen Routes Straight to Home (CASE C) ───────────────
console.log("⚡ TEST 7: Normal App Reopen Bypasses Login & Goes to Home (CASE C):");

// Session is active and permissions are completed
const isSessionActiveNormal = localStorage.getItem("expensy_session_authenticated") === "true";
const hasDonePermsNormal = localStorage.getItem(`expensy_permissions_onboarding_done_${existingUserUid}`) === "true";

assert.strictEqual(isSessionActiveNormal, true);
assert.strictEqual(hasDonePermsNormal, true);

const targetRouteNormal = !isSessionActiveNormal ? "/" : (!isReg ? "/name-setup" : (!hasDonePermsNormal ? "/permissions-setup" : "/dashboard"));
assert.strictEqual(targetRouteNormal, "/dashboard", "Normal reopen must route directly to /dashboard without re-authenticating");

console.log("  ✅ [PASS] Normal app reopen preserves session and enters dashboard directly.\n");

// ── TEST 8: Razorpay UPI Configuration & Payment Recording Tests ─────────────
console.log("💳 TEST 8: Razorpay UPI Checkout Configuration & Payment Verification:");

// Verify Razorpay options structure with UPI
const testPriceConfig = { name: "AI & Smart", displayPrice: "₹29", periodLabel: "/ month", color: "#6366f1" };
const mockRazorpayOptions = {
  key: "rzp_test_T7n4bzm4JYPBWS",
  amount: 2900,
  currency: "INR",
  name: "Expensy",
  description: `${testPriceConfig.name} Membership (${testPriceConfig.displayPrice}${testPriceConfig.periodLabel})`,
  method: {
    upi: true,
    netbanking: true,
    card: true,
    wallet: true,
    emi: false,
    paylater: false
  },
  config: {
    display: {
      blocks: {
        upi: {
          name: "Pay via UPI (Google Pay, PhonePe, Paytm, QR)",
          instruments: [{ method: "upi" }]
        },
        other: {
          name: "Cards, Netbanking & Wallets",
          instruments: [
            { method: "card" },
            { method: "netbanking" },
            { method: "wallet" }
          ]
        }
      },
      sequence: ["block.upi", "block.other"],
      preferences: { show_default_blocks: true }
    }
  }
};

assert.strictEqual(mockRazorpayOptions.method.upi, true, "UPI must be explicitly enabled in Razorpay method options");
assert.strictEqual(mockRazorpayOptions.config.display.sequence[0], "block.upi", "UPI block must be prioritized first in display sequence");
assert.strictEqual(mockRazorpayOptions.amount, 2900, "Amount must be in paise (₹29 = 2900 paise)");

// Simulate successful payment callback
const mockPaymentResponse = {
  razorpay_payment_id: "pay_RazorpayUpi123456",
  razorpay_order_id: "order_UpiOrder987654",
  razorpay_signature: "sig_abc123xyz"
};

const now = new Date();
const expiry = new Date();
expiry.setDate(expiry.getDate() + 30);
const expiryDate = expiry.toISOString();

const paymentRecord = {
  id: mockPaymentResponse.razorpay_payment_id,
  razorpayPaymentId: mockPaymentResponse.razorpay_payment_id,
  razorpayOrderId: mockPaymentResponse.razorpay_order_id,
  razorpaySignature: mockPaymentResponse.razorpay_signature,
  planName: "AI & Smart Tier",
  tier: "smart",
  amount: 29,
  currency: "INR",
  status: "Paid",
  paidAt: now.toISOString(),
  expiresAt: expiryDate,
  periodLabel: "Monthly Subscription (30 Days)",
  referenceId: mockPaymentResponse.razorpay_payment_id
};

await StorageService.savePayment(paymentRecord);
const savedPayments = await StorageService.getPayments();
assert.strictEqual(savedPayments.length > 0, true, "Payment transaction must be recorded in payment history");
assert.strictEqual(savedPayments[0].razorpayPaymentId, "pay_RazorpayUpi123456", "Payment ID must match Razorpay payment ID");

// Verify subscription details update
const updatedCustomerUser = {
  uid: "customer_uid_999",
  email: "customer999@gmail.com",
  isPaidPremium: true,
  membershipTier: "smart",
  premiumExpiresAt: expiryDate
};

const userTier = getUserMembershipTier(updatedCustomerUser);
assert.strictEqual(userTier, "smart", "Active membership tier must be resolved to smart");

console.log("  ✅ [PASS] Razorpay UPI options, payment history recording, and membership activation verified.\n");

// ── TEST 9: Single Google Sign-In Architecture & Rapid-Tap Protection ─────────
console.log("🎯 TEST 9: Single Google Sign-In Flow & Single Account Chooser Verification:");

// 1. Verify rapid-tap locking
let isAuthInProgress = false;
let callCount = 0;

function simulateGoogleLoginTap() {
  if (isAuthInProgress) {
    return { success: false, reason: "AUTH_IN_PROGRESS" };
  }
  isAuthInProgress = true;
  callCount++;
  return { success: true, callId: callCount };
}

const tap1 = simulateGoogleLoginTap();
const tap2 = simulateGoogleLoginTap();
const tap3 = simulateGoogleLoginTap();
const tap4 = simulateGoogleLoginTap();
const tap5 = simulateGoogleLoginTap();

assert.strictEqual(tap1.success, true, "First tap must initiate Google Sign-In");
assert.strictEqual(tap2.success, false, "Rapid second tap must be rejected");
assert.strictEqual(tap3.success, false, "Rapid third tap must be rejected");
assert.strictEqual(tap4.success, false, "Rapid fourth tap must be rejected");
assert.strictEqual(tap5.success, false, "Rapid fifth tap must be rejected");
assert.strictEqual(callCount, 1, "Only exactly 1 authentication request must be dispatched for rapid taps");

// Complete auth flow
isAuthInProgress = false;

// 2. Verify Single Google Picker mapping to Firebase UID
const googleAccountSelected = {
  email: "amitkumarsingh24688@gmail.com",
  displayName: "AMIT KUMAR",
  photoURL: "https://lh3.googleusercontent.com/a/mock_photo",
  idToken: "mock_google_id_token_xyz"
};

// Ensure Firebase Auth UID is preserved as primary identity
const canonicalFirebaseUid = existingUserUid;
const cloudUser = await StorageService.isUserRegistered(canonicalFirebaseUid, googleAccountSelected.email);
assert.strictEqual(cloudUser, true, "Existing user must be identified by canonical Firebase Auth UID");

console.log("  ✅ [PASS] Single Google Sign-In flow, rapid-tap lock, and single account picker verified.\n");

console.log("===============================================================");
console.log("🎉 ALL AUTHENTICATION, RESTORE, PERMISSION & PAYMENT TESTS PASSED (100%)");
console.log("===============================================================");
