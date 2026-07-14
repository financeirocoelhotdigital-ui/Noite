import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { Account, ReconciliationHistory, Transaction } from "../types";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy, addDoc, serverTimestamp, doc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useTransacoes } from "./TransacoesContext";
import { calculateAccountBalance } from "../lib/financialCalculations";
import { conciliarConta, generateAdjustmentTransaction } from "../lib/reconciliation";

import { transacoes } from "../modules/transacoesModule";

interface ContasContextType {
  accounts: Account[];
  loading: boolean;
  reconcileAccount: (accountId: string, notes?: string) => Promise<void>;
  adjustAccountBalance: (accountId: string, difference: number) => Promise<void>;
  reconciliationHistory: ReconciliationHistory[];
}

const ContasContext = createContext<ContasContextType | undefined>(undefined);

export function ContasProvider({ children }: { children: ReactNode }) {
  const [rawAccounts, setRawAccounts] = useState<Account[]>([]);
  const [reconciliationHistory, setReconciliationHistory] = useState<ReconciliationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const { transactions } = useTransacoes();

  useEffect(() => {
    let unsubscribeAccounts: (() => void) | null = null;
    let unsubscribeHistory: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeAccounts) unsubscribeAccounts();
      if (unsubscribeHistory) unsubscribeHistory();

      if (user) {
        // Accounts listener
        const qAccounts = query(
          collection(db, "accounts"),
          where("userId", "==", user.uid),
          orderBy("name", "asc")
        );

        unsubscribeAccounts = onSnapshot(qAccounts, (snapshot) => {
          const accountsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Account));
          setRawAccounts(accountsData);
          setLoading(false);
        }, (error) => handleFirestoreError(error, OperationType.GET, "accounts"));

        // Reconciliation History listener
        const qHistory = query(
          collection(db, "reconciliationHistory"),
          where("userId", "==", user.uid),
          orderBy("date", "desc")
        );

        unsubscribeHistory = onSnapshot(qHistory, (snapshot) => {
          const historyData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as ReconciliationHistory));
          setReconciliationHistory(historyData);
        }, (error) => handleFirestoreError(error, OperationType.GET, "reconciliationHistory"));
      } else {
        setRawAccounts([]);
        setReconciliationHistory([]);
        setLoading(false);
        unsubscribeAccounts = null;
        unsubscribeHistory = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeAccounts) unsubscribeAccounts();
      if (unsubscribeHistory) unsubscribeHistory();
    };
  }, []);

  const accounts = useMemo(() => {
    return rawAccounts.map(acc => ({
      ...acc,
      balance: calculateAccountBalance(acc, transactions)
    }));
  }, [rawAccounts, transactions]);

  const reconcileAccount = async (accountId: string, notes?: string) => {
    const account = accounts.find(a => a.id === accountId);
    if (!account || !auth.currentUser) return;

    const result = conciliarConta(account, transactions);
    
    const history: Partial<ReconciliationHistory> = {
      userId: auth.currentUser.uid,
      accountId,
      date: new Date().toISOString(),
      calculatedBalance: result.calculatedBalance,
      storedBalance: result.storedBalance,
      difference: result.difference,
      notes,
      status: result.isBalanced ? "success" : "divergence"
    };

    await addDoc(collection(db, "reconciliationHistory"), history);
    
    // Update account last reconciliation date
    await updateDoc(doc(db, "accounts", accountId), {
      lastReconciliation: new Date().toISOString()
    });
  };

  const adjustAccountBalance = async (accountId: string, difference: number) => {
    if (!auth.currentUser) return;
    const adjustment = generateAdjustmentTransaction(auth.currentUser.uid, accountId, difference);
    await transacoes.registrarTransacao(adjustment as any);
    
    // Update history if exists for today
    const latestHistory = reconciliationHistory.find(h => h.accountId === accountId);
    if (latestHistory && latestHistory.status === "divergence") {
      await updateDoc(doc(db, "reconciliationHistory", latestHistory.id), {
        status: "adjusted"
      });
    }
  };

  return (
    <ContasContext.Provider value={{ 
      accounts, 
      loading, 
      reconcileAccount, 
      adjustAccountBalance,
      reconciliationHistory 
    }}>
      {children}
    </ContasContext.Provider>
  );
}

export function useContas() {
  const context = useContext(ContasContext);
  if (context === undefined) {
    throw new Error("useContas must be used within a ContasProvider");
  }
  return context;
}
