"use client";

import { hasEntitlement, ENTITLEMENTS } from "./entitlements";
import { classifyCategory } from "./receiptScanner";

/**
 * Expensy AI Expense Categorization & Advisor
 * Analyzes expense context against the authenticated user's personal spending history.
 * Strictly gated by the Full Premium entitlement.
 */
export function analyzeExpenseContext({
  title = "",
  amount = 0,
  currentCategory = "General",
  user = null,
  expenses = [],
  budget = 0,
}) {
  const isEntitled = hasEntitlement(user, ENTITLEMENTS.AI_EXPENSE_ADVISER) || 
                     hasEntitlement(user, ENTITLEMENTS.AI_EXPENSE_CATEGORIZATION);

  if (!isEntitled) {
    return {
      isLocked: true,
      suggestedCategory: null,
      observation: null,
      advice: null,
      pacingTag: null,
      upgradePrompt: "Unlock AI Categorization & Real-Time Spending Insights with Full Premium."
    };
  }

  const numAmount = parseFloat(amount) || 0;
  const cleanTitle = (title || "").trim();

  // 1. Semantic Category Inference based on title and merchant
  const autoCategory = classifyCategory(cleanTitle, [{ item_name: cleanTitle, title: cleanTitle }]);
  const effectiveCategory = autoCategory !== "General" ? autoCategory : (currentCategory || "General");

  // 2. Analyze user's personal history strictly for this category and month
  const now = new Date();
  const currentMonthPrefix = now.toISOString().slice(0, 7); // "YYYY-MM"

  const userMonthExpenses = (expenses || []).filter(e => {
    return e && e.date && String(e.date).startsWith(currentMonthPrefix);
  });

  const categoryExpenses = userMonthExpenses.filter(e => {
    const cat = e.category || "General";
    return cat.toLowerCase() === effectiveCategory.toLowerCase();
  });

  const currentCategoryTotal = categoryExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const totalMonthSpent = userMonthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const categoryCount = categoryExpenses.length;
  const categoryAvg = categoryCount > 0 ? currentCategoryTotal / categoryCount : 0;

  // 3. Formulate Contextual Advice & Observations
  let observation = "";
  let advice = "";
  let pacingTag = "Normal";

  if (numAmount > 0) {
    const projectedCategoryTotal = currentCategoryTotal + numAmount;
    const projectedMonthTotal = totalMonthSpent + numAmount;

    if (categoryCount >= 2 && numAmount > categoryAvg * 1.4 && categoryAvg >= 200) {
      const pctHigher = Math.round(((numAmount - categoryAvg) / categoryAvg) * 100);
      observation = `₹${numAmount.toLocaleString('en-IN')} is ${pctHigher}% higher than your average ${effectiveCategory} expense (₹${Math.round(categoryAvg).toLocaleString('en-IN')}).`;
      pacingTag = "Higher Spend";
    } else if (categoryCount > 0) {
      observation = `This brings your ${effectiveCategory} total to ₹${Math.round(projectedCategoryTotal).toLocaleString('en-IN')} across ${categoryCount + 1} transactions this month.`;
      pacingTag = "On Track";
    } else {
      observation = `First ${effectiveCategory} expense recorded for this month.`;
      pacingTag = "New Category";
    }

    // Budget Context
    const numBudget = parseFloat(budget) || 0;
    if (numBudget > 0) {
      const budgetPct = Math.round((projectedMonthTotal / numBudget) * 100);
      const remainingDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();

      if (budgetPct >= 90) {
        advice = `⚠️ Total spending reaches ${budgetPct}% of monthly budget with ${remainingDays} days left. Consider pacing non-essential expenses.`;
        pacingTag = "Budget Warning";
      } else if (budgetPct >= 70) {
        advice = `Monthly budget is ${budgetPct}% utilized. Daily Safe-to-Spend pacing is active.`;
      } else {
        advice = `Healthy spending pace (${budgetPct}% of monthly budget utilized).`;
      }
    } else {
      advice = `Tracking categorized expenses accurately improves your monthly financial clarity.`;
    }
  }

  return {
    isLocked: false,
    suggestedCategory: autoCategory,
    effectiveCategory,
    observation,
    advice,
    pacingTag,
    categoryAvg: Math.round(categoryAvg),
    categoryCount,
    categoryTotal: Math.round(currentCategoryTotal)
  };
}
