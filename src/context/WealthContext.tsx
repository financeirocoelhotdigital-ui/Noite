import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { WealthItem, WealthAssetType, WealthEvolution, WealthEvolutionType, Construction, ConstructionStep } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/firebase";
import { wealthModule } from "../modules/wealthModule";
import { constructionModule } from "../modules/constructionModule";
import { deleteWealthImage } from "../lib/storage";

interface WealthContextType {
  wealth: WealthItem[];
  loading: boolean;
  addWealthItem: (item: Omit<WealthItem, "id" | "userId" | "createdAt">) => Promise<string>;
  updateWealthItem: (id: string, item: Partial<WealthItem>) => Promise<void>;
  updateWealthValue: (id: string, newValue: number) => Promise<void>;
  getEvolutions: (wealthItemId: string) => Promise<WealthEvolution[]>;
  getAllEvolutions: () => Promise<WealthEvolution[]>;
  evolveWealthItem: (id: string, evolutionData: {
    value: number,
    type: WealthEvolutionType,
    description: string,
    date: string,
    addToAssetValue?: boolean,
    newType?: WealthAssetType,
    newName?: string,
    accountId?: string,
    tags?: string[]
  }) => Promise<void>;
  sellWealthItem: (id: string, saleData: { 
    saleValue: number, 
    saleDate: string, 
    accountId: string, 
    notes?: string 
  }) => Promise<void>;
  deleteWealthItem: (id: string) => Promise<void>;
  deleteEvolution: (evolutionId: string, wealthItemId: string) => Promise<void>;
  // Construction
  getConstructions: (wealthItemId: string) => Promise<Construction[]>;
  startConstruction: (wealthItemId: string, name: string, targetValue?: number, plannedSteps?: number) => Promise<string>;
  getConstructionSteps: (constructionId: string) => Promise<ConstructionStep[]>;
  addConstructionStep: (constructionId: string, stepData: Omit<ConstructionStep, 'id' | 'userId' | 'constructionId' | 'createdAt'>) => Promise<string>;
  updateConstructionStep: (stepId: string, constructionId: string, updates: Partial<ConstructionStep>) => Promise<void>;
  deleteConstructionStep: (stepId: string, constructionId: string) => Promise<void>;
}

const WealthContext = createContext<WealthContextType | undefined>(undefined);

export function WealthProvider({ children }: { children: ReactNode }) {
  const [wealth, setWealth] = useState<WealthItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      if (user) {
        const q = query(collection(db, "wealth"), where("userId", "==", user.uid));
        unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as WealthItem));
          setWealth(data);
          setLoading(false);
        }, (error) => {
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "wealth");
          }
        });
      } else {
        setWealth([]);
        setLoading(false);
        unsubscribeSnapshot = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  const addWealthItem = async (item: Omit<WealthItem, "id" | "userId" | "createdAt">) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await wealthModule.addWealthItem({
      ...item,
      userId: auth.currentUser.uid,
      createdAt: new Date().toISOString()
    });
  };

  const updateWealthItem = async (id: string, item: Partial<WealthItem>) => {
    await wealthModule.updateWealthItem(id, item);
  };

  const sellWealthItem = async (id: string, saleData: { 
    saleValue: number, 
    saleDate: string, 
    accountId: string, 
    notes?: string 
  }) => {
    const item = wealth.find(i => i.id === id);
    if (!item) throw new Error(`Item not found: ${id}`);
    await wealthModule.sellWealthItem(id, saleData, item);
  };

  const updateWealthValue = async (id: string, newValue: number) => {
    const item = wealth.find(i => i.id === id);
    if (!item) throw new Error(`Item not found: ${id}`);
    await wealthModule.evolveWealthItem(id, {
      value: newValue,
      type: "ajuste",
      description: "Atualização manual de valor",
      date: new Date().toISOString()
    }, item);
  };

  const getEvolutions = async (wealthItemId: string) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await wealthModule.getEvolutions(wealthItemId, auth.currentUser.uid);
  };

  const getAllEvolutions = async () => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await wealthModule.getAllEvolutions(auth.currentUser.uid);
  };

  const evolveWealthItem = async (id: string, evolutionData: {
    value: number,
    type: WealthEvolutionType,
    description: string,
    date: string,
    addToAssetValue?: boolean,
    newType?: WealthAssetType,
    newName?: string,
    accountId?: string,
    tags?: string[]
  }) => {
    const item = wealth.find(i => i.id === id);
    if (!item) throw new Error(`Item not found: ${id}`);
    await wealthModule.evolveWealthItem(id, evolutionData, item);
  };

  const deleteWealthItem = async (id: string) => {
    const item = wealth.find(i => i.id === id);
    if (item?.imageUrl && item.imageUrl.includes("firebasestorage")) {
      await deleteWealthImage(item.imageUrl);
    }
    await wealthModule.deleteWealthItem(id);
  };

  const deleteEvolution = async (evolutionId: string, wealthItemId: string) => {
    const item = wealth.find(i => i.id === wealthItemId);
    if (!item) throw new Error(`Item not found: ${wealthItemId}`);
    await wealthModule.deleteEvolution(evolutionId, wealthItemId, item);
  };

  const getConstructions = async (wealthItemId: string) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await constructionModule.getConstructions(wealthItemId, auth.currentUser.uid);
  };

  const startConstruction = async (wealthItemId: string, name: string, targetValue?: number, plannedSteps?: number) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await constructionModule.startConstruction({
      userId: auth.currentUser.uid,
      wealthItemId,
      name,
      status: "em_andamento",
      progress: 0,
      totalInvested: 0,
      targetValue,
      plannedSteps,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  };

  const getConstructionSteps = async (constructionId: string) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    return await constructionModule.getSteps(constructionId, auth.currentUser.uid);
  };

  const recalculateConstructionProgress = async (constructionId: string) => {
    if (!auth.currentUser) return;
    
    const construction = await constructionModule.getConstruction(constructionId);
    if (!construction) return;

    const steps = await constructionModule.getSteps(constructionId, auth.currentUser.uid);
    const completedSteps = steps.filter(s => s.status === 'concluido');
    const totalInvested = completedSteps.reduce((acc, s) => acc + s.value, 0);
    
    let progress = 0;

    if (construction.targetValue && construction.targetValue > 0) {
      // Financial Progress
      progress = (totalInvested / construction.targetValue) * 100;
    } else if (construction.plannedSteps && construction.plannedSteps > 0) {
      // Progress by Planned Steps
      progress = (completedSteps.length / construction.plannedSteps) * 100;
    } else if (steps.length > 0) {
      // Fallback to current steps progress
      progress = (completedSteps.length / steps.length) * 100;
    }

    // Cap progress at 100% for the status logic, but we can allow it to be higher in data if needed
    // However, the request says "travar em 100%" or "permitir passar". 
    // Usually for UI bars we cap at 100, but for data we can keep real value.
    // Let's cap at 100 for the 'concluida' status trigger.
    const cappedProgress = Math.min(progress, 100);
    
    await constructionModule.updateConstruction(constructionId, { 
      progress: Math.min(progress, 100), // UI usually expects 0-100
      totalInvested,
      status: cappedProgress === 100 ? 'concluida' : 'em_andamento'
    });

    return { progress, totalInvested, steps };
  };

  const addConstructionStep = async (constructionId: string, stepData: Omit<ConstructionStep, 'id' | 'userId' | 'constructionId' | 'createdAt'>) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    const stepId = await constructionModule.addStep({
      ...stepData,
      userId: auth.currentUser.uid,
      constructionId,
      createdAt: new Date().toISOString()
    });

    await recalculateConstructionProgress(constructionId);
    return stepId;
  };

  const updateConstructionStep = async (stepId: string, constructionId: string, updates: Partial<ConstructionStep>) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    
    const stepsBefore = await constructionModule.getSteps(constructionId, auth.currentUser.uid);
    const stepBefore = stepsBefore.find(s => s.id === stepId);
    
    await constructionModule.updateStep(stepId, updates);
    
    const result = await recalculateConstructionProgress(constructionId);
    
    if (result) {
      const { progress, steps: stepsAfter } = result;
      const stepAfter = stepsAfter.find(s => s.id === stepId);
      
      if (stepAfter) {
        const construction = await constructionModule.getConstruction(constructionId);
        const wealthItemId = construction?.wealthItemId || "";

        if (updates.status === 'concluido' && stepBefore?.status !== 'concluido' && wealthItemId) {
          await evolveWealthItem(wealthItemId, {
            value: stepAfter.value,
            type: "investimento",
            description: `Etapa concluída: ${stepAfter.name}`,
            date: stepAfter.date,
            addToAssetValue: true
          });

          if (progress === 100) {
            await evolveWealthItem(wealthItemId, {
              value: 0,
              type: "transformacao",
              description: `Construção finalizada!`,
              date: stepAfter.date,
              newType: "imovel"
            });
          }
        }
      }
    }
  };

  const deleteConstructionStep = async (stepId: string, constructionId: string) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    await constructionModule.deleteStep(stepId);
    await recalculateConstructionProgress(constructionId);
  };

  return (
    <WealthContext.Provider value={{ 
      wealth, 
      loading,
      addWealthItem,
      updateWealthItem,
      updateWealthValue,
      getEvolutions,
      getAllEvolutions,
      evolveWealthItem,
      sellWealthItem,
      deleteWealthItem,
      deleteEvolution,
      getConstructions,
      startConstruction,
      getConstructionSteps,
      addConstructionStep,
      updateConstructionStep,
      deleteConstructionStep
    }}>
      {children}
    </WealthContext.Provider>
  );
}

export function useWealth() {
  const context = useContext(WealthContext);
  if (context === undefined) {
    throw new Error("useWealth must be used within a WealthProvider");
  }
  return context;
}
