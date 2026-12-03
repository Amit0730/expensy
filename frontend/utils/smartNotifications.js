"use client";

import { calculateSafeToSpend } from "./financialEngine.js";

// ── 👤 Smart User Name Formatter ─────────────────────────────────────────────
export function getCleanFirstName(user) {
  if (!user) return "";
  let raw = user.name || user.displayName || "";
  if (!raw && user.email) {
    raw = user.email.split("@")[0];
  }
  if (!raw) return "";
  // If it's a numeric/email string like "amitkumarsingh24688", clean it up
  let cleaned = raw.replace(/[0-9._-]+/g, " ").trim();
  const firstWord = cleaned.split(/\s+/)[0];
  if (firstWord && firstWord.length >= 2) {
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
  }
  return "";
}

export function getSmartNotifications(expenses = [], budget = 0, salaryDay = null) {
  const alerts = [];
  const totalSpent = (expenses || []).reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  if (budget > 0) {
    const percentage = Math.round((totalSpent / budget) * 100);
    if (percentage >= 100) {
      alerts.push({
        id: "budget_exceeded_" + Date.now(),
        type: "danger",
        title: "Budget Exceeded! 🛑",
        body: `You have spent ₹${Math.round(totalSpent).toLocaleString("en-IN")}, exceeding your monthly budget of ₹${Math.round(budget).toLocaleString("en-IN")}.`,
        date: new Date().toISOString()
      });
    } else if (percentage >= 80) {
      alerts.push({
        id: "budget_alert_" + Date.now(),
        type: "warning",
        title: "Budget Warning ⚠️",
        body: `You have used ${percentage}% of your monthly budget (₹${Math.round(totalSpent).toLocaleString("en-IN")} / ₹${Math.round(budget).toLocaleString("en-IN")}).`,
        date: new Date().toISOString()
      });
    }
  }

  if (salaryDay) {
    const today = new Date().getDate();
    if (today === salaryDay) {
      alerts.push({
        id: "salary_day_" + Date.now(),
        type: "success",
        title: "Salary Day! 💰",
        body: "Today is your designated salary day. Don't forget to update your income and savings budget!",
        date: new Date().toISOString()
      });
    }
  }

  return alerts;
}

export function generateWeeklyBudgetNotification(expenses = [], totalMonthlyBudget = 0, isPremium = false) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

  const weeklyExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = new Date(e.date);
    return d >= sevenDaysAgo && d <= now;
  });

  const weeklySpent = weeklyExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const hasBudget = Number(totalMonthlyBudget) > 0;
  const weeklyBudgetGoal = hasBudget ? Math.round(Number(totalMonthlyBudget) / 4) : 0;
  const remaining = Math.max(0, weeklyBudgetGoal - weeklySpent);
  const percentageUsed = hasBudget ? Math.min(100, Math.round((weeklySpent / (weeklyBudgetGoal || 1)) * 100)) : 0;
  const isOver = hasBudget && weeklySpent > weeklyBudgetGoal;

  const formatINR = (val) => "₹" + Math.round(val).toLocaleString("en-IN");

  // Calculate Category Breakdowns
  const categoryTotals = {};
  weeklyExpenses.forEach(e => {
    const cat = e.category || "General";
    categoryTotals[cat] = (categoryTotals[cat] || 0) + (parseFloat(e.amount) || 0);
  });

  let topCategory = "General";
  let topCatAmount = 0;
  Object.keys(categoryTotals).forEach(cat => {
    if (categoryTotals[cat] > topCatAmount) {
      topCatAmount = categoryTotals[cat];
      topCategory = cat;
    }
  });

  // Concise status for mobile notification tray (under 75 chars)
  const compactSummary = hasBudget
    ? `Spent: ${formatINR(weeklySpent)} • Remaining: ${formatINR(remaining)} (${isOver ? "⚠️ Over" : "✅ On Track"})`
    : `Spent: ${formatINR(weeklySpent)} this week • Set a budget for weekly caps!`;

  const summaryLines = hasBudget ? [
    `Spent: ${formatINR(weeklySpent)} | Weekly Budget: ${formatINR(weeklyBudgetGoal)}`,
    `Remaining: ${formatINR(remaining)} (${percentageUsed}% used)`,
    topCatAmount > 0 ? `Top Spend Category: ${topCategory} (${formatINR(topCatAmount)})` : null,
    `Status: ${isOver ? "Over Budget ⚠️" : "On Track ✅"}`
  ].filter(Boolean).join(" • ") : [
    `Spent: ${formatINR(weeklySpent)} this week`,
    topCatAmount > 0 ? `Top Spend Category: ${topCategory} (${formatINR(topCatAmount)})` : null,
    `Set a monthly budget to unlock weekly caps!`
  ].filter(Boolean).join(" • ");

  let aiGuide = "";
  if (isPremium) {
    const healthGrade = percentageUsed <= 60 ? "A+ 🌟" : percentageUsed <= 80 ? "A ✅" : percentageUsed <= 95 ? "B ⚠️" : "C 🛑";
    const recommendedDailyCap = Math.max(0, Math.round(remaining / 7));
    const projectedMonthlySavings = Math.round((weeklyBudgetGoal - weeklySpent) * 4);
    const potentialCategorySavings = Math.round(topCatAmount * 0.25);

    aiGuide = `\n\n🤖 ADVANCED AI GUIDANCE (Grade: ${healthGrade}):\n`;
    if (isOver) {
      const overAmt = weeklySpent - weeklyBudgetGoal;
      aiGuide += `• ⚠️ Over Weekly Goal by ${formatINR(overAmt)}. Top money sink: '${topCategory}' (${formatINR(topCatAmount)}).\n`;
      aiGuide += `• 🎯 Recommended Action Plan:\n`;
      aiGuide += `  1. Cap '${topCategory}' to save ~${formatINR(potentialCategorySavings)} next week.\n`;
      aiGuide += `  2. Set a strict daily cap of ${formatINR(recommendedDailyCap > 0 ? recommendedDailyCap : Math.round(weeklyBudgetGoal/7))}/day.\n`;
      aiGuide += `  3. Avoid impulse purchases over ${formatINR(500)} for 7 days.\n`;
      aiGuide += `• 🔮 30-Day Forecast: Adjusting pace now prevents a ${formatINR(overAmt * 4)} monthly deficit.`;
    } else {
      aiGuide += `• ✨ Outstanding Discipline! Saved ${formatINR(remaining)} this week (${100 - percentageUsed}% under budget).\n`;
      aiGuide += `• 🎯 Recommended Action Plan:\n`;
      if (topCatAmount > 0) {
        aiGuide += `  1. Primary spend: '${topCategory}' (${formatINR(topCatAmount)}). Trim by 20% to save an extra ${formatINR(potentialCategorySavings)}.\n`;
      }
      aiGuide += `  2. Recommended Daily Target: Keep daily spend under ${formatINR(recommendedDailyCap)}/day.\n`;
      aiGuide += `  3. Auto-transfer ${formatINR(remaining)} directly into your Savings Goal vault!\n`;
      aiGuide += `• 🔮 30-Day Forecast: Maintaining this pace projects ~${formatINR(projectedMonthlySavings)} surplus by month-end.`;
    }
  } else {
    aiGuide = `\n\n⭐ Upgrade to Premium to unlock Advanced AI Guidance, 30-day savings forecasts & daily spend cap recommendations!`;
  }

  return {
    id: "weekly_report_" + Date.now(),
    title: `📊 Weekly Wrap: ${formatINR(weeklySpent)} Spent`,
    body: compactSummary,
    largeBody: summaryLines + aiGuide,
    rawSummary: summaryLines,
    aiTip: aiGuide.trim(),
    weeklySpent,
    weeklyBudgetGoal,
    remaining,
    isOver,
    isPremium,
    timestamp: new Date().toISOString()
  };
}

// ── 🌅 5:00 AM Morning AI Daily Budget & Spending Plan Generator ─────────────
export function generateMorning5AMBudgetNotification({ expenses = [], budget = 0, isPremium = false, user = null }) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - todayDate + 1);

  const monthExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = new Date(e.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });

  const totalSpentMonth = monthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const numBudget = Number(budget) || 0;
  const hasBudget = numBudget > 0;
  const remainingMonthlyBudget = Math.max(0, numBudget - totalSpentMonth);
  const recommendedDailySpend = Math.round(remainingMonthlyBudget / daysRemaining);
  const isOver = hasBudget && totalSpentMonth > numBudget;

  const formatINR = (val) => "₹" + Math.round(val).toLocaleString("en-IN");
  const userName = getCleanFirstName(user);
  const greeting = userName ? `Good morning, ${userName}!` : "Good morning!";

  let title = `🌅 Today's Limit: ${formatINR(recommendedDailySpend)}`;
  let body = "";
  let largeBody = "";

  if (hasBudget) {
    if (isOver) {
      const overAmt = totalSpentMonth - numBudget;
      title = `🚨 Budget Alert: Over by ${formatINR(overAmt)}`;
      body = `Spent ${formatINR(totalSpentMonth)} of ${formatINR(numBudget)}. Cap today's spend to essentials only.`;
      largeBody = `${greeting} Monthly budget is currently exceeded by ${formatINR(overAmt)} (${formatINR(totalSpentMonth)} spent vs ${formatINR(numBudget)} budget).\n${
        isPremium
          ? `✨ AI Advice: Lock discretionary spending today to rebalance over the remaining ${daysRemaining} days.`
          : `Please limit expenses to essentials for the remaining ${daysRemaining} days of this month.`
      }`;
    } else {
      const essentialsCap = Math.round(recommendedDailySpend * 0.7);
      const discretionaryCap = Math.max(0, recommendedDailySpend - essentialsCap);
      const projectedSurplus = Math.round(remainingMonthlyBudget * 0.12);

      title = `🌅 Today's Limit: ${formatINR(recommendedDailySpend)} (${daysRemaining}d left)`;
      
      // Short, high-visibility 1-line body (<= 75 chars)
      body = isPremium
        ? `Month Balance: ${formatINR(remainingMonthlyBudget)} • Essentials: ${formatINR(essentialsCap)} • Fun: ${formatINR(discretionaryCap)}`
        : `Month Balance: ${formatINR(remainingMonthlyBudget)}. Spend up to ${formatINR(recommendedDailySpend)} today.`;

      // Rich expanded view (for pulldown / Notification Center)
      largeBody = `${greeting} Remaining this month: ${formatINR(remainingMonthlyBudget)} across ${daysRemaining} days.\n• Recommended today: ${formatINR(recommendedDailySpend)}\n• Essentials: ${formatINR(essentialsCap)}\n• Discretionary: ${formatINR(discretionaryCap)}\n${isPremium ? `Following this plan saves ~${formatINR(projectedSurplus)} by month-end! ✨` : `Finish the month with money saved!`}`;
    }
  } else {
    title = `🌅 Monthly Spend: ${formatINR(totalSpentMonth)}`;
    body = `Track today's expenses & set a monthly budget to get smart daily limits!`;
    largeBody = `${greeting} Total spent so far this month: ${formatINR(totalSpentMonth)}.\nSet a monthly budget in Expensy to get personalized daily spend limits and AI financial advice!`;
  }

  return {
    id: "notif_5am_" + now.toISOString().split("T")[0],
    title,
    body,
    largeBody,
    remainingMonthlyBudget,
    recommendedDailySpend,
    daysRemaining,
    isPremium,
    timestamp: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 5, 0, 0).toISOString()
  };
}

// ── 🌙 9:30 PM Night Daily Review, Financial Rating & Good Night Message ─────
export function generateNight930PMReviewNotification({ expenses = [], budget = 0, isPremium = false, user = null }) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - todayDate + 1);

  const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(todayDate).padStart(2, '0')}`;
  const todayStart = new Date(currentYear, currentMonth, todayDate, 0, 0, 0, 0);
  const todayEnd = new Date(currentYear, currentMonth, todayDate, 23, 59, 59, 999);
  
  const todayExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = new Date(e.date);
    return !isNaN(d.getTime()) && d >= todayStart && d <= todayEnd;
  });

  const todaySpent = todayExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  const monthExpenses = (expenses || []).filter(e => {
    if (!e || !e.date) return false;
    const d = new Date(e.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });
  const totalSpentMonth = monthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  const numBudget = Number(budget) || 0;
  const hasBudget = numBudget > 0;
  const remainingMonthly = Math.max(0, numBudget - (totalSpentMonth - todaySpent));
  const dailyTarget = hasBudget ? Math.round(remainingMonthly / daysRemaining) : 0;

  const formatINR = (val) => "₹" + Math.round(val).toLocaleString("en-IN");
  const userName = getCleanFirstName(user);
  const greeting = userName ? `Good night, ${userName}!` : "Good night!";

  let ratingStars = "5/5 ⭐";
  let ratingBadge = "Superb Saver";
  let shortBody = "";
  let detailedReview = "";

  if (todaySpent === 0) {
    ratingStars = "5/5 ⭐";
    ratingBadge = "Zero-Spend Day";
    shortBody = `Zero-Spend Day! 100% of daily target saved. Sleep well 🦉💤`;
    detailedReview = `Phenomenal discipline! You spent ₹0 today — 100% of your daily budget saved.`;
  } else if (hasBudget && dailyTarget > 0) {
    const ratio = todaySpent / dailyTarget;
    if (ratio <= 0.7) {
      ratingStars = "5/5 ⭐";
      ratingBadge = "Superb Saver";
      const extraSaved = dailyTarget - todaySpent;
      shortBody = `Spent ${formatINR(todaySpent)} of ${formatINR(dailyTarget)} limit (+${formatINR(extraSaved)} saved). Sleep well! 🦉💤`;
      detailedReview = `Spent ${formatINR(todaySpent)} vs ${formatINR(dailyTarget)} target. You banked an extra ${formatINR(extraSaved)} savings today!`;
    } else if (ratio <= 1.0) {
      ratingStars = "4/5 ⭐";
      ratingBadge = "On Target";
      shortBody = `Spent ${formatINR(todaySpent)} of ${formatINR(dailyTarget)} target. Great balance maintained ✅`;
      detailedReview = `Spent ${formatINR(todaySpent)} vs ${formatINR(dailyTarget)} target. Great balance and control maintained.`;
    } else if (ratio <= 1.3) {
      const overBy = todaySpent - dailyTarget;
      ratingStars = "3/5 ⭐";
      ratingBadge = "Slight Stretch";
      shortBody = `Spent ${formatINR(todaySpent)} (${formatINR(overBy)} over target). Trim tomorrow's spend to rebalance.`;
      detailedReview = `Spent ${formatINR(todaySpent)} (${formatINR(overBy)} over target). Trim tomorrow's spend by ${formatINR(Math.round(overBy / 2))} to stay aligned.`;
    } else {
      const overBy = todaySpent - dailyTarget;
      ratingStars = "2/5 ⭐";
      ratingBadge = "High Spend Alert";
      shortBody = `Spent ${formatINR(todaySpent)} (above ${formatINR(dailyTarget)} target). Keep tomorrow conservative.`;
      detailedReview = `Spent ${formatINR(todaySpent)} (exceeded ${formatINR(dailyTarget)} target). Exercise conservative spending tomorrow.`;
    }
  } else {
    ratingStars = "4/5 ⭐";
    ratingBadge = "Day Logged";
    shortBody = `Spent ${formatINR(todaySpent)} across ${todayExpenses.length} item${todayExpenses.length === 1 ? '' : 's'} today. Good night! 🦉`;
    detailedReview = `Total spent today: ${formatINR(todaySpent)} across ${todayExpenses.length} transaction${todayExpenses.length === 1 ? '' : 's'}.`;
  }

  const aiInsight = isPremium 
    ? `\n✨ AI Insight: Tracked smoothly. Rest well!`
    : "";

  const title = `🌙 Night Review: ${ratingStars} ${ratingBadge}`;
  const largeBody = `${detailedReview}${aiInsight}\n${greeting} Stay financially empowered tomorrow. 🦉💤`;

  return {
    id: "notif_930pm_" + todayStr,
    title,
    body: shortBody,
    largeBody,
    todaySpent,
    ratingStars,
    ratingBadge,
    isPremium,
    timestamp: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 30, 0).toISOString()
  };
}

// ── 🌅 5:00 AM Daily Morning Plan Calculation System ─────────────────────────
export function calculateDailyMorningPlan({
  user,
  expenses = [],
  budget = 0,
  subscriptions = [],
  savingsGoals = [],
  income = []
} = {}) {
  const safe = calculateSafeToSpend({ budget, expenses, subscriptions, savingsGoals, income });
  const userName = getCleanFirstName(user);
  const greeting = userName ? `Good morning, ${userName}!` : "Good morning!";

  const formatINR = (v) => "₹" + Math.round(v).toLocaleString("en-IN");
  const dailyCap = safe.safeDailySpendLimit;
  const remainingBudget = Math.max(0, safe.rawRemaining);

  const title = `🌅 Daily Plan Ready: ${formatINR(dailyCap)} Safe to Spend`;
  const body = `${greeting} You can safely spend approx. ${formatINR(dailyCap)} today while staying within your monthly plan.`;
  const detailed = `${greeting}\n\n• Recommended Daily Cap: ${formatINR(dailyCap)}\n• Remaining Monthly Budget: ${formatINR(remainingBudget)} (${safe.daysRemaining} days left)\n• Recurring Obligations Reserved: ${formatINR(safe.upcomingRecurringCost)}\n\nHave a productive and financially mindful day! ✨`;

  const plan = {
    id: "morning_plan_" + new Date().toISOString().slice(0, 10),
    calculatedAt: new Date().toISOString(),
    safeDailySpendLimit: dailyCap,
    remainingBudget,
    daysRemaining: safe.daysRemaining,
    title,
    body,
    detailed,
    status: safe.status
  };

  if (typeof window !== "undefined") {
    localStorage.setItem("expensy_daily_morning_plan", JSON.stringify(plan));
  }

  return plan;
}

