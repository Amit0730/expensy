"use client";

const STUDENT_CATEGORIES = [
  "Hostel / Rent",
  "Mess / Food",
  "College / Fees",
  "Books & Stationery",
  "Transport",
  "Subscriptions",
  "Entertainment",
  "Shopping",
  "General"
];

export const StudentModeService = {
  getCategories() {
    return STUDENT_CATEGORIES;
  },

  getSettings(user) {
    if (!user || user.isGuest) return { enabled: false, monthlyAllowance: 8000 };
    const uid = user.rawUid || user.canonicalId || user.uid;
    if (typeof window === "undefined" || !uid) return { enabled: false, monthlyAllowance: 8000 };

    try {
      const raw = localStorage.getItem(`expensy_student_mode_${uid}`);
      if (raw) return JSON.parse(raw);
    } catch (_) {}

    return { enabled: false, monthlyAllowance: 8000 };
  },

  async updateSettings(user, updates = {}) {
    if (!user || user.isGuest) return;
    const uid = user.rawUid || user.canonicalId || user.uid;
    if (!uid) return;

    const current = this.getSettings(user);
    const updated = { ...current, ...updates };

    if (typeof window !== "undefined") {
      localStorage.setItem(`expensy_student_mode_${uid}`, JSON.stringify(updated));
    }

    try {
      const { db } = await import("./firebase");
      const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
      if (db && !uid.startsWith("guest_")) {
        const docRef = doc(db, "users", uid, "settings", "studentMode");
        await setDoc(docRef, { ...updated, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
      }
    } catch (_) {}

    return updated;
  },

  calculateStudentBudgetMetrics(user, expenses = []) {
    const settings = this.getSettings(user);
    const allowance = parseFloat(settings.monthlyAllowance) || 8000;

    const now = new Date();
    const currentMonthStr = now.toISOString().slice(0, 7);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const currentDay = Math.max(1, now.getDate());
    const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);

    const monthExpenses = (expenses || []).filter(e => e && e.date && String(e.date).startsWith(currentMonthStr));
    const totalSpent = monthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    const remainingAllowance = Math.max(0, allowance - totalSpent);
    const safeDailySpend = Math.round(remainingAllowance / daysRemaining);

    const categoryMap = {};
    STUDENT_CATEGORIES.forEach(c => categoryMap[c] = 0);
    monthExpenses.forEach(e => {
      const cat = e.category || "General";
      categoryMap[cat] = (categoryMap[cat] || 0) + (parseFloat(e.amount) || 0);
    });

    return {
      enabled: settings.enabled,
      allowance,
      totalSpent: Math.round(totalSpent),
      remainingAllowance: Math.round(remainingAllowance),
      safeDailySpend,
      daysRemaining,
      pctUsed: Math.round((totalSpent / (allowance || 1)) * 100),
      categoryBreakdown: categoryMap
    };
  }
};
