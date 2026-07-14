import React, { useState } from "react";
import { Subscription } from "../types";
import { formatCurrency, cn } from "../lib/utils";
import { Repeat, Plus, MoreVertical, AlertCircle, Trash2, Edit2, Calendar, CreditCard, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { db, auth } from "../lib/firebase";
import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

interface SubscriptionsProps {
  subscriptions: Subscription[];
}

const Subscriptions: React.FC<SubscriptionsProps> = ({ subscriptions }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  
  const totalMonthly = subscriptions.reduce((acc, sub) => {
    if (sub.billingCycle === "mensal") return acc + sub.value;
    return acc + (sub.value / 12);
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">Assinaturas</h1>
          <p className="text-sm text-gray-500">Gestão de gastos recorrentes</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-green text-primary-dark rounded-xl font-bold shadow-lg shadow-primary-green/20 hover:bg-primary-green/90 transition-all active:scale-95"
        >
          <Plus size={18} />
          <span>Nova Assinatura</span>
        </button>
      </div>

      <AnimatePresence>
        {isAdding && <SubscriptionForm onClose={() => setIsAdding(false)} />}
        {editingSubscription && <SubscriptionForm onClose={() => setEditingSubscription(null)} initialData={editingSubscription} />}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-4xl p-8 border border-gray-100 premium-shadow relative overflow-hidden">
            <div className="relative z-10">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Custo Mensal Estimado</span>
              <h2 className="mt-2 text-4xl font-black text-primary-dark">{formatCurrency(totalMonthly)}</h2>
              <p className="mt-2 text-sm text-gray-500">Soma de todas as assinaturas mensais e média das anuais.</p>
            </div>
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary-green/10 rounded-full blur-3xl"></div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-primary-dark px-2">Suas Assinaturas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {subscriptions.map((sub) => (
                <motion.div 
                  key={sub.id}
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-3xl border border-gray-100 premium-shadow flex flex-col gap-4 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-primary-green/10 group-hover:text-primary-dark transition-colors">
                        <Repeat size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-primary-dark">{sub.name}</h4>
                        <p className="text-xs text-gray-500 capitalize">{sub.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => setEditingSubscription(sub)}
                        className="p-2 text-gray-400 hover:text-primary-green"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={async () => {
                          if (confirm(`Deseja cancelar a assinatura de ${sub.name}?`)) {
                            try {
                              await deleteDoc(doc(db, "subscriptions", sub.id));
                            } catch (error) {
                              handleFirestoreError(error, OperationType.DELETE, `subscriptions/${sub.id}`);
                            }
                          }
                        }}
                        className="p-2 text-gray-400 hover:text-rose-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Valor</p>
                      <p className="text-sm font-bold text-gray-900">{formatCurrency(sub.value)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Próxima Cobrança</p>
                      <p className="text-sm font-bold text-primary-green">{sub.nextBilling}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
                  {subscriptions.length === 0 && (
                <div className="col-span-full py-12 text-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                  <Repeat className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500 font-medium">Nenhuma assinatura cadastrada ainda.</p>
                  <button 
                    onClick={() => setIsAdding(true)}
                    className="mt-4 text-blue-600 font-bold hover:underline"
                  >
                    Adicionar primeira assinatura
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-primary-dark rounded-4xl p-6 text-white">
            <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
              <AlertCircle size={16} className="text-orange-500" />
              Insights de Assinaturas
            </h3>
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gray-800 border border-gray-700">
                <p className="text-xs text-gray-300 leading-relaxed font-medium">
                  Você possui 3 assinaturas de streaming. Considere unificar ou cancelar as menos usadas para economizar R$ 85,00/mês.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-gray-800 border border-gray-700">
                <p className="text-xs text-gray-300 leading-relaxed font-medium">
                  Sua assinatura anual da Academia vence em 15 dias. Prepare-se para o desembolso de R$ 1.200,00.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-4xl p-6 border border-gray-100 premium-shadow">
            <h3 className="text-sm font-bold text-primary-dark mb-4">Calendário de Cobranças</h3>
            <div className="space-y-3">
              {[
                { name: "Netflix", date: "Dia 05", value: 55.90 },
                { name: "Spotify", date: "Dia 12", value: 21.90 },
                { name: "Academia", date: "Dia 20", value: 120.00 },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-green/10 flex items-center justify-center text-primary-dark">
                      <Calendar size={14} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-primary-dark">{item.name}</p>
                      <p className="text-[10px] text-gray-500">{item.date}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-primary-dark">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function SubscriptionForm({ onClose, initialData }: { onClose: () => void, initialData?: Subscription }) {
  const [name, setName] = useState(initialData?.name || "");
  const [value, setValue] = useState(initialData?.value.toString() || "");
  const [category, setCategory] = useState(initialData?.category || "streaming");
  const [billingCycle, setBillingCycle] = useState<"mensal" | "anual">(initialData?.billingCycle || "mensal");
  const [nextBilling, setNextBilling] = useState(initialData?.nextBilling || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !value || !nextBilling) return;

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      if (initialData) {
        await updateDoc(doc(db, "subscriptions", initialData.id), {
          name,
          value: parseFloat(value),
          category,
          billingCycle,
          nextBilling,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, "subscriptions"), {
          userId: uid,
          name,
          value: parseFloat(value),
          category,
          billingCycle,
          nextBilling,
          status: "active",
          createdAt: new Date().toISOString()
        });
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, initialData ? OperationType.UPDATE : OperationType.WRITE, initialData ? `subscriptions/${initialData.id}` : "subscriptions");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="w-full max-w-lg rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold">{initialData ? "Editar Assinatura" : "Nova Assinatura"}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Nome do Serviço</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="Ex: Netflix, Spotify" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor</label>
              <input type="number" step="0.01" required value={value} onChange={e => setValue(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="R$ 0,00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Ciclo</label>
              <select value={billingCycle} onChange={e => setBillingCycle(e.target.value as any)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm">
                <option value="mensal">Mensal</option>
                <option value="anual">Anual</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Categoria</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm">
                <option value="streaming">Streaming</option>
                <option value="software">Software / SaaS</option>
                <option value="saude">Saúde / Academia</option>
                <option value="educacao">Educação</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Próxima Cobrança</label>
              <input type="date" required value={nextBilling} onChange={e => setNextBilling(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" />
            </div>
          </div>

          <button type="submit" className="w-full rounded-2xl bg-primary-dark py-4 font-bold text-white shadow-xl shadow-primary-dark/10 active:scale-95 transition-transform">Salvar Assinatura</button>
        </form>
      </motion.div>
    </div>
  );
}

export default Subscriptions;
