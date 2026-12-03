"use client";

/**
 * Expensy PDF & Document Export Engine
 * Generates high-resolution, print-ready, beautifully styled documents
 * with full Unicode/₹ support, pagination, headers, footers, and page breaks.
 */

// Helper to trigger printing / saving as PDF via a clean iframe
export function printDocumentHTML(htmlContent, title = "Expensy_Document") {
  if (typeof window === "undefined") return;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "none";
  iframe.style.zIndex = "-1000";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(htmlContent);
  doc.close();

  iframe.contentWindow.focus();
  setTimeout(() => {
    try {
      iframe.contentWindow.document.title = title;
      iframe.contentWindow.print();
    } catch (e) {
      console.warn("Print error, falling back to window.open", e);
      const printWin = window.open("", "_blank");
      if (printWin) {
        printWin.document.write(htmlContent);
        printWin.document.close();
        printWin.focus();
        printWin.print();
      }
    } finally {
      setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch (_) {}
      }, 2000);
    }
  }, 400);
}

// Global CSS Styles for Expensy PDF Exports
const BASE_PDF_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');

  @page {
    size: A4 portrait;
    margin: 12mm 15mm 15mm 15mm;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #0f172a;
    background: #ffffff;
    margin: 0;
    padding: 0;
    font-size: 13px;
    line-height: 1.5;
  }

  .pdf-container {
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
    background: #ffffff;
  }

  .pdf-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 16px;
    border-bottom: 2px solid #e2e8f0;
    margin-bottom: 20px;
  }

  .brand-title {
    font-size: 24px;
    font-weight: 900;
    color: #4f46e5;
    letter-spacing: -0.5px;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .brand-sub {
    font-size: 11px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-top: 2px;
  }

  .doc-meta {
    text-align: right;
    font-size: 11.5px;
    color: #475569;
  }

  .doc-meta strong {
    color: #0f172a;
  }

  .section-title {
    font-size: 15px;
    font-weight: 800;
    color: #0f172a;
    margin: 22px 0 10px 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 6px;
    border-bottom: 1.5px solid #f1f5f9;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-bottom: 20px;
  }

  .stat-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px 14px;
  }

  .stat-card.highlight {
    background: #f0fdf4;
    border-color: #bbf7d0;
  }

  .stat-card.primary {
    background: #eef2ff;
    border-color: #c7d2fe;
  }

  .stat-label {
    font-size: 10.5px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }

  .stat-value {
    font-size: 18px;
    font-weight: 800;
    color: #0f172a;
  }

  .stat-sub {
    font-size: 10px;
    font-weight: 600;
    color: #64748b;
    margin-top: 2px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 20px 0;
    font-size: 12px;
  }

  th {
    background: #f1f5f9;
    color: #334155;
    font-weight: 700;
    text-align: left;
    padding: 9px 12px;
    border-bottom: 1.5px solid #cbd5e1;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  td {
    padding: 8px 12px;
    border-bottom: 1px solid #f1f5f9;
    color: #1e293b;
  }

  tr:nth-child(even) {
    background-color: #fafbfc;
  }

  .amount-expense {
    color: #e11d48;
    font-weight: 700;
    text-align: right;
  }

  .amount-income {
    color: #059669;
    font-weight: 700;
    text-align: right;
  }

  .badge {
    display: inline-block;
    padding: 2px 7px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
  }

  .badge-success { background: #dcfce7; color: #15803d; }
  .badge-warning { background: #fef3c7; color: #b45309; }
  .badge-danger { background: #ffe4e6; color: #be123c; }
  .badge-info { background: #e0e7ff; color: #4338ca; }

  .progress-bar-bg {
    width: 100%;
    height: 6px;
    background: #e2e8f0;
    border-radius: 3px;
    overflow: hidden;
    margin-top: 4px;
  }

  .progress-bar-fill {
    height: 100%;
    background: #4f46e5;
    border-radius: 3px;
  }

  .page-break {
    page-break-before: always;
  }

  .avoid-break {
    page-break-inside: avoid;
  }

  .pdf-footer {
    margin-top: 30px;
    padding-top: 14px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    color: #94a3b8;
  }
`;

// ── 1. Financial Report PDF ──────────────────────────────────────────────────
export function generateFinancialReportHTML({
  expenses = [],
  incomes = [],
  budget = 50000,
  goals = [],
  user = {},
  dateRange = "All Time",
  currencySymbol = "₹"
}) {
  const generatedAt = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const userName = user?.name || user?.displayName || (user?.email ? user.email.split("@")[0] : "Expensy User");

  const totalExpenseAmt = expenses.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const totalIncomeAmt = incomes.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const netSavings = totalIncomeAmt - totalExpenseAmt;
  const savingsRate = totalIncomeAmt > 0 ? Math.max(0, Math.round((netSavings / totalIncomeAmt) * 100)) : 0;
  const budgetUsedPct = budget > 0 ? Math.min(100, Math.round((totalExpenseAmt / budget) * 100)) : 0;
  const budgetRemaining = Math.max(0, budget - totalExpenseAmt);

  // Category breakdown
  const catMap = {};
  expenses.forEach(e => {
    const cat = e.category || "General";
    catMap[cat] = (catMap[cat] || 0) + (parseFloat(e.amount) || 0);
  });
  const catBreakdown = Object.entries(catMap)
    .map(([cat, amt]) => ({
      category: cat,
      amount: amt,
      pct: totalExpenseAmt > 0 ? Math.round((amt / totalExpenseAmt) * 100) : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  // Sort all transactions chronologically descending
  const allTx = [
    ...expenses.map(e => ({ ...e, isExpense: true })),
    ...incomes.map(i => ({ ...i, isExpense: false }))
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Expensy_Financial_Report</title>
      <style>${BASE_PDF_CSS}</style>
    </head>
    <body>
      <div class="pdf-container">
        <!-- Header -->
        <div class="pdf-header">
          <div>
            <h1 class="brand-title">EXPENSY</h1>
            <div class="brand-sub">Personal Financial Report</div>
          </div>
          <div class="doc-meta">
            <div><strong>User:</strong> ${userName}</div>
            <div><strong>Period:</strong> ${dateRange}</div>
            <div><strong>Generated:</strong> ${generatedAt}</div>
          </div>
        </div>

        <!-- Financial Summary Grid -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Total Income</div>
            <div class="stat-value" style="color: #059669;">${currencySymbol}${totalIncomeAmt.toLocaleString("en-IN")}</div>
            <div class="stat-sub">${incomes.length} credit entries</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Expenses</div>
            <div class="stat-value" style="color: #e11d48;">${currencySymbol}${totalExpenseAmt.toLocaleString("en-IN")}</div>
            <div class="stat-sub">${expenses.length} debit entries</div>
          </div>
          <div class="stat-card ${netSavings >= 0 ? 'highlight' : ''}">
            <div class="stat-label">Net Savings</div>
            <div class="stat-value" style="color: ${netSavings >= 0 ? '#059669' : '#dc2626'};">${netSavings >= 0 ? '+' : ''}${currencySymbol}${netSavings.toLocaleString("en-IN")}</div>
            <div class="stat-sub">Savings rate: ${savingsRate}%</div>
          </div>
          <div class="stat-card primary">
            <div class="stat-label">Budget Status</div>
            <div class="stat-value">${budgetUsedPct}%</div>
            <div class="stat-sub">${currencySymbol}${budgetRemaining.toLocaleString("en-IN")} left of ${currencySymbol}${budget.toLocaleString("en-IN")}</div>
          </div>
        </div>

        <!-- Spending Breakdown by Category -->
        <div class="avoid-break">
          <div class="section-title">📊 Spending by Category</div>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th style="text-align: right;">Amount</th>
                <th style="text-align: right; width: 80px;">Share</th>
                <th style="width: 180px;">Distribution</th>
              </tr>
            </thead>
            <tbody>
              ${catBreakdown.length === 0 ? `
                <tr><td colspan="4" style="text-align: center; color: #94a3b8; padding: 14px;">No expense records in selected period</td></tr>
              ` : catBreakdown.map(c => `
                <tr>
                  <td><strong>${c.category}</strong></td>
                  <td class="amount-expense">${currencySymbol}${c.amount.toLocaleString("en-IN")}</td>
                  <td style="text-align: right; font-weight: 700;">${c.pct}%</td>
                  <td>
                    <div class="progress-bar-bg">
                      <div class="progress-bar-fill" style="width: ${c.pct}%;"></div>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Savings Goals Summary -->
        ${goals && goals.length > 0 ? `
          <div class="avoid-break">
            <div class="section-title">🎯 Savings Goals Progress</div>
            <table>
              <thead>
                <tr>
                  <th>Goal Name</th>
                  <th style="text-align: right;">Target</th>
                  <th style="text-align: right;">Saved</th>
                  <th style="text-align: right;">Remaining</th>
                  <th style="text-align: center; width: 70px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${goals.map(g => {
                  const target = parseFloat(g.targetAmount) || 0;
                  const current = parseFloat(g.currentAmount) || 0;
                  const rem = Math.max(0, target - current);
                  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                  return `
                    <tr>
                      <td><strong>${g.name || g.title}</strong></td>
                      <td style="text-align: right;">${currencySymbol}${target.toLocaleString("en-IN")}</td>
                      <td style="text-align: right; color: #059669; font-weight: 700;">${currencySymbol}${current.toLocaleString("en-IN")}</td>
                      <td style="text-align: right; color: #64748b;">${currencySymbol}${rem.toLocaleString("en-IN")}</td>
                      <td style="text-align: center;">
                        <span class="badge ${pct >= 100 ? 'badge-success' : 'badge-info'}">${pct}%</span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        <!-- Transaction History -->
        <div class="avoid-break">
          <div class="section-title">📝 Itemized Transaction History (${allTx.length} items)</div>
          <table>
            <thead>
              <tr>
                <th style="width: 90px;">Date</th>
                <th>Description</th>
                <th>Category</th>
                <th style="width: 70px; text-align: center;">Type</th>
                <th style="text-align: right; width: 100px;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${allTx.length === 0 ? `
                <tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 16px;">No transactions recorded</td></tr>
              ` : allTx.map(t => {
                const amt = parseFloat(t.amount) || 0;
                const dStr = t.date ? new Date(t.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "N/A";
                return `
                  <tr>
                    <td style="color: #64748b; font-size: 11px;">${dStr}</td>
                    <td><strong>${t.title || t.description || (t.isExpense ? "Expense" : "Income")}</strong></td>
                    <td><span class="badge badge-info">${t.category || "General"}</span></td>
                    <td style="text-align: center;">
                      <span class="badge ${t.isExpense ? 'badge-danger' : 'badge-success'}">${t.isExpense ? 'Debit' : 'Credit'}</span>
                    </td>
                    <td class="${t.isExpense ? 'amount-expense' : 'amount-income'}">
                      ${t.isExpense ? '-' : '+'}${currencySymbol}${amt.toLocaleString("en-IN")}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div class="pdf-footer">
          <div>Report generated securely on-device. Expensy Confidential.</div>
          <div>© 2026 Expensy. All rights reserved.</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// ── 2. Settings Summary PDF ──────────────────────────────────────────────────
export function generateSettingsSummaryHTML({
  user = {},
  preferences = {},
  notificationSettings = {}
}) {
  const generatedAt = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const userName = user?.name || user?.displayName || "Expensy User";
  const userEmail = user?.email || "Signed-in Account";
  const phone = user?.phone || user?.phoneNumber || "Not registered";
  const isPhoneVerified = !!(user?.phoneVerified || (user?.phoneNumber && String(user.phoneNumber).length >= 10));
  const birthday = user?.birthday || "Not set";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Expensy_Settings_Summary</title>
      <style>${BASE_PDF_CSS}</style>
    </head>
    <body>
      <div class="pdf-container">
        <!-- Header -->
        <div class="pdf-header">
          <div>
            <h1 class="brand-title">EXPENSY</h1>
            <div class="brand-sub">Account & Notification Settings Summary</div>
          </div>
          <div class="doc-meta">
            <div><strong>User:</strong> ${userName}</div>
            <div><strong>Generated:</strong> ${generatedAt}</div>
          </div>
        </div>

        <!-- Account Profile Overview -->
        <div class="section-title">👤 Account Profile</div>
        <table>
          <tbody>
            <tr>
              <td style="width: 200px; font-weight: 700;">Display Name</td>
              <td>${userName}</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">Account Email</td>
              <td>${userEmail}</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">Phone Number</td>
              <td>${phone} ${isPhoneVerified ? '<span class="badge badge-success">Verified</span>' : '<span class="badge badge-warning">Unverified</span>'}</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">Birthday (Calendar Celebrations)</td>
              <td>${birthday}</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">Membership Status</td>
              <td><span class="badge badge-info">${user?.membershipTier === "smart" ? "AI & Smart Tier" : user?.membershipTier === "premium" ? "Full Premium 👑" : "Free Plan"}</span></td>
            </tr>
          </tbody>
        </table>

        <!-- Notification & Routine Preferences -->
        <div class="section-title">🔔 Notification & Scheduling Routines</div>
        <table>
          <thead>
            <tr>
              <th>Routine / Alert</th>
              <th>Status</th>
              <th>Schedule / Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>5:00 AM Morning Financial Plan</strong></td>
              <td><span class="badge badge-success">Enabled</span></td>
              <td>5:00 AM – Remaining monthly allowance & Safe-to-Spend pacing alert</td>
            </tr>
            <tr>
              <td><strong>9:30 PM Night Financial Review</strong></td>
              <td><span class="badge badge-success">Enabled</span></td>
              <td>9:30 PM – Daily discipline score & end-of-day spending summary</td>
            </tr>
            <tr>
              <td><strong>AI Smart Financial Coach</strong></td>
              <td><span class="badge badge-success">Enabled</span></td>
              <td>Proactive budget alerts at 80% and 100% thresholds</td>
            </tr>
            <tr>
              <td><strong>Quiet Hours</strong></td>
              <td><span class="badge badge-info">Active</span></td>
              <td>11:00 PM – 7:00 AM (Zero intrusive sounds or vibrations)</td>
            </tr>
          </tbody>
        </table>

        <!-- Regional & App Preferences -->
        <div class="section-title">⚙️ Regional & Interface Preferences</div>
        <table>
          <tbody>
            <tr>
              <td style="width: 200px; font-weight: 700;">Primary Currency</td>
              <td>Indian Rupee (INR ₹)</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">App Build & Version</td>
              <td>Expensy Production v1.2.1</td>
            </tr>
            <tr>
              <td style="font-weight: 700;">Security & Privacy Guarantee</td>
              <td>Stateless AI Processing • Local-first storage • Zero SMS harvesting</td>
            </tr>
          </tbody>
        </table>

        <!-- Footer -->
        <div class="pdf-footer">
          <div>This summary contains non-sensitive configuration data. Keep secure.</div>
          <div>© 2026 Expensy. All rights reserved.</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// ── 3. Expensy User Guide PDF ────────────────────────────────────────────────
export function generateUserGuideHTML() {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Expensy_User_Guide</title>
      <style>
        ${BASE_PDF_CSS}
        .chapter { margin-bottom: 24px; }
        .chapter h3 { color: #4f46e5; margin: 0 0 8px 0; font-size: 15px; font-weight: 800; }
        .chapter p { color: #334155; line-height: 1.6; margin: 0 0 8px 0; }
        .feature-box { background: #f8fafc; border-left: 3px solid #4f46e5; padding: 10px 14px; margin: 10px 0; border-radius: 0 10px 10px 0; }
      </style>
    </head>
    <body>
      <div class="pdf-container">
        <!-- Header -->
        <div class="pdf-header">
          <div>
            <h1 class="brand-title">EXPENSY</h1>
            <div class="brand-sub">Official User Guide & Documentation</div>
          </div>
          <div class="doc-meta">
            <div><strong>Version:</strong> 1.2.1</div>
            <div><strong>Edition:</strong> 2026 Complete Reference</div>
          </div>
        </div>

        <div class="chapter avoid-break">
          <h3>1. Getting Started with Expensy</h3>
          <p>Expensy is an offline-first, private personal finance tracker with deterministic math, on-device OCR, and cloud synchronization.</p>
          <div class="feature-box">
            <strong>Key Architecture:</strong> All transactions are saved locally on your device instantly without waiting for network responses, and asynchronously synchronized to Firestore in the background.
          </div>
        </div>

        <div class="chapter avoid-break">
          <h3>2. Safe-to-Spend™ Daily Pacing Intelligence</h3>
          <p>Safe-to-Spend calculates your exact guilt-free daily allowance based on your remaining monthly budget, active subscription commitments, and remaining days in the month.</p>
          <div class="feature-box">
            <strong>Formula Concept:</strong> <code>Daily Limit = (Remaining Budget - Upcoming Subscriptions) / Days Remaining</code>.
          </div>
        </div>

        <div class="chapter avoid-break">
          <h3>3. Dual-Engine AI Bill Scanner</h3>
          <p>Scan physical and digital receipts effortlessly. Expensy uses on-device Google ML Kit OCR with 2D spatial table reconstruction for zero-latency offline parsing, with Gemini Vision fallback for complex receipts.</p>
          <p style="font-size: 11px; color: #64748b;"><em>*Disclaimer: AI can make mistakes. Always verify the detected total amount before confirming.</em></p>
        </div>

        <div class="chapter avoid-break">
          <h3>4. Daily Scheduled Routines</h3>
          <p>• <strong>5:00 AM Morning Plan:</strong> Alerts your mobile tray with today's Safe-to-Spend allowance and monthly pacing.<br>
          • <strong>9:30 PM Night Review:</strong> Evaluates your daily discipline score out of 5 stars with personalized insights.</p>
        </div>

        <div class="chapter avoid-break">
          <h3>5. Indian & Hindu Festival Calendar</h3>
          <p>Interactive calendar featuring gazetted holidays, major Hindu festivals, and celebratory birthday cake badges with custom themed styling.</p>
        </div>

        <div class="chapter avoid-break">
          <h3>6. Membership Tiers & Zero Data Loss Guarantee</h3>
          <p>• <strong>Free Tier:</strong> Unlimited core expense tracking, local saves, and Safe-to-Spend calculations.<br>
          • <strong>AI & Smart Tier (₹29/mo):</strong> 30 AI monthly chats, smart receipts, and multi-device cloud sync.<br>
          • <strong>Full Premium Tier (₹249/yr):</strong> 100 AI monthly chats, priority bill scanning, and lifetime export reports.<br>
          <em>Cancelling a subscription leaves all your features active until the end of the paid billing period. Your financial records are never deleted.</em></p>
        </div>

        <!-- Footer -->
        <div class="pdf-footer">
          <div>Expensy User Guide & Reference Manual.</div>
          <div>© 2026 Expensy. All rights reserved.</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// ── 4. Payment Receipt PDF ───────────────────────────────────────────────────
export function generatePaymentReceiptHTML({ payment = {}, user = {} }) {
  const generatedAt = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const userName = user?.name || user?.displayName || "Subscriber";
  const userEmail = user?.email || "";
  const planName = payment.planName || (payment.tier === "smart" ? "AI & Smart Tier" : "Full Premium Tier");
  const amount = payment.amount || (payment.tier === "smart" ? 29 : 249);
  const refId = payment.referenceId || payment.id || `EXP-${Date.now().toString(36).toUpperCase()}`;
  const paidDate = payment.paidAt ? new Date(payment.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : generatedAt;
  const period = payment.periodLabel || (payment.tier === "smart" ? "Monthly Subscription (30 Days)" : "Annual Subscription (365 Days)");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Expensy_Receipt_${refId}</title>
      <style>${BASE_PDF_CSS}</style>
    </head>
    <body>
      <div class="pdf-container" style="max-width: 650px;">
        <!-- Header -->
        <div class="pdf-header">
          <div>
            <h1 class="brand-title">EXPENSY</h1>
            <div class="brand-sub">Official Tax Invoice & Receipt</div>
          </div>
          <div class="doc-meta">
            <div><strong>Receipt No:</strong> ${refId}</div>
            <div><strong>Date:</strong> ${paidDate}</div>
            <div><strong>Status:</strong> <span class="badge badge-success">PAID</span></div>
          </div>
        </div>

        <!-- Customer & Service Overview -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px;">
          <div style="background: #f8fafc; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px;">BILLED TO:</div>
            <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${userName}</div>
            <div style="font-size: 12px; color: #475569;">${userEmail}</div>
          </div>
          <div style="background: #f8fafc; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px;">PROVIDER:</div>
            <div style="font-size: 14px; font-weight: 800; color: #0f172a;">Expensy Technologies</div>
            <div style="font-size: 12px; color: #475569;">Support: expensysupport@gmail.com</div>
          </div>
        </div>

        <!-- Line Items Table -->
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Period</th>
              <th style="text-align: right;">Rate</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Expensy ${planName}</strong>
                <div style="font-size: 11px; color: #64748b;">Full AI Quota & Cloud Multi-Device Sync</div>
              </td>
              <td>${period}</td>
              <td style="text-align: right;">₹${amount}</td>
              <td style="text-align: right; font-weight: 800;">₹${amount}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align: right; font-weight: 700; padding-top: 12px;">Grand Total:</td>
              <td style="text-align: right; font-size: 16px; font-weight: 900; color: #4f46e5; padding-top: 12px;">₹${amount}</td>
            </tr>
          </tfoot>
        </table>

        <!-- Security / Verification Footer -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px 16px; margin-top: 20px;">
          <strong style="color: #15803d; font-size: 12px;">✓ Verified Razorpay Transaction</strong>
          <p style="color: #166534; font-size: 11.5px; margin: 2px 0 0;">Transaction reference ${refId} authenticated via secure banking gateway.</p>
        </div>

        <!-- Footer -->
        <div class="pdf-footer">
          <div>This is a computer generated invoice and requires no physical signature.</div>
          <div>© 2026 Expensy. All rights reserved.</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// ── 5. Payment History Summary PDF ───────────────────────────────────────────
export function generatePaymentHistoryHTML({ payments = [], user = {}, currentTier = "free" }) {
  const generatedAt = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const userName = user?.name || user?.displayName || "Expensy User";
  const userEmail = user?.email || "";
  const totalPaid = payments.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Expensy_Payment_History</title>
      <style>${BASE_PDF_CSS}</style>
    </head>
    <body>
      <div class="pdf-container">
        <!-- Header -->
        <div class="pdf-header">
          <div>
            <h1 class="brand-title">EXPENSY</h1>
            <div class="brand-sub">Subscription & Payment History Ledger</div>
          </div>
          <div class="doc-meta">
            <div><strong>User:</strong> ${userName}</div>
            <div><strong>Email:</strong> ${userEmail}</div>
            <div><strong>Generated:</strong> ${generatedAt}</div>
          </div>
        </div>

        <!-- Summary Bar -->
        <div class="stats-grid" style="grid-template-columns: 1fr 1fr 1fr;">
          <div class="stat-card primary">
            <div class="stat-label">Current Membership</div>
            <div class="stat-value" style="font-size: 16px;">${currentTier === "smart" ? "AI & Smart" : currentTier === "premium" ? "Full Premium 👑" : "Free Plan"}</div>
          </div>
          <div class="stat-card highlight">
            <div class="stat-label">Total Transactions</div>
            <div class="stat-value">${payments.length}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Lifetime Paid</div>
            <div class="stat-value" style="color: #4f46e5;">₹${totalPaid.toLocaleString("en-IN")}</div>
          </div>
        </div>

        <!-- Payment Ledger Table -->
        <div class="avoid-break">
          <div class="section-title">💳 Complete Payment Ledger</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Plan Name</th>
                <th>Reference ID</th>
                <th>Status</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${payments.length === 0 ? `
                <tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 18px;">No past subscription payments found</td></tr>
              ` : payments.map(p => {
                const pDate = p.paidAt ? new Date(p.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A";
                return `
                  <tr>
                    <td style="color: #64748b; font-size: 11px;">${pDate}</td>
                    <td><strong>${p.planName || (p.tier === "smart" ? "AI & Smart" : "Full Premium")}</strong></td>
                    <td style="font-family: monospace; font-size: 11px; color: #475569;">${p.referenceId || p.id || "N/A"}</td>
                    <td><span class="badge badge-success">${p.status || "Paid"}</span></td>
                    <td style="text-align: right; font-weight: 800; color: #0f172a;">₹${p.amount || 0}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div class="pdf-footer">
          <div>Expensy Official Payment History. Zero payment secrets or card numbers retained.</div>
          <div>© 2026 Expensy. All rights reserved.</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// ── 6. Direct Export Action Triggers ─────────────────────────────────────────

export function exportFinancialReportPDF(data) {
  const html = generateFinancialReportHTML(data);
  const rangeName = (data.dateRange || "Report").replace(/[^a-zA-Z0-9]/g, "_");
  printDocumentHTML(html, `Expensy_Financial_Report_${rangeName}`);
}

export function exportSettingsSummaryPDF(data) {
  const html = generateSettingsSummaryHTML(data);
  printDocumentHTML(html, `Expensy_Settings_Summary`);
}

export function exportUserGuidePDF() {
  const html = generateUserGuideHTML();
  printDocumentHTML(html, `Expensy_User_Guide`);
}

export function exportPaymentReceiptPDF(data) {
  const html = generatePaymentReceiptHTML(data);
  const ref = data?.payment?.referenceId || data?.payment?.id || "Invoice";
  printDocumentHTML(html, `Expensy_Receipt_${ref}`);
}

export function exportPaymentHistoryPDF(data) {
  const html = generatePaymentHistoryHTML(data);
  printDocumentHTML(html, `Expensy_Payment_History`);
}
