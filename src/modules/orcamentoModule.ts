import { db, auth } from "../lib/firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { Budget } from "../types";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

export const orcamento = {
  async criarOrcamento(userId: string, data: Omit<Budget, 'id'>) {
    try {
      const docRef = await addDoc(collection(db, "budgets"), {
        ...data,
        userId,
        createdAt: new Date().toISOString()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "budgets");
      return null;
    }
  },

  async atualizarOrcamento(budgetId: string, data: Partial<Budget>) {
    try {
      const docRef = doc(db, "budgets", budgetId);
      await updateDoc(docRef, data);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `budgets/${budgetId}`);
      return false;
    }
  },

  async deletarOrcamento(budgetId: string) {
    try {
      await deleteDoc(doc(db, "budgets", budgetId));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `budgets/${budgetId}`);
      return false;
    }
  },

  async clonarOrcamentoMesAnterior(userId: string, currentMonth: number, currentYear: number) {
    try {
      // Find previous month
      let prevMonth = currentMonth - 1;
      let prevYear = currentYear;
      if (prevMonth < 0) {
        prevMonth = 11;
        prevYear -= 1;
      }

      const q = query(
        collection(db, "budgets"),
        where("userId", "==", userId),
        where("month", "==", prevMonth),
        where("year", "==", prevYear)
      );

      const snap = await getDocs(q);
      if (snap.empty) return false;

      // Check if current month already has budgets
      const qCurrent = query(
        collection(db, "budgets"),
        where("userId", "==", userId),
        where("month", "==", currentMonth),
        where("year", "==", currentYear)
      );
      const snapCurrent = await getDocs(qCurrent);
      if (!snapCurrent.empty) return false;

      // Clone
      const promises = snap.docs.map(d => {
        const data = d.data() as Budget;
        const newBudget: Omit<Budget, 'id'> = {
          userId,
          categoryId: data.categoryId,
          categoryName: data.categoryName,
          plannedValue: data.plannedValue,
          month: currentMonth,
          year: currentYear,
          createdAt: new Date().toISOString()
        };
        return addDoc(collection(db, "budgets"), newBudget);
      });

      await Promise.all(promises);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "budgets/clone");
      return false;
    }
  }
};
