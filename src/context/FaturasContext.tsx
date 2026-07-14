import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Invoice } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

interface FaturasContextType {
  invoices: Invoice[];
  loading: boolean;
}

const FaturasContext = createContext<FaturasContextType | undefined>(undefined);

export function FaturasProvider({ children }: { children: ReactNode }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "invoices"),
          where("userId", "==", user.uid),
          orderBy("year", "desc"),
          orderBy("month", "desc")
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const invoicesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Invoice));
          setInvoices(invoicesData);
          setLoading(false);
        });
      } else {
        setInvoices([]);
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
    <FaturasContext.Provider value={{ invoices, loading }}>
      {children}
    </FaturasContext.Provider>
  );
}

export function useFaturas() {
  const context = useContext(FaturasContext);
  if (context === undefined) {
    throw new Error("useFaturas must be used within a FaturasProvider");
  }
  return context;
}
