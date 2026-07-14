import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Card } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

interface CartoesContextType {
  cards: Card[];
  loading: boolean;
}

const CartoesContext = createContext<CartoesContextType | undefined>(undefined);

export function CartoesProvider({ children }: { children: ReactNode }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(
          collection(db, "cards"),
          where("userId", "==", user.uid),
          orderBy("name", "asc")
        );

        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const cardsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as Card));
          setCards(cardsData);
          setLoading(false);
        });
      } else {
        setCards([]);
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
    <CartoesContext.Provider value={{ cards, loading }}>
      {children}
    </CartoesContext.Provider>
  );
}

export function useCartoes() {
  const context = useContext(CartoesContext);
  if (context === undefined) {
    throw new Error("useCartoes must be used within a CartoesProvider");
  }
  return context;
}
