import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Reminder, UserEvent, ReminderStatus, UserEventStatus, ActionItem, ActionPriority } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy, addDoc, updateDoc, doc, deleteDoc, writeBatch } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { transacoes } from "../modules/transacoesModule";

interface ReminderContextType {
  reminders: Reminder[];
  userEvents: UserEvent[];
  loading: boolean;
  addReminder: (reminder: Omit<Reminder, "id" | "userId" | "createdAt" | "status">) => Promise<void>;
  updateReminder: (id: string, updates: Partial<Reminder>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  addUserEvent: (event: Omit<UserEvent, "id" | "userId" | "createdAt" | "status">) => Promise<void>;
  updateUserEvent: (id: string, updates: Partial<UserEvent>) => Promise<void>;
  deleteUserEvent: (id: string) => Promise<void>;
  markReminderAsDone: (id: string) => Promise<void>;
  executeReminder: (reminder: Reminder, accountId: string) => Promise<void>;
  checkOverdueEvents: () => Promise<void>;
}

const ReminderContext = createContext<ReminderContextType | undefined>(undefined);

export function ReminderProvider({ children }: { children: ReactNode }) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [userEvents, setUserEvents] = useState<UserEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeReminders: (() => void) | null = null;
    let unsubscribeEvents: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      // Limpar listeners anteriores se existirem
      if (unsubscribeReminders) unsubscribeReminders();
      if (unsubscribeEvents) unsubscribeEvents();

      if (user) {
        const remindersQuery = query(
          collection(db, "reminders"),
          where("userId", "==", user.uid),
          orderBy("date", "asc")
        );

        unsubscribeReminders = onSnapshot(remindersQuery, (snapshot) => {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Reminder));
          setReminders(data);
        }, (error) => {
          // Só reportar erro se o usuário ainda estiver autenticado
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "reminders");
          }
        });

        const eventsQuery = query(
          collection(db, "user_events"),
          where("userId", "==", user.uid),
          orderBy("dateInicio", "asc")
        );

        unsubscribeEvents = onSnapshot(eventsQuery, (snapshot) => {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserEvent));
          setUserEvents(data);
          setLoading(false);
        }, (error) => {
          // Só reportar erro se o usuário ainda estiver autenticado
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, "user_events");
          }
        });
      } else {
        setReminders([]);
        setUserEvents([]);
        setLoading(false);
        unsubscribeReminders = null;
        unsubscribeEvents = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeReminders) unsubscribeReminders();
      if (unsubscribeEvents) unsubscribeEvents();
    };
  }, []);

  const addReminder = async (reminderData: Omit<Reminder, "id" | "userId" | "createdAt" | "status">) => {
    if (!auth.currentUser) return;
    try {
      const newReminder = {
        ...reminderData,
        userId: auth.currentUser.uid,
        status: "ativo" as ReminderStatus,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, "reminders"), newReminder);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "reminders");
    }
  };

  const updateReminder = async (id: string, updates: Partial<Reminder>) => {
    try {
      await updateDoc(doc(db, "reminders", id), { ...updates, updatedAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "reminders");
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await deleteDoc(doc(db, "reminders", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, "reminders");
    }
  };

  const addUserEvent = async (eventData: Omit<UserEvent, "id" | "userId" | "createdAt" | "status">) => {
    if (!auth.currentUser) return;
    try {
      const newEvent = {
        ...eventData,
        userId: auth.currentUser.uid,
        status: "pendente" as UserEventStatus,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, "user_events"), newEvent);

      // Integration with Action Plan: generate task
      await addDoc(collection(db, "actionItems"), {
        userId: auth.currentUser.uid,
        title: `Compromisso: ${eventData.name}`,
        description: `Evento agendado para ${new Date(eventData.dateInicio).toLocaleDateString()}.`,
        why: "Organização e pontualidade financeira.",
        priority: "importante" as ActionPriority,
        status: "pendente",
        type: "outro",
        executable: false,
        impact: "Garante que você não esqueça compromissos importantes.",
        createdAt: new Date().toISOString()
      });

    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "user_events");
    }
  };

  const updateUserEvent = async (id: string, updates: Partial<UserEvent>) => {
    try {
      await updateDoc(doc(db, "user_events", id), { ...updates, updatedAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "user_events");
    }
  };

  const deleteUserEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, "user_events", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, "user_events");
    }
  };

  const markReminderAsDone = async (id: string) => {
    await updateReminder(id, { status: "concluido" });
  };

  const executeReminder = async (reminder: Reminder, accountId: string) => {
    if (!auth.currentUser || !reminder.actionData) return;

    try {
      // Create transaction
      await transacoes.registrarTransacao({
        userId: auth.currentUser.uid,
        title: reminder.title,
        value: reminder.actionData.value || 0,
        type: reminder.actionData.transactionType || "expense",
        category: reminder.actionData.category || "Outros",
        accountId: accountId,
        date: new Date().toISOString(),
        description: reminder.description || `Execução do lembrete: ${reminder.title}`,
        emotion: "racional",
        reconciled: false,
        createdAt: new Date().toISOString()
      } as any);

      // Mark as done
      await markReminderAsDone(reminder.id);

      // If recurrent, create next one
      if (reminder.recurrent && reminder.frequency) {
        const nextDate = new Date(reminder.date);
        if (reminder.frequency === "diario") nextDate.setDate(nextDate.getDate() + 1);
        else if (reminder.frequency === "semanal") nextDate.setDate(nextDate.getDate() + 7);
        else if (reminder.frequency === "mensal") nextDate.setMonth(nextDate.getMonth() + 1);

        await addReminder({
          ...reminder,
          date: nextDate.toISOString(),
          status: "ativo"
        } as any);
      }
    } catch (error) {
      console.error("Error executing reminder:", error);
    }
  };

  const checkOverdueEvents = async () => {
    if (!auth.currentUser) return;
    const today = new Date();
    const batch = writeBatch(db);
    let hasChanges = false;

    userEvents.forEach(event => {
      if (event.status === "pendente") {
        const startDate = new Date(event.dateInicio);
        if (startDate < today) {
          batch.update(doc(db, "user_events", event.id), { status: "atrasado" });
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      await batch.commit();
    }
  };

  return (
    <ReminderContext.Provider value={{ 
      reminders, userEvents, loading, 
      addReminder, updateReminder, deleteReminder,
      addUserEvent, updateUserEvent, deleteUserEvent,
      markReminderAsDone, executeReminder, checkOverdueEvents
    }}>
      {children}
    </ReminderContext.Provider>
  );
}

export function useReminders() {
  const context = useContext(ReminderContext);
  if (context === undefined) {
    throw new Error("useReminders must be used within a ReminderProvider");
  }
  return context;
}
