import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { auth } from "../lib/firebase";
import { FinancialDiagnosis, UserBadge, ScoreHistory, Badge } from "../types";
import { diagnosisModule, BADGES } from "../modules/diagnosisModule";
import { useTransacoes } from "./TransacoesContext";
import { useContas } from "./ContasContext";
import { useMetas } from "./MetasContext";
import { useDebts } from "./DebtsContext";
import { useOrcamento } from "./OrcamentoContext";
import { useCashFlow } from "./CashFlowContext";
import { useLifePlan } from "./LifePlanContext";

interface DiagnosisContextType {
  diagnosis: FinancialDiagnosis | null;
  userBadges: UserBadge[];
  scoreHistory: ScoreHistory[];
  isLoading: boolean;
  refreshDiagnosis: () => Promise<void>;
  availableBadges: Badge[];
}

const DiagnosisContext = createContext<DiagnosisContextType | undefined>(undefined);

export const DiagnosisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [diagnosis, setDiagnosis] = useState<FinancialDiagnosis | null>(null);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [scoreHistory, setScoreHistory] = useState<ScoreHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { transactions } = useTransacoes();
  const { accounts } = useContas();
  const { goals } = useMetas();
  const { debts } = useDebts();
  const { budgets } = useOrcamento();
  const { projection } = useCashFlow();
  const { lifePlan } = useLifePlan();

  const loadData = useCallback(async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    try {
      const [latest, badges, history] = await Promise.all([
        diagnosisModule.getLatestDiagnosis(userId),
        diagnosisModule.getUserBadges(userId),
        diagnosisModule.getScoreHistory(userId)
      ]);

      setDiagnosis(latest);
      setUserBadges(badges);
      setScoreHistory(history);
    } catch (error) {
      console.error("Error loading diagnosis data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshDiagnosis = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    setIsLoading(true);
    try {
      const data = {
        transactions,
        accounts,
        goals,
        debts,
        budgets,
        cashFlow: projection
      };

      const result = diagnosisModule.calculateScore(data);
      
      const newDiagnosis: Omit<FinancialDiagnosis, "id" | "createdAt"> = {
        userId,
        score: result.score,
        level: result.level,
        date: new Date().toISOString(),
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        risks: result.risks,
        recommendations: result.strengths.length > 0 ? ["Continue mantendo seus pontos fortes."] : ["Comece a focar em reduzir suas despesas."]
      };

      await diagnosisModule.saveDiagnosis(userId, newDiagnosis);
      await diagnosisModule.checkAndUnlockBadges(userId, { ...data, lifePlan });
      
      await loadData();
    } catch (error) {
      console.error("Error refreshing diagnosis:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        loadData();
      } else {
        setDiagnosis(null);
        setUserBadges([]);
        setScoreHistory([]);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loadData]);

  return (
    <DiagnosisContext.Provider
      value={{
        diagnosis,
        userBadges,
        scoreHistory,
        isLoading,
        refreshDiagnosis,
        availableBadges: BADGES
      }}
    >
      {children}
    </DiagnosisContext.Provider>
  );
};

export const useDiagnosis = () => {
  const context = useContext(DiagnosisContext);
  if (context === undefined) {
    throw new Error("useDiagnosis must be used within a DiagnosisProvider");
  }
  return context;
};
