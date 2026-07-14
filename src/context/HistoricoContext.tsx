import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { TransactionHistory } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy, limit } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

interface HistoricoContextType {
  history: TransactionHistory[];
  loading: boolean;
}

const HistoricoContext = createContext<HistoricoContextType | undefined>(undefined);

export function HistoricoProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<TransactionHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "transactionHistory"),
          where("userId", "==", user.uid),
          orderBy("timestamp", "desc"),
          limit(100)
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const historyData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as TransactionHistory));
          setHistory(historyData);
          setLoading(false);
        });
      } else {
        setHistory([]);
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
    <HistoricoContext.Provider value={{ history, loading }}>
      {children}
    </HistoricoContext.Provider>
  );
}

export function useHistorico() {
  const context = useContext(HistoricoContext);
  if (context === undefined) {
    throw new Error("useHistorico must be used within a HistoricoProvider");
  }
  return context;
}
