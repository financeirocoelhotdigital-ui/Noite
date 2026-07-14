import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { LifePlan, LifePlanScenario, LifePlanProjectionPoint, LifePlanSimulation, LifePlanProfile, Goal, Account, Transaction, Debt, Receivable } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useContas } from "./ContasContext";
import { useTransacoes } from "./TransacoesContext";
import { useMetas } from "./MetasContext";
import { useDebts } from "./DebtsContext";
import { useReceivables } from "./ReceivablesContext";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

interface LifePlanContextType {
  lifePlan: LifePlan | null;
  projections: Record<LifePlanScenario, LifePlanProjectionPoint[]>;
  simulations: LifePlanSimulation[];
  loading: boolean;
  healthScore: number;
  healthStatus: "green" | "yellow" | "red";
  createLifePlan: (data: Omit<LifePlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<string | null>;
  updateLifePlan: (data: Partial<LifePlan>) => Promise<boolean>;
  addSimulation: (sim: Omit<LifePlanSimulation, 'id'>) => Promise<boolean>;
  removeSimulation: (id: string) => Promise<boolean>;
}

const LifePlanContext = createContext<LifePlanContextType | undefined>(undefined);

export function LifePlanProvider({ children }: { children: ReactNode }) {
  const [lifePlan, setLifePlan] = useState<LifePlan | null>(null);
  const [simulations, setSimulations] = useState<LifePlanSimulation[]>([]);
  const [loading, setLoading] = useState(true);

  const { accounts } = useContas();
  const { transactions } = useTransacoes();
  const { goals } = useMetas();
  const { debts } = useDebts();
  const { receivables } = useReceivables();

  useEffect(() => {
    let unsubPlan: (() => void) | null = null;
    let unsubSims: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubPlan) unsubPlan();
      if (unsubSims) unsubSims();

      if (user) {
        // Life Plan
        const qPlan = query(collection(db, "lifePlans"), where("userId", "==", user.uid));
        unsubPlan = onSnapshot(qPlan, (snap) => {
          if (!snap.empty) {
            setLifePlan({ id: snap.docs[0].id, ...snap.docs[0].data() } as LifePlan);
          } else {
            setLifePlan(null);
          }
          setLoading(false);
        }, (err) => {
          if (auth.currentUser) {
            handleFirestoreError(err, OperationType.GET, "lifePlans");
          }
        });

        // Simulations
        const qSims = query(collection(db, "lifePlanSimulations"), where("userId", "==", user.uid));
        unsubSims = onSnapshot(qSims, (snap) => {
          setSimulations(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as LifePlanSimulation)));
        }, (err) => {
          if (auth.currentUser) {
            handleFirestoreError(err, OperationType.GET, "lifePlanSimulations");
          }
        });
      } else {
        setLifePlan(null);
        setSimulations([]);
        setLoading(false);
        unsubPlan = null;
        unsubSims = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubPlan) unsubPlan();
      if (unsubSims) unsubSims();
    };
  }, []);

  const projections = useMemo(() => {
    if (!lifePlan) return { otimista: [], realista: [], pessimista: [] };

    const calculateScenario = (scenario: LifePlanScenario): LifePlanProjectionPoint[] => {
      const points: LifePlanProjectionPoint[] = [];
      let currentWealth = lifePlan.currentWealth;
      let currentIncome = lifePlan.currentIncome;
      let currentExpenses = lifePlan.currentExpenses;

      // Rates based on scenario and profile
      let incomeGrowth = 0.05; // 5%
      let expenseInflation = 0.04; // 4%
      let investmentReturn = 0.08; // 8%

      if (scenario === "otimista") {
        incomeGrowth = 0.08;
        expenseInflation = 0.03;
        investmentReturn = 0.12;
      } else if (scenario === "pessimista") {
        incomeGrowth = 0.02;
        expenseInflation = 0.06;
        investmentReturn = 0.04;
      }

      // Adjust by profile
      if (lifePlan.profile === "conservador") investmentReturn *= 0.7;
      if (lifePlan.profile === "agressivo") investmentReturn *= 1.3;

      const horizon = lifePlan.horizonYears;
      const now = new Date();
      const currentYear = now.getFullYear();

      for (let i = 0; i <= horizon; i++) {
        const year = currentYear + i;
        
        // Apply simulations for this year
        const yearSims = simulations.filter(s => new Date(s.date).getFullYear() === year);
        yearSims.forEach(sim => {
          if (sim.type === "compra") currentWealth -= sim.value;
          if (sim.type === "renda") currentIncome += sim.value;
          if (sim.type === "estilo_vida") currentExpenses += sim.value;
        });

        // Apply goals for this year
        const yearGoals = goals.filter(g => new Date(g.deadline).getFullYear() === year && lifePlan.linkedGoalIds.includes(g.id));
        yearGoals.forEach(goal => {
          currentWealth -= (goal.targetValue - goal.currentValue);
        });

        points.push({
          year,
          wealth: Math.max(0, currentWealth),
          income: currentIncome,
          expenses: currentExpenses,
          goalsProgress: 0 
        });

        // Evolution for next year
        const savings = currentIncome - currentExpenses;
        currentWealth = currentWealth * (1 + investmentReturn) + savings;
        currentIncome *= (1 + incomeGrowth);
        currentExpenses *= (1 + expenseInflation);
      }

      return points;
    };

    return {
      otimista: calculateScenario("otimista"),
      realista: calculateScenario("realista"),
      pessimista: calculateScenario("pessimista")
    };
  }, [lifePlan, simulations, goals]);

  const { healthScore, healthStatus } = useMemo(() => {
    if (!lifePlan || projections.realista.length === 0) return { healthScore: 0, healthStatus: "yellow" as const };

    const lastPoint = projections.realista[projections.realista.length - 1];
    const firstPoint = projections.realista[0];

    let score = 50;

    // Wealth growth
    if (lastPoint.wealth > firstPoint.wealth) score += 20;
    else score -= 20;

    // Savings rate
    const savingsRate = (lifePlan.currentIncome - lifePlan.currentExpenses) / lifePlan.currentIncome;
    if (savingsRate > 0.2) score += 20;
    else if (savingsRate < 0) score -= 30;

    // Debt ratio
    const totalDebts = debts.reduce((acc, d) => acc + d.remainingValue, 0);
    const debtRatio = totalDebts / lifePlan.currentWealth;
    if (debtRatio > 0.5) score -= 20;
    else if (debtRatio < 0.1) score += 10;

    score = Math.max(0, Math.min(100, score));

    let status: "green" | "yellow" | "red" = "yellow";
    if (score >= 70) status = "green";
    else if (score <= 40) status = "red";

    return { healthScore: score, healthStatus: status };
  }, [lifePlan, projections, debts]);

  const createLifePlan = async (data: Omit<LifePlan, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    try {
      const docRef = await addDoc(collection(db, "lifePlans"), {
        ...data,
        userId: uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "lifePlans");
      return null;
    }
  };

  const updateLifePlan = async (data: Partial<LifePlan>) => {
    if (!lifePlan) return false;
    try {
      await updateDoc(doc(db, "lifePlans", lifePlan.id), {
        ...data,
        updatedAt: new Date().toISOString()
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, "lifePlans");
      return false;
    }
  };

  const addSimulation = async (sim: Omit<LifePlanSimulation, 'id'>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    try {
      await addDoc(collection(db, "lifePlanSimulations"), {
        ...sim,
        userId: uid,
        createdAt: new Date().toISOString()
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "lifePlanSimulations");
      return false;
    }
  };

  const removeSimulation = async (id: string) => {
    try {
      await deleteDoc(doc(db, "lifePlanSimulations", id));
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, "lifePlanSimulations");
      return false;
    }
  };

  return (
    <LifePlanContext.Provider value={{
      lifePlan,
      projections,
      simulations,
      loading,
      healthScore,
      healthStatus,
      createLifePlan,
      updateLifePlan,
      addSimulation,
      removeSimulation
    }}>
      {children}
    </LifePlanContext.Provider>
  );
}

export function useLifePlan() {
  const context = useContext(LifePlanContext);
  if (context === undefined) {
    throw new Error("useLifePlan must be used within a LifePlanProvider");
  }
  return context;
}
