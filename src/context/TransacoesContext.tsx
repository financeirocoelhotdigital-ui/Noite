import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Transaction } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy, limit } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

interface TransacoesContextType {
  transactions: Transaction[];
  loading: boolean;
}

const TransacoesContext = createContext<TransacoesContextType | undefined>(undefined);

export function TransacoesProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "transactions"),
          where("userId", "==", user.uid),
          orderBy("date", "desc")
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const transactionsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Transaction));
          setTransactions(transactionsData);
          setLoading(false);
        });
      } else {
        setTransactions([]);
        setLoading(false);
        unsubscribeSnapshot = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  return (
    <TransacoesContext.Provider value={{ transactions, loading }}>
      {children}
    </TransacoesContext.Provider>
  );
}

export function useTransacoes() {
  const context = useContext(TransacoesContext);
  if (context === undefined) {
    throw new Error("useTransacoes must be used within a TransacoesProvider");
  }
  return context;
}
