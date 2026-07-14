import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Debt, Installment, DebtStatus, DebtPriority, InterestType, InstallmentStatus, DebtType, UserProfile, DebtHistory } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy, writeBatch, doc, updateDoc, deleteDoc, getDocs, limit } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { transacoes } from "../modules/transacoesModule";
import { analyzeDebtUrgency } from "../services/geminiService";

interface DebtsContextType {
  debts: Debt[];
  installments: Installment[];
  loading: boolean;
  addDebt: (debt: Omit<Debt, "id" | "userId" | "createdAt" | "remainingValue" | "paidValue" | "paidInstallments" | "urgencyScore" | "urgency" | "urgencyReason" | "priorityReason" | "installmentValue" | "currentValue" | "interestAccrued" | "totalPaidValue" | "finalTotalCost" | "prepaymentSavings">, userProfile: UserProfile) => Promise<void>;
  payInstallment: (installmentId: string, accountId: string, paymentValue?: number) => Promise<void>;
  updateDebt: (debtId: string, updates: Partial<Debt>, userProfile?: UserProfile) => Promise<void>;
  deleteDebt: (debtId: string) => Promise<void>;
  accrueInterest: () => Promise<void>;
  checkOverdue: () => Promise<void>;
  simulatePrepayment: (debtId: string, value: number) => { savings: number; newTotalCost: number; monthsSaved: number };
  history: DebtHistory[];
}

const DebtsContext = createContext<DebtsContextType | undefined>(undefined);

export function DebtsProvider({ children }: { children: ReactNode }) {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [history, setHistory] = useState<DebtHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeDebts: (() => void) | null = null;
    let unsubscribeInstallments: (() => void) | null = null;
    let unsubscribeHistory: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeDebts) unsubscribeDebts();
      if (unsubscribeInstallments) unsubscribeInstallments();
      if (unsubscribeHistory) unsubscribeHistory();

      if (user) {
        // ... debts query ...
        const debtsQuery = query(
          collection(db, "debts"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );

        unsubscribeDebts = onSnapshot(debtsQuery, (snapshot) => {
          const debtsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Debt));
          setDebts(debtsData);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "debts");
          }
        });

        // ... installments query ...
        const installmentsQuery = query(
          collection(db, "installments"),
          where("userId", "==", user.uid),
          orderBy("dueDate", "asc")
        );

        unsubscribeInstallments = onSnapshot(installmentsQuery, (snapshot) => {
          const installmentsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Installment));
          setInstallments(installmentsData);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "installments");
          }
        });

        // ... history query ...
        const historyQuery = query(
          collection(db, "debtHistory"),
          where("userId", "==", user.uid),
          orderBy("date", "desc"),
          limit(100)
        );

        unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
          const historyData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as DebtHistory));
          setHistory(historyData);
          setLoading(false);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "debtHistory");
          }
        });

        // Run automatic checks on mount
        const runChecks = async () => {
          await checkOverdue();
          // Only accrue interest if it's a new day or session (simplified for now)
          const lastAccrual = localStorage.getItem(`last_accrual_${user.uid}`);
          const today = new Date().toDateString();
          if (lastAccrual !== today) {
            await accrueInterest();
            localStorage.setItem(`last_accrual_${user.uid}`, today);
          }
        };
        runChecks();
      } else {
        setDebts([]);
        setInstallments([]);
        setHistory([]);
        setLoading(false);
        unsubscribeDebts = null;
        unsubscribeInstallments = null;
        unsubscribeHistory = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDebts) unsubscribeDebts();
      if (unsubscribeInstallments) unsubscribeInstallments();
      if (unsubscribeHistory) unsubscribeHistory();
    };
  }, []);

  const addDebt = async (debtData: any, userProfile: UserProfile) => {
    if (!auth.currentUser) return;

    try {
      const originalValue = debtData.originalValue || debtData.totalValue;
      const remainingValue = debtData.totalValue;
      const paidValue = 0;
      const paidInstallments = 0;
      const installmentValue = debtData.type === "parcelada" ? (debtData.totalValue / debtData.totalInstallments) : debtData.totalValue;

      // AI Analysis
      const analysis = await analyzeDebtUrgency(
        { ...debtData, originalValue, remainingValue, paidInstallments, paidValue, installmentValue },
        userProfile,
        userProfile?.onboardingData?.monthlyIncome || 0,
        userProfile?.onboardingData?.fixedExpenses || 0
      );

      const batch = writeBatch(db);
      const debtRef = doc(collection(db, "debts"));
      
      const newDebt: Debt = {
        ...debtData,
        id: debtRef.id,
        userId: auth.currentUser.uid,
        originalValue,
        remainingValue,
        currentValue: remainingValue,
        interestAccrued: 0,
        totalPaidValue: 0,
        paidValue,
        paidInstallments,
        installmentValue,
        finalTotalCost: debtData.totalValue,
        prepaymentSavings: 0,
        urgency: analysis.urgency,
        urgencyScore: analysis.urgencyScore,
        urgencyReason: analysis.urgencyReason,
        priority: analysis.priority as DebtPriority,
        priorityReason: analysis.priorityReason,
        riskLevel: analysis.riskLevel,
        riskReason: analysis.riskReason,
        createdAt: new Date().toISOString()
      };

      batch.set(debtRef, newDebt);

      // Record History
      const historyRef = doc(collection(db, "debtHistory"));
      batch.set(historyRef, {
        id: historyRef.id,
        userId: auth.currentUser.uid,
        debtId: debtRef.id,
        action: "created",
        value: debtData.totalValue,
        date: new Date().toISOString(),
        description: `Dívida "${debtData.name}" criada com ${debtData.totalInstallments} parcelas.`
      });

      if (debtData.type === "parcelada" && debtData.totalInstallments > 0) {
        const principalPerInstallment = originalValue / debtData.totalInstallments;
        const interestPerInstallment = (debtData.totalValue - originalValue) / debtData.totalInstallments;
        const startDate = new Date(debtData.startDate);

        for (let i = 1; i <= debtData.totalInstallments; i++) {
          const installmentRef = doc(collection(db, "installments"));
          const dueDate = new Date(startDate);
          dueDate.setMonth(startDate.getMonth() + i - 1);

          const installment: Installment = {
            id: installmentRef.id,
            userId: auth.currentUser.uid,
            debtId: debtRef.id,
            installmentNumber: i,
            value: installmentValue,
            principalValue: principalPerInstallment,
            interestValue: interestPerInstallment,
            dueDate: dueDate.toISOString(),
            status: "pendente",
            createdAt: new Date().toISOString()
          };
          batch.set(installmentRef, installment);
        }
      } else if (debtData.type === "unica") {
        const installmentRef = doc(collection(db, "installments"));
        const installment: Installment = {
          id: installmentRef.id,
          userId: auth.currentUser.uid,
          debtId: debtRef.id,
          installmentNumber: 1,
          value: debtData.totalValue,
          principalValue: originalValue,
          interestValue: debtData.totalValue - originalValue,
          dueDate: debtData.endDate || debtData.startDate,
          status: "pendente",
          createdAt: new Date().toISOString()
        };
        batch.set(installmentRef, installment);
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "debts");
    }
  };

  const payInstallment = async (installmentId: string, accountId: string, paymentValue?: number) => {
    if (!auth.currentUser) return;

    try {
      const installment = installments.find(i => i.id === installmentId);
      if (!installment) return;

      const debt = debts.find(d => d.id === installment.debtId);
      if (!debt) return;

      const batch = writeBatch(db);
      const actualPaymentValue = paymentValue || installment.value;
      
      // Calculate savings if paying more or earlier
      let savings = 0;
      if (actualPaymentValue > installment.value) {
        // Simple estimation: savings = (excess / remaining) * remaining_interest
        const excess = actualPaymentValue - installment.value;
        const remainingInterest = debt.finalTotalCost - debt.totalPaidValue - debt.remainingValue;
        if (remainingInterest > 0 && debt.remainingValue > 0) {
          savings = (excess / debt.remainingValue) * remainingInterest;
        }
      }

      const installmentRef = doc(db, "installments", installmentId);
      batch.update(installmentRef, {
        status: "paga",
        paymentDate: new Date().toISOString(),
        value: actualPaymentValue // Update if paid different amount
      });

      const newRemainingValue = Math.max(0, debt.remainingValue - actualPaymentValue - savings);
      const newPaidInstallments = debt.paidInstallments + 1;
      const newStatus: DebtStatus = newRemainingValue <= 0 ? "quitada" : debt.status;
      const newTotalPaidValue = debt.totalPaidValue + actualPaymentValue;

      const debtRef = doc(db, "debts", debt.id);
      batch.update(debtRef, {
        remainingValue: newRemainingValue,
        currentValue: newRemainingValue,
        paidInstallments: newPaidInstallments,
        status: newStatus,
        paidValue: debt.paidValue + actualPaymentValue,
        totalPaidValue: newTotalPaidValue,
        prepaymentSavings: debt.prepaymentSavings + savings,
        updatedAt: new Date().toISOString()
      });

      // Record History
      const historyRef = doc(collection(db, "debtHistory"));
      batch.set(historyRef, {
        id: historyRef.id,
        userId: auth.currentUser.uid,
        debtId: debt.id,
        installmentId: installmentId,
        action: "paid",
        value: actualPaymentValue,
        date: new Date().toISOString(),
        description: `Parcela ${installment.installmentNumber} paga. ${savings > 0 ? `Economia de R$ ${savings.toFixed(2)} em juros.` : ""}`
      });

      await transacoes.registrarTransacao({
        userId: auth.currentUser.uid,
        title: `Pagamento Parcela ${installment.installmentNumber} - ${debt.name}`,
        value: actualPaymentValue,
        type: "expense",
        category: "Dívidas",
        accountId: accountId,
        date: new Date().toISOString(),
        description: `Pagamento da parcela ${installment.installmentNumber} da dívida ${debt.name}. ${savings > 0 ? `Economia de R$ ${savings.toFixed(2)}.` : ""}`,
        emotion: "racional",
        createdAt: new Date().toISOString()
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "installments");
    }
  };

  const updateDebt = async (debtId: string, updates: Partial<Debt>, userProfile?: UserProfile) => {
    if (!auth.currentUser) return;

    try {
      const debtRef = doc(db, "debts", debtId);
      const currentDebt = debts.find(d => d.id === debtId);
      if (!currentDebt) return;

      // If financial fields changed, we might need to re-analyze
      let aiUpdates = {};
      if (userProfile && (updates.totalValue || updates.interestRate || updates.status)) {
        const analysis = await analyzeDebtUrgency(
          { ...currentDebt, ...updates },
          userProfile,
          userProfile?.onboardingData?.monthlyIncome || 0,
          userProfile?.onboardingData?.fixedExpenses || 0
        );
        aiUpdates = {
          urgency: analysis.urgency,
          urgencyScore: analysis.urgencyScore,
          urgencyReason: analysis.urgencyReason,
          priority: analysis.priority,
          priorityReason: analysis.priorityReason,
          riskLevel: analysis.riskLevel,
          riskReason: analysis.riskReason
        };
      }

      await updateDoc(debtRef, {
        ...updates,
        ...aiUpdates,
        updatedAt: new Date().toISOString()
      });

      // Record History
      const historyRef = doc(collection(db, "debtHistory"));
      const batch = writeBatch(db);
      batch.set(historyRef, {
        id: historyRef.id,
        userId: auth.currentUser.uid,
        debtId,
        action: "edited",
        date: new Date().toISOString(),
        description: `Dívida "${currentDebt.name}" atualizada.`,
        changes: Object.keys(updates).map(key => ({
          field: key,
          oldValue: (currentDebt as any)[key],
          newValue: (updates as any)[key]
        }))
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "debts");
    }
  };

  const deleteDebt = async (debtId: string) => {
    if (!auth.currentUser) return;

    try {
      const batch = writeBatch(db);
      
      // Delete debt
      batch.delete(doc(db, "debts", debtId));

      // Delete installments
      const instSnapshot = await getDocs(query(collection(db, "installments"), where("debtId", "==", debtId)));
      instSnapshot.docs.forEach(d => batch.delete(d.ref));

      // Delete history
      const histSnapshot = await getDocs(query(collection(db, "debtHistory"), where("debtId", "==", debtId)));
      histSnapshot.docs.forEach(d => batch.delete(d.ref));

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, "debts");
    }
  };

  const simulatePrepayment = (debtId: string, value: number) => {
    const debt = debts.find(d => d.id === debtId);
    if (!debt || debt.remainingValue <= 0) return { savings: 0, newTotalCost: 0, monthsSaved: 0 };

    // Simple estimation for simulation
    const remainingInterest = debt.finalTotalCost - debt.totalPaidValue - debt.remainingValue;
    const savings = remainingInterest > 0 ? (value / debt.remainingValue) * remainingInterest : 0;
    const newTotalCost = debt.finalTotalCost - savings;
    
    // Estimate months saved
    const monthlyPayment = debt.installmentValue;
    const monthsSaved = monthlyPayment > 0 ? Math.floor((value + savings) / monthlyPayment) : 0;

    return { savings, newTotalCost, monthsSaved };
  };

  const accrueInterest = async () => {
    if (!auth.currentUser) return;

    try {
      const batch = writeBatch(db);
      let hasChanges = false;

      debts.forEach(debt => {
        if (debt.status !== "quitada" && debt.interestRate > 0) {
          let interestAmount = 0;
          if (debt.interestType === "simples") {
            interestAmount = debt.originalValue * (debt.interestRate / 100);
          } else {
            interestAmount = debt.remainingValue * (debt.interestRate / 100);
          }

          if (interestAmount > 0) {
            const debtRef = doc(db, "debts", debt.id);
            batch.update(debtRef, {
              remainingValue: debt.remainingValue + interestAmount,
              currentValue: debt.remainingValue + interestAmount,
              interestAccrued: (debt.interestAccrued || 0) + interestAmount,
              finalTotalCost: (debt.finalTotalCost || debt.totalValue) + interestAmount,
              updatedAt: new Date().toISOString()
            });

            const historyRef = doc(collection(db, "debtHistory"));
            batch.set(historyRef, {
              id: historyRef.id,
              userId: auth.currentUser.uid,
              debtId: debt.id,
              action: "interest_accrued",
              value: interestAmount,
              date: new Date().toISOString(),
              description: `Juros de R$ ${interestAmount.toFixed(2)} acumulados (${debt.interestRate}% ${debt.interestType}).`
            });

            hasChanges = true;
          }
        }
      });

      if (hasChanges) {
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "debts");
    }
  };

  const checkOverdue = async () => {
    if (!auth.currentUser) return;

    try {
      const batch = writeBatch(db);
      let hasChanges = false;
      const today = new Date();

      installments.forEach(inst => {
        if (inst.status === "pendente") {
          const dueDate = new Date(inst.dueDate);
          if (dueDate < today) {
            const installmentRef = doc(db, "installments", inst.id);
            batch.update(installmentRef, { status: "atrasada" });
            
            const debt = debts.find(d => d.id === inst.debtId);
            if (debt) {
              const debtRef = doc(db, "debts", debt.id);
              batch.update(debtRef, { status: "atrasada" });

              // Apply penalty if configured
              if (debt.penaltyRate && debt.penaltyRate > 0) {
                const penaltyAmount = inst.value * (debt.penaltyRate / 100);
                batch.update(debtRef, { 
                  remainingValue: debt.remainingValue + penaltyAmount 
                });

                const historyRef = doc(collection(db, "debtHistory"));
                batch.set(historyRef, {
                  id: historyRef.id,
                  userId: auth.currentUser.uid,
                  debtId: debt.id,
                  installmentId: inst.id,
                  action: "penalty_applied",
                  value: penaltyAmount,
                  date: new Date().toISOString(),
                  description: `Multa de ${debt.penaltyRate}% aplicada por atraso na parcela ${inst.installmentNumber}.`
                });
              }
            }
            hasChanges = true;
          }
        }
      });

      if (hasChanges) {
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "installments");
    }
  };

  return (
    <DebtsContext.Provider value={{ debts, installments, history, loading, addDebt, payInstallment, updateDebt, deleteDebt, accrueInterest, checkOverdue, simulatePrepayment }}>
      {children}
    </DebtsContext.Provider>
  );
}

export function useDebts() {
  const context = useContext(DebtsContext);
  if (context === undefined) {
    throw new Error("useDebts must be used within a DebtsProvider");
  }
  return context;
}
