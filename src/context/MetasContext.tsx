import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { Goal, GoalContribution, Account, Transaction } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { metas as metasModule } from "../modules/metasModule";
import { useContas } from "./ContasContext";
import { useTransacoes } from "./TransacoesContext";

interface GoalWithStats extends Goal {
  monthlyNeeded: number;
  health: "verde" | "amarelo" | "vermelho";
  timeProgress: number;
  financialProgress: number;
  isAhead: boolean;
  daysRemaining: number;
  monthsRemaining: number;
}

interface MetasContextType {
  goals: GoalWithStats[];
  stats: {
    totalSaved: number;
    totalTarget: number;
    health: "verde" | "amarelo" | "vermelho";
  };
  loading: boolean;
  createGoal: (data: Omit<Goal, 'id' | 'userId' | 'createdAt'>) => Promise<string | null>;
  updateGoal: (id: string, data: Partial<Goal>) => Promise<boolean>;
  deleteGoal: (id: string) => Promise<boolean>;
  addContribution: (goalId: string, value: number, type: "manual" | "auto" | "linked_account", description?: string) => Promise<boolean>;
  suggestAutoContributions: (income: number) => { goalId: string, value: number, name: string }[];
}

const MetasContext = createContext<MetasContextType | undefined>(undefined);

export function MetasProvider({ children }: { children: ReactNode }) {
  const [rawGoals, setRawGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const { accounts } = useContas();
  const { transactions } = useTransacoes();

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "goals"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const goalsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Goal));
          setRawGoals(goalsData);
          setLoading(false);
        });
      } else {
        setRawGoals([]);
        setLoading(false);
        unsubscribeSnapshot = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  const goals = useMemo(() => {
    return rawGoals.map(goal => {
      // If linked to an account, the currentValue is the account balance
      // But we need to be careful not to duplicate if multiple goals link to same account
      // For now, let's assume the user manages the split or the account is dedicated
      let effectiveCurrentValue = goal.currentValue;
      if (goal.linkedAccountId) {
        const account = accounts.find(a => a.id === goal.linkedAccountId);
        if (account) {
          effectiveCurrentValue = account.balance;
        }
      }

      const monthlyNeeded = metasModule.calculateMonthlyNeeded({ ...goal, currentValue: effectiveCurrentValue });
      const health = metasModule.getGoalHealth({ ...goal, currentValue: effectiveCurrentValue });
      
      const now = new Date();
      const deadline = new Date(goal.deadline);
      const createdAt = new Date(goal.createdAt);
      
      const totalTime = deadline.getTime() - createdAt.getTime();
      const elapsedTime = now.getTime() - createdAt.getTime();
      const timeProgress = totalTime > 0 ? Math.min(1, elapsedTime / totalTime) : 1;
      const financialProgress = goal.targetValue > 0 ? effectiveCurrentValue / goal.targetValue : 1;
      
      const daysRemaining = Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      const monthsRemaining = Math.max(0, Math.ceil(daysRemaining / 30.44));

      return {
        ...goal,
        currentValue: effectiveCurrentValue,
        monthlyNeeded,
        health,
        timeProgress: timeProgress * 100,
        financialProgress: financialProgress * 100,
        isAhead: financialProgress >= timeProgress,
        daysRemaining,
        monthsRemaining
      } as GoalWithStats;
    });
  }, [rawGoals, accounts]);

  const stats = useMemo(() => {
    const totalSaved = goals.reduce((acc, curr) => acc + curr.currentValue, 0);
    const totalTarget = goals.reduce((acc, curr) => acc + curr.targetValue, 0);
    
    const healthCounts = goals.reduce((acc, curr) => {
      acc[curr.health] = (acc[curr.health] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    let health: "verde" | "amarelo" | "vermelho" = "verde";
    if (healthCounts["vermelho"] > 0) health = "vermelho";
    else if (healthCounts["amarelo"] > 0) health = "amarelo";

    return { totalSaved, totalTarget, health };
  }, [goals]);

  const createGoal = async (data: Omit<Goal, 'id' | 'userId' | 'createdAt'>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    return metasModule.criarMeta(uid, data);
  };

  const updateGoal = async (id: string, data: Partial<Goal>) => {
    return metasModule.atualizarMeta(id, data);
  };

  const deleteGoal = async (id: string) => {
    return metasModule.deletarMeta(id);
  };

  const addContribution = async (goalId: string, value: number, type: "manual" | "auto" | "linked_account", description?: string) => {
    return metasModule.registrarAporte(goalId, {
      value,
      date: new Date().toISOString(),
      type,
      description
    });
  };

  const suggestAutoContributions = (income: number) => {
    // 20% of income for goals by default if not specified
    const totalForGoals = income * 0.2;
    const activeGoals = goals.filter(g => g.status === "active");
    
    if (activeGoals.length === 0) return [];

    // Prioritize by health (red first) and priority (high first)
    const sortedGoals = [...activeGoals].sort((a, b) => {
      const healthOrder = { "vermelho": 0, "amarelo": 1, "verde": 2 };
      const priorityOrder = { "alta": 0, "media": 1, "baixa": 2 };
      
      if (healthOrder[a.health] !== healthOrder[b.health]) {
        return healthOrder[a.health] - healthOrder[b.health];
      }
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    // Distribute the 20% among goals
    // We can use the autoContributionPercentage if set, otherwise split equally or by priority
    const suggestions = sortedGoals.map(goal => {
      let value = 0;
      if (goal.autoContributionPercentage) {
        value = income * (goal.autoContributionPercentage / 100);
      } else {
        // Simple split of the 20%
        value = totalForGoals / sortedGoals.length;
      }
      return { goalId: goal.id, value, name: goal.name };
    });

    return suggestions;
  };

  return (
    <MetasContext.Provider value={{ 
      goals, 
      stats,
      loading, 
      createGoal, 
      updateGoal, 
      deleteGoal, 
      addContribution,
      suggestAutoContributions
    }}>
      {children}
    </MetasContext.Provider>
  );
}

export function useMetas() {
  const context = useContext(MetasContext);
  if (context === undefined) {
    throw new Error("useMetas must be used within a MetasProvider");
  }
  return context;
}
