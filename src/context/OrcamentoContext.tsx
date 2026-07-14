import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { Budget, Transaction, Category } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useTransacoes } from "./TransacoesContext";
import { useCategorias } from "./CategoriasContext";
import { orcamento as orcamentoModule } from "../modules/orcamentoModule";

interface BudgetWithStats extends Budget {
  spentValue: number;
  remainingBalance: number;
  percentageUsed: number;
  prediction: number;
  status: "safe" | "warning" | "alert" | "over";
}

interface OrcamentoContextType {
  budgets: BudgetWithStats[];
  stats: {
    spentTotal: number;
    plannedTotal: number;
    remainingTotal: number;
    percentageTotal: number;
  };
  loading: boolean;
  currentMonth: number;
  currentYear: number;
  setCurrentMonth: (month: number) => void;
  setCurrentYear: (year: number) => void;
  createBudget: (data: Omit<Budget, 'id' | 'userId' | 'createdAt'>) => Promise<string | null>;
  updateBudget: (id: string, data: Partial<Budget>) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<boolean>;
  clonePreviousMonth: () => Promise<boolean>;
}

const OrcamentoContext = createContext<OrcamentoContextType | undefined>(undefined);

export function OrcamentoProvider({ children }: { children: ReactNode }) {
  const [rawBudgets, setRawBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const { transactions } = useTransacoes();
  const { categories } = useCategorias();

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "budgets"),
          where("userId", "==", user.uid),
          where("month", "==", currentMonth),
          where("year", "==", currentYear)
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const budgetsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Budget));
          setRawBudgets(budgetsData);
          setLoading(false);
        });
      } else {
        setRawBudgets([]);
        setLoading(false);
        unsubscribeSnapshot = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [currentMonth, currentYear]);

  const budgets = useMemo(() => {
    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const currentDay = isCurrentMonth ? today.getDate() : daysInMonth;

    return rawBudgets.map(budget => {
      // Calculate spent value for this category in this month/year
      const spentValue = transactions
        .filter(t => t.type === "expense" && (t.categoryId === budget.categoryId || t.category === budget.categoryName))
        .filter(t => {
          const d = new Date(t.date);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .reduce((acc, curr) => acc + curr.value, 0);

      const remainingBalance = budget.plannedValue - spentValue;
      const percentageUsed = budget.plannedValue > 0 ? (spentValue / budget.plannedValue) * 100 : 0;

      // Prediction: Daily average * days in month
      const dailyAverage = currentDay > 0 ? spentValue / currentDay : 0;
      const prediction = dailyAverage * daysInMonth;

      let status: "safe" | "warning" | "alert" | "over" = "safe";
      if (percentageUsed >= 100) status = "over";
      else if (percentageUsed >= 90) status = "alert";
      else if (percentageUsed >= 70) status = "warning";

      return {
        ...budget,
        spentValue,
        remainingBalance,
        percentageUsed,
        prediction,
        status
      };
    });
  }, [rawBudgets, transactions, currentMonth, currentYear]);

  const stats = useMemo(() => {
    const spentTotal = budgets.reduce((acc, b) => acc + b.spentValue, 0);
    const plannedTotal = budgets.reduce((acc, b) => acc + b.plannedValue, 0);
    const remainingTotal = plannedTotal - spentTotal;
    const percentageTotal = plannedTotal > 0 ? (spentTotal / plannedTotal) * 100 : 0;

    return {
      spentTotal,
      plannedTotal,
      remainingTotal,
      percentageTotal
    };
  }, [budgets]);

  const createBudget = async (data: Omit<Budget, 'id' | 'userId' | 'createdAt'>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    return orcamentoModule.criarOrcamento(uid, { ...data, userId: uid, createdAt: new Date().toISOString() });
  };

  const updateBudget = async (id: string, data: Partial<Budget>) => {
    return orcamentoModule.atualizarOrcamento(id, data);
  };

  const deleteBudget = async (id: string) => {
    return orcamentoModule.deletarOrcamento(id);
  };

  const clonePreviousMonth = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    return orcamentoModule.clonarOrcamentoMesAnterior(uid, currentMonth, currentYear);
  };

  return (
    <OrcamentoContext.Provider value={{ 
      budgets, 
      stats,
      loading, 
      currentMonth, 
      currentYear, 
      setCurrentMonth, 
      setCurrentYear,
      createBudget,
      updateBudget,
      deleteBudget,
      clonePreviousMonth
    }}>
      {children}
    </OrcamentoContext.Provider>
  );
}

export function useOrcamento() {
  const context = useContext(OrcamentoContext);
  if (context === undefined) {
    throw new Error("useOrcamento must be used within a OrcamentoProvider");
  }
  return context;
}
