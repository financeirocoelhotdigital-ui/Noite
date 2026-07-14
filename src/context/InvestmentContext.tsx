import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { Investment, InvestmentContribution } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/firebase";
import { investmentModule } from "../modules/investmentModule";
import { differenceInDays, differenceInMonths, parseISO } from "date-fns";

interface InvestmentContextType {
  investments: Investment[];
  contributions: InvestmentContribution[];
  loading: boolean;
  addInvestment: (investment: Omit<Investment, "id" | "userId" | "createdAt" | "updatedAt" | "currentYield" | "currentValue" | "status">) => Promise<string>;
  updateInvestment: (id: string, investment: Partial<Investment>) => Promise<void>;
  deleteInvestment: (id: string) => Promise<void>;
  addContribution: (contribution: Omit<InvestmentContribution, "id" | "userId" | "createdAt">) => Promise<string>;
  calculateInvestmentYield: (investment: Investment) => {
    currentValue: number;
    totalYield: number;
    monthlyGain: number;
    annualGain: number;
    dailyGain: number;
  };
}

const InvestmentContext = createContext<InvestmentContextType | undefined>(undefined);

export function InvestmentProvider({ children }: { children: ReactNode }) {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [contributions, setContributions] = useState<InvestmentContribution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeInv: (() => void) | null = null;
    let unsubscribeCont: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeInv) unsubscribeInv();
      if (unsubscribeCont) unsubscribeCont();

      if (user) {
        // Investments
        const qInv = query(collection(db, "investments"), where("userId", "==", user.uid));
        unsubscribeInv = onSnapshot(qInv, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Investment));
          setInvestments(data);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "investments");
          }
        });

        // Contributions
        const qCont = query(
          collection(db, "investment_contributions"), 
          where("userId", "==", user.uid),
          orderBy("date", "desc")
        );
        unsubscribeCont = onSnapshot(qCont, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as InvestmentContribution));
          setContributions(data);
          setLoading(false);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "investment_contributions");
          }
        });
      } else {
        setInvestments([]);
        setContributions([]);
        setLoading(false);
        unsubscribeInv = null;
        unsubscribeCont = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeInv) unsubscribeInv();
      if (unsubscribeCont) unsubscribeCont();
    };
  }, []);

  const calculateInvestmentYield = useCallback((investment: Investment) => {
    try {
      const startDate = parseISO(investment.startDate);
      const now = new Date();
      
      if (now < startDate) {
        return {
          currentValue: investment.investedValue,
          totalYield: 0,
          monthlyGain: 0,
          annualGain: 0,
          dailyGain: 0
        };
      }

      const months = differenceInMonths(now, startDate);
      const days = differenceInDays(now, startDate);
      
      const monthlyRate = investment.monthlyYield / 100;
      
      // Compound interest for full months
      const valueAfterMonths = investment.investedValue * Math.pow(1 + monthlyRate, months);
      
      // Approximation for days within current month
      const remainingDays = days % 30;
      const dailyRate = Math.pow(1 + monthlyRate, 1/30) - 1;
      const finalValue = valueAfterMonths * Math.pow(1 + dailyRate, remainingDays);
      
      return {
        currentValue: finalValue,
        totalYield: finalValue - investment.investedValue,
        monthlyGain: finalValue * monthlyRate,
        annualGain: finalValue * (Math.pow(1 + monthlyRate, 12) - 1),
        dailyGain: finalValue * dailyRate
      };
    } catch (error) {
      return {
        currentValue: investment.investedValue,
        totalYield: 0,
        monthlyGain: 0,
        annualGain: 0,
        dailyGain: 0
      };
    }
  }, []);

  const addInvestment = async (investment: Omit<Investment, "id" | "userId" | "createdAt" | "updatedAt" | "currentYield" | "currentValue" | "status">) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await investmentModule.addInvestment({
      ...investment,
      userId: auth.currentUser.uid,
      currentYield: 0,
      currentValue: investment.investedValue,
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  };

  const updateInvestment = async (id: string, investment: Partial<Investment>) => {
    await investmentModule.updateInvestment(id, investment);
  };

  const deleteInvestment = async (id: string) => {
    await investmentModule.deleteInvestment(id);
  };

  const addContribution = async (contribution: Omit<InvestmentContribution, "id" | "userId" | "createdAt">) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    
    // Update investment value
    const investment = investments.find(i => i.id === contribution.investmentId);
    if (investment) {
      let newValue = investment.investedValue;
      if (contribution.type === "aporte") {
        newValue += contribution.value;
      } else if (contribution.type === "resgate") {
        newValue -= contribution.value;
      }
      
      await updateInvestment(investment.id, { investedValue: newValue });
    }

    return await investmentModule.addContribution({
      ...contribution,
      userId: auth.currentUser.uid,
      createdAt: new Date().toISOString()
    });
  };

  return (
    <InvestmentContext.Provider value={{ 
      investments, 
      contributions, 
      loading,
      addInvestment,
      updateInvestment,
      deleteInvestment,
      addContribution,
      calculateInvestmentYield
    }}>
      {children}
    </InvestmentContext.Provider>
  );
}

export function useInvestments() {
  const context = useContext(InvestmentContext);
  if (context === undefined) {
    throw new Error("useInvestments must be used within an InvestmentProvider");
  }
  return context;
}
