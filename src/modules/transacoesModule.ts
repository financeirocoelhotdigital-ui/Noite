import { db, auth } from "../lib/firebase";
import { doc, getDoc, setDoc, deleteDoc, collection, addDoc, updateDoc, runTransaction } from "firebase/firestore";
import { Transaction } from "../types";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { contas } from "./contasModule";
import { cartoes } from "./cartoesModule";
import { cleanData } from "../lib/utils";

export const transacoes = {
  async registrarTransacao(transactionData: Omit<Transaction, 'id'>) {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return null;

      const cleanTransactionData = cleanData(transactionData);
      const { calculateInstallments, syncInvoice } = await import("../lib/creditCardUtils");
      const transactionRef = doc(collection(db, "transactions"));
      
      await runTransaction(db, async (transaction) => {
        if (cleanTransactionData.installment && cleanTransactionData.cardId && cleanTransactionData.totalInstallments) {
          const cardRef = doc(db, "cards", cleanTransactionData.cardId);
          const cardSnap = await transaction.get(cardRef);
          if (!cardSnap.exists()) throw new Error("Card not found");
          
          const card = cardSnap.data();
          const installmentsData = calculateInstallments(
            cleanTransactionData.value, 
            cleanTransactionData.totalInstallments, 
            new Date(cleanTransactionData.date), 
            card.closingDay
          );
          
          const groupId = doc(collection(db, "transactions")).id;
          
          // Hold installment data for writes
          const installmentsToWrite: { ref: any, data: any }[] = [];
          for (const inst of installmentsData) {
            const instRef = doc(collection(db, "transactions"));
            const instData = {
              ...cleanTransactionData,
              id: instRef.id,
              userId: uid,
              value: inst.value,
              currentInstallment: inst.installmentNumber,
              totalInstallments: cleanTransactionData.totalInstallments,
              installmentGroupId: groupId,
              billingMonth: inst.month,
              billingYear: inst.year,
              date: new Date(inst.year, inst.month, new Date(cleanTransactionData.date).getDate()).toISOString()
            };
            installmentsToWrite.push({ ref: instRef, data: instData });
          }

          // Writes
          for (const item of installmentsToWrite) {
            transaction.set(item.ref, item.data);
            await syncInvoice(uid, cleanTransactionData.cardId, item.data.billingMonth, item.data.billingYear, item.data.value, card.closingDay, card.dueDay, transaction, item.ref.id);
          }
          
          transaction.update(cardRef, { 
            usedLimit: card.usedLimit + cleanTransactionData.value 
          });

        } else {
          // Standard transaction (or transfer)
          // 1. Perform ALL Reads first
          let cardSnap: any = null;
          let cardRef: any = null;
          if (cleanTransactionData.cardId && cleanTransactionData.type === 'expense') {
            cardRef = doc(db, "cards", cleanTransactionData.cardId);
            cardSnap = await transaction.get(cardRef);
          }

          let accSnap: any = null;
          let accRef: any = null;
          if (cleanTransactionData.accountId) {
            accRef = doc(db, "accounts", cleanTransactionData.accountId);
            accSnap = await transaction.get(accRef);
          }

          let toAccSnap: any = null;
          let toAccRef: any = null;
          if (cleanTransactionData.toAccountId) {
            toAccRef = doc(db, "accounts", cleanTransactionData.toAccountId);
            toAccSnap = await transaction.get(toAccRef);
          }

          // 2. Perform ALL Writes next
          const newTransaction = { ...cleanTransactionData, id: transactionRef.id, userId: uid };
          transaction.set(transactionRef, newTransaction);
          
          if (cardSnap && cardSnap.exists() && cardRef) {
            transaction.update(cardRef, {
              usedLimit: cardSnap.data().usedLimit + cleanTransactionData.value
            });
            
            const { getBillingPeriod, syncInvoice } = await import("../lib/creditCardUtils");
            const card = cardSnap.data();
            const period = getBillingPeriod(new Date(cleanTransactionData.date), card.closingDay);
            await syncInvoice(uid, cleanTransactionData.cardId, period.month, period.year, cleanTransactionData.value, card.closingDay, card.dueDay, transaction, transactionRef.id);
          }

          // Atomically update account balances
          if (cleanTransactionData.type === 'income' && accSnap && accSnap.exists() && accRef) {
            transaction.update(accRef, {
              balance: (accSnap.data().balance || 0) + cleanTransactionData.value
            });
          } else if (cleanTransactionData.type === 'expense' && accSnap && accSnap.exists() && accRef) {
            transaction.update(accRef, {
              balance: (accSnap.data().balance || 0) - cleanTransactionData.value
            });
          } else if (cleanTransactionData.type === 'transfer') {
            if (accSnap && accSnap.exists() && accRef) {
              transaction.update(accRef, {
                balance: (accSnap.data().balance || 0) - cleanTransactionData.value
              });
            }
            if (toAccSnap && toAccSnap.exists() && toAccRef) {
              transaction.update(toAccRef, {
                balance: (toAccSnap.data().balance || 0) + cleanTransactionData.value
              });
            }
          }
        }
      });

      // Recalculate account balances in background (wrapped in silent catch)
      try {
        if (transactionData.accountId) {
          await contas.recalcularSaldo(transactionData.accountId);
        }
        if (transactionData.toAccountId) {
          await contas.recalcularSaldo(transactionData.toAccountId);
        }
      } catch (err) {
        console.warn("Background balance recalculation failed gracefully:", err);
      }
      
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "transactions");
      throw error;
    }
  },

  async deletarTransacao(transaction: Transaction) {
    try {
      await runTransaction(db, async (dbTransaction) => {
        const transactionRef = doc(db, "transactions", transaction.id);
        
        // 1. ALL Reads first
        let cardSnap: any = null;
        let cardRef: any = null;
        if (transaction.cardId && transaction.type === 'expense') {
          cardRef = doc(db, "cards", transaction.cardId);
          cardSnap = await dbTransaction.get(cardRef);
        }

        let accSnap: any = null;
        let accRef: any = null;
        if (transaction.accountId) {
          accRef = doc(db, "accounts", transaction.accountId);
          accSnap = await dbTransaction.get(accRef);
        }

        let toAccSnap: any = null;
        let toAccRef: any = null;
        if (transaction.toAccountId) {
          toAccRef = doc(db, "accounts", transaction.toAccountId);
          toAccSnap = await dbTransaction.get(toAccRef);
        }

        // 2. ALL Writes next
        if (cardSnap && cardSnap.exists() && cardRef) {
          dbTransaction.update(cardRef, {
            usedLimit: cardSnap.data().usedLimit - transaction.value
          });
        }

        if (transaction.type === 'income' && accSnap && accSnap.exists() && accRef) {
          dbTransaction.update(accRef, {
            balance: (accSnap.data().balance || 0) - transaction.value
          });
        } else if (transaction.type === 'expense' && accSnap && accSnap.exists() && accRef) {
          dbTransaction.update(accRef, {
            balance: (accSnap.data().balance || 0) + transaction.value
          });
        } else if (transaction.type === 'transfer') {
          if (accSnap && accSnap.exists() && accRef) {
            dbTransaction.update(accRef, {
              balance: (accSnap.data().balance || 0) + transaction.value
            });
          }
          if (toAccSnap && toAccSnap.exists() && toAccRef) {
            dbTransaction.update(toAccRef, {
              balance: (toAccSnap.data().balance || 0) - transaction.value
            });
          }
        }

        dbTransaction.delete(transactionRef);
      });

      // Recalculate balances in background safely
      try {
        if (transaction.accountId) {
          await contas.recalcularSaldo(transaction.accountId);
        }
        if (transaction.toAccountId) {
          await contas.recalcularSaldo(transaction.toAccountId);
        }
      } catch (err) {
        console.warn("Background balance recalculation failed gracefully:", err);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `transactions/${transaction.id}`);
      throw error;
    }
  },

  async atualizarTransacao(transactionId: string, newData: Partial<Transaction>, oldData: Transaction) {
    try {
      const cleanNewData = cleanData(newData);
      
      await runTransaction(db, async (transaction) => {
        const transactionRef = doc(db, "transactions", transactionId);
        
        // 1. ALL Reads first
        let oldCardSnap: any = null;
        let oldCardRef: any = null;
        if (oldData.cardId && oldData.type === 'expense') {
          oldCardRef = doc(db, "cards", oldData.cardId);
          oldCardSnap = await transaction.get(oldCardRef);
        }
        
        let newCardSnap: any = null;
        let newCardRef: any = null;
        if (cleanNewData.cardId && (cleanNewData.type === 'expense' || (!cleanNewData.type && oldData.type === 'expense'))) {
          newCardRef = doc(db, "cards", cleanNewData.cardId);
          newCardSnap = await transaction.get(newCardRef);
        }

        // Calculate account balance change accumulator
        const accountBalanceChanges: Record<string, number> = {};

        // Revert old transaction's balance effects
        if (oldData.accountId && oldData.type === 'income') {
          accountBalanceChanges[oldData.accountId] = (accountBalanceChanges[oldData.accountId] || 0) - oldData.value;
        } else if (oldData.accountId && oldData.type === 'expense') {
          accountBalanceChanges[oldData.accountId] = (accountBalanceChanges[oldData.accountId] || 0) + oldData.value;
        } else if (oldData.type === 'transfer') {
          if (oldData.accountId) {
            accountBalanceChanges[oldData.accountId] = (accountBalanceChanges[oldData.accountId] || 0) + oldData.value;
          }
          if (oldData.toAccountId) {
            accountBalanceChanges[oldData.toAccountId] = (accountBalanceChanges[oldData.toAccountId] || 0) - oldData.value;
          }
        }

        // Apply new transaction's balance effects
        const finalType = cleanNewData.type || oldData.type;
        const finalValue = cleanNewData.value !== undefined ? cleanNewData.value : oldData.value;
        const finalAccountId = cleanNewData.accountId !== undefined ? cleanNewData.accountId : oldData.accountId;
        const finalToAccountId = cleanNewData.toAccountId !== undefined ? cleanNewData.toAccountId : oldData.toAccountId;

        if (finalAccountId && finalType === 'income') {
          accountBalanceChanges[finalAccountId] = (accountBalanceChanges[finalAccountId] || 0) + finalValue;
        } else if (finalAccountId && finalType === 'expense') {
          accountBalanceChanges[finalAccountId] = (accountBalanceChanges[finalAccountId] || 0) - finalValue;
        } else if (finalType === 'transfer') {
          if (finalAccountId) {
            accountBalanceChanges[finalAccountId] = (accountBalanceChanges[finalAccountId] || 0) - finalValue;
          }
          if (finalToAccountId) {
            accountBalanceChanges[finalToAccountId] = (accountBalanceChanges[finalToAccountId] || 0) + finalValue;
          }
        }

        // Retrieve snaps for all affected accounts inside the transaction
        const affectedAccountIds = Object.keys(accountBalanceChanges);
        const accountSnaps: Record<string, any> = {};
        for (const accId of affectedAccountIds) {
          if (accId) {
            accountSnaps[accId] = await transaction.get(doc(db, "accounts", accId));
          }
        }

        // 2. ALL Writes next
        // Revert old card used limit
        if (oldCardSnap && oldCardSnap.exists() && oldCardRef) {
          transaction.update(oldCardRef, { usedLimit: oldCardSnap.data().usedLimit - oldData.value });
        }
        
        // Apply new card used limit
        if (newCardSnap && newCardSnap.exists() && newCardRef) {
          transaction.update(newCardRef, { usedLimit: newCardSnap.data().usedLimit + (cleanNewData.value || oldData.value) });
        }

        // Apply net balance updates to all affected accounts
        for (const accId of affectedAccountIds) {
          const snap = accountSnaps[accId];
          if (snap && snap.exists()) {
            const netChange = accountBalanceChanges[accId];
            transaction.update(doc(db, "accounts", accId), {
              balance: (snap.data().balance || 0) + netChange
            });
          }
        }
        
        // Update transaction document
        transaction.update(transactionRef, cleanNewData);
      });

      // Recalculate account balances in background safely
      try {
        const affectedAccountIds = new Set<string>();
        if (oldData.accountId) affectedAccountIds.add(oldData.accountId);
        if (oldData.toAccountId) affectedAccountIds.add(oldData.toAccountId);
        if (newData.accountId) affectedAccountIds.add(newData.accountId);
        if (newData.toAccountId) affectedAccountIds.add(newData.toAccountId);

        for (const accountId of affectedAccountIds) {
          await contas.recalcularSaldo(accountId);
        }
      } catch (err) {
        console.warn("Background balance recalculation failed gracefully:", err);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `transactions/${transactionId}`);
      throw error;
    }
  }
};
