import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { FamilyMember, DependencyAnalysis, FamilyIncome, FamilyGoal, FamilyFinancialAnalysis, FamilyDistribution } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, addDoc, updateDoc, deleteDoc, doc, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

interface FamilyContextType {
  family: FamilyMember[];
  incomes: FamilyIncome[];
  goals: FamilyGoal[];
  loading: boolean;
  analysis: DependencyAnalysis | null;
  financialAnalysis: FamilyFinancialAnalysis | null;
  addMember: (member: Omit<FamilyMember, "id" | "userId" | "createdAt">) => Promise<void>;
  updateMember: (id: string, member: Partial<FamilyMember>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
  addIncome: (income: Omit<FamilyIncome, "id" | "userId" | "createdAt">) => Promise<void>;
  updateIncome: (id: string, income: Partial<FamilyIncome>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  addGoal: (goal: Omit<FamilyGoal, "id" | "userId" | "createdAt">) => Promise<void>;
  updateGoal: (id: string, goal: Partial<FamilyGoal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateDistribution: (distribution: FamilyDistribution) => void;
}

const FamilyContext = createContext<FamilyContextType | undefined>(undefined);

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [incomes, setIncomes] = useState<FamilyIncome[]>([]);
  const [goals, setGoals] = useState<FamilyGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<DependencyAnalysis | null>(null);
  const [financialAnalysis, setFinancialAnalysis] = useState<FamilyFinancialAnalysis | null>(null);
  const [distribution, setDistribution] = useState<FamilyDistribution>({
    expenses: 50,
    lifestyle: 30,
    goals: 20,
    reserve: 0
  });

  useEffect(() => {
    let unsubscribeFamily: (() => void) | null = null;
    let unsubscribeIncomes: (() => void) | null = null;
    let unsubscribeGoals: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeFamily) unsubscribeFamily();
      if (unsubscribeIncomes) unsubscribeIncomes();
      if (unsubscribeGoals) unsubscribeGoals();

      if (user) {
        // Family Members
        const qFamily = query(collection(db, "family"), where("userId", "==", user.uid));
        unsubscribeFamily = onSnapshot(qFamily, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as FamilyMember));
          setFamily(data);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "family");
          }
        });

        // Family Incomes
        const qIncomes = query(collection(db, "family_incomes"), where("userId", "==", user.uid));
        unsubscribeIncomes = onSnapshot(qIncomes, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as FamilyIncome));
          setIncomes(data);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "family_incomes");
          }
        });

        // Family Goals
        const qGoals = query(collection(db, "family_goals"), where("userId", "==", user.uid));
        unsubscribeGoals = onSnapshot(qGoals, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as FamilyGoal));
          setGoals(data);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "family_goals");
          }
        });
      } else {
        setFamily([]);
        setIncomes([]);
        setGoals([]);
        setAnalysis(null);
        setFinancialAnalysis(null);
        setLoading(false);
        unsubscribeFamily = null;
        unsubscribeIncomes = null;
        unsubscribeGoals = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFamily) unsubscribeFamily();
      if (unsubscribeIncomes) unsubscribeIncomes();
      if (unsubscribeGoals) unsubscribeGoals();
    };
  }, []);

  useEffect(() => {
    if (family.length > 0 || incomes.length > 0 || goals.length > 0) {
      calculateAnalysis(family);
      calculateFinancialAnalysis(family, incomes, goals);
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [family, incomes, goals, distribution]);

  const calculateAnalysis = (members: FamilyMember[]) => {
    const user = members.find(m => m.type === "usuario");
    const userIncome = user?.income || 0;
    
    const dependents = members.filter(m => m.type === "dependente");
    const totalDependentCost = dependents.reduce((acc, m) => acc + (m.monthlyExpenses - m.income), 0);
    
    const dependencyIndex = userIncome > 0 ? (totalDependentCost / userIncome) * 100 : 0;
    
    let riskLevel: DependencyAnalysis["riskLevel"] = "saudavel";
    if (dependencyIndex > 60) riskLevel = "risco_alto";
    else if (dependencyIndex > 30) riskLevel = "atencao";

    setAnalysis({
      totalDependents: dependents.length,
      totalDependentCost,
      dependencyIndex,
      riskLevel,
      userOverload: dependencyIndex > 60
    });
  };

  const calculateFinancialAnalysis = (members: FamilyMember[], incomes: FamilyIncome[], goals: FamilyGoal[]) => {
    const totalIncome = incomes.reduce((acc, inc) => acc + inc.value, 0);
    
    const incomeByMember: { [key: string]: number } = {};
    members.forEach(m => {
      incomeByMember[m.id] = incomes
        .filter(inc => inc.memberId === m.id)
        .reduce((acc, inc) => acc + inc.value, 0);
    });

    const contributionPercentageByMember: { [key: string]: number } = {};
    if (totalIncome > 0) {
      Object.keys(incomeByMember).forEach(memberId => {
        contributionPercentageByMember[memberId] = (incomeByMember[memberId] / totalIncome) * 100;
      });
    }

    const totalTarget = goals.reduce((acc, g) => acc + g.targetValue, 0);
    const totalCurrent = goals.reduce((acc, g) => acc + g.currentValue, 0);
    const goalsProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

    const alerts: FamilyFinancialAnalysis["alerts"] = [];
    if (totalIncome < 1000 && members.length > 1) {
      alerts.push({ type: "warning", message: "Renda familiar total baixa para o número de membros." });
    }

    // Check for overload
    Object.keys(contributionPercentageByMember).forEach(memberId => {
      if (contributionPercentageByMember[memberId] > 80) {
        const member = members.find(m => m.id === memberId);
        alerts.push({ type: "danger", message: `${member?.name || "Membro"} está sobrecarregado com mais de 80% da renda familiar.` });
      }
    });

    setFinancialAnalysis({
      totalIncome,
      incomeByMember,
      contributionPercentageByMember,
      distribution,
      goalsProgress,
      alerts
    });
  };

  const addMember = async (member: Omit<FamilyMember, "id" | "userId" | "createdAt">) => {
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, "family"), {
        ...member,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "family");
    }
  };

  const updateMember = async (id: string, member: Partial<FamilyMember>) => {
    try {
      await updateDoc(doc(db, "family", id), {
        ...member,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `family/${id}`);
    }
  };

  const deleteMember = async (id: string) => {
    try {
      await deleteDoc(doc(db, "family", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `family/${id}`);
    }
  };

  const addIncome = async (income: Omit<FamilyIncome, "id" | "userId" | "createdAt">) => {
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, "family_incomes"), {
        ...income,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "family_incomes");
    }
  };

  const updateIncome = async (id: string, income: Partial<FamilyIncome>) => {
    try {
      await updateDoc(doc(db, "family_incomes", id), {
        ...income
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `family_incomes/${id}`);
    }
  };

  const deleteIncome = async (id: string) => {
    try {
      await deleteDoc(doc(db, "family_incomes", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `family_incomes/${id}`);
    }
  };

  const addGoal = async (goal: Omit<FamilyGoal, "id" | "userId" | "createdAt">) => {
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, "family_goals"), {
        ...goal,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "family_goals");
    }
  };

  const updateGoal = async (id: string, goal: Partial<FamilyGoal>) => {
    try {
      await updateDoc(doc(db, "family_goals", id), {
        ...goal
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `family_goals/${id}`);
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      await deleteDoc(doc(db, "family_goals", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `family_goals/${id}`);
    }
  };

  const updateDistribution = (newDist: FamilyDistribution) => {
    setDistribution(newDist);
  };

  return (
    <FamilyContext.Provider value={{ 
      family, incomes, goals, loading, analysis, financialAnalysis, 
      addMember, updateMember, deleteMember,
      addIncome, updateIncome, deleteIncome,
      addGoal, updateGoal, deleteGoal,
      updateDistribution
    }}>
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily() {
  const context = useContext(FamilyContext);
  if (context === undefined) {
    throw new Error("useFamily must be used within a FamilyProvider");
  }
  return context;
}
