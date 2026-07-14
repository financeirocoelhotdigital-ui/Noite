import React, { useState, useMemo, useEffect } from "react";
import { Account, Card, Transaction, Invoice, InvoiceStatus, TransactionType } from "../types";
import { auth } from "../lib/firebase";
import { formatCurrency, cn } from "../lib/utils";
import { contas } from "../modules/contasModule";
import { useContas } from "../context/ContasContext";
import { useCartoes } from "../context/CartoesContext";
import { useTransacoes } from "../context/TransacoesContext";
import { getBillingPeriod, getInvoiceDates, formatBillingPeriod, checkInvoiceStatus } from "../lib/creditCardUtils";
import { 
  Landmark, 
  CreditCard, 
  Plus, 
  Trash2, 
  Wallet, 
  Smartphone, 
  Search, 
  Check, 
  Edit2, 
  Star, 
  TrendingUp, 
  AlertTriangle,
  ChevronRight,
  Calendar,
  ArrowRight,
  Clock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  AlertCircle,
  PiggyBank,
  Banknote,
  ShieldCheck
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { BankIcon } from "./BankIcon";
import { ALL_BANKS, getBankByName } from "../constants/banks";

export function Accounts() {
  const { accounts } = useContas();
  const { cards } = useCartoes();
  const { transactions } = useTransacoes();
  const navigate = useNavigate();
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);

  const totalBalance = useMemo(() => accounts.reduce((sum, acc) => sum + acc.balance, 0), [accounts]);

  const groupedAccounts = useMemo(() => {
    return {
      banco: accounts.filter(a => a.type === "banco" || a.type === "digital"),
      carteira: accounts.filter(a => a.type === "carteira"),
      investimento: accounts.filter(a => a.type === "investimento")
    };
  }, [accounts]);

  const handleSetDefault = async (accountId: string) => {
    await contas.definirComoPadrao(accountId, accounts);
  };

  const handleDeleteAccount = (acc: Account) => {
    setAccountToDelete(acc);
  };

  const confirmDeleteAccount = async () => {
    if (!accountToDelete) return;
    await contas.deletarConta(accountToDelete.id);
    setAccountToDelete(null);
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Total Balance Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[40px] bg-primary-dark p-8 text-white shadow-2xl"
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary-lime/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-primary-lime animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Patrimônio Total</span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter italic">
            {formatCurrency(totalBalance)}
          </h1>
          <div className="mt-6 flex gap-4">
            <div className="flex-1 rounded-3xl bg-white/5 p-4 backdrop-blur-md border border-white/10">
              <div className="text-[8px] font-black uppercase tracking-widest text-white/40 mb-1">Contas</div>
              <div className="text-sm font-bold">{accounts.length}</div>
            </div>
            <div className="flex-1 rounded-3xl bg-white/5 p-4 backdrop-blur-md border border-white/10">
              <div className="text-[8px] font-black uppercase tracking-widest text-white/40 mb-1">Cartões</div>
              <div className="text-sm font-bold">{cards.length}</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Accounts Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-2xl font-black tracking-tighter text-primary-dark uppercase italic">Minhas Contas</h2>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Gestão de Saldos</p>
          </div>
          <button 
            onClick={() => setIsAddingAccount(true)} 
            className="h-12 w-12 rounded-2xl bg-primary-lime text-primary-dark flex items-center justify-center shadow-lg shadow-primary-lime/20 active:scale-90 transition-transform"
          >
            <Plus size={24} strokeWidth={3} />
          </button>
        </div>

        {/* Account Groups */}
        {(Object.keys(groupedAccounts) as Array<keyof typeof groupedAccounts>).map(group => {
          const groupAccounts = groupedAccounts[group];
          if (groupAccounts.length === 0) return null;

          return (
            <div key={group} className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 px-1">
                {group === "banco" ? "Bancos e Digitais" : group === "carteira" ? "Dinheiro e Carteiras" : "Investimentos"}
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {groupAccounts.map(acc => (
                  <motion.div 
                    key={acc.id} 
                    layout
                    className="group relative flex items-center justify-between rounded-[32px] border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <BankIcon bankName={acc.institution} className="h-14 w-14 shadow-inner" />
                        {acc.isDefault && (
                          <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-primary-lime text-primary-dark flex items-center justify-center shadow-md border-2 border-white">
                            <Star size={12} fill="currentColor" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-primary-dark tracking-tight">{acc.name}</h3>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">{acc.type}</span>
                          {acc.lastReconciliation && (
                            <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-500 flex items-center gap-1">
                              <CheckCircle2 size={10} />
                              Conciliado
                            </span>
                          )}
                          {acc.balance < 0 && (
                            <div className="flex items-center gap-1 text-[9px] font-black text-rose-500 uppercase">
                              <AlertTriangle size={10} />
                              Negativo
                            </div>
                          )}
                          {acc.balanceThreshold !== undefined && acc.balance >= 0 && acc.balance < acc.balanceThreshold && (
                            <div className="flex items-center gap-1 text-[9px] font-black text-amber-500 uppercase">
                              <AlertTriangle size={10} />
                              Limite de Segurança
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className={cn(
                          "text-base font-black tracking-tighter italic",
                          acc.balance < 0 ? "text-rose-500" : "text-primary-dark"
                        )}>
                          {formatCurrency(acc.balance)}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => navigate(`/statement?accountId=${acc.id}`)}
                          className="h-8 w-8 rounded-xl bg-gray-50 text-gray-400 hover:bg-primary-lime/10 hover:text-primary-dark flex items-center justify-center transition-colors"
                          title="Ver Extrato"
                        >
                          <Banknote size={14} />
                        </button>
                        <button 
                          onClick={() => navigate(`/reconciliation?accountId=${acc.id}`)}
                          className="h-8 w-8 rounded-xl bg-gray-50 text-gray-400 hover:bg-emerald-50 hover:text-emerald-600 flex items-center justify-center transition-colors"
                          title="Conciliar Saldo"
                        >
                          <ShieldCheck size={14} />
                        </button>
                        <button 
                          onClick={() => setEditingAccount(acc)}
                          className="h-8 w-8 rounded-xl bg-gray-50 text-gray-400 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-center transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteAccount(acc)}
                          className="h-8 w-8 rounded-xl bg-gray-50 text-gray-400 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {!acc.isDefault && (
                      <button 
                        onClick={() => handleSetDefault(acc.id)}
                        className="absolute -left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white border border-gray-100 shadow-sm flex items-center justify-center text-gray-300 hover:text-primary-lime opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all"
                        title="Definir como padrão"
                      >
                        <Star size={14} />
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <AnimatePresence>
        {isAddingAccount && <AccountForm onClose={() => setIsAddingAccount(false)} accounts={accounts} />}
        {editingAccount && <AccountForm onClose={() => setEditingAccount(null)} initialData={editingAccount} accounts={accounts} />}
        {accountToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl"
            >
              <div className="w-16 h-16 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} className="text-rose-500" />
              </div>
              <h3 className="text-xl font-black text-center text-primary-dark mb-4 tracking-tight">Excluir Conta?</h3>
              <p className="text-center text-gray-500 mb-8 text-sm font-medium">
                {accountToDelete.balance !== 0 
                  ? `Esta conta possui saldo de ${formatCurrency(accountToDelete.balance)}. Tem certeza que deseja excluí-la? Essa ação não pode ser desfeita.`
                  : `Tem certeza que deseja excluir a conta "${accountToDelete.name}"? Essa ação não pode ser desfeita.`
                }
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setAccountToDelete(null)}
                  className="flex-1 py-4 font-bold text-gray-500 bg-gray-100 rounded-2xl hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDeleteAccount}
                  className="flex-1 py-4 font-bold text-white bg-rose-500 rounded-2xl shadow-lg shadow-rose-500/20 hover:bg-rose-600 transition-colors"
                >
                  Excluir
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AccountForm({ onClose, initialData, accounts }: { onClose: () => void, initialData?: Account, accounts: Account[] }) {
  const [name, setName] = useState(initialData?.name || "");
  const [balance, setBalance] = useState(initialData?.balance.toString() || "");
  const [initialBalance, setInitialBalance] = useState(initialData?.initialBalance?.toString() || initialData?.balance.toString() || "");
  const [type, setType] = useState<any>(initialData?.type || "banco");
  const [institution, setInstitution] = useState(initialData?.institution || "");
  const [color, setColor] = useState(initialData?.color || "#820ad1");
  const [balanceThreshold, setBalanceThreshold] = useState(initialData?.balanceThreshold?.toString() || "");
  const [isDefault, setIsDefault] = useState(initialData?.isDefault || false);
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
    if (!name || !balance || !institution) return;

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    // Check for duplicate names
    const isDuplicate = accounts.some(acc => acc.name.toLowerCase() === name.toLowerCase() && acc.id !== initialData?.id);
    if (isDuplicate) {
      alert("Já existe uma conta com este nome.");
      return;
    }

    const data: any = { 
      userId: uid, 
      name, 
      balance: parseFloat(balance) || 0, 
      initialBalance: parseFloat(initialBalance) || parseFloat(balance) || 0,
      type,
      institution,
      color,
      isDefault,
      active: true,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      balanceThreshold: balanceThreshold ? parseFloat(balanceThreshold) : null
    };

    if (initialData) {
      await contas.atualizarConta(initialData.id, data);
    } else {
      // If this is the first account, make it default
      if (accounts.length === 0) data.isDefault = true;
      
      const newAccount = await contas.criarConta(uid, data);
      
      // If set as default, unset others
      if (newAccount && data.isDefault) {
        await contas.definirComoPadrao(newAccount.id, accounts);
      }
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
            {initialData ? "Editar Conta" : "Nova Conta"}
          </h3>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
            <Plus size={20} className="rotate-45" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto pr-2 -mr-2 custom-scrollbar">
          {/* Bank Selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Instituição Financeira</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowBankList(!showBankList)}
                className="w-full flex items-center gap-4 rounded-3xl bg-gray-50 p-4 text-left border-2 border-transparent focus:border-primary-lime/30 transition-all"
              >
                <BankIcon bankName={institution} className="h-10 w-10 shadow-sm" />
                <div className="flex-1">
                  <div className="text-sm font-bold text-primary-dark">{institution || "Selecionar Banco"}</div>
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
                      {filteredBanks.map(bank => (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => {
                            setInstitution(bank.name);
                            setColor(bank.color);
                            if (!name) setName(bank.name);
                            setShowBankList(false);
                          }}
                          className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none"
                        >
                          <BankIcon bankName={bank.name} className="h-10 w-10" />
                          <div className="text-left">
                            <div className="text-sm font-bold text-primary-dark">{bank.name}</div>
                            <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{bank.fullName}</div>
                          </div>
                          {institution === bank.name && <Check size={16} className="ml-auto text-primary-lime" strokeWidth={4} />}
                        </button>
                      ))}
                      {searchTerm && !filteredBanks.some(b => b.name.toLowerCase() === searchTerm.toLowerCase()) && (
                        <button
                          type="button"
                          onClick={() => {
                            setInstitution(searchTerm);
                            setColor("#6b7280");
                            if (!name) setName(searchTerm);
                            setShowBankList(false);
                          }}
                          className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none"
                        >
                          <BankIcon bankName={searchTerm} className="h-10 w-10" />
                          <div className="text-left">
                            <div className="text-sm font-bold text-primary-dark">Usar "{searchTerm}"</div>
                            <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Banco Personalizado</div>
                          </div>
                          <Plus size={16} className="ml-auto text-primary-lime" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Nome Personalizado</label>
            <input 
              type="text" 
              required 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full rounded-3xl border-none bg-gray-50 py-4 px-6 text-sm font-bold focus:ring-2 focus:ring-primary-lime/20" 
              placeholder="Ex: Minha Conta Principal" 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Saldo Atual</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400 italic">R$</span>
                <input 
                  type="number" 
                  step="0.01"
                  required 
                  value={balance} 
                  onChange={e => {
                    setBalance(e.target.value);
                    if (!initialData) setInitialBalance(e.target.value);
                  }} 
                  className="w-full rounded-3xl border-none bg-gray-50 py-4 pl-12 pr-6 text-sm font-black focus:ring-2 focus:ring-primary-lime/20" 
                  placeholder="0,00" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Saldo Inicial</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400 italic">R$</span>
                <input 
                  type="number" 
                  step="0.01"
                  required 
                  value={initialBalance} 
                  onChange={e => setInitialBalance(e.target.value)} 
                  className="w-full rounded-3xl border-none bg-gray-50 py-4 pl-12 pr-6 text-sm font-black focus:ring-2 focus:ring-primary-lime/20" 
                  placeholder="0,00" 
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Alerta de Saldo Mínimo (Opcional)</label>
            <div className="relative">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400 italic">R$</span>
              <input 
                type="number" 
                step="0.01"
                value={balanceThreshold} 
                onChange={e => setBalanceThreshold(e.target.value)} 
                className="w-full rounded-3xl border-none bg-gray-50 py-4 pl-12 pr-6 text-sm font-black focus:ring-2 focus:ring-primary-lime/20" 
                placeholder="Ex: 100,00" 
              />
            </div>
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest px-1">Você será avisado quando o saldo ficar abaixo deste valor</p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">Tipo de Conta</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "banco", label: "Banco", icon: <Landmark size={14} /> },
                { id: "digital", label: "Digital", icon: <Smartphone size={14} /> },
                { id: "carteira", label: "Carteira", icon: <Wallet size={14} /> },
                { id: "investimento", label: "Investimento", icon: <TrendingUp size={14} /> }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setType(t.id)}
                  className={cn(
                    "flex items-center gap-2 p-3 rounded-2xl border-2 transition-all",
                    type === t.id 
                      ? "bg-primary-dark text-white border-primary-dark shadow-lg shadow-primary-dark/20" 
                      : "bg-gray-50 text-gray-400 border-transparent hover:bg-gray-100"
                  )}
                >
                  {t.icon}
                  <span className="text-[10px] font-black uppercase tracking-widest">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-3xl bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary-lime/20 text-primary-dark flex items-center justify-center">
                <Star size={20} fill={isDefault ? "currentColor" : "none"} />
              </div>
              <div>
                <div className="text-xs font-black text-primary-dark uppercase tracking-tight">Conta Padrão</div>
                <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Usar em novas transações</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsDefault(!isDefault)}
              className={cn(
                "w-12 h-6 rounded-full transition-colors relative",
                isDefault ? "bg-primary-lime" : "bg-gray-200"
              )}
            >
              <div className={cn(
                "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                isDefault ? "right-1" : "left-1"
              )} />
            </button>
          </div>

          <button 
            type="submit" 
            className="w-full rounded-[24px] bg-primary-dark py-5 font-black text-white uppercase tracking-[0.2em] italic shadow-2xl shadow-primary-dark/20 active:scale-95 transition-transform"
          >
            {initialData ? "Atualizar Conta" : "Criar Conta Profissional"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
