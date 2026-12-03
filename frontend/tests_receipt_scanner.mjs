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
  detectMerchant
} from "./utils/receiptScanner.js";

console.log("🧪 RUNNING EXTENDED AI SMART BILL SCANNER TEST SUITE...\n");

// ── 1. Amount In Words Tests ──────────────────────────────────────────────────
console.log("📝 1. Amounts Written in Words Detection Tests:");
assert.strictEqual(isAmountInWords("(INR Seven Hundred Ninety Six Only)"), true);
assert.strictEqual(isAmountInWords("INR Seven Hundred Ninety Six Only"), true);
assert.strictEqual(isAmountInWords("(INR Seven Hun"), true);
assert.strictEqual(isAmountInWords("Rupees Seven Hundred Only"), true);
assert.strictEqual(isAmountInWords("Seven Hundred Ninety Six Only"), true);
assert.strictEqual(isAmountInWords("One Thousand Five Hundred Fifty Only"), true);
assert.strictEqual(isAmountInWords("INR 500 Only"), true);
assert.strictEqual(isAmountInWords("Paneer Butter Masala"), false);
assert.strictEqual(isAmountInWords("Spl. Gulab Jamun 2pc"), false);
assert.strictEqual(isAmountInWords("Tawa Butter Roti"), false);
console.log("  ✅ [PASS] All amount-in-words patterns correctly identified and blocked\n");

// ── 2. Table Header Line Tests ───────────────────────────────────────────────
console.log("📋 2. Table Header Detection Tests:");
assert.strictEqual(isTableHeaderLine("Product Qty Rate Amount"), true);
assert.strictEqual(isTableHeaderLine("Oty Rate Anoun"), true);
assert.strictEqual(isTableHeaderLine("Product Rate Amount"), true);
assert.strictEqual(isTableHeaderLine("Qty Rate Amount"), true);
assert.strictEqual(isTableHeaderLine("Item Description Rate Disc Amt"), true);
assert.strictEqual(isTableHeaderLine("Particulars Qty Rate Total"), true);
assert.strictEqual(isTableHeaderLine("Paneer Lababdaar 2 145.00 290.00"), false);
assert.strictEqual(isTableHeaderLine("Butter Naan 4 35.00 140.00"), false);
console.log("  ✅ [PASS] All table header formats and OCR corruptions correctly blocked\n");

// ── 3. Taxes, Payment Modes & Metadata Lines Tests ───────────────────────────
console.log("🚫 3. Taxes, Summary, Payment Modes & Metadata Exclusion Tests:");
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Sub Total 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Total Qty: 19 Amt: 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Pay Mode: Cash: 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("GST 5% 39.80"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("CGST 2.5%"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("SGST 2.5%"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Net Payable: 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Grand Total 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Round Off 0.40"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("UPI: 796.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Cash Tendered: 1000.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Change Due: 204.00"), true);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Amritsari Naan with Ch 1 90.00 90.00"), false);
assert.strictEqual(isTaxOrSummaryOrPaymentLine("Sirka Onion 1 10.00 10.00"), false);

assert.strictEqual(isNoiseOrMetadataLine("Memo# 26/268521 08:25 PM 19-Aug-2026"), true);
assert.strictEqual(isNoiseOrMetadataLine("User: Sanjay Jindal Pax# 1"), true);
assert.strictEqual(isNoiseOrMetadataLine("Table# D4"), true);
assert.strictEqual(isNoiseOrMetadataLine("IN : 03AAKFN8045N1ZV"), true);
assert.strictEqual(isNoiseOrMetadataLine("CONTACT : 9779970056"), true);
assert.strictEqual(isNoiseOrMetadataLine("THANKS FOR KIND VISIT"), true);
assert.strictEqual(isNoiseOrMetadataLine("PLEASE VISIT AGAIN"), true);
console.log("  ✅ [PASS] All taxes, totals, payment methods, and metadata lines strictly excluded\n");

// ── 4. Full Receipt Parsing: Neelkanth Refreshments ──────────────────────────
console.log("🏪 4. Neelkanth Refreshments Full Receipt Extraction Benchmark:");
const neelkanthReceiptLines = [
  "NEELKANTH REFRESHMENTS",
  "N.K FOOD COURT",
  "BACKSIDE BLOCK 56",
  "LPU PHAGWARA",
  "IN : 03AAKFN8045N1ZV",
  "CONTACT : 9779970056",
  "Invoice",
  "Memo# 26/268521    08:25 PM    19-Aug-2026",
  "User: Sanjay Jindal               Pax# 1",
  "Table# D4",
  "",
  "Product                Qty    Rate    Amount",
  "Paneer Lababdaar        2    145.00   290.00",
  "Butter Naan             4     35.00   140.00",
  "Tawa Butter Roti        9      9.00    81.00",
  "Amritsari Naan with Ch  1     90.00    90.00",
  "Paneer Butter Masala    1    140.00   140.00",
  "Sirka Onion             1     10.00    10.00",
  "Spl. Gulab Jamun 2pc    1     45.00    45.00",
  "",
  "Sub Total                             796.00",
  "",
  "Total Qty: 19 Amt:                    796.00",
  "(INR Seven Hundred Ninety Six Only)",
  "Pay Mode: Cash:                       796.00",
  "",
  "THANKS FOR KIND VISIT",
  "PLEASE VISIT AGAIN"
];

const parsed = parseReceiptText(neelkanthReceiptLines.join("\n"), neelkanthReceiptLines);

assert.strictEqual(parsed.merchant_name, "NEELKANTH REFRESHMENTS");
assert.strictEqual(parsed.items.length, 7, "Must have EXACTLY 7 items, no extra non-items!");
assert.strictEqual(parsed.total_amount, 796, "Total amount must be exactly 796");
assert.strictEqual(parsed.subtotal, 796);
assert.strictEqual(parsed.category, "Food");

const expectedItems = [
  { name: "Paneer Lababdaar", qty: 2, rate: 145, total: 290 },
  { name: "Butter Naan", qty: 4, rate: 35, total: 140 },
  { name: "Tawa Butter Roti", qty: 9, rate: 9, total: 81 },
  { name: "Amritsari Naan with Ch", qty: 1, rate: 90, total: 90 },
  { name: "Paneer Butter Masala", qty: 1, rate: 140, total: 140 },
  { name: "Sirka Onion", qty: 1, rate: 10, total: 10 },
  { name: "Spl. Gulab Jamun 2pc", qty: 1, rate: 45, total: 45 }
];

expectedItems.forEach((expected, i) => {
  const actual = parsed.items[i];
  assert.ok(actual, `Item ${i + 1} exists`);
  assert.strictEqual(actual.item_name, expected.name, `Item ${i + 1} name match`);
  assert.strictEqual(actual.quantity, expected.qty, `Item ${i + 1} qty match`);
  assert.strictEqual(actual.unit_price, expected.rate, `Item ${i + 1} unit_price match`);
  assert.strictEqual(actual.line_total, expected.total, `Item ${i + 1} line_total match`);
});

const sumTotal = parsed.items.reduce((s, i) => s + i.line_total, 0);
assert.strictEqual(sumTotal, 796, "Sum of line totals must equal 796");
assert.strictEqual(sumTotal, parsed.total_amount, "Sum of line totals must strictly match total_amount");
console.log("  ✅ [PASS] Neelkanth Refreshments extracted with 100% precision & zero artifacts\n");

// ── 5. Sanitizer & Negative Guard Filter Benchmark ───────────────────────────
console.log("🛡️ 5. Sanitizer & Negative Guard Filter Tests:");
const noisyGeminiOutput = {
  merchant_name: "NEELKANTH REFRESHMENTS",
  items: [
    { item_name: "Oty Rate Anoun", quantity: 1, unit_price: 290, line_total: 290 },
    { item_name: "Paneer Lababdaar", quantity: 2, unit_price: 145, line_total: 290 },
    { item_name: "Butter Naan", quantity: 4, unit_price: 35, line_total: 140 },
    { item_name: "Tawa Butter Roti", quantity: 9, unit_price: 9, line_total: 81 },
    { item_name: "Amritsari Naan with Ch", quantity: 1, unit_price: 90, line_total: 90 },
    { item_name: "Paneer Butter Masala", quantity: 1, unit_price: 140, line_total: 140 },
    { item_name: "Sirka Onion", quantity: 1, unit_price: 10, line_total: 10 },
    { item_name: "Spl. Gulab Jamun 2pc", quantity: 1, unit_price: 45, line_total: 45 },
    { item_name: "(INR Seven Hundred Ninety Six Only)", quantity: 1, unit_price: 796, line_total: 796 },
    { item_name: "Sub Total", quantity: 1, unit_price: 796, line_total: 796 },
    { item_name: "Pay Mode: Cash", quantity: 1, unit_price: 796, line_total: 796 },
    { item_name: "GST 5%", quantity: 1, unit_price: 39.8, line_total: 39.8 },
    { item_name: "Table# D4", quantity: 1, unit_price: 0, line_total: 0 }
  ],
  total_amount: 796.0,
  subtotal: 796.0
};

const sanitized = validateAndSanitizeReceipt(noisyGeminiOutput);
assert.strictEqual(sanitized.items.length, 7);
assert.strictEqual(sanitized.total_amount, 796);
const names = sanitized.items.map(i => i.item_name);
assert.ok(!names.includes("Oty Rate Anoun"));
assert.ok(!names.includes("(INR Seven Hundred Ninety Six Only)"));
assert.ok(!names.includes("Sub Total"));
assert.ok(!names.includes("Pay Mode: Cash"));
assert.ok(!names.includes("GST 5%"));
assert.ok(!names.includes("Table# D4"));
console.log("  ✅ [PASS] Sanitizer filtered all 6 invalid noise rows with zero regressions\n");

// ── 6. Second Real-World Receipt Benchmark: Lovely Bake Studio ───────────────
console.log("🧁 6. Lovely Bake Studio Receipt Benchmark:");
const lovelyReceiptLines = [
  "Lovely Bake Studio",
  "GT Road Jalandhar",
  "GSTIN: 03AAKFN8045N1ZV",
  "Bill No: 44021 Date: 2026-08-18 01:57 PM",
  "Item Desc          Qty   Rate    Amount",
  "Rasgulla 200 Gms    1    66.00    66.00",
  "Butter Pista Muffin 2    45.00    90.00",
  "Sub Total                        156.00",
  "CGST 2.5%                          3.90",
  "SGST 2.5%                          3.90",
  "Grand Total                      163.80",
  "Pinelab UPI Paid                 163.80"
];

const lovelyParsed = parseReceiptText(lovelyReceiptLines.join("\n"), lovelyReceiptLines);
assert.strictEqual(lovelyParsed.merchant_name, "Lovely Bake Studio");
assert.strictEqual(lovelyParsed.items.length, 2);
assert.strictEqual(lovelyParsed.items[0].item_name, "Rasgulla 200 Gms");
assert.strictEqual(lovelyParsed.items[0].line_total, 66);
assert.strictEqual(lovelyParsed.items[1].item_name, "Butter Pista Muffin");
assert.strictEqual(lovelyParsed.items[1].line_total, 90);
assert.strictEqual(lovelyParsed.total_amount, 163.8);
assert.strictEqual(lovelyParsed.category, "Food");
console.log("  ✅ [PASS] Lovely Bake Studio extracted with 2 items and taxes excluded from items\n");

console.log("========================================");
console.log("🎉 ALL EXTENDED AI BILL SCANNER TESTS PASSED (100%)");
console.log("========================================");
