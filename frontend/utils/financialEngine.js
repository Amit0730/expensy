"use client";

/**
 * Deterministic Financial Intelligence & Forecasting Engine for Expensy
 * All calculations are 100% mathematical — zero hallucination or guesswork.
 */

// ── Financial Rounding & Date Safety ─────────────────────────────────────────
export function roundCurrency(val) {
  if (val === null || val === undefined || isNaN(val)) return 0;
  const num = typeof val === "number" ? val : parseFloat(val);
  if (isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  const str = String(dateStr).trim();
  const match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return new Date(year, month, day);
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Filter transactions belonging to the target local calendar month.
 */
export function getCurrentMonthExpenses(expenses = [], referenceDate = null) {
  const now = referenceDate ? (referenceDate instanceof Date ? referenceDate : parseLocalDate(referenceDate)) : new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = parseLocalDate(e.date);
    return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });
}

const NET_WORTH_CATEGORY_IDS = ["bank_cash", "investments", "real_estate", "gold", "vehicle", "epf_pf", "crypto"];

/**
 * Single source of truth for Total Net Worth across Dashboard and Net Worth Hub.
 * Total Net Worth = (Assets + Investments + Liquid Cash) - Liabilities.
 */
export function calculateTotalNetWorth({
  investments = [],
  income = [],
  expenses = [],
  loans = [],
  customAssets = [],
  customLiabilities = [],
  categoryOverrides = {}
} = {}) {
  const totalInvestmentsValue = (investments || []).reduce((sum, inv) => {
    if (!inv) return sum;
    const explicitVal = Number(inv.currentValue ?? inv.amount);
    const qty = Number(inv.quantity) || 0;
    const unitPrice = Number(inv.currentPrice ?? inv.averagePrice) || 0;
    const val = !isNaN(explicitVal) && explicitVal > 0 ? explicitVal : (qty * unitPrice);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const totalIncome = (income || []).reduce((sum, i) => sum + (Number(i?.amount) || 0), 0);
  const totalSpent = (expenses || []).reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
  const liquidCash = Math.max(0, totalIncome - totalSpent);

  const loanDebt = (loans || [])
    .filter(l => l && (l.type === "borrowed" || l.type === "you_owe") && !l.isSettled && l.status !== "settled" && l.status !== "paid")
    .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const customDebt = (customLiabilities || []).reduce((sum, l) => sum + (Number(l?.amount) || 0), 0);
  const totalLoansOwed = loanDebt + customDebt;

  const categoryValues = {};
  NET_WORTH_CATEGORY_IDS.forEach(id => {
    if (categoryOverrides && categoryOverrides[id] !== undefined && categoryOverrides[id] !== null) {
      categoryValues[id] = Number(categoryOverrides[id]) || 0;
    } else if (id === "bank_cash") {
      categoryValues[id] = liquidCash;
    } else if (id === "investments") {
      categoryValues[id] = totalInvestmentsValue;
    } else {
      categoryValues[id] = 0;
    }
  });

  (customAssets || []).forEach(asset => {
    if (!asset) return;
    if (!categoryOverrides || categoryOverrides[asset.categoryId] === undefined) {
      if (categoryValues[asset.categoryId] !== undefined) {
        categoryValues[asset.categoryId] += Number(asset.worth || 0);
      } else {
        categoryValues.investments += Number(asset.worth || 0);
      }
    }
  });

  const totalAssetsWorth = Object.values(categoryValues).reduce((sum, val) => sum + val, 0);
  const netWorth = totalAssetsWorth - totalLoansOwed;

  return {
    totalInvestmentsValue,
    liquidCash,
    totalLoansOwed,
    categoryValues,
    totalAssetsWorth,
    netWorth
  };
}

// ── 1. Safe to Spend Calculator ──────────────────────────────────────────────
export function calculateSafeToSpend({
  budget = 0,
  expenses = [],
  subscriptions = [],
  savingsGoals = [],
  income = [],
  referenceDate = null
} = {}) {
  const now = referenceDate ? (referenceDate instanceof Date ? referenceDate : parseLocalDate(referenceDate)) : new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = Math.max(1, now.getDate());
  const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);

  // Filter current month expenses with timezone-safe parsing
  const currentMonthExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = parseLocalDate(e.date);
    return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });

  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + (roundCurrency(e.amount) || 0), 0);
  const totalBudget = roundCurrency(budget);
  const rawRemaining = roundCurrency(totalBudget - totalSpent);

  // Calculate upcoming recurring obligations remaining in this month
  const upcomingSubscriptions = (subscriptions || []).filter(s => {
    if (!s || !s.amount) return false;
    if (s.frequency === "yearly") return false;
    const nextDue = s.nextBillingDate ? parseLocalDate(s.nextBillingDate) : null;
    if (nextDue && !isNaN(nextDue.getTime())) {
      return nextDue.getFullYear() === year && nextDue.getMonth() === month && nextDue.getDate() >= currentDay;
    }
    return true; // Default: include monthly subscription
  });
  const upcomingRecurringCost = upcomingSubscriptions.reduce((sum, s) => sum + (roundCurrency(s.amount) || 0), 0);

  // Monthly savings goals commitment
  const monthlySavingsObligation = (savingsGoals || []).reduce((sum, g) => {
    if (!g || !g.targetAmount) return sum;
    const current = Number(g.currentAmount || g.saved) || 0;
    const target = Number(g.targetAmount || g.target) || 0;
    const rem = Math.max(0, target - current);
    if (rem <= 0) return sum;
    
    if (g.deadline) {
      const dead = new Date(g.deadline);
      if (!isNaN(dead.getTime())) {
        const monthsLeft = Math.max(1, (dead.getFullYear() - year) * 12 + (dead.getMonth() - month));
        return sum + Math.round(rem / monthsLeft);
      }
    }
    return sum + Math.round(rem / 6);
  }, 0);

  // Effective Safe to Spend calculation
  const effectiveAvailable = Math.max(0, rawRemaining - upcomingRecurringCost - Math.min(monthlySavingsObligation, rawRemaining * 0.2));
  const safeDailySpendLimit = Math.round(effectiveAvailable / daysRemaining);

  // Status evaluation
  let status = "safe"; // safe, caution, danger
  const pctBudgetUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const expectedPacingPct = (currentDay / daysInMonth) * 100;

  if (totalBudget > 0) {
    if (totalSpent > totalBudget || rawRemaining <= 0) {
      status = "danger";
    } else if (pctBudgetUsed > expectedPacingPct + 15 || safeDailySpendLimit < (totalBudget / daysInMonth) * 0.5) {
      status = "caution";
    } else {
      status = "safe";
    }
  }

  return {
    totalBudget,
    totalSpent,
    rawRemaining,
    effectiveAvailable,
    safeDailySpendLimit,
    daysRemaining,
    currentDay,
    daysInMonth,
    status,
    pctBudgetUsed: Math.round(pctBudgetUsed),
    upcomingRecurringCost,
    monthlySavingsObligation,
    currentMonthExpensesCount: currentMonthExpenses.length
  };
}

// ── 2. Spending Velocity & Month-End Prediction ──────────────────────────────
export function calculateSpendingPrediction({
  expenses = [],
  budget = 0
} = {}) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = Math.max(1, now.getDate());

  const currentMonthExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = new Date(e.date);
    return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });

  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const dailyVelocity = totalSpent / currentDay;
  const projectedMonthEnd = Math.round(dailyVelocity * daysInMonth);

  const totalBudget = Number(budget) || 0;
  const projectedOverUnder = totalBudget > 0 ? projectedMonthEnd - totalBudget : 0;
  const isProjectedOverBudget = totalBudget > 0 && projectedOverUnder > 0;
  const projectedSavings = totalBudget > 0 ? Math.max(0, totalBudget - projectedMonthEnd) : 0;

  // Category Level Predictions
  const categoryMap = {};
  currentMonthExpenses.forEach(e => {
    const cat = e.category || "General";
    categoryMap[cat] = (categoryMap[cat] || 0) + (Number(e.amount) || 0);
  });

  const categoryPredictions = Object.entries(categoryMap).map(([category, spent]) => {
    const catDaily = spent / currentDay;
    const catProjected = Math.round(catDaily * daysInMonth);
    return {
      category,
      spent,
      dailyVelocity: Math.round(catDaily),
      projectedMonthEnd: catProjected,
      pctOfTotal: totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0
    };
  }).sort((a, b) => b.projectedMonthEnd - a.projectedMonthEnd);

  return {
    totalSpent,
    dailyVelocity: Math.round(dailyVelocity),
    projectedMonthEnd,
    projectedOverUnder,
    isProjectedOverBudget,
    projectedSavings,
    daysInMonth,
    currentDay,
    categoryPredictions
  };
}

// ── 3. Month-Over-Month Comparison ──────────────────────────────────────────
export function calculateMonthOverMonthComparison(expenses = []) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  let currentMonthTotal = 0;
  let prevMonthTotal = 0;

  const currentCatMap = {};
  const prevCatMap = {};

  (expenses || []).forEach(e => {
    if (!e || !e.date) return;
    const d = new Date(e.date);
    if (isNaN(d.getTime())) return;

    const amt = Number(e.amount) || 0;
    const cat = e.category || "General";

    if (d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
      currentMonthTotal += amt;
      currentCatMap[cat] = (currentCatMap[cat] || 0) + amt;
    } else if (d.getFullYear() === prevYear && d.getMonth() === prevMonth) {
      prevMonthTotal += amt;
      prevCatMap[cat] = (prevCatMap[cat] || 0) + amt;
    }
  });

  const diffAmount = currentMonthTotal - prevMonthTotal;
  const pctChange = prevMonthTotal > 0 ? Math.round((diffAmount / prevMonthTotal) * 100) : 0;

  // Category changes
  const allCats = Array.from(new Set([...Object.keys(currentCatMap), ...Object.keys(prevCatMap)]));
  const categoryChanges = allCats.map(cat => {
    const curr = currentCatMap[cat] || 0;
    const prev = prevCatMap[cat] || 0;
    const diff = curr - prev;
    const pct = prev > 0 ? Math.round((diff / prev) * 100) : curr > 0 ? 100 : 0;
    return { category: cat, current: curr, previous: prev, diff, pctChange: pct };
  }).sort((a, b) => b.diff - a.diff);

  return {
    currentMonthTotal,
    prevMonthTotal,
    diffAmount,
    pctChange,
    isIncrease: diffAmount > 0,
    categoryChanges
  };
}

// ── 4. Smart Actionable Insights Generator ──────────────────────────────────
export function generateActionableInsights({
  budget = 0,
  expenses = [],
  subscriptions = [],
  savingsGoals = []
} = {}) {
  const insights = [];
  const safe = calculateSafeToSpend({ budget, expenses, subscriptions, savingsGoals });
  const pred = calculateSpendingPrediction({ expenses, budget });
  const mom = calculateMonthOverMonthComparison(expenses);

  // 1. Safe Daily Limit Insight
  if (budget > 0) {
    if (safe.safeDailySpendLimit > 0) {
      insights.push({
        id: "insight_safe_daily",
        type: "tip",
        icon: "🎯",
        title: "Daily Spending Cap",
        message: `You can safely spend approximately ₹${safe.safeDailySpendLimit.toLocaleString("en-IN")}/day to finish the month under budget.`,
        actionLabel: "View Budget",
        actionRoute: "/budget-settings"
      });
    } else if (safe.status === "danger") {
      insights.push({
        id: "insight_budget_breach",
        type: "warning",
        icon: "⚠️",
        title: "Budget Exceeded",
        message: `You have spent ₹${safe.totalSpent.toLocaleString("en-IN")}, exceeding your monthly target by ₹${Math.abs(safe.rawRemaining).toLocaleString("en-IN")}.`,
        actionLabel: "Adjust Budget",
        actionRoute: "/budget-settings"
      });
    }
  }

  // 2. Spending Forecast Warning
  if (pred.isProjectedOverBudget) {
    insights.push({
      id: "insight_projected_over",
      type: "alert",
      icon: "📊",
      title: "Projected Overspend",
      message: `At your current rate of ₹${pred.dailyVelocity.toLocaleString("en-IN")}/day, projected monthly spending is ₹${pred.projectedMonthEnd.toLocaleString("en-IN")} (₹${pred.projectedOverUnder.toLocaleString("en-IN")} over budget).`,
      actionLabel: "Analyze Spend",
      actionRoute: "/analytics"
    });
  } else if (pred.projectedSavings > 0) {
    insights.push({
      id: "insight_projected_savings",
      type: "success",
      icon: "💰",
      title: "Savings Forecast",
      message: `At your current pace, you're on track to save approx. ₹${pred.projectedSavings.toLocaleString("en-IN")} this month!`,
      actionLabel: "See Forecast",
      actionRoute: "/analytics"
    });
  }

  // 3. Category Surge Insight
  if (pred.categoryPredictions.length > 0) {
    const topCat = pred.categoryPredictions[0];
    if (topCat.pctOfTotal >= 35 && topCat.spent > 1500) {
      insights.push({
        id: `insight_top_cat_${topCat.category}`,
        type: "info",
        icon: "🍔",
        title: `High ${topCat.category} Spending`,
        message: `${topCat.category} accounts for ${topCat.pctOfTotal}% of your expenses (₹${topCat.spent.toLocaleString("en-IN")}). Reducing this by 15% saves ₹${Math.round(topCat.spent * 0.15).toLocaleString("en-IN")}.`,
        actionLabel: "View Category",
        actionRoute: "/analytics"
      });
    }
  }

  // 4. Month-over-Month Insight
  if (mom.prevMonthTotal > 0) {
    if (mom.pctChange <= -10) {
      insights.push({
        id: "insight_mom_down",
        type: "success",
        icon: "📉",
        title: "Spending Reduced",
        message: `Your spending is down ${Math.abs(mom.pctChange)}% compared with this time last month. Great financial discipline!`,
        actionLabel: "Compare Months",
        actionRoute: "/analytics"
      });
    } else if (mom.pctChange >= 20) {
      insights.push({
        id: "insight_mom_up",
        type: "warning",
        icon: "📈",
        title: "Spending Increase",
        message: `Spending is ${mom.pctChange}% higher than last month. Check top categories for unexpected expenses.`,
        actionLabel: "Review Expenses",
        actionRoute: "/expenses"
      });
    }
  }

  return insights;
}
