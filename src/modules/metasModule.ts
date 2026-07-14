import { db } from "../lib/firebase";
import { collection, addDoc, updateDoc, doc, deleteDoc, getDoc, runTransaction } from "firebase/firestore";
import { Goal, GoalContribution, Transaction, Account } from "../types";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { cleanData } from "../lib/utils";

export const metas = {
  async criarMeta(userId: string, data: Omit<Goal, 'id' | 'userId' | 'createdAt'>) {
    try {
      // Remove undefined values to avoid Firestore errors
      const cleanDataObj = cleanData(data);

      const docRef = await addDoc(collection(db, "goals"), {
        ...cleanDataObj,
        userId,
        createdAt: new Date().toISOString(),
        history: []
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "goals");
      return null;
    }
  },

  async atualizarMeta(id: string, data: Partial<Goal>) {
    try {
      // Remove undefined values
      const cleanDataObj = cleanData(data);
      await updateDoc(doc(db, "goals", id), cleanDataObj);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `goals/${id}`);
      return false;
    }
  },

  async deletarMeta(id: string) {
    try {
      await deleteDoc(doc(db, "goals", id));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `goals/${id}`);
      return false;
    }
  },

  async registrarAporte(goalId: string, contribution: Omit<GoalContribution, 'id'>) {
    try {
      const goalRef = doc(db, "goals", goalId);
      const goalSnap = await getDoc(goalRef);
      
      if (!goalSnap.exists()) return false;
      
      const goal = goalSnap.data() as Goal;
      const newContribution = cleanData({
        ...contribution,
        id: Math.random().toString(36).substr(2, 9)
      }) as GoalContribution;

      await updateDoc(goalRef, {
        currentValue: (goal.currentValue || 0) + (contribution.value || 0),
        history: [...(goal.history || []), newContribution]
      });

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `goals/${goalId}/contribution`);
      return false;
    }
  },

  // Calculate monthly savings needed to reach goal by deadline
  calculateMonthlyNeeded(goal: Goal) {
    const now = new Date();
    const deadline = new Date(goal.deadline);
    const diffTime = deadline.getTime() - now.getTime();
    const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30.44));
    
    if (diffMonths <= 0) return goal.targetValue - goal.currentValue;
    
    const remaining = goal.targetValue - goal.currentValue;
    return remaining > 0 ? remaining / diffMonths : 0;
  },

  // Health indicator: green, yellow, red
  getGoalHealth(goal: Goal) {
    const now = new Date();
    const deadline = new Date(goal.deadline);
    const createdAt = new Date(goal.createdAt);
    
    const totalTime = deadline.getTime() - createdAt.getTime();
    const elapsedTime = now.getTime() - createdAt.getTime();
    
    const timeProgress = totalTime > 0 ? Math.min(1, elapsedTime / totalTime) : 1;
    const financialProgress = goal.targetValue > 0 ? goal.currentValue / goal.targetValue : 1;
    
    if (financialProgress >= timeProgress) return "verde";
    if (financialProgress >= timeProgress * 0.7) return "amarelo";
    return "vermelho";
  },

  // Automatic re-planning if behind
  async replanejarMeta(goal: Goal) {
    const monthlyNeeded = this.calculateMonthlyNeeded(goal);
    // This could be used to update a 'suggestedMonthly' field or just for display
    return monthlyNeeded;
  }
};
