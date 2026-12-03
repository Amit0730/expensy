"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { StorageService } from "../../utils/storage";
import { ArrowLeft, Plus, Target, Trash2, Edit2, CheckCircle2, Sparkles, Wand2, Brain, Loader2, X } from "lucide-react";
import { safeBack } from "../../utils/navigation";
import BottomNavigation from "../../components/BottomNavigation";
import Button from "../../components/Button";
import Skeleton from "../../components/Skeleton";
import AppHeader from "../../components/AppHeader";
import styles from "./page.module.css";
import AddSavingsGoalModal from "../../components/AddSavingsGoalModal";
import { useData } from "../../context/DataContext";
import { getSavingsOptimizationPlan } from "../../utils/ai";
import { hapticLight, hapticMedium, hapticHeavy } from "../../utils/haptics";

export default function SavingsPage() {
  const router = useRouter();
  const { t } = useTranslation();

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const { expenses, budget, showConfirm, showToast } = useData();

  // AI Plan Modal state
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [currentPlan, setCurrentPlan] = useState("");
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planGoalName, setPlanGoalName] = useState("");

  const fetchGoals = useCallback(async () => {
    try {
      const g = await StorageService.getSavingsGoals();
      setGoals(g || []);
    } catch (error) {
      console.error("Failed to fetch goals:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
    window.addEventListener("data-updated", fetchGoals);
    return () => window.removeEventListener("data-updated", fetchGoals);
  }, [fetchGoals]);

  const handleSaveGoal = async (goalData) => {
    try {
      if (goalData.id) {
        await StorageService.updateSavingsGoal(goalData.id, goalData);
      } else {
        await StorageService.saveSavingsGoal(goalData);
      }
      setIsModalOpen(false);
      setEditingGoal(null);
      fetchGoals();
    } catch (err) {
      showToast("Error Saving", err.message, "error");
    }
  };

  const handleDeleteGoal = async (e, id) => {
    e.stopPropagation();
    showConfirm("Delete Savings Goal", "Are you sure you want to delete this savings goal?", async () => {
      try {
        await StorageService.deleteSavingsGoal(id);
        showToast("Deleted", "Savings goal removed", "success");
        fetchGoals();
      } catch (err) {
        showToast("Delete Failed", err.message, "error");
      }
    });
  };

  const handleAddFunds = async (e, goal) => {
    e.stopPropagation();
    const amount = prompt(`How much would you like to add to ${goal.name}?`);
    if (amount && !isNaN(Number(amount))) {
      try {
        const newTotal = (goal.currentAmount || 0) + Number(amount);
        await StorageService.updateSavingsGoal(goal.id, { currentAmount: newTotal });
        fetchGoals();
        
        // Add an expense record for this saving contribution
        await StorageService.saveExpense({
          amount: Number(amount),
          category: "Savings",
          productName: `Transfer to ${goal.name}`,
          date: new Date().toISOString().split("T")[0],
          time: new Date().toTimeString().substring(0, 5)
        });
      } catch (err) {
        showToast("Error Adding Funds", err.message, "error");
      }
    }
  };

  const handleGeneratePlan = async (e, goal) => {
    e.stopPropagation();
    setIsGeneratingPlan(true);
    setPlanGoalName(goal.name);
    setIsPlanModalOpen(true);
    try {
      const plan = await getSavingsOptimizationPlan(expenses, goal, budget);
      setCurrentPlan(plan);
    } catch (err) {
      setCurrentPlan("Failed to generate plan. Please try again later.");
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const getProjectedDate = (goal) => {
    const remaining = goal.targetAmount - (goal.currentAmount || 0);
    if (remaining <= 0) return "Achieved! 🎉";

    const dailySpend = expenses && expenses.length > 0
      ? (() => {
          const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
          const dates = expenses.map(e => e.date);
          const uniqueDates = [...new Set(dates)];
          const days = Math.max(1, uniqueDates.length);
          return total / days;
        })()
      : 0;

    const monthlyBudget = Number(budget) || 10000;
    const monthlySpend = dailySpend * 30;
    const monthlySavings = Math.max(monthlyBudget * 0.1, monthlyBudget - monthlySpend);
    const dailySavings = monthlySavings / 30;

    const daysNeeded = Math.ceil(remaining / dailySavings);
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysNeeded);

    const formattedDate = targetDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    return `Est. completion: ${formattedDate} (${daysNeeded} days remaining)`;
  };

  return (
    <div className={styles.container}>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spinWave {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes spinWaveReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
      `}} />
      {/* Global Rounded Top Header */}
      <AppHeader
        title={t("savings_goals", "Savings Goals")}
        backHref="/dashboard"
        maxWidth="640px"
        rightAction={
          <button
            type="button"
            onClick={() => { hapticMedium(); setEditingGoal(null); setIsModalOpen(true); }}
            style={{
              background: "var(--primary-blue)",
              border: "none",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "white",
              boxShadow: "var(--shadow-sm)"
            }}
            title="Add Goal"
          >
            <Plus size={18} />
          </button>
        }
      />

      <main className={styles.main}>
        {/* Gamified Savings Challenges Section */}
        <div style={{
          background: "linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(168,85,247,0.12) 100%)",
          borderRadius: "20px",
          padding: "16px",
          marginBottom: "20px",
          border: "1px solid rgba(99,102,241,0.25)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "20px" }}>🏆</span>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                  Savings Challenges
                </h3>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
                  Gamified habits to level up your wealth
                </p>
              </div>
            </div>
            <span style={{ fontSize: "11px", fontWeight: "700", background: "var(--primary-blue)", color: "#fff", padding: "2px 8px", borderRadius: "10px" }}>
              Active
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {/* 52 Week Challenge */}
            <div style={{
              background: "var(--card-bg)",
              borderRadius: "14px",
              padding: "12px",
              border: "1px solid var(--border-color)"
            }}>
              <p style={{ fontSize: "12px", fontWeight: "700", margin: "0 0 4px", color: "var(--text-main)" }}>
                📈 52-Week Challenge
              </p>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "0 0 8px" }}>
                Deposit +₹10 each week. Target: ₹13,780
              </p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "11px", fontWeight: "800", color: "#10b981" }}>Week 12/52</span>
                <button
                  onClick={() => {
                    hapticSuccess();
                    showToast("Progress Saved!", "Deposited Week 12 target to savings reserve.", "success");
                  }}
                  style={{
                    background: "var(--primary-blue)",
                    color: "#fff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "4px 8px",
                    fontSize: "10.5px",
                    fontWeight: "700",
                    cursor: "pointer"
                  }}
                >
                  Deposit
                </button>
              </div>
            </div>

            {/* 30-Day Zero Spend */}
            <div style={{
              background: "var(--card-bg)",
              borderRadius: "14px",
              padding: "12px",
              border: "1px solid var(--border-color)"
            }}>
              <p style={{ fontSize: "12px", fontWeight: "700", margin: "0 0 4px", color: "var(--text-main)" }}>
                🔥 30-Day Zero Spend
              </p>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "0 0 8px" }}>
                Current Streak: 4 Days
              </p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "11px", fontWeight: "800", color: "#f59e0b" }}>⚡ Streak Active</span>
                <span style={{ fontSize: "12px" }}>🏆 Badge #2</span>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <Skeleton height="120px" borderRadius="16px" />
            <Skeleton height="120px" borderRadius="16px" />
            <Skeleton height="120px" borderRadius="16px" />
          </div>
        ) : goals.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIconWrapper}>
              <Target size={40} className={styles.emptyIcon} />
            </div>
            <h3>No Goals Yet</h3>
            <p>Start saving for your dream vacation, new laptop, or an emergency fund.</p>
            <Button onClick={() => { hapticMedium(); setIsModalOpen(true); }} style={{ marginTop: "16px" }}>
              <Plus size={18} style={{ marginRight: "6px" }} /> Create First Goal
            </Button>
          </div>
        ) : (
          <motion.div className={styles.goalList} layout>
            <AnimatePresence>
              {goals.map((goal) => {
                const progress = Math.min((goal.currentAmount || 0) / goal.targetAmount, 1);
                const isComplete = progress >= 1;

                return (
                  <motion.div
                    key={goal.id}
                    className={styles.goalCard}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    layout
                    onClick={() => {
                        hapticLight();
                        setEditingGoal(goal);
                        setIsModalOpen(true);
                    }}
                  >
                    <div className={styles.goalHeader} style={{ flexWrap: "wrap", gap: "12px 6px" }}>
                      <div className={styles.goalIcon} style={{ background: `${goal.color}20`, color: goal.color }}>
                        {goal.icon || "🎯"}
                      </div>
                      <div className={styles.goalInfo} style={{ flex: 1, minWidth: "120px" }}>
                        <h4 className={styles.goalName}>{goal.name}</h4>
                        <div className={styles.goalAmounts}>
                          <span className={styles.currentAmt} style={{ color: "var(--user-data-color, var(--text-main))" }}>₹{(goal.currentAmount || 0).toLocaleString()}</span>
                          <span className={styles.targetAmt} style={{ color: "var(--user-data-color, var(--text-muted))" }}> / ₹{goal.targetAmount.toLocaleString()}</span>
                        </div>
                      </div>
                      
                      {/* Premium Liquid Wave Progress Container */}
                      <div style={{
                        position: "relative",
                        width: "64px",
                        height: "64px",
                        borderRadius: "50%",
                        border: `2px solid ${isComplete ? "#10b981" : "var(--border-color)"}`,
                        overflow: "hidden",
                        background: "var(--bg-secondary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "inset 0 2px 4px rgba(0,0,0,0.1)",
                        flexShrink: 0,
                        marginLeft: "auto"
                      }}>
                        {/* Wave Layer 1 */}
                        <motion.div
                          initial={{ top: "100%" }}
                          animate={{ top: `${100 - progress * 100}%` }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          style={{
                            position: "absolute",
                            left: "-50%",
                            width: "200%",
                            height: "200%",
                            background: isComplete ? "rgba(16, 185, 129, 0.25)" : `hsla(220, 80%, 60%, 0.25)`,
                            borderRadius: "38%",
                            animation: "spinWave 5s linear infinite",
                          }}
                        />
                        {/* Wave Layer 2 */}
                        <motion.div
                          initial={{ top: "100%" }}
                          animate={{ top: `${100 - progress * 100}%` }}
                          transition={{ duration: 1.2, ease: "easeOut", delay: 0.1 }}
                          style={{
                            position: "absolute",
                            left: "-40%",
                            width: "180%",
                            height: "180%",
                            background: isComplete ? "rgba(16, 185, 129, 0.55)" : `linear-gradient(180deg, ${goal.color || "var(--primary-blue)"} 0%, ${goal.color || "var(--primary-purple)"} 100%)`,
                            borderRadius: "40%",
                            animation: "spinWaveReverse 7s linear infinite",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
                          }}
                        />
                        {/* Text Overlay */}
                        <div style={{
                          zIndex: 10,
                          fontWeight: "800",
                          fontSize: "11px",
                          color: progress > 0.45 ? "white" : "var(--text-main)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          textShadow: progress > 0.45 ? "0 1px 2px rgba(0,0,0,0.4)" : "none",
                          transition: "color 0.2s"
                        }}>
                          {isComplete ? <CheckCircle2 size={14} color="white" /> : `${Math.round(progress * 100)}%`}
                        </div>
                      </div>

                      {/* AI Projected Date Pill */}
                      <div style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        background: "var(--bg-secondary)",
                        borderRadius: "10px",
                        padding: "6px 10px",
                        fontSize: "11px",
                        color: "var(--text-muted)",
                        border: "1px solid var(--border-color)"
                      }}>
                        <Sparkles size={11} color="var(--primary-blue)" />
                        <span>{getProjectedDate(goal)}</span>
                      </div>
                    </div>

                    <div className={styles.goalActions}>
                      {!isComplete && (
                        <button className={styles.aiPlanBtn} onClick={(e) => { hapticMedium(); handleGeneratePlan(e, goal); }}>
                          <Sparkles size={14} /> AI Plan
                        </button>
                      )}
                      <div style={{ flex: 1 }} />
                      <button className={styles.iconBtn} onClick={(e) => {
                          e.stopPropagation();
                          hapticLight();
                          setEditingGoal(goal);
                          setIsModalOpen(true);
                      }}>
                        <Edit2 size={16} />
                      </button>
                      <button className={styles.iconBtn} onClick={(e) => { hapticHeavy(); handleDeleteGoal(e, goal.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
        
        {goals.length > 0 && (
            <motion.button
              className={styles.fab}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                hapticMedium();
                setEditingGoal(null);
                setIsModalOpen(true);
              }}
            >
              <Plus size={24} color="white" />
            </motion.button>
        )}
      </main>

      <BottomNavigation />

      <AnimatePresence>
        {isModalOpen && (
          <AddSavingsGoalModal
            initialData={editingGoal}
            onClose={() => {
              setIsModalOpen(false);
              setEditingGoal(null);
            }}
            onSave={handleSaveGoal}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isPlanModalOpen && (
          <div className={styles.modalOverlay} onClick={() => setIsPlanModalOpen(false)}>
            <motion.div 
              className={styles.planModal} 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Brain size={20} color="var(--primary-blue)" />
                  <h3 style={{ margin: 0 }}>AI Savings Strategy</h3>
                </div>
                <button className={styles.closeBtn} onClick={() => setIsPlanModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className={styles.modalBody}>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "16px" }}>
                  Personalized plan for <strong>{planGoalName}</strong> based on your current spending.
                </p>

                {isGeneratingPlan ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 0", gap: "12px" }}>
                    <Loader2 size={32} className="spin" color="var(--primary-blue)" />
                    <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Analyzing your habits...</p>
                  </div>
                ) : (
                  <div className={styles.planContent}>
                    {currentPlan.split("\n").map((line, i) => {
                       const isBold = line.startsWith("**");
                       const cleanLine = line.replace(/^\*\*|\*\*$/g, "");
                       return (
                         <p key={i} style={{ 
                           fontSize: "14px", 
                           color: isBold ? "var(--text-main)" : "var(--text-muted)", 
                           fontWeight: isBold ? "700" : "400",
                           marginBottom: "8px",
                           lineHeight: "1.5"
                         }}>
                           {cleanLine}
                         </p>
                       );
                    })}
                  </div>
                )}

                <Button onClick={() => setIsPlanModalOpen(false)} style={{ width: "100%", marginTop: "20px" }}>
                  Got it!
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
