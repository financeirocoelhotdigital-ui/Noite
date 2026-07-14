import React, { useState, useMemo, useEffect } from "react";
import { Card, Transaction, Invoice, Account } from "../types";
import { auth, db } from "../lib/firebase";
import { collection, query, where, orderBy, onSnapshot, runTransaction, doc } from "firebase/firestore";
import { formatCurrency, cn } from "../lib/utils";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { contas } from "../modules/contasModule";
import { cartoes } from "../modules/cartoesModule";
import { useCartoes } from "../context/CartoesContext";
import { useTransacoes } from "../context/TransacoesContext";
import { useContas } from "../context/ContasContext";
import { getBillingPeriod, formatBillingPeriod, checkInvoiceStatus } from "../lib/creditCardUtils";
import { 
  CreditCard, 
  Plus, 
  Trash2, 
  Edit2, 
  Search,
  Check,
  AlertTriangle,
  ChevronRight,
  Calendar,
  ArrowRight,
  Clock,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  MessageSquare,
  Tag,
  ChevronDown
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { BankIcon } from "./BankIcon";
import { ALL_BANKS } from "../constants/banks";

export function Cards() {
  const { cards } = useCartoes();
  const { transactions } = useTransacoes();
  const { accounts } = useContas();
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);

  return (
    <div className="space-y-8 pb-24">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-2xl font-black tracking-tighter text-primary-dark uppercase italic">Meus Cartões</h2>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Gestão de Crédito e Limites</p>
        </div>
        <button 
          onClick={() => setIsAddingCard(true)} 
          className="h-12 w-12 rounded-2xl bg-primary-lime text-primary-dark flex items-center justify-center shadow-lg shadow-primary-lime/20 active:scale-90 transition-transform"
        >
          <Plus size={24} strokeWidth={3} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {cards.map((card, index) => (
          <CardItem 
            key={card.id} 
            card={card} 
            index={index} 
            onEdit={() => setEditingCard(card)}
            onSelect={() => setSelectedCard(card)}
          />
        ))}
        {cards.length === 0 && (
          <div className="p-12 text-center rounded-[40px] bg-white border-2 border-dashed border-gray-100">
            <div className="h-16 w-16 rounded-3xl bg-gray-50 text-gray-300 flex items-center justify-center mx-auto mb-4">
              <CreditCard size={32} />
            </div>
            <h3 className="text-lg font-black text-primary-dark tracking-tight mb-2">Nenhum cartão cadastrado</h3>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest max-w-[200px] mx-auto mb-6">
              Adicione seus cartões de crédito para gerenciar faturas e limites.
            </p>
            <button 
              onClick={() => setIsAddingCard(true)}
              className="px-6 py-3 rounded-2xl bg-primary-dark text-white text-[10px] font-black uppercase tracking-widest hover:bg-primary-dark/90 transition-colors"
            >
              Adicionar Primeiro Cartão
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isAddingCard && <CardForm onClose={() => setIsAddingCard(false)} />}
        {editingCard && <CardForm onClose={() => setEditingCard(null)} initialData={editingCard} />}
        {selectedCard && (
          <CardDetails 
            card={selectedCard} 
            onClose={() => setSelectedCard(null)} 
            transactions={transactions}
            onPayInvoice={(invoice) => setPayInvoice(invoice)}
          />
        )}
        {payInvoice && (
          <PayInvoiceModal
            invoice={payInvoice}
            card={cards.find(c => c.id === payInvoice.cardId)!}
            accounts={accounts}
            onClose={() => setPayInvoice(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function CardItem({ card, index, onEdit, onSelect }: { card: Card, index: number, onEdit: () => void, onSelect: () => void }) {
  const usedPercentage = (card.usedLimit / card.limit) * 100;
  const isCritical = usedPercentage > 80;
  
  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Deseja excluir o cartão "${card.name}"?`)) {
      await cartoes.deletarCartao(card.id);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      onClick={onSelect}
      className="group relative overflow-hidden rounded-[40px] bg-primary-dark p-8 text-white shadow-xl hover:shadow-2xl transition-all cursor-pointer active:scale-[0.98]"
    >
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-3xl group-hover:bg-white/10 transition-colors" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-4">
            <BankIcon bankName={card.bank} className="h-14 w-14 shadow-2xl" />
            <div>
              <h3 className="text-2xl font-black tracking-tighter italic uppercase leading-none">{card.name}</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mt-1">{card.brand} • Final ****</p>
            </div>
          </div>
          <div className="flex gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
            <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/20 transition-all">
              <Edit2 size={18} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); handleDelete(e); }} className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-rose-500 hover:bg-rose-500/20 transition-all">
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Limite Disponível</p>
            <p className="text-3xl font-black tracking-tighter italic text-primary-lime">
              {formatCurrency(card.availableLimit ?? (card.limit - card.usedLimit))}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Limite Usado</p>
            <p className="text-3xl font-black tracking-tighter italic text-white/90">
              {formatCurrency(card.usedLimit)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
            <span className="text-white/40">Uso do Limite</span>
            <span className={cn(isCritical ? "text-rose-400" : "text-primary-lime")}>
              {usedPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden p-0.5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${usedPercentage}%` }}
              className={cn(
                "h-full rounded-full transition-colors",
                isCritical ? "bg-rose-500" : "bg-primary-lime"
              )}
            />
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between pt-6 border-t border-white/5">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">Fechamento</p>
              <p className="text-xs font-bold italic">Dia {card.closingDay}</p>
            </div>
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">Vencimento</p>
              <p className="text-xs font-bold italic">Dia {card.dueDay}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-primary-lime">
            <span className="text-[10px] font-black uppercase tracking-widest">Detalhes</span>
            <ChevronRight size={16} />
          </div>
        </div>
      </div>

      {isCritical && (
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-rose-500 text-white px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest animate-bounce shadow-lg">
          <AlertTriangle size={10} />
          Limite Crítico
        </div>
      )}
    </motion.div>
  );
}

function CardForm({ onClose, initialData }: { onClose: () => void, initialData?: Card }) {
  const [name, setName] = useState(initialData?.name || "");
  const [bank, setBank] = useState(initialData?.bank || "");
  const [limit, setLimit] = useState(initialData?.limit.toString() || "");
  const [closingDay, setClosingDay] = useState(initialData?.closingDay.toString() || "");
  const [dueDay, setDueDay] = useState(initialData?.dueDay.toString() || "");
  const [brand, setBrand] = useState(initialData?.brand || "Visa");
  const [color, setColor] = useState(initialData?.color || "#6b7280");
  const [showBankList, setShowBankList] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredBanks = useMemo(() => {
    const filtered = ALL_BANKS.filter(b => 
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.fullName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      if (a.isPopular && !b.isPopular) return -1;
      if (!a.isPopular && b.isPopular) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [searchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !limit || !closingDay || !dueDay || !bank) return;

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const limitVal = parseFloat(limit);
    const usedLimitVal = initialData?.usedLimit || 0;
    const data = { 
      userId: uid, 
      name, 
      bank,
      limit: limitVal, 
      usedLimit: usedLimitVal,
      availableLimit: limitVal - usedLimitVal,
      closingDay: parseInt(closingDay), 
      dueDay: parseInt(dueDay),
      color,
      brand,
      active: true,
      createdAt: initialData?.createdAt || new Date().toISOString()
    };

    if (initialData) {
      await cartoes.atualizarCartao(initialData.id, data);
    } else {
      await cartoes.criarCartao(uid, data);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm px-4 pb-8" onClick={onClose}>
      <motion.div 
        initial={{ y: "100%" }} 
        animate={{ y: 0 }} 
        exit={{ y: "100%" }} 
        className="w-full max-w-lg rounded-[40px] bg-white p-8 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" 
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black tracking-tighter text-primary-dark uppercase italic">
            {initialData ? "Editar Cartão" : "Novo Cartão"}
          </h3>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
            <Plus size={20} className="rotate-45" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto pr-2 -mr-2 custom-scrollbar">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Instituição do Cartão</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowBankList(!showBankList)}
                className="w-full flex items-center gap-4 rounded-3xl bg-gray-50 p-4 text-left border-2 border-transparent focus:border-primary-lime/30 transition-all"
              >
                <BankIcon bankName={bank} className="h-10 w-10 shadow-sm" />
                <div className="flex-1">
                  <div className="text-sm font-bold text-primary-dark">{bank || "Selecionar Banco"}</div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Clique para alterar</div>
                </div>
                <ChevronRight size={20} className={cn("text-gray-300 transition-transform", showBankList && "rotate-90")} />
              </button>

              <AnimatePresence>
                {showBankList && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute left-0 right-0 top-full mt-2 z-20 rounded-3xl bg-white shadow-2xl border border-gray-100 overflow-hidden"
                  >
                    <div className="p-4 border-b border-gray-50">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input 
                          type="text"
                          placeholder="Buscar banco..."
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="w-full rounded-xl bg-gray-50 border-none py-2 pl-10 pr-4 text-xs font-bold"
                        />
                      </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                      {filteredBanks.map(b => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBank(b.name);
                            setColor(b.color);
                            if (!name) setName(`Cartão ${b.name}`);
                            setShowBankList(false);
                          }}
                          className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none"
                        >
                          <BankIcon bankName={b.name} className="h-10 w-10" />
                          <div className="text-left">
                            <div className="text-sm font-bold text-primary-dark">{b.name}</div>
                            <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{b.fullName}</div>
                          </div>
                          {bank === b.name && <Check size={16} className="ml-auto text-primary-lime" strokeWidth={4} />}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Nome do Cartão</label>
            <input 
              type="text" 
              required 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full rounded-3xl border-none bg-gray-50 py-4 px-6 text-sm font-bold focus:ring-2 focus:ring-primary-lime/20" 
              placeholder="Ex: Nubank Platinum" 
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Limite Total</label>
            <div className="relative">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400 italic">R$</span>
              <input 
                type="number" 
                step="0.01"
                required 
                value={limit} 
                onChange={e => setLimit(e.target.value)} 
                className="w-full rounded-3xl border-none bg-gray-50 py-4 pl-12 pr-6 text-sm font-black focus:ring-2 focus:ring-primary-lime/20" 
                placeholder="0,00" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Dia Fechamento</label>
              <input 
                type="number" 
                min="1" 
                max="31"
                required 
                value={closingDay} 
                onChange={e => setClosingDay(e.target.value)} 
                className="w-full rounded-3xl border-none bg-gray-50 py-4 px-6 text-sm font-bold focus:ring-2 focus:ring-primary-lime/20" 
                placeholder="Ex: 10" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Dia Vencimento</label>
              <input 
                type="number" 
                min="1" 
                max="31"
                required 
                value={dueDay} 
                onChange={e => setDueDay(e.target.value)} 
                className="w-full rounded-3xl border-none bg-gray-50 py-4 px-6 text-sm font-bold focus:ring-2 focus:ring-primary-lime/20" 
                placeholder="Ex: 15" 
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Bandeira</label>
            <div className="grid grid-cols-3 gap-2">
              {["Visa", "Mastercard", "Elo", "Amex", "Hipercard", "Outros"].map(b => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrand(b)}
                  className={cn(
                    "p-3 rounded-2xl border-2 text-[10px] font-black uppercase tracking-widest transition-all",
                    brand === b 
                      ? "bg-primary-dark text-white border-primary-dark shadow-lg shadow-primary-dark/20" 
                      : "bg-gray-50 text-gray-400 border-transparent hover:bg-gray-100"
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full rounded-[24px] bg-primary-dark py-5 font-black text-white uppercase tracking-[0.2em] italic shadow-2xl shadow-primary-dark/20 active:scale-95 transition-transform"
          >
            {initialData ? "Atualizar Cartão" : "Criar Cartão Profissional"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function CardDetails({ card, onClose, transactions, onPayInvoice }: { card: Card, onClose: () => void, transactions: Transaction[], onPayInvoice: (invoice: Invoice) => void }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const q = query(
      collection(db, "invoices"),
      where("userId", "==", uid),
      where("cardId", "==", card.id),
      orderBy("year", "desc"),
      orderBy("month", "desc")
    );

    return onSnapshot(q, async (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invoice));
      
      // Check for status updates
      await runTransaction(db, async (transaction) => {
        for (const inv of data) {
          await checkInvoiceStatus(inv, card.closingDay, card.dueDay, transaction);
        }
      });
      
      setInvoices(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "invoices");
      setLoading(false);
    });
  }, [card.id]);

  const cardTransactions = transactions.filter(t => t.cardId === card.id);
  
  // Current billing period
  const now = new Date();
  const currentPeriod = getBillingPeriod(now, card.closingDay);
  const currentInvoice = invoices.find(inv => inv.month === currentPeriod.month && inv.year === currentPeriod.year);

  const selectedInvoice = invoices.find(inv => inv.id === selectedInvoiceId);
  const invoiceItems = selectedInvoice?.items || [];
  const invoiceTransactions = cardTransactions.filter(t => invoiceItems.includes(t.id));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm px-4 pb-8" onClick={onClose}>
      <motion.div 
        initial={{ y: "100%" }} 
        animate={{ y: 0 }} 
        exit={{ y: "100%" }} 
        className="w-full max-w-2xl rounded-[40px] bg-gray-50 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" 
        onClick={e => e.stopPropagation()}
      >
        <div className="p-8 bg-primary-dark text-white relative overflow-hidden">
          <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-white/5" />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <BankIcon bankName={card.bank} className="h-14 w-14 shadow-2xl" />
                <div>
                  <h3 className="text-2xl font-black tracking-tighter italic uppercase leading-none">{card.name}</h3>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mt-1">{card.brand} • Final ****</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {/* AI Analysis Logic */}}
                  className="h-10 px-4 rounded-full bg-white/10 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary-lime hover:bg-white/20 transition-all"
                >
                  <Sparkles size={14} />
                  Análise IA
                </button>
                <button onClick={onClose} className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors">
                  <Plus size={20} className="rotate-45" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Limite Disponível</p>
                <p className="text-3xl font-black tracking-tighter italic text-primary-lime">
                  {formatCurrency(card.availableLimit ?? (card.limit - card.usedLimit))}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Fatura Atual</p>
                <p className="text-3xl font-black tracking-tighter italic">
                  {formatCurrency(currentInvoice?.totalValue || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          {/* Invoice Summary */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Faturas Recentes</h4>
              <Calendar size={14} className="text-gray-300" />
            </div>
            
            <div className="space-y-3">
              {invoices.length === 0 && !loading && (
                <div className="p-8 text-center rounded-3xl bg-white border border-dashed border-gray-200">
                  <p className="text-sm font-bold text-gray-400">Nenhuma fatura gerada ainda.</p>
                </div>
              )}
              
              {invoices.map(invoice => (
                <div 
                  key={invoice.id} 
                  onClick={() => setSelectedInvoiceId(selectedInvoiceId === invoice.id ? null : invoice.id)}
                  className={cn(
                    "p-5 rounded-3xl bg-white border border-gray-100 shadow-sm flex flex-col group hover:border-primary-lime/30 transition-all cursor-pointer",
                    selectedInvoiceId === invoice.id && "ring-2 ring-primary-lime/50 border-primary-lime/30"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-12 w-12 rounded-2xl flex items-center justify-center",
                        invoice.status === "paid" ? "bg-emerald-50 text-emerald-500" : 
                        invoice.status === "overdue" ? "bg-rose-50 text-rose-500" : "bg-blue-50 text-blue-500"
                      )}>
                        {invoice.status === "paid" ? <CheckCircle2 size={24} /> : <Clock size={24} />}
                      </div>
                      <div>
                        <h5 className="text-sm font-black text-primary-dark uppercase tracking-tight">
                          {formatBillingPeriod(invoice.month, invoice.year)}
                        </h5>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          Vencimento: {new Date(invoice.dueDate).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-primary-dark tracking-tighter">
                        {formatCurrency(invoice.totalValue)}
                      </div>
                      <div className={cn(
                        "text-[8px] font-black uppercase tracking-widest",
                        invoice.status === "paid" ? "text-emerald-500" : 
                        invoice.status === "overdue" ? "text-rose-500" : "text-blue-500"
                      )}>
                        {invoice.status === "open" ? "Aberta" : 
                         invoice.status === "closed" ? "Fechada" :
                         invoice.status === "paid" ? "Paga" : 
                         invoice.status === "overdue" ? "Atrasada" : "Parcial"}
                      </div>
                    </div>
                  </div>

                  {selectedInvoiceId === invoice.id && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-6 pt-6 border-t border-gray-50 space-y-3"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h6 className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Itens da Fatura</h6>
                        {invoice.status !== "paid" && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              onPayInvoice(invoice);
                            }}
                            className="text-[10px] font-black text-primary-lime uppercase tracking-widest hover:underline"
                          >
                            Pagar Fatura
                          </button>
                        )}
                      </div>
                      
                      {invoiceTransactions.length === 0 ? (
                        <p className="text-[10px] text-gray-400 italic text-center py-4">Nenhum item encontrado nesta fatura.</p>
                      ) : (
                        <div className="space-y-2">
                          {invoiceTransactions.map(t => (
                            <div key={t.id} className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/50">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center text-gray-400 shadow-sm">
                                  <CreditCard size={14} />
                                </div>
                                <div>
                                  <p className="text-[11px] font-black text-primary-dark">{t.establishment || t.category}</p>
                                  <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">
                                    {new Date(t.date).toLocaleDateString("pt-BR")}
                                    {t.installment && ` • ${t.currentInstallment}/${t.totalInstallments}`}
                                  </p>
                                </div>
                              </div>
                              <div className="text-xs font-black text-primary-dark">
                                {formatCurrency(t.value)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Recent Transactions (Global for the card) */}
          {!selectedInvoiceId && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Últimos Lançamentos</h4>
                <ArrowRight size={14} className="text-gray-300" />
              </div>

              <div className="space-y-2">
                {cardTransactions.slice(0, 10).map(t => (
                  <div key={t.id} className="flex items-center justify-between p-4 rounded-2xl bg-white border border-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400">
                        <CreditCard size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-primary-dark">{t.establishment || t.category}</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                          {new Date(t.date).toLocaleDateString("pt-BR")}
                          {t.installment && ` • ${t.currentInstallment}/${t.totalInstallments}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm font-black text-primary-dark">
                      -{formatCurrency(t.value)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function PayInvoiceModal({ invoice, card, accounts, onClose }: { invoice: Invoice, card: Card, accounts: Account[], onClose: () => void }) {
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!selectedAccountId) return;
    setLoading(true);

    try {
      await runTransaction(db, async (transaction) => {
        const accountRef = doc(db, "accounts", selectedAccountId);
        const cardRef = doc(db, "cards", card.id);
        const invoiceRef = doc(db, "invoices", invoice.id);
        
        const accountSnap = await transaction.get(accountRef);
        if (!accountSnap.exists()) throw new Error("Conta não encontrada");
        
        const currentBalance = accountSnap.data().balance;
        if (currentBalance < invoice.totalValue) throw new Error("Saldo insuficiente");

        // Update Card
        const currentUsed = card.usedLimit;
        const newUsed = Math.max(0, currentUsed - invoice.totalValue);
        transaction.update(cardRef, { 
          usedLimit: newUsed,
          availableLimit: card.limit - newUsed
        });

        // Update Invoice
        transaction.update(invoiceRef, { 
          status: "paid",
          paidValue: invoice.totalValue
        });

        // Create Payment Transaction
        const paymentRef = doc(collection(db, "transactions"));
        transaction.set(paymentRef, {
          userId: auth.currentUser?.uid,
          accountId: selectedAccountId,
          cardId: card.id,
          value: invoice.totalValue,
          type: "expense",
          category: "Pagamento de Fatura",
          establishment: `Fatura ${card.name}`,
          date: new Date().toISOString(),
          createdAt: new Date().toISOString()
        });
      });

      // Recalculate account balance after transaction
      await contas.recalcularSaldo(selectedAccountId);

      onClose();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md rounded-[40px] bg-white p-8 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-center mb-8">
          <div className="h-20 w-20 rounded-3xl bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={40} />
          </div>
          <h3 className="text-2xl font-black text-primary-dark tracking-tighter italic uppercase">Pagar Fatura</h3>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
            {formatBillingPeriod(invoice.month, invoice.year)} • {card.name}
          </p>
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100 text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Valor Total</p>
            <p className="text-3xl font-black tracking-tighter italic text-primary-dark">{formatCurrency(invoice.totalValue)}</p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Pagar com a conta</label>
            <select
              value={selectedAccountId}
              onChange={e => setSelectedAccountId(e.target.value)}
              className="w-full rounded-2xl border-none bg-gray-50 py-4 px-6 text-sm font-bold focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Selecionar conta...</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} (Saldo: {formatCurrency(acc.balance)})
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-4 rounded-3xl text-sm font-black uppercase tracking-widest text-gray-400 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handlePay}
              disabled={loading || !selectedAccountId}
              className="flex-1 py-4 rounded-3xl bg-primary-dark text-white text-sm font-black uppercase tracking-widest hover:bg-primary-dark/90 transition-colors shadow-lg shadow-primary-dark/20 disabled:opacity-50"
            >
              {loading ? "Processando..." : "Confirmar"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
