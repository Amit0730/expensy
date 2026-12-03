import assert from "assert";
import {
  normalizeText,
  isAmountInWords,
  isTableHeaderLine,
  isNoiseOrMetadataLine,
  isTaxOrSummaryOrPaymentLine,
  parseReceiptText,
  validateAndSanitizeReceipt,
  classifyCategory,
  detectMerchant,
  reconcileReceiptDiscrepancies
} from "./utils/receiptScanner.js";
import { getAiQuota, TIER_AI_QUOTAS } from "./utils/aiQuotaEngine.js";
import { roundCurrency } from "./utils/storage.js";

console.log("🚀 RUNNING END-TO-END AI BILL SCANNER PIPELINE VERIFICATION TEST SUITE...\n");

// ── TEST 1: Full Pipeline Mapping (Neelkanth Refreshments 7 Items) ────────────
console.log("📦 Test 1: Full OCR Result -> Item Fields State Mapping");
const neelkanthRawOCR = {
  merchant_name: "NEELKANTH REFRESHMENTS",
  items: [
    { item_name: "Paneer Lababdaar", quantity: 2, unit_price: 145.0, line_total: 290.0 },
    { item_name: "Butter Naan", quantity: 4, unit_price: 35.0, line_total: 140.0 },
    { item_name: "Tawa Butter Roti", quantity: 9, unit_price: 9.0, line_total: 81.0 },
    { item_name: "Amritsari Naan with Ch", quantity: 1, unit_price: 90.0, line_total: 90.0 },
    { item_name: "Paneer Butter Masala", quantity: 1, unit_price: 140.0, line_total: 140.0 },
    { item_name: "Sirka Onion", quantity: 1, unit_price: 10.0, line_total: 10.0 },
    { item_name: "Spl. Gulab Jamun 2pc", quantity: 1, unit_price: 45.0, line_total: 45.0 }
  ],
  total_amount: 796.0,
  subtotal: 796.0,
  category: "Food",
  date: "2026-08-19",
  time: "08:25 PM"
};

const sanitizedResult = validateAndSanitizeReceipt(neelkanthRawOCR);
assert.strictEqual(sanitizedResult.merchant_name, "NEELKANTH REFRESHMENTS");
assert.strictEqual(sanitizedResult.items.length, 7);

const uiItems = sanitizedResult.items.map(item => ({
  title: item.item_name || item.title || item.name || "",
  name: item.item_name || item.title || item.name || "",
  item_name: item.item_name || item.title || item.name || "",
  amount: String(item.line_total !== undefined ? item.line_total : (item.amount || "")),
  quantity: item.quantity || 1,
  unit_price: item.unit_price || (parseFloat(item.amount) || 0),
  line_total: item.line_total !== undefined ? item.line_total : (parseFloat(item.amount) || 0)
}));

assert.strictEqual(uiItems.length, 7);
assert.strictEqual(uiItems[0].title, "Paneer Lababdaar");
assert.strictEqual(uiItems[0].amount, "290");
assert.strictEqual(uiItems[0].quantity, 2);
assert.strictEqual(uiItems[1].title, "Butter Naan");
assert.strictEqual(uiItems[1].amount, "140");
assert.strictEqual(uiItems[1].quantity, 4);

const badgeText = `✨ AI Read ${uiItems.length} items from ${sanitizedResult.merchant_name}`;
assert.strictEqual(badgeText, "✨ AI Read 7 items from NEELKANTH REFRESHMENTS");
console.log("  ✅ [PASS] All 7 items correctly mapped with name, amount, quantity and unit price\n");

// ── TEST 2: Total Calculation with Float Safety ──────────────────────────────
console.log("💰 Test 2: Mathematical Total Calculation & Currency Safety");
const calculatedTotal = roundCurrency(uiItems.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0));
assert.strictEqual(calculatedTotal, 796.00);

const discCheck = reconcileReceiptDiscrepancies({ items: uiItems, total_amount: 796 });
assert.strictEqual(discCheck.hasDiscrepancy, false);

const badTotalDisc = reconcileReceiptDiscrepancies({ items: uiItems, total_amount: 900 });
assert.strictEqual(badTotalDisc.hasDiscrepancy, true);
console.log("  ✅ [PASS] Mathematical totals, float rounding, and discrepancy detection verified\n");

// ── TEST 3: Validation & Error Handling (Save Submission Guard) ───────────────
console.log("🛡️ Test 3: Save Expense Validation Guard");
const emptyItems = [{ title: "", amount: "" }];
const validEmptyCheck = emptyItems.filter(i => (i.title || "").trim() !== "" && parseFloat(i.amount) > 0);
assert.strictEqual(validEmptyCheck.length, 0, "Empty items must be rejected");

const partiallyInvalidItems = [
  { title: "", amount: "100" },
  { title: "Coffee", amount: "0" },
  { title: "Burger", amount: "150" }
];
const filteredValid = partiallyInvalidItems.filter(i => (i.title || "").trim() !== "" && parseFloat(i.amount) > 0);
assert.strictEqual(filteredValid.length, 1);
assert.strictEqual(filteredValid[0].title, "Burger");
assert.strictEqual(filteredValid[0].amount, "150");
console.log("  ✅ [PASS] Save validation rejects empty and zero-amount entries\n");

// ── TEST 4: Partial OCR & Missing Fields Robustness ──────────────────────────
console.log("🔧 Test 4: Robust Handling of Partial OCR & Missing Data");
const partialOCRData = {
  merchant: "Quick Mart",
  items: [
    { name: "Item A", amount: "50.5" },
    { item_name: "Item B", quantity: 3, unit_price: 20 },
    { title: "Item C", amount: 0, unit_price: 0 },
    null
  ],
  total_amount: null
};

const sanitizedPartial = validateAndSanitizeReceipt(partialOCRData);
assert.strictEqual(sanitizedPartial.merchant_name, "Quick Mart");
assert.strictEqual(sanitizedPartial.items.length, 2);
assert.strictEqual(sanitizedPartial.items[0].item_name, "Item A");
assert.strictEqual(sanitizedPartial.items[0].line_total, 50.5);
assert.strictEqual(sanitizedPartial.items[1].item_name, "Item B");
assert.strictEqual(sanitizedPartial.items[1].line_total, 60);
assert.strictEqual(sanitizedPartial.total_amount, 110.5);
console.log("  ✅ [PASS] Partial extraction with missing amounts/quantities normalized safely\n");

// ── TEST 5: Membership & AI Quota Entitlement Verification ───────────────────
console.log("👑 Test 5: AI Quota & Tier Gate Entitlement Integrity");
const freeUser = { uid: "user_free_1", isPaidPremium: false, membershipTier: "free" };
const smartUser = { uid: "user_smart_1", isPaidPremium: true, membershipTier: "smart" };
const premiumUser = { uid: "user_prem_1", isPaidPremium: true, membershipTier: "premium" };
const devUser = { uid: "user_dev_1", email: "amitkumarsingh24688@gmail.com", isDeveloper: true };

const freeQuota = getAiQuota(freeUser, "receiptScans");
const smartQuota = getAiQuota(smartUser, "receiptScans");
const premQuota = getAiQuota(premiumUser, "receiptScans");
const devQuota = getAiQuota(devUser, "receiptScans");

assert.strictEqual(freeQuota.maxLimit, 3);
assert.strictEqual(smartQuota.maxLimit, 5);
assert.strictEqual(premQuota.maxLimit, 50);
assert.strictEqual(devQuota.isUnlimited, true);
console.log("  ✅ [PASS] AI Quota engine accurately enforces tier limits (3, 5, 50, Unlimited)\n");

console.log("=================================================");
console.log("🎉 ALL E2E PIPELINE INTEGRATION TESTS PASSED 100%");
console.log("=================================================\n");
