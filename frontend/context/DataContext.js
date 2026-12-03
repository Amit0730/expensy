"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { StorageService, getCanonicalUID, setCurrentUID } from "../utils/storage";
import { useAuth } from "./AuthContext";
import { db, auth } from "../utils/firebase";
import { collection, doc, onSnapshot, query, orderBy } from "firebase/firestore";
import { subscribeToAiUsage } from "../utils/aiQuotaEngine";

const DataContext = createContext({
  expenses: [],
  loans: [],
  budget: 0,
  investments: [],
  income: [],
  subscriptions: [],
  loading: false,
  isOffline: false,
  syncStatus: "synced", // "synced" | "syncing" | "offline"
  showToast: () => {},
  addExpense: async () => {},
  deleteExpense: async () => {},
  forceCloudSync: async () => {},
  calculateStats: () => ({ totalSpent: 0, totalIncome: 0, totalLoans: 0 })
});

function reconcileCloudSnapshot(snapshot, storageKey, setter, sortFn) {
  const cloudList = [];
  snapshot.forEach((docSnap) => {
    cloudList.push({ id: docSnap.id, ...docSnap.data() });
  });
  if (typeof sortFn === "function") {
    cloudList.sort(sortFn);
  }

  const hasVerifiedAuthSession = Boolean(auth?.currentUser);
  const isEmptyFromCacheOrOffline =
    cloudList.length === 0 &&
    (!hasVerifiedAuthSession || snapshot.metadata?.fromCache || (typeof navigator !== "undefined" && !navigator.onLine));

  if (isEmptyFromCacheOrOffline && typeof window !== "undefined") {
    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existingParsed = existingRaw ? JSON.parse(existingRaw) : null;
      if (Array.isArray(existingParsed) && existingParsed.length > 0) {
        setter(existingParsed);
        return existingParsed;
      }
    } catch (_) {}
  }

  setter(cloudList);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cloudList));
    } catch (_) {}
  }
  return cloudList;
}

export function DataProvider({ children }) {
  const { user } = useAuth();

  const [expenses, setExpenses] = useState([]);
  const [loans, setLoans] = useState([]);
  const [budget, setBudget] = useState(0);
  const [investments, setInvestments] = useState([]);
  const [income, setIncome] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState("synced");
  const [toast, setToast] = useState(null);

  const [isOffline, setIsOffline] = useState(false);

  const isLocalUpdateRef = useRef(false);

  // ── Online / Offline Detection ───────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!navigator.onLine);
    const handleOnline = () => {
      setIsOffline(false);
      setSyncStatus("synced");
    };
    const handleOffline = () => {
      setIsOffline(true);
      setSyncStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ── Load Local Data Immediately (Zero Latency) ──────────────────────────────
  const loadLocalData = useCallback(async () => {
    try {
      const [exps, lns, bgt, invs, subs, incs] = await Promise.all([
        StorageService.getExpenses(),
        StorageService.getLoans(),
        StorageService.getBudget(),
        StorageService.getInvestments(),
        StorageService.getSubscriptions(),
        StorageService.getIncomes(),
      ]);
      setExpenses(exps || []);
      setLoans(lns || []);
      setBudget(bgt || 0);
      setInvestments(invs || []);
      setSubscriptions(subs || []);
      setIncome(incs || []);
    } catch (e) {
      console.error("DataContext load error:", e);
    }
  }, []);

  const activeUid = user?.canonicalId || user?.rawUid || user?.uid || null;
  const activeEmail = user?.email || "";
  const isGuest = Boolean(user?.isGuest);

  useEffect(() => {
    if (activeUid) {
      setCurrentUID(activeUid, activeEmail);
    }
    if (!activeUid) {
      setExpenses([]);
      setLoans([]);
      setBudget(0);
      setInvestments([]);
      setIncome([]);
      setSubscriptions([]);
      return;
    }
    loadLocalData();
  }, [activeUid, activeEmail, loadLocalData]);

  // ── Listen for Domain-Scoped Financial Events ─────────────────────────────
  useEffect(() => {
    const handleUpdate = () => {
      loadLocalData();
    };
    window.addEventListener("financial-data-updated", handleUpdate);
    window.addEventListener("data-updated", handleUpdate);
    window.addEventListener("storage-updated", handleUpdate);
    window.addEventListener("expenses-updated", handleUpdate);
    window.addEventListener("user-switched", handleUpdate);
    return () => {
      window.removeEventListener("financial-data-updated", handleUpdate);
      window.removeEventListener("data-updated", handleUpdate);
      window.removeEventListener("storage-updated", handleUpdate);
      window.removeEventListener("expenses-updated", handleUpdate);
      window.removeEventListener("user-switched", handleUpdate);
    };
  }, [loadLocalData]);

  // ── Real-Time Multi-Device Firebase Firestore Synchronization ──────────────
  useEffect(() => {
    if (!db || !activeUid || isGuest) return;

    if (activeUid === "anon" || activeUid.startsWith("guest_")) {
      return;
    }

    const unsubscribers = [];
    const activeListenerUid = activeUid;

    try {
      setSyncStatus("syncing");

      // 1. Real-Time Expenses Listener across all devices
      const expensesRef = collection(db, "users", activeUid, "expenses");
      const unsubExpenses = onSnapshot(
        expensesRef,
        (snapshot) => {
          reconcileCloudSnapshot(
            snapshot,
            `expensy_expenses_${activeUid}`,
            setExpenses,
            (a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0)
          );
          setSyncStatus("synced");
        },
        (err) => {
          console.warn("Real-time expenses sync notice:", err);
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            setSyncStatus("offline");
          }
        }
      );
      unsubscribers.push(unsubExpenses);

      // 2. Real-Time Loans Listener
      const loansRef = collection(db, "users", activeUid, "loans");
      const unsubLoans = onSnapshot(
        loansRef,
        (snapshot) => {
          reconcileCloudSnapshot(
            snapshot,
            `expensy_loans_${activeUid}`,
            setLoans,
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
          );
        },
        (err) => console.warn("Real-time loans sync notice:", err)
      );
      unsubscribers.push(unsubLoans);

      // 3. Real-Time Investments Listener
      const invRef = collection(db, "users", activeUid, "investments");
      const unsubInvestments = onSnapshot(
        invRef,
        (snapshot) => {
          reconcileCloudSnapshot(snapshot, `expensy_investments_${activeUid}`, setInvestments);
        },
        (err) => console.warn("Real-time investments sync notice:", err)
      );
      unsubscribers.push(unsubInvestments);

      // 4. Real-Time Subscriptions Listener
      const subsRef = collection(db, "users", activeUid, "subscriptions");
      const unsubSubs = onSnapshot(
        subsRef,
        (snapshot) => {
          reconcileCloudSnapshot(snapshot, `expensy_subscriptions_${activeUid}`, setSubscriptions);
        },
        (err) => console.warn("Real-time subscriptions sync notice:", err)
      );
      unsubscribers.push(unsubSubs);

      // 5. Real-Time Incomes Listener
      const incomesRef = collection(db, "users", activeUid, "incomes");
      const unsubIncomes = onSnapshot(
        incomesRef,
        (snapshot) => {
          reconcileCloudSnapshot(
            snapshot,
            `expensy_incomes_${activeUid}`,
            setIncome,
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
          );
        },
        (err) => console.warn("Real-time incomes sync notice:", err)
      );
      unsubscribers.push(unsubIncomes);

      // 6. Real-Time User Settings & Budget Listener
      const userDocRef = doc(db, "users", activeUid);
      const unsubUser = onSnapshot(
        userDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() || {};
            if (data.budget !== undefined && data.budget !== null) {
              const numBudget = Number(data.budget);
              if (!isNaN(numBudget) && numBudget > 0) {
                setBudget(numBudget);
                if (typeof window !== "undefined") {
                  localStorage.setItem(`expensy_budget_${activeUid}`, String(numBudget));
                  localStorage.setItem("expensy_budget", String(numBudget));
                }
              }
            }
            if (data.membershipTier || data.isPaidPremium !== undefined || data.premiumExpiresAt) {
              if (typeof window !== "undefined") {
                if (data.membershipTier) localStorage.setItem(`expensy_user_tier_${activeUid}`, data.membershipTier);
                if (data.premiumExpiresAt) localStorage.setItem(`expensy_tier_expires_at_${activeUid}`, data.premiumExpiresAt);
              }
            }
          }
        },
        (err) => console.warn("Real-time user doc sync notice:", err)
      );
      unsubscribers.push(unsubUser);

      // 7. Real-Time Multi-Device AI Quota & Usage Listener
      try {
        const unsubAiUsage = subscribeToAiUsage({ uid: activeUid, rawUid: activeUid, email: activeEmail }, () => {});
        if (unsubAiUsage) unsubscribers.push(unsubAiUsage);
      } catch (_) {}

    } catch (err) {
      console.warn("Failed to attach real-time multi-device listeners:", err);
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
      }
    }

    return () => {
      unsubscribers.forEach((unsub) => {
        try {
          unsub();
        } catch (_) {}
      });
    };
  }, [activeUid, isGuest, activeEmail]);

  const showToast = useCallback((title, message) => {
    setToast({ title, message });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ── CRUD Operations with Instant Optimistic UI + Multi-Device Cloud Sync ──
  const addExpense = useCallback(async (exp) => {
    setExpenses((prev) => [exp, ...prev.filter((e) => String(e.id) !== String(exp.id))]);
    await StorageService.saveExpense(exp);
  }, []);

  const deleteExpense = useCallback(async (id) => {
    setExpenses((prev) => prev.filter((e) => String(e.id) !== String(id)));
    await StorageService.deleteExpense(id);
  }, []);

  const addIncome = useCallback(async (inc) => {
    setIncome((prev) => [inc, ...prev.filter((i) => String(i.id) !== String(inc.id))]);
    await StorageService.saveIncome(inc);
  }, []);

  const deleteIncome = useCallback(async (id) => {
    setIncome((prev) => prev.filter((i) => String(i.id) !== String(id)));
    await StorageService.deleteIncome(id);
  }, []);

  const forceCloudSync = useCallback(async () => {
    if (!activeUid || isGuest) return;
    setSyncStatus("syncing");
    try {
      await StorageService.syncFromFirebase(activeUid, activeEmail);
      await loadLocalData();
      setSyncStatus("synced");
      showToast("Cloud Sync", "All devices synchronized with Firebase!");
    } catch (e) {
      console.warn("Force cloud sync notice:", e);
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        showToast("Offline", "No internet connection. Saved locally.");
      } else {
        setSyncStatus("synced");
        showToast("Sync Notice", "Cloud server temporarily busy. Saved locally.");
      }
    }
  }, [activeUid, isGuest, activeEmail, loadLocalData, showToast]);

  const calculateStats = useCallback(() => {
    const totalSpent = (expenses || []).reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const totalIncome = (income || []).reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const totalLoans = (loans || []).reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    return { totalSpent, totalIncome, totalLoans };
  }, [expenses, income, loans]);

  const contextValue = useMemo(() => ({
    expenses,
    loans,
    budget,
    investments,
    income,
    subscriptions,
    loading,
    isOffline,
    syncStatus,
    showToast,
    addExpense,
    deleteExpense,
    addIncome,
    deleteIncome,
    forceCloudSync,
    calculateStats
  }), [
    expenses,
    loans,
    budget,
    investments,
    income,
    subscriptions,
    loading,
    isOffline,
    syncStatus,
    showToast,
    addExpense,
    deleteExpense,
    addIncome,
    deleteIncome,
    forceCloudSync,
    calculateStats
  ]);

  return (
    <DataContext.Provider value={contextValue}>
      {children}
      {toast && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--card-bg-solid, #1e293b)",
            border: "1px solid var(--primary-blue, #6366f1)",
            color: "var(--text-main, #ffffff)",
            padding: "12px 20px",
            borderRadius: "14px",
            zIndex: 3000,
            boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
            fontSize: "13px",
            fontWeight: "600",
            backdropFilter: "blur(8px)"
          }}
        >
          <strong>{toast.title}:</strong> {toast.message}
        </div>
      )}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}
