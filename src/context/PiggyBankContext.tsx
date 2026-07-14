import React, { createContext, useContext, useState, useEffect } from "react";
import { db, auth } from "../lib/firebase";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { PiggyBank } from "../types";
import { piggyBankModule } from "../modules/piggyBankModule";

interface PiggyBankContextType {
  piggyBanks: PiggyBank[];
  loading: boolean;
  createPiggyBank: (data: Omit<PiggyBank, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'history'>) => Promise<string | null>;
  updatePiggyBank: (id: string, data: Partial<PiggyBank>) => Promise<boolean>;
  deletePiggyBank: (id: string) => Promise<boolean>;
  addMoney: (piggyBankId: string, value: number, accountId?: string, description?: string) => Promise<boolean>;
  withdrawMoney: (piggyBankId: string, value: number, accountId?: string, description?: string) => Promise<boolean>;
}

const PiggyBankContext = createContext<PiggyBankContextType | undefined>(undefined);

export function PiggyBankProvider({ children }: { children: React.ReactNode }) {
  const [piggyBanks, setPiggyBanks] = useState<PiggyBank[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setPiggyBanks([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "piggyBanks"),
      where("userId", "==", uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const banks = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PiggyBank[];
      setPiggyBanks(banks);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const createPiggyBank = async (data: Omit<PiggyBank, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'history'>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    return piggyBankModule.criarCofrinho(uid, data);
  };

  const updatePiggyBank = (id: string, data: Partial<PiggyBank>) => piggyBankModule.atualizarCofrinho(id, data);
  const deletePiggyBank = (id: string) => piggyBankModule.deletarCofrinho(id);
  const addMoney = (piggyBankId: string, value: number, accountId?: string, description?: string) => 
    piggyBankModule.adicionarDinheiro(piggyBankId, value, accountId, description);
  const withdrawMoney = (piggyBankId: string, value: number, accountId?: string, description?: string) => 
    piggyBankModule.retirarDinheiro(piggyBankId, value, accountId, description);

  return (
    <PiggyBankContext.Provider value={{
      piggyBanks,
      loading,
      createPiggyBank,
      updatePiggyBank,
      deletePiggyBank,
      addMoney,
      withdrawMoney
    }}>
      {children}
    </PiggyBankContext.Provider>
  );
}

export function usePiggyBanks() {
  const context = useContext(PiggyBankContext);
  if (context === undefined) {
    throw new Error("usePiggyBanks must be used within a PiggyBankProvider");
  }
  return context;
}
