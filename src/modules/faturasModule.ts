import { db, auth } from "../lib/firebase";
import { doc, updateDoc, increment, getDoc, setDoc, deleteDoc, collection, query, where, getDocs } from "firebase/firestore";
import { Invoice, InvoiceStatus } from "../types";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

export const faturas = {
  async adicionarItemFatura(cardId: string, month: number, year: number, amount: number) {
    if (!cardId) return;
    
    try {
      const invoicesRef = collection(db, "invoices");
      const q = query(invoicesRef, 
        where("cardId", "==", cardId),
        where("month", "==", month),
        where("year", "==", year)
      );
      
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const invoiceDoc = snap.docs[0];
        await updateDoc(doc(db, "invoices", invoiceDoc.id), {
          totalValue: increment(amount)
        });
      } else {
        // Create new invoice if not exists
        // Need to fetch card to get closing/due days
        const cardRef = doc(db, "cards", cardId);
        const cardSnap = await getDoc(cardRef);
        const cardData = cardSnap.exists() ? cardSnap.data() : null;
        
        const closingDay = cardData?.closingDay || 1;
        const dueDay = cardData?.dueDay || 10;

        const closingDate = new Date(year, month - 1, closingDay).toISOString();
        const dueDate = new Date(year, month - 1, dueDay).toISOString();

        const newInvoiceRef = doc(collection(db, "invoices"));
        const newInvoice: Omit<Invoice, 'id'> = {
          userId: auth.currentUser?.uid || "",
          cardId,
          month,
          year,
          totalValue: amount,
          paidValue: 0,
          status: 'open',
          closingDate,
          dueDate,
          createdAt: new Date().toISOString()
        };
        await setDoc(newInvoiceRef, { ...newInvoice, id: newInvoiceRef.id });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "invoices");
    }
  },

  async atualizarStatusFatura(invoiceId: string, status: InvoiceStatus) {
    try {
      const invoiceRef = doc(db, "invoices", invoiceId);
      await updateDoc(invoiceRef, { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `invoices/${invoiceId}`);
    }
  },

  async pagarFatura(invoiceId: string, accountId: string, amount: number) {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return;

      const { runTransaction } = await import("firebase/firestore");
      
      await runTransaction(db, async (transaction) => {
        const invoiceRef = doc(db, "invoices", invoiceId);
        const invoiceSnap = await transaction.get(invoiceRef);
        if (!invoiceSnap.exists()) throw new Error("Invoice not found");
        
        const invoice = invoiceSnap.data() as Invoice;
        const accountRef = doc(db, "accounts", accountId);
        const accountSnap = await transaction.get(accountRef);
        if (!accountSnap.exists()) throw new Error("Account not found");

        const cardRef = doc(db, "cards", invoice.cardId);
        const cardSnap = await transaction.get(cardRef);
        if (!cardSnap.exists()) throw new Error("Card not found");

        // Update invoice
        const currentPaid = invoice.paidValue || 0;
        const newPaidValue = currentPaid + amount;
        const newStatus: InvoiceStatus = newPaidValue >= invoice.totalValue ? 'paid' : 'partial';

        transaction.update(invoiceRef, {
          paidValue: newPaidValue,
          status: newStatus
        });

        // Update card used limit
        const currentUsed = cardSnap.data().usedLimit || 0;
        transaction.update(cardRef, {
          usedLimit: Math.max(0, currentUsed - amount)
        });

        // Create a transaction record for the payment
        const transRef = doc(collection(db, "transactions"));
        transaction.set(transRef, {
          id: transRef.id,
          userId: uid,
          value: amount,
          type: 'expense',
          category: 'Pagamento de Fatura',
          date: new Date().toISOString(),
          accountId,
          cardId: invoice.cardId,
          invoiceId,
          notes: `Pagamento de fatura - ${invoice.month}/${invoice.year}`,
          createdAt: new Date().toISOString()
        });
      });

      // Recalculate balance after transaction
      const { contas } = await import("./contasModule");
      await contas.recalcularSaldo(accountId);

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `invoices/${invoiceId}/pay`);
      return false;
    }
  }
};
