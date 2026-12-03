"use client";

/**
 * Advanced Subscription & Recurring Expense Intelligence Engine
 * Mathematical interval detection, annual projection, next billing date prediction, and user management.
 */

const KNOWN_SUBSCRIPTION_KEYWORDS = [
  "netflix", "spotify", "prime", "amazon", "youtube", "apple", "icloud",
  "disney", "hotstar", "zee5", "sonyliv", "hbo", "gym", "wifi", "broadband",
  "airtel", "jio", "vi", "recharge", "sub", "subscription", "membership",
  "chatgpt", "openai", "github", "claude", "notion", "figma", "coursera", "udemy"
];

/**
 * Analyzes intervals between past transactions to detect exact recurrence frequency.
 */
function inferFrequency(dates = []) {
  if (!dates || dates.length < 2) return "monthly";

  // Sort chronological
  const sorted = [...dates]
    .map(d => new Date(d).getTime())
    .filter(t => !isNaN(t))
    .sort((a, b) => a - b);

  if (sorted.length < 2) return "monthly";

  const diffDays = [];
  for (let i = 1; i < sorted.length; i++) {
    const diff = (sorted[i] - sorted[i - 1]) / (1000 * 60 * 60 * 24);
    diffDays.push(diff);
  }

  const avgDiff = diffDays.reduce((a, b) => a + b, 0) / diffDays.length;

  if (avgDiff >= 5 && avgDiff <= 10) return "weekly";
  if (avgDiff >= 20 && avgDiff <= 40) return "monthly";
  if (avgDiff >= 75 && avgDiff <= 110) return "quarterly";
  if (avgDiff >= 300 && avgDiff <= 400) return "yearly";

  return "monthly";
}

/**
 * Predicts next billing date from last transaction date and frequency.
 */
function predictNextBillingDate(lastDateStr, frequency = "monthly") {
  const last = lastDateStr ? new Date(lastDateStr) : new Date();
  if (isNaN(last.getTime())) return new Date().toISOString().slice(0, 10);

  const next = new Date(last);
  if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "quarterly") {
    next.setMonth(next.getMonth() + 3);
  } else if (frequency === "yearly") {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }

  // If predicted next date is in past, advance until future
  const now = new Date();
  while (next < now) {
    if (frequency === "weekly") next.setDate(next.getDate() + 7);
    else if (frequency === "quarterly") next.setMonth(next.getMonth() + 3);
    else if (frequency === "yearly") next.setFullYear(next.getFullYear() + 1);
    else next.setMonth(next.getMonth() + 1);
  }

  return next.toISOString().slice(0, 10);
}

export function detectRecurringExpenses(expenses = [], userSubscriptions = []) {
  if (!expenses || expenses.length === 0) {
    return {
      hasLeaks: false,
      detectedSubscriptions: [],
      totalMonthlyCost: 0,
      totalAnnualCost: 0,
      leakWarning: null
    };
  }

  const map = {};

  // 1. Group expenses by cleaned merchant or product name
  expenses.forEach(e => {
    if (!e) return;
    const rawName = e.merchant || e.productName || e.title || e.reason || "";
    if (!rawName || typeof rawName !== "string") return;

    const cleanName = rawName.trim().toLowerCase();
    const amount = parseFloat(e.amount) || 0;
    if (amount <= 0) return;

    if (!map[cleanName]) {
      map[cleanName] = {
        name: rawName.trim(),
        cleanName,
        count: 0,
        totalAmount: 0,
        amounts: [],
        dates: [],
        category: e.category || "Subscriptions"
      };
    }
    map[cleanName].count += 1;
    map[cleanName].totalAmount += amount;
    map[cleanName].amounts.push(amount);
    if (e.date) map[cleanName].dates.push(e.date);
  });

  const detected = [];

  // 2. Classify recurrence
  Object.values(map).forEach(item => {
    const isKeywordMatch = KNOWN_SUBSCRIPTION_KEYWORDS.some(kw => item.cleanName.includes(kw));
    const isRepeat = item.count >= 2;

    if (isKeywordMatch || isRepeat) {
      const avgAmount = Math.round(item.totalAmount / item.count);
      const frequency = inferFrequency(item.dates);
      const lastDate = item.dates.sort().slice(-1)[0] || new Date().toISOString().slice(0, 10);
      const nextBillingDate = predictNextBillingDate(lastDate, frequency);

      let monthlyEquivalent = avgAmount;
      if (frequency === "weekly") monthlyEquivalent = Math.round(avgAmount * 4.33);
      if (frequency === "quarterly") monthlyEquivalent = Math.round(avgAmount / 3);
      if (frequency === "yearly") monthlyEquivalent = Math.round(avgAmount / 12);

      const annualCost = monthlyEquivalent * 12;
      const confidence = isKeywordMatch && isRepeat ? 0.95 : (isRepeat ? 0.8 : 0.65);

      detected.push({
        id: "sub_" + item.cleanName.replace(/\s+/g, "_"),
        name: item.name,
        avgAmount,
        monthlyEquivalent,
        annualCost,
        frequency,
        nextBillingDate,
        confidence,
        count: item.count,
        totalSpent: Math.round(item.totalAmount),
        category: item.category,
        isKeywordMatch,
        isRepeat
      });
    }
  });

  // 3. Merge explicit user subscriptions
  (userSubscriptions || []).forEach(sub => {
    if (!sub || !sub.name) return;
    const clean = sub.name.trim().toLowerCase();
    const exists = detected.find(d => d.name.toLowerCase() === clean);
    if (!exists) {
      const amt = parseFloat(sub.amount) || 0;
      const freq = sub.frequency || "monthly";
      let monthlyEquivalent = amt;
      if (freq === "weekly") monthlyEquivalent = Math.round(amt * 4.33);
      if (freq === "yearly") monthlyEquivalent = Math.round(amt / 12);

      detected.push({
        id: sub.id || "sub_" + Date.now(),
        name: sub.name,
        avgAmount: amt,
        monthlyEquivalent,
        annualCost: monthlyEquivalent * 12,
        frequency: freq,
        nextBillingDate: sub.nextBillingDate || predictNextBillingDate(sub.lastDate, freq),
        confidence: 1.0,
        count: 1,
        totalSpent: amt,
        category: sub.category || "Subscription",
        isKeywordMatch: true,
        isRepeat: true
      });
    }
  });

  const totalMonthlyCost = detected.reduce((sum, d) => sum + d.monthlyEquivalent, 0);
  const totalAnnualCost = totalMonthlyCost * 12;
  const hasLeaks = detected.length >= 2 || totalMonthlyCost >= 999;

  let leakWarning = null;
  if (hasLeaks) {
    leakWarning = {
      title: `⚡ AI Subscription Intelligence: ${detected.length} Services Detected`,
      description: `You are spending ~₹${totalMonthlyCost.toLocaleString("en-IN")}/month (~₹${totalAnnualCost.toLocaleString("en-IN")}/year) across ${detected.length} recurring commitments.`,
      detected
    };
  }

  return {
    hasLeaks,
    detectedSubscriptions: detected,
    totalMonthlyCost,
    totalAnnualCost,
    leakWarning
  };
}

export const detectSubscriptionLeaks = detectRecurringExpenses;
