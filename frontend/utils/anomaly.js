"use client";

/**
 * Statistical Outlier & Unusual Spending Detection Engine
 * Flags expenses that are significantly higher than the user's historical category median/average.
 */

export function detectAnomalies(expenses = []) {
  if (!Array.isArray(expenses) || expenses.length < 5) return [];

  // Group amounts by category
  const categoryStats = {};
  expenses.forEach(e => {
    if (!e || isNaN(Number(e.amount))) return;
    const cat = e.category || "General";
    if (!categoryStats[cat]) {
      categoryStats[cat] = [];
    }
    categoryStats[cat].push(Number(e.amount));
  });

  // Calculate stats per category
  const categoryMetrics = {};
  Object.keys(categoryStats).forEach(cat => {
    const list = categoryStats[cat].sort((a, b) => a - b);
    if (list.length < 3) return;

    const sum = list.reduce((a, b) => a + b, 0);
    const mean = sum / list.length;
    const median = list[Math.floor(list.length / 2)];

    // Standard deviation
    const variance = list.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / list.length;
    const stdDev = Math.sqrt(variance);

    // 25th and 75th percentiles (IQR)
    const p25 = list[Math.floor(list.length * 0.25)];
    const p75 = list[Math.floor(list.length * 0.75)];
    const threshold = Math.max(mean + 1.8 * stdDev, median * 2.5, 1000);

    categoryMetrics[cat] = {
      mean: Math.round(mean),
      median: Math.round(median),
      typicalLow: Math.round(p25),
      typicalHigh: Math.round(p75),
      threshold: Math.round(threshold),
      count: list.length
    };
  });

  const anomalies = [];
  expenses.forEach(e => {
    if (!e || isNaN(Number(e.amount))) return;
    const cat = e.category || "General";
    const metric = categoryMetrics[cat];
    if (!metric) return;

    const amt = Number(e.amount);
    if (amt >= metric.threshold && amt > metric.median * 2) {
      anomalies.push({
        id: e.id,
        title: e.title || e.productName || e.reason || "Expense",
        amount: amt,
        category: cat,
        date: e.date,
        typicalRange: `₹${metric.typicalLow.toLocaleString("en-IN")}–₹${metric.typicalHigh.toLocaleString("en-IN")}`,
        mean: metric.mean,
        deviationMultiple: (amt / (metric.median || 1)).toFixed(1),
        explanation: `This ₹${amt.toLocaleString("en-IN")} ${cat} expense is ${((amt / (metric.median || 1))).toFixed(1)}x higher than your usual range (${`₹${metric.typicalLow}–₹${metric.typicalHigh}`}).`
      });
    }
  });

  return anomalies.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
}

export function isExpenseUnusual(expense, allExpenses = []) {
  if (!expense || !expense.amount || !expense.category) return null;
  const sameCat = allExpenses.filter(e => e.id !== expense.id && (e.category || "General") === (expense.category || "General"));
  if (sameCat.length < 3) return null;

  const amounts = sameCat.map(e => Number(e.amount) || 0).sort((a, b) => a - b);
  const median = amounts[Math.floor(amounts.length / 2)];
  const p75 = amounts[Math.floor(amounts.length * 0.75)];
  const amt = Number(expense.amount);

  if (amt >= Math.max(median * 2.5, p75 * 2, 1000)) {
    return {
      isUnusual: true,
      typicalRange: `₹${amounts[0]}–₹${p75}`,
      message: `Significantly higher than your typical ${expense.category} spending (usually ~₹${median}).`
    };
  }
  return null;
}
