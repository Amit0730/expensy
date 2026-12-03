"use client";

import { classifyCategory } from "./receiptScanner";

/**
 * Natural-Language & Voice Expense Parser
 * Converts human speech or text prompts into structured expense entries.
 * Example: "Spent ₹450 on dinner at Domino's yesterday via UPI"
 */
export function parseNaturalLanguageExpense(rawText = "") {
  if (!rawText || typeof rawText !== "string" || !rawText.trim()) {
    return {
      title: "",
      merchant: "",
      amount: "",
      category: "General",
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      paymentMethod: "UPI",
      confidence: 0,
      isReady: false
    };
  }

  const text = rawText.trim();
  const lower = text.toLowerCase();
  const now = new Date();

  // 1. Amount Extraction (₹450, Rs. 450, 450 rs, 450 inr, etc.)
  let amount = "";
  const amountRegexes = [
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:₹|rs\.?|inr|rupees|bucks)/i,
    /(?:spent|paid|for|cost|amounting\s+to)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /\b(\d+(?:\.\d{1,2})?)\b/
  ];

  for (const regex of amountRegexes) {
    const match = text.match(regex);
    if (match && match[1]) {
      const cleanNum = match[1].replace(/,/g, "");
      if (parseFloat(cleanNum) > 0) {
        amount = cleanNum;
        break;
      }
    }
  }

  // 2. Date Extraction ("yesterday", "today", "day before yesterday", "2 days ago")
  let targetDate = new Date();
  if (lower.includes("day before yesterday")) {
    targetDate.setDate(now.getDate() - 2);
  } else if (lower.includes("yesterday")) {
    targetDate.setDate(now.getDate() - 1);
  } else if (lower.includes("tomorrow")) {
    targetDate.setDate(now.getDate() + 1);
  } else {
    const daysAgoMatch = lower.match(/(\d+)\s*days?\s*ago/);
    if (daysAgoMatch && daysAgoMatch[1]) {
      const days = parseInt(daysAgoMatch[1], 10);
      targetDate.setDate(now.getDate() - days);
    }
  }
  const dateStr = targetDate.toISOString().slice(0, 10);

  // 3. Payment Method Extraction (UPI, Card, Cash, Bank Transfer)
  let paymentMethod = "UPI";
  if (/\b(?:cash|hand\s*cash)\b/i.test(lower)) {
    paymentMethod = "Cash";
  } else if (/\b(?:card|credit\s*card|debit\s*card|visa|mastercard)\b/i.test(lower)) {
    paymentMethod = "Card";
  } else if (/\b(?:net\s*banking|bank\s*transfer|neft|rtgs|imps)\b/i.test(lower)) {
    paymentMethod = "Bank Transfer";
  } else if (/\b(?:wallet|paytm\s*wallet|amazon\s*pay)\b/i.test(lower)) {
    paymentMethod = "Wallet";
  } else if (/\b(?:upi|gpay|google\s*pay|phonepe|paytm|bhim)\b/i.test(lower)) {
    paymentMethod = "UPI";
  }

  // 4. Merchant / Item Extraction
  // Remove amount, filler words, and dates
  let cleanedForMerchant = text
    .replace(/(?:spent|paid|bought|purchase|ordered|gave)\s*/gi, "")
    .replace(/(?:₹|rs\.?|inr|rupees|bucks)\s*[\d,]+(?:\.\d{1,2})?/gi, "")
    .replace(/[\d,]+(?:\.\d{1,2})?\s*(?:₹|rs\.?|inr|rupees|bucks)?/gi, "")
    .replace(/\b(?:yesterday|today|day before yesterday|\d+\s*days?\s*ago)\b/gi, "")
    .replace(/\b(?:via|using|by|through|with)\s*(?:upi|card|cash|gpay|phonepe|paytm|netbanking)\b/gi, "")
    .replace(/\b(?:at|on|for|in|to|from)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  let merchant = cleanedForMerchant || "Expense";
  // Capitalize properly
  merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1);

  // 5. Category Inference
  const category = classifyCategory(text, [{ item_name: merchant, title: merchant }]);

  const confidence = (amount && merchant && merchant !== "Expense") ? 0.95 : (amount ? 0.7 : 0.4);

  return {
    title: merchant,
    merchant,
    amount,
    category: category || "General",
    date: dateStr,
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    paymentMethod,
    confidence,
    isReady: Boolean(amount && parseFloat(amount) > 0)
  };
}
