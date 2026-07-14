import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Receivable } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

interface ReceivablesContextType {
  receivables: Receivable[];
  loading: boolean;
}

const ReceivablesContext = createContext<ReceivablesContextType | undefined>(undefined);

export function ReceivablesProvider({ children }: { children: ReactNode }) {
  const [receivables, setReceivables] = useState<Receivable[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "receivables"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc")
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const receivablesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Receivable));
          setReceivables(receivablesData);
          setLoading(false);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "receivables");
          }
        });
      } else {
        setReceivables([]);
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
    <ReceivablesContext.Provider value={{ receivables, loading }}>
      {children}
    </ReceivablesContext.Provider>
  );
}

export function useReceivables() {
  const context = useContext(ReceivablesContext);
  if (context === undefined) {
    throw new Error("useReceivables must be used within a ReceivablesProvider");
  }
  return context;
}
