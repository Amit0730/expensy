"use client";

import { calculateSafeToSpend, calculateSpendingPrediction, calculateMonthOverMonthComparison } from "./financialEngine.js";
import { calculateFinancialHealthScore } from "./financialHealth.js";
import { detectAnomalies } from "./anomaly.js";

/**
 * Advanced AI Financial Advisor & Natural Language Processing Engine (CFP-Grade)
 */

export async function* askGeminiStream(userPrompt, contextData = {}, chatHistory = []) {
  const expenses = contextData.expenses || [];
  const budget = contextData.budget || 0;
  const loans = contextData.loans || [];
  const investments = contextData.investments || [];
  const income = contextData.income || [];
  const savingsGoals = contextData.savingsGoals || [];
  const subscriptions = contextData.subscriptions || [];
  const isPremium = contextData.isPremium ?? true;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = Math.max(1, now.getDate());
  const daysRemaining = daysInMonth - dayOfMonth;

  const totalSpent = expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const totalIncome = income.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const remainingBudget = budget - totalSpent;
  const dailyVelocity = totalSpent / dayOfMonth;
  const projectedMonthEnd = Math.round(dailyVelocity * daysInMonth);

  // Deterministic Engine Calculations
  const safeCalc = calculateSafeToSpend({ budget, expenses, subscriptions, savingsGoals, income });
  const healthScore = calculateFinancialHealthScore({ budget, expenses, income, subscriptions, savingsGoals, loans });
  const momCompare = calculateMonthOverMonthComparison(expenses);
  const anomalies = detectAnomalies(expenses);

  // Category breakdowns
  const categoryTotals = {};
  expenses.forEach(e => {
    const cat = e.category || 'General';
    categoryTotals[cat] = (categoryTotals[cat] || 0) + (Number(e.amount) || 0);
  });

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const topCategory = sortedCategories[0] ? sortedCategories[0][0] : 'None';
  const topCatAmount = sortedCategories[0] ? sortedCategories[0][1] : 0;

  const totalLoansOwed = loans.filter(l => l.type === 'lent' && (l.status !== 'settled' && l.status !== 'paid')).reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const totalLoansBorrowed = loans.filter(l => l.type === 'borrowed' && (l.status !== 'settled' && l.status !== 'paid')).reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const totalInvestments = investments.reduce((s, inv) => s + ((Number(inv.quantity) || 1) * (Number(inv.averagePrice || inv.amount) || 0)), 0);
  const totalSavingsFunded = savingsGoals.reduce((s, g) => s + (Number(g.currentAmount || g.saved) || 0), 0);
  const totalSavingsTarget = savingsGoals.reduce((s, g) => s + (Number(g.targetAmount || g.target) || 0), 0);

  const currencyCode = (typeof window !== "undefined" ? localStorage.getItem("expensy_currency") : null) || "INR";
  const currencySymbolMap = { INR: "₹", USD: "$", EUR: "€", GBP: "£", JPY: "¥", AED: "AED ", CAD: "CA$", AUD: "A$" };
  const currSymbol = currencySymbolMap[currencyCode.toUpperCase()] || "₹";

  const fmt = (val) => currSymbol + Math.round(val).toLocaleString(currencyCode === "INR" ? "en-IN" : "en-US");

  // Direct Client-Side Gemini Vision/AI Streaming with Obfuscated Key
  try {
    const { getSecureFallbackApiKey } = await import("./security.js");
    let storedKey = typeof window !== "undefined" ? localStorage.getItem("expensy_gemini_key") : null;
    if (!storedKey || storedKey.startsWith("AQ.")) {
      storedKey = null;
    }
    const apiKey = storedKey || process.env.NEXT_PUBLIC_GEMINI_API_KEY || getSecureFallbackApiKey();

    const systemInstruction = `You are Expensy AI ⚡, an intelligent Certified Financial Planner (CFP) AI financial coach serving an ${isPremium ? 'Expensy Premium Member 👑' : 'Expensy user'}.
Use currency symbol ${currSymbol}.

Live User Context & Deterministic Metrics:
- Safe to Spend Remaining: ${fmt(safeCalc.effectiveAvailable)} (${fmt(safeCalc.safeDailySpendLimit)}/day recommended over ${daysRemaining} days, status: ${safeCalc.status})
- Financial Health Score: ${healthScore.score}/100 (Grade: ${healthScore.grade} - ${healthScore.gradeLabel})
- Total Monthly Income: ${fmt(totalIncome)}
- Monthly Budget Target: ${fmt(budget)}
- Total Spent So Far: ${fmt(totalSpent)} (${budget > 0 ? Math.round((totalSpent / budget) * 100) : 0}% used, remaining: ${fmt(remainingBudget)})
- Over Budget Status: ${totalSpent > budget && budget > 0 ? `OVER BUDGET by ${fmt(totalSpent - budget)}` : `Within budget (${fmt(Math.max(0, budget - totalSpent))} left)`}
- Daily Burn Velocity: ${fmt(dailyVelocity)}/day | Projected Month-End Spend: ${fmt(projectedMonthEnd)}
- Month-Over-Month Spend Delta: ${momCompare.isIncrease ? '+' : ''}${momCompare.pctChange}% vs last month (${fmt(momCompare.diffAmount)})
- Top Spending Category: ${topCategory} (${fmt(topCatAmount)})
- Category Breakdowns: ${JSON.stringify(categoryTotals)}
- Active Subscriptions: ${subscriptions.length} recurring subs (${fmt(subscriptions.reduce((s, sub) => s + (Number(sub.amount) || 0), 0))}/mo)
- Savings Goals: ${savingsGoals.length} active goals (${fmt(totalSavingsFunded)} saved out of ${fmt(totalSavingsTarget)} target)
- Loans: Borrowed=${fmt(totalLoansBorrowed)}, Lent=${fmt(totalLoansOwed)}
- Investments & Net Worth: Investments=${fmt(totalInvestments)}, Estimated Net Worth=${fmt((Math.max(0, totalIncome - totalSpent) + totalInvestments + totalLoansOwed + totalSavingsFunded) - totalLoansBorrowed)}
- Recent Transactions (Sample): ${JSON.stringify(expenses.slice(0, 8).map(e => ({ date: e.date, title: e.title || e.reason, amount: e.amount, category: e.category })))}
- Unusual Outlier Transactions: ${anomalies.length > 0 ? JSON.stringify(anomalies.slice(0, 2).map(a => `${a.title}: ${fmt(a.amount)} in ${a.category}`)) : 'None'}

Instructions:
1. Act as a proactive Expensy financial coach who deeply understands user spending behavior.
2. If asked "How much can I safely spend today?" or "Safe to Spend", cite the exact daily limit of ${fmt(safeCalc.safeDailySpendLimit)}/day and remaining safe balance ${fmt(safeCalc.effectiveAvailable)}.
3. If asked "How much did I spend on [Category] this month?", calculate and state the exact sum from Category Breakdowns (${JSON.stringify(categoryTotals)}).
4. If asked "Am I over budget?", compare ${fmt(totalSpent)} against ${fmt(budget)} and explain clearly.
5. If asked "Where am I spending too much?" or "Where can I cut?", analyze the top categories (${topCategory}) and recommend specific trims.
6. If asked "Can I afford X?", calculate the impact on Safe to Spend and the resulting new daily limit.
7. Provide structured, crisp answers with bold numbers and bullet points.`;

    const contents = [
      { role: "user", parts: [{ text: systemInstruction }] },
      { role: "model", parts: [{ text: `Understood! I will serve as Expensy AI ${isPremium ? '👑 Premium Financial Intelligence' : ''}, using ${currSymbol} for all figures.` }] }
    ];

    if (Array.isArray(chatHistory)) {
      chatHistory.forEach(msg => {
        if (msg.text) {
          contents.push({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.text }]
          });
        }
      });
    }

    contents.push({ role: "user", parts: [{ text: userPrompt }] });

    let geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse&key=${apiKey}`;
    let res = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents })
    });

    if (!res.ok) {
      geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?alt=sse&key=${apiKey}`;
      res = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents })
      });
    }

    if (res.ok && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") continue;
            try {
              const parsed = JSON.parse(dataStr);
              const chunkText = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
              if (chunkText) {
                yield chunkText;
              }
            } catch (_) {}
          }
        }
      }
      return;
    }
  } catch (e) {
    console.warn("Direct Gemini streaming fallback notice:", e);
  }

  // ── Advanced Local AI Financial Engine Fallback ──
  const promptLower = (userPrompt || "").toLowerCase().trim();
  let responseText = '';

  // 1. Simple Greetings
  const isGreeting = /^(hi+|hello+|hey+|yo+|yow+|sup|wassup|wsp|namaste|good\s*morning|good\s*evening|good\s*afternoon|hola|greetings|howdy)(\s*!|\s*\.|\s*👋|\s*)?$/i.test(promptLower) ||
    promptLower.includes("who are you") || promptLower.includes("how are you") || promptLower.includes("what can you do");

  if (isGreeting) {
    responseText = `Hello! 👋 I'm **Expensy AI**, your personal financial coach ${isPremium ? '👑 Premium Coach' : ''}.\n\nHow can I help you today? Ask me about your **Safe to Spend (${fmt(safeCalc.safeDailySpendLimit)}/day)**, **Financial Health Score (${healthScore.score}/100)**, category spending (e.g. Food), savings goals, or afford-checks for upcoming purchases.`;
  }
  // 2. Safe to Spend & Daily Spend
  else if (
    promptLower.includes('safe to spend') ||
    promptLower.includes('safe spend') ||
    promptLower.includes('how much can i spend') ||
    promptLower.includes('safely spend') ||
    promptLower.includes('daily limit') ||
    promptLower.includes('spend today') ||
    promptLower.includes('today spend')
  ) {
    responseText = `🎯 **Safe to Spend Assessment**\n\n`;
    responseText += `• **Recommended Daily Cap:** **${fmt(safeCalc.safeDailySpendLimit)}/day** (${safeCalc.daysRemaining} days left in month)\n`;
    responseText += `• **Remaining Safe Balance:** **${fmt(safeCalc.effectiveAvailable)}**\n`;
    responseText += `• **Status:** ${safeCalc.status === 'safe' ? '🟢 Safe & On Track' : safeCalc.status === 'caution' ? '🟡 Caution — burn rate is high' : '🔴 Danger — budget exceeded'}\n\n`;
    responseText += `📌 **Breakdown:**\n`;
    responseText += `• Monthly Budget: ${fmt(safeCalc.totalBudget)}\n`;
    responseText += `• Total Spent: ${safeCalc.totalSpent > 0 ? `-${fmt(safeCalc.totalSpent)}` : fmt(0)}\n`;
    if (safeCalc.upcomingRecurringCost > 0) responseText += `• Upcoming Subscriptions: -${fmt(safeCalc.upcomingRecurringCost)}\n`;
    if (safeCalc.monthlySavingsObligation > 0) responseText += `• Savings Goals Allocation: -${fmt(safeCalc.monthlySavingsObligation)}\n`;
  }
  // 3. Category Specific Spend Query (e.g. "How much did I spend on Food this month?")
  else if (
    promptLower.includes('spend on') ||
    promptLower.includes('spent on') ||
    promptLower.includes('spending on') ||
    promptLower.includes('cost of') ||
    Object.keys(categoryTotals).some(c => promptLower.includes(c.toLowerCase()))
  ) {
    // Find matching category
    let matchedCat = null;
    for (const cat of Object.keys(categoryTotals)) {
      if (promptLower.includes(cat.toLowerCase())) {
        matchedCat = cat;
        break;
      }
    }

    if (!matchedCat) {
      const commonCats = ["Food", "Dining", "Groceries", "Shopping", "Travel", "Fuel", "Bills", "Entertainment", "Health", "Education", "Utilities", "General"];
      for (const c of commonCats) {
        if (promptLower.includes(c.toLowerCase())) {
          matchedCat = c;
          break;
        }
      }
    }

    if (matchedCat) {
      const catSpent = categoryTotals[matchedCat] || 0;
      const catTxns = expenses.filter(e => (e.category || 'General').toLowerCase() === matchedCat.toLowerCase());
      const pctOfTotal = totalSpent > 0 ? Math.round((catSpent / totalSpent) * 100) : 0;

      responseText = `📊 **${matchedCat} Spending Summary**\n\n`;
      responseText += `• **Total Spent on ${matchedCat}:** **${fmt(catSpent)}**\n`;
      responseText += `• **Share of Total Monthly Spending:** **${pctOfTotal}%** (out of ${fmt(totalSpent)})\n`;
      responseText += `• **Number of Transactions:** ${catTxns.length}\n\n`;

      if (catTxns.length > 0) {
        responseText += `📝 **Recent ${matchedCat} Expenses:**\n`;
        catTxns.slice(0, 4).forEach(t => {
          responseText += `• ${t.title || t.reason || matchedCat}: ${fmt(t.amount)} (${t.date || 'This month'})\n`;
        });
      }
    } else {
      responseText = `🔍 **Category Spending Overview**\n\n`;
      sortedCategories.slice(0, 5).forEach(([cat, amt]) => {
        const pct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
        responseText += `• **${cat}:** ${fmt(amt)} (${pct}%)\n`;
      });
    }
  }
  // 4. Over Budget / Budget Status
  else if (
    promptLower.includes('over budget') ||
    promptLower.includes('exceed budget') ||
    promptLower.includes('budget status') ||
    promptLower.includes('within budget') ||
    promptLower.includes('budget left') ||
    promptLower.includes('remaining budget') ||
    promptLower.includes('my budget')
  ) {
    responseText = `📊 **Budget Status Analysis**\n\n`;
    if (budget <= 0) {
      responseText += `• **Total Spent:** ${fmt(totalSpent)}\n`;
      responseText += `• **Monthly Budget:** No monthly budget configured yet.\n\n`;
      responseText += `💡 **Recommendation:** Set a monthly budget in **Budget Settings** to get automated pacing and overspend warnings!`;
    } else {
      const isOver = totalSpent > budget;
      const diff = Math.abs(budget - totalSpent);
      const pctUsed = Math.round((totalSpent / budget) * 100);

      if (isOver) {
        responseText += `🔴 **You are currently OVER budget by ${fmt(diff)}!**\n\n`;
        responseText += `• **Monthly Budget:** ${fmt(budget)}\n`;
        responseText += `• **Total Spent:** ${fmt(totalSpent)} (${pctUsed}% utilized)\n`;
        responseText += `• **Days Remaining:** ${daysRemaining} days\n\n`;
        responseText += `💡 **Action Plan to Recover:**\n`;
        if (topCategory && topCategory !== 'None') {
          responseText += `• Your highest spending category is **${topCategory}** (${fmt(topCatAmount)}). Trimming here will have the biggest impact.\n`;
        }
        responseText += `• Keep non-essential purchases on hold for the remaining ${daysRemaining} days.`;
      } else {
        responseText += `🟢 **You are currently WITHIN budget with ${fmt(diff)} remaining!**\n\n`;
        responseText += `• **Monthly Budget:** ${fmt(budget)}\n`;
        responseText += `• **Total Spent:** ${fmt(totalSpent)} (${pctUsed}% used)\n`;
        responseText += `• **Remaining Buffer:** **${fmt(diff)}** (${100 - pctUsed}% available)\n`;
        responseText += `• **Recommended Daily Allowance:** **${fmt(safeCalc.safeDailySpendLimit)}/day** for the remaining ${daysRemaining} days.\n\n`;
        responseText += `✨ Maintain your daily spend under **${fmt(safeCalc.safeDailySpendLimit)}** to finish the month comfortably within budget.`;
      }
    }
  }
  // 3. Financial Health Score
  else if (
    promptLower.includes('health') ||
    promptLower.includes('score') ||
    promptLower.includes('financial health') ||
    promptLower.includes('rating')
  ) {
    responseText = `❤️ **Financial Health Score: ${healthScore.score}/100 (Grade ${healthScore.grade})**\n\n`;
    responseText += `Status: **${healthScore.gradeLabel}**\n\n`;
    responseText += `📊 **Scoring Factors:**\n`;
    healthScore.factors.forEach(f => {
      responseText += `• ${f.icon} **${f.name}:** ${f.score}/${f.max} pts\n`;
    });
    if (healthScore.positiveReasons.length > 0) {
      responseText += `\n✅ **Strengths:**\n`;
      healthScore.positiveReasons.forEach(r => { responseText += `• ${r.points} ${r.text}\n`; });
    }
    if (healthScore.negativeReasons.length > 0) {
      responseText += `\n⚠️ **Areas to Improve:**\n`;
      healthScore.negativeReasons.forEach(r => { responseText += `• ${r.points} ${r.text}\n`; });
    }
  }
  // 4. Where am I spending too much? / Category Trimming
  else if (
    promptLower.includes('where') ||
    promptLower.includes('too much') ||
    promptLower.includes('reduce') ||
    promptLower.includes('trim') ||
    promptLower.includes('cut') ||
    promptLower.includes('which category')
  ) {
    responseText = `🔍 **Spending Hotspots & Reduction Strategy**\n\n`;
    responseText += `Your highest spending category is **${topCategory}** with **${fmt(topCatAmount)}** (${totalSpent > 0 ? Math.round((topCatAmount / totalSpent) * 100) : 0}% of total spend).\n\n`;
    responseText += `📊 **Category Rankings:**\n`;
    sortedCategories.slice(0, 5).forEach(([cat, amt]) => {
      const pct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
      responseText += `• **${cat}:** ${fmt(amt)} (${pct}%)\n`;
    });
    responseText += `\n💡 **3 Action Steps to Reduce Expenses:**\n`;
    responseText += `1. **Trim ${topCategory}:** Cutting this category by 15% frees up **${fmt(topCatAmount * 0.15)}** immediately.\n`;
    responseText += `2. **Cap Daily Spend:** Keep daily discretionary purchases under **${fmt(safeCalc.safeDailySpendLimit)}/day**.\n`;
    responseText += `3. **Review Subscriptions:** You have ${subscriptions.length} active recurring subscriptions costing **${fmt(subscriptions.reduce((s, sub) => s + (Number(sub.amount) || 0), 0))}/mo**.`;
  }
  // 5. How can I save ₹X this month?
  else if (
    promptLower.includes('how can i save') ||
    promptLower.includes('how to save') ||
    promptLower.includes('save money') ||
    promptLower.includes('savings tips')
  ) {
    const numbersMatch = userPrompt.match(/[\d,]+/g);
    const targetSave = numbersMatch ? parseInt(numbersMatch.join('').replace(/,/g, '')) : 5000;
    responseText = `💰 **Action Plan to Save ${fmt(targetSave)} This Month**\n\n`;
    responseText += `Here is your customized savings roadmap:\n\n`;
    if (topCatAmount > 0) {
      responseText += `1. **Reduce ${topCategory}:** Save **${fmt(Math.min(targetSave * 0.4, topCatAmount * 0.2))}** by cutting dining/leisure spending.\n`;
    }
    responseText += `2. **Daily Limit Adjustment:** Stick to **${fmt(Math.max(0, safeCalc.safeDailySpendLimit - Math.round(targetSave / (daysRemaining || 1))))}/day** instead of your current ${fmt(safeCalc.safeDailySpendLimit)}/day.\n`;
    responseText += `3. **24-Hour Purchase Rule:** Delay any non-essential purchase above ₹1,000 for 24 hours to prevent impulse buys.\n`;
    responseText += `4. **Audit Subscriptions:** Cancel unused recurring debits to save up to **${fmt(subscriptions.reduce((s, sub) => s + (Number(sub.amount) || 0), 0))}/mo**.`;
  }
  // 6. What changed compared with last month?
  else if (
    promptLower.includes('last month') ||
    promptLower.includes('compared') ||
    promptLower.includes('what changed') ||
    promptLower.includes('month over month')
  ) {
    responseText = `📈 **Month-Over-Month Spending Analysis**\n\n`;
    responseText += `• **This Month:** ${fmt(momCompare.currentMonthTotal)}\n`;
    responseText += `• **Last Month (Same Period):** ${fmt(momCompare.prevMonthTotal)}\n`;
    responseText += `• **Change:** **${momCompare.isIncrease ? '+' : ''}${momCompare.pctChange}%** (${momCompare.isIncrease ? 'Increased 📈' : 'Decreased 📉'} by ${fmt(Math.abs(momCompare.diffAmount))})\n\n`;
    if (momCompare.categoryChanges.length > 0) {
      responseText += `📊 **Top Category Shifts:**\n`;
      momCompare.categoryChanges.slice(0, 4).forEach(c => {
        responseText += `• **${c.category}:** ${c.diff >= 0 ? '+' : ''}${fmt(c.diff)} (${c.pctChange >= 0 ? '+' : ''}${c.pctChange}%)\n`;
      });
    }
  }
  // 7. Affordability Check
  else if (
    promptLower.includes('afford') ||
    promptLower.includes('buy') ||
    promptLower.includes('can i') ||
    promptLower.includes('purchase')
  ) {
    const numbersMatch = userPrompt.match(/[\d,]+/g);
    const cost = numbersMatch ? parseInt(numbersMatch.join('').replace(/,/g, '')) : 0;
    responseText = `🛍️ **Smart Affordability Analysis**\n\n`;
    if (cost > 0) {
      const remainingAfter = safeCalc.effectiveAvailable - cost;
      if (remainingAfter >= 0) {
        const newDailyLimit = daysRemaining > 0 ? Math.round(remainingAfter / daysRemaining) : 0;
        responseText += `✅ **Yes! You can afford this purchase of ${fmt(cost)}.**\n\n`;
        responseText += `• **Safe Balance After Purchase:** ${fmt(remainingAfter)}\n`;
        responseText += `• **New Daily Limit:** ${fmt(newDailyLimit)}/day (previously ${fmt(safeCalc.safeDailySpendLimit)}/day)\n`;
        responseText += `• **Verdict:** Safe to proceed while staying within your monthly plan.`;
      } else {
        responseText += `⚠️ **Caution: Purchasing this (${fmt(cost)}) will exceed your safe spend capacity by ${fmt(Math.abs(remainingAfter))}.**\n\n`;
        responseText += `• **Current Safe Balance:** ${fmt(safeCalc.effectiveAvailable)}\n`;
        responseText += `• **Recommendation:** Delay this purchase to next month or split it into installments to protect your savings goals.`;
      }
    } else {
      responseText += `To get an exact affordability check, specify the price (e.g. *"Can I afford a ₹5,000 watch?"*).\n\nCurrently, your safe balance is **${fmt(safeCalc.effectiveAvailable)}** with a daily limit of **${fmt(safeCalc.safeDailySpendLimit)}/day**.`;
    }
  }
  // 8. Bank Account Balances
  else if (
    promptLower.includes('bank') ||
    promptLower.includes('account') ||
    promptLower.includes('balance') ||
    promptLower.includes('cash') ||
    promptLower.includes('net worth')
  ) {
    const estimatedLiquid = Math.max(0, totalIncome - totalSpent);
    const netWorth = (estimatedLiquid + totalInvestments + totalLoansOwed + totalSavingsFunded) - totalLoansBorrowed;

    responseText = `🏦 **Bank Accounts & Financial Position Summary**\n\n`;
    responseText += `• **Primary Bank Account (Liquid Balance):** ${fmt(estimatedLiquid)}\n`;
    responseText += `• **Monthly Income Received:** ${fmt(totalIncome)}\n`;
    responseText += `• **Investments & Stocks Portfolio:** ${fmt(totalInvestments)}\n`;
    responseText += `• **Savings Goals Capital:** ${fmt(totalSavingsFunded)}\n`;
    responseText += `• **Loans Owed to You:** ${fmt(totalLoansOwed)}\n`;
    responseText += `• **Loans You Owe:** -${fmt(totalLoansBorrowed)}\n\n`;
    responseText += `💎 **Total Net Worth Position:** **${fmt(netWorth)}**\n`;
  }
  // Fallback Summary
  else {
    responseText = `💡 **Financial Summary & Advice**\n\n`;
    responseText += `• **Safe to Spend:** ${fmt(safeCalc.effectiveAvailable)} (${fmt(safeCalc.safeDailySpendLimit)}/day)\n`;
    responseText += `• **Financial Health Score:** ${healthScore.score}/100 (${healthScore.gradeLabel})\n`;
    responseText += `• **Total Spent This Month:** ${fmt(totalSpent)} out of ${fmt(budget)} budget\n`;
    responseText += `• **Projected Month-End:** ${fmt(projectedMonthEnd)}\n\n`;
    responseText += `Ask me anything like:\n`;
    responseText += `• *"Where am I spending too much?"*\n`;
    responseText += `• *"How can I save ₹5,000 this month?"*\n`;
    responseText += `• *"Can I afford a ₹4,000 purchase?"*\n`;
    responseText += `• *"What changed compared with last month?"*`;
  }

  const chunks = responseText.split(/(?<=\n\n|\.\s)/);
  for (const chunk of chunks) {
    if (chunk) {
      yield chunk;
      await new Promise(r => setTimeout(r, 20));
    }
  }
}

export async function getSavingsOptimizationPlan(expenses = [], goal = {}, budget = 0) {
  const target = Number(goal.targetAmount || goal.target) || 10000;
  const current = Number(goal.currentAmount || goal.saved) || 0;
  const rem = Math.max(0, target - current);
  const totalSpent = (expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);

  let plan = `🎯 **Savings Optimization Plan for ${goal.name || "Goal"}**\n\n`;
  plan += `• **Target:** ₹${target.toLocaleString("en-IN")}\n`;
  plan += `• **Current Progress:** ₹${current.toLocaleString("en-IN")} (${target > 0 ? Math.round((current / target) * 100) : 0}%)\n`;
  plan += `• **Remaining to Save:** ₹${rem.toLocaleString("en-IN")}\n\n`;
  plan += `📌 **Recommended Savings Pace:**\n`;
  plan += `• **1 Month Sprint:** Save ₹${rem.toLocaleString("en-IN")}/month\n`;
  plan += `• **3 Month Plan:** Save ₹${Math.round(rem / 3).toLocaleString("en-IN")}/month (₹${Math.round(rem / 12).toLocaleString("en-IN")}/week)\n`;
  plan += `• **6 Month Plan:** Save ₹${Math.round(rem / 6).toLocaleString("en-IN")}/month\n\n`;
  plan += `💡 **Quick Wins to Accelerate:**\n`;
  plan += `• Cut top category spending by 15% to fund ₹${Math.round(totalSpent * 0.15).toLocaleString("en-IN")} into this goal.\n`;
  plan += `• Set a recurring weekly deposit every Monday.`;
  return plan;
}
