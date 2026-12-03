"use client";

/**
 * 6-Factor Deterministic Financial Health Score Engine (0–100)
 * 1. Budget Adherence (30 pts)
 * 2. Savings Rate (20 pts)
 * 3. Spending Consistency / Velocity (15 pts)
 * 4. Goal Progress (15 pts)
 * 5. Recurring Expense Burden (10 pts)
 * 6. Spending Volatility & Anomaly Rate (10 pts)
 */

export function calculateFinancialHealthScore({
  budget = 0,
  expenses = [],
  income = [],
  subscriptions = [],
  savingsGoals = [],
  loans = []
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
  const totalIncome = (income || []).reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const totalBudget = Number(budget) || 0;

  const factors = [];
  const positiveReasons = [];
  const negativeReasons = [];
  const improvementTips = [];

  // ── Factor 1: Budget Adherence (Max 30 pts) ──
  let budgetScore = 20; // Default when no budget set
  if (totalBudget > 0) {
    const expectedPacing = (currentDay / daysInMonth) * totalBudget;
    const ratio = totalSpent / (expectedPacing || 1);

    if (totalSpent <= expectedPacing) {
      budgetScore = 30;
      positiveReasons.push({ text: "Perfect budget pacing", points: "+10", impact: "positive" });
    } else if (ratio <= 1.15) {
      budgetScore = 24;
      positiveReasons.push({ text: "Slightly above pacing, under budget", points: "+4", impact: "positive" });
    } else if (totalSpent <= totalBudget) {
      budgetScore = 15;
      negativeReasons.push({ text: "High burn velocity vs month pacing", points: "-5", impact: "negative" });
      improvementTips.push("Slow down daily discretionary spend to avoid month-end deficit.");
    } else {
      const overPct = Math.round(((totalSpent - totalBudget) / totalBudget) * 100);
      budgetScore = Math.max(0, 10 - Math.min(10, Math.round(overPct / 5)));
      negativeReasons.push({ text: `Exceeded budget by ${overPct}%`, points: "-15", impact: "negative" });
      improvementTips.push("Adjust your monthly budget limit to match realistic expense habits.");
    }
  } else {
    improvementTips.push("Set a monthly budget to unlock full financial health scoring.");
  }
  factors.push({ name: "Budget Adherence", score: budgetScore, max: 30, icon: "🎯" });

  // ── Factor 2: Savings Rate (Max 20 pts) ──
  let savingsScore = 12;
  const effectiveIncome = totalIncome > 0 ? totalIncome : (totalBudget > 0 ? totalBudget * 1.25 : totalSpent * 1.3);
  const savedAmount = Math.max(0, effectiveIncome - totalSpent);
  const savingsRate = effectiveIncome > 0 ? Math.round((savedAmount / effectiveIncome) * 100) : 0;

  if (savingsRate >= 30) {
    savingsScore = 20;
    positiveReasons.push({ text: `High ${savingsRate}% savings rate`, points: "+8", impact: "positive" });
  } else if (savingsRate >= 20) {
    savingsScore = 17;
    positiveReasons.push({ text: `Healthy ${savingsRate}% savings rate`, points: "+5", impact: "positive" });
  } else if (savingsRate >= 10) {
    savingsScore = 12;
    positiveReasons.push({ text: `Modest ${savingsRate}% savings rate`, points: "+2", impact: "positive" });
  } else {
    savingsScore = Math.max(2, Math.round(savingsRate));
    negativeReasons.push({ text: `Low savings rate (${savingsRate}%)`, points: "-6", impact: "negative" });
    improvementTips.push("Aim to save at least 20% of monthly income before non-essential purchases.");
  }
  factors.push({ name: "Savings Rate", score: savingsScore, max: 20, icon: "💰" });

  // ── Factor 3: Spending Consistency (Max 15 pts) ──
  let consistencyScore = 12;
  const dailySpendMap = {};
  currentMonthExpenses.forEach(e => {
    const day = e.date.slice(0, 10);
    dailySpendMap[day] = (dailySpendMap[day] || 0) + (Number(e.amount) || 0);
  });
  const daysTracked = Object.keys(dailySpendMap).length;
  const avgDaily = currentDay > 0 ? totalSpent / currentDay : 0;

  if (daysTracked >= Math.min(7, currentDay)) {
    let spikesCount = 0;
    Object.values(dailySpendMap).forEach(amt => {
      if (amt > avgDaily * 3 && amt > 1000) spikesCount++;
    });

    if (spikesCount === 0) {
      consistencyScore = 15;
      positiveReasons.push({ text: "Smooth, disciplined daily spending", points: "+5", impact: "positive" });
    } else if (spikesCount <= 2) {
      consistencyScore = 11;
    } else {
      consistencyScore = 7;
      negativeReasons.push({ text: `${spikesCount} high spending spikes detected`, points: "-4", impact: "negative" });
      improvementTips.push("Try spreading large one-off purchases across different pay cycles.");
    }
  }
  factors.push({ name: "Spending Consistency", score: consistencyScore, max: 15, icon: "📊" });

  // ── Factor 4: Savings Goals Progress (Max 15 pts) ──
  let goalScore = 10;
  if ((savingsGoals || []).length > 0) {
    const totalGoals = savingsGoals.length;
    const fundedGoals = savingsGoals.filter(g => {
      const target = Number(g.targetAmount || g.target) || 0;
      const current = Number(g.currentAmount || g.saved) || 0;
      return target > 0 && (current / target) >= 0.25;
    }).length;

    const goalRatio = fundedGoals / totalGoals;
    if (goalRatio >= 0.75) {
      goalScore = 15;
      positiveReasons.push({ text: "Active progress on savings goals", points: "+5", impact: "positive" });
    } else if (goalRatio >= 0.4) {
      goalScore = 12;
    } else {
      goalScore = 8;
      negativeReasons.push({ text: "Savings goals funded below target", points: "-3", impact: "negative" });
      improvementTips.push("Add regular micro-deposits to your active savings goals.");
    }
  } else {
    goalScore = 9;
    improvementTips.push("Create a savings goal (e.g. Emergency Fund) to track financial security.");
  }
  factors.push({ name: "Goal Progress", score: goalScore, max: 15, icon: "🏆" });

  // ── Factor 5: Recurring Expense Burden (Max 10 pts) ──
  let recurringScore = 8;
  const monthlySubCost = (subscriptions || []).reduce((sum, s) => {
    const amt = Number(s.amount) || 0;
    return s.frequency === "yearly" ? sum + Math.round(amt / 12) : sum + amt;
  }, 0);

  const recurringBurdenPct = effectiveIncome > 0 ? (monthlySubCost / effectiveIncome) * 100 : 0;
  if (recurringBurdenPct <= 10) {
    recurringScore = 10;
    positiveReasons.push({ text: "Low recurring subscription overhead", points: "+3", impact: "positive" });
  } else if (recurringBurdenPct <= 25) {
    recurringScore = 7;
  } else {
    recurringScore = 4;
    negativeReasons.push({ text: `High recurring burden (${Math.round(recurringBurdenPct)}% of income)`, points: "-4", impact: "negative" });
    improvementTips.push("Audit monthly subscriptions to remove unused streaming or apps.");
  }
  factors.push({ name: "Recurring Burden", score: recurringScore, max: 10, icon: "⚡" });

  // ── Factor 6: Volatility & Debt Ratio (Max 10 pts) ──
  let debtScore = 8;
  const totalBorrowed = (loans || []).filter(l => l.type === "borrowed" && l.status !== "settled" && l.status !== "paid")
    .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

  if (totalBorrowed === 0) {
    debtScore = 10;
    positiveReasons.push({ text: "Zero high-interest borrowed debt", points: "+2", impact: "positive" });
  } else if (totalBorrowed < effectiveIncome * 0.3) {
    debtScore = 7;
  } else {
    debtScore = 4;
    negativeReasons.push({ text: "Significant outstanding borrowed debt", points: "-4", impact: "negative" });
    improvementTips.push("Prioritize clearing high-interest borrowed loans first.");
  }
  factors.push({ name: "Debt Health", score: debtScore, max: 10, icon: "🛡️" });

  // Total Score Summation (0–100)
  const totalRawScore = factors.reduce((sum, f) => sum + f.score, 0);
  const score = Math.max(0, Math.min(100, totalRawScore));

  let grade = "A";
  let gradeColor = "#10b981";
  let gradeLabel = "Excellent";

  if (score >= 85) {
    grade = "A+"; gradeColor = "#10b981"; gradeLabel = "Outstanding";
  } else if (score >= 75) {
    grade = "A"; gradeColor = "#10b981"; gradeLabel = "Strong & Healthy";
  } else if (score >= 60) {
    grade = "B"; gradeColor = "#f59e0b"; gradeLabel = "Fair — Room to Improve";
  } else if (score >= 45) {
    grade = "C"; gradeColor = "#f97316"; gradeLabel = "Needs Attention";
  } else {
    grade = "D"; gradeColor = "#ef4444"; gradeLabel = "Critical Action Required";
  }

  return {
    score,
    grade,
    gradeColor,
    gradeLabel,
    factors,
    positiveReasons: positiveReasons.slice(0, 3),
    negativeReasons: negativeReasons.slice(0, 3),
    improvementTips: improvementTips.slice(0, 3),
    savingsRate
  };
}
