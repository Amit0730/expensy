"use client";

import { classifyCategory } from "./receiptScanner";

/**
 * India Transaction Intelligence & Automatic Transaction Capture
 * Parses Indian Bank / UPI / Card notifications & SMS alerts with duplicate detection.
 */

export function parseTransactionNotification(notificationText = "") {
  if (!notificationText || typeof notificationText !== "string" || !notificationText.trim()) {
    return null;
  }

  const text = notificationText.trim();
  const lower = text.toLowerCase();

  // Exclude credit/deposit/OTP/promotional notifications unless it is a debit
  const isDebit = /\b(?:debited|paid|spent|sent|purchase|txn|withdrawn|charged|transferred)\b/i.test(text);
  const isCredit = /\b(?:credited|deposited|received|cashback|refund)\b/i.test(text);
  const isOtp = /\b(?:otp|one time password|verification code|secret code)\b/i.test(text);

  if (isOtp) return null; // Never parse OTP messages as transactions

  // 1. Amount Extraction
  let amount = 0;
  const amtMatch = text.match(/(?:rs\.?|inr|₹|debited\s+by|paid)\s*[:\s]?\s*([\d,]+(?:\.\d{1,2})?)/i) ||
                   text.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹)/i);
  if (amtMatch && amtMatch[1]) {
    amount = parseFloat(amtMatch[1].replace(/,/g, "")) || 0;
  }

  if (amount <= 0) return null;

  // 2. Payment Method Detection
  let paymentMethod = "UPI";
  if (/\b(?:upi|vpa|gpay|google\s*pay|phonepe|paytm|bhim|cred)\b/i.test(lower)) {
    paymentMethod = "UPI";
  } else if (/\b(?:card|credit\s*card|debit\s*card|visa|mastercard|rupay)\b/i.test(lower)) {
    paymentMethod = "Card";
  } else if (/\b(?:neft|rtgs|imps|net\s*banking|transfer\s*to)\b/i.test(lower)) {
    paymentMethod = "Bank Transfer";
  } else if (/\b(?:wallet|cashback\s*wallet)\b/i.test(lower)) {
    paymentMethod = "Wallet";
  } else if (/\b(?:cash|atm\s*withdrawal)\b/i.test(lower)) {
    paymentMethod = "Cash";
  }

  // 3. Merchant / Beneficiary Extraction
  let merchant = "Merchant";
  const merchantMatch = text.match(/(?:at|to|towards|info[:\s]|vpa[:\s]|paid\s+to)\s+([A-Za-z0-9\s&'-]{3,35})(?:\s+on|\s+ref|\s+using|\s+via|\s+thru|\s+a\/c|\.|$)/i);
  if (merchantMatch && merchantMatch[1]) {
    merchant = merchantMatch[1].trim()
      .replace(/(?:vpa|upi|bank|ltd|pvt|services|india|paytm|phonepe)/gi, "")
      .trim();
  }

  if (!merchant || merchant.length < 2) {
    merchant = paymentMethod === "UPI" ? "UPI Payment" : "Card Expense";
  }
  merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1);

  // 4. Reference Number
  let referenceId = "";
  const refMatch = text.match(/(?:ref|rrn|txn|reference|utr)[:\s#]*([A-Za-z0-9]{6,22})/i);
  if (refMatch && refMatch[1]) {
    referenceId = refMatch[1];
  }

  // 5. Account Suffix
  let accountSuffix = "";
  const accMatch = text.match(/(?:a\/c|acct|card|ending|ending\s+with)[:\s#*x]*(\d{4})/i);
  if (accMatch && accMatch[1]) {
    accountSuffix = accMatch[1];
  }

  const category = classifyCategory(text, [{ item_name: merchant, title: merchant }]);

  return {
    title: merchant,
    merchant,
    amount,
    category: category || "General",
    paymentMethod,
    referenceId,
    accountSuffix,
    type: isCredit ? "income" : "expense",
    date: new Date().toISOString().slice(0, 10),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    rawText: text
  };
}

/**
 * Checks whether an incoming transaction is a duplicate of an existing expense.
 */
export function isDuplicateTransaction(candidateTx, existingExpenses = []) {
  if (!candidateTx || !candidateTx.amount) return false;

  const candAmt = parseFloat(candidateTx.amount) || 0;
  const candDate = candidateTx.date || new Date().toISOString().slice(0, 10);
  const candMerchant = (candidateTx.merchant || candidateTx.title || "").toLowerCase().trim();

  return (existingExpenses || []).some(e => {
    if (!e || !e.amount) return false;
    const expAmt = parseFloat(e.amount) || 0;
    const expDate = (e.date || "").slice(0, 10);
    const expMerchant = (e.merchant || e.title || e.reason || "").toLowerCase().trim();

    // Match exact amount on the same day with matching merchant prefix
    if (Math.abs(expAmt - candAmt) < 0.01 && expDate === candDate) {
      if (candMerchant && expMerchant) {
        if (candMerchant.includes(expMerchant) || expMerchant.includes(candMerchant)) {
          return true;
        }
      }
      return true; // Same amount on same day
    }
    return false;
  });
}

/**
 * UPI Intelligence aggregator
 */
export function calculateUpiIntelligence(expenses = []) {
  if (!expenses || expenses.length === 0) {
    return {
      upiTotal: 0,
      upiCount: 0,
      upiPercentage: 0,
      topUpiMerchants: [],
      paymentBreakdown: { UPI: 0, Card: 0, Cash: 0, "Bank Transfer": 0, Wallet: 0 }
    };
  }

  const breakdown = { UPI: 0, Card: 0, Cash: 0, "Bank Transfer": 0, Wallet: 0, Other: 0 };
  const upiMerchants = {};
  let totalAll = 0;

  expenses.forEach(e => {
    const amt = parseFloat(e.amount) || 0;
    if (amt <= 0) return;
    totalAll += amt;

    const method = e.paymentMethod || (e.notes && e.notes.includes("UPI") ? "UPI" : "Other");
    if (breakdown[method] !== undefined) {
      breakdown[method] += amt;
    } else {
      breakdown.Other += amt;
    }

    if (method === "UPI") {
      const m = e.merchant || e.title || "UPI Merchant";
      upiMerchants[m] = (upiMerchants[m] || 0) + amt;
    }
  });

  const upiTotal = breakdown.UPI;
  const upiPercentage = totalAll > 0 ? Math.round((upiTotal / totalAll) * 100) : 0;

  const topUpiMerchants = Object.entries(upiMerchants)
    .map(([name, amount]) => ({ name, amount: Math.round(amount) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return {
    upiTotal: Math.round(upiTotal),
    upiPercentage,
    topUpiMerchants,
    paymentBreakdown: breakdown
  };
}
