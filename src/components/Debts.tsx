import React, { useState, useEffect } from "react";
import { Debt, Installment, DebtStatus, DebtPriority, DebtType, InterestType, UserProfile } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, addDoc, deleteDoc, doc, updateDoc, runTransaction } from "firebase/firestore";
import { useContas } from "../context/ContasContext";
import { transacoes } from "../modules/transacoesModule";
import { formatCurrency, cn, formatDate, getDaysRemaining, getTimeSince, getMonthsRemaining } from "../lib/utils";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { 
  AlertCircle, Plus, Trash2, CheckCircle, TrendingUp, Edit2, 
  Calendar, Clock, ShieldAlert, Info, ArrowRight, CreditCard, 
  Landmark, FileText, ChevronRight, Sparkles, Bell,
  Target, Zap, Brain, ArrowDownCircle, Filter, Search,
  ChevronDown, ChevronUp, Download, Share2, MoreHorizontal, X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { analyzeDebtUrgency, generateDebtPaymentStrategy } from "../services/geminiService";

import { useDebts } from "../context/DebtsContext";

export function Debts({ userProfile }: { userProfile: UserProfile }) {
  const { debts, installments, history, addDebt, payInstallment, updateDebt, deleteDebt, accrueInterest, checkOverdue, simulatePrepayment } = useDebts();
  const [isAdding, setIsAdding] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [payingInstallment, setPayingInstallment] = useState<Installment | null>(null);
  const [expandedDebt, setExpandedDebt] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("urgency");
  const [isStrategyLoading, setIsStrategyLoading] = useState(false);
  const [strategy, setStrategy] = useState<any>(null);
  const [showStrategy, setShowStrategy] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulatingDebt, setSimulatingDebt] = useState<Debt | null>(null);
  
  const activeDebts = debts.filter(d => d.status !== "quitada");
  const totalDebt = activeDebts.reduce((acc, curr) => acc + curr.remainingValue, 0);
  const totalPaid = debts.reduce((acc, curr) => acc + (curr.totalPaidValue || (curr.totalValue - curr.remainingValue)), 0);
  const totalInitial = debts.reduce((acc, curr) => acc + (curr.originalValue || curr.totalValue), 0);
  const totalInterestAccrued = debts.reduce((acc, curr) => acc + (curr.interestAccrued || 0), 0);
  const totalSavings = debts.reduce((acc, curr) => acc + (curr.prepaymentSavings || 0), 0);
  const overallProgress = totalInitial > 0 ? (totalPaid / totalInitial) * 100 : 0;

  const filteredDebts = debts.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.creditor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || d.status === filterStatus;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    if (sortBy === "urgency") {
      return (b.urgencyScore || 0) - (a.urgencyScore || 0);
    }
    if (sortBy === "valueDesc") {
      return b.remainingValue - a.remainingValue;
    }
    if (sortBy === "valueAsc") {
      return a.remainingValue - b.remainingValue;
    }
    if (sortBy === "rateDesc") {
      return b.interestRate - a.interestRate;
    }
    if (sortBy === "dueDate") {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    return 0;
  });

  const handleGenerateStrategy = async () => {
    if (activeDebts.length === 0) return;
    setIsStrategyLoading(true);
    try {
      const result = await generateDebtPaymentStrategy(
        activeDebts,
        userProfile,
        userProfile?.onboardingData?.monthlyIncome || 0,
        userProfile?.onboardingData?.fixedExpenses || 0
      );
      setStrategy(result);
      setShowStrategy(true);
    } catch (error) {
      console.error("Error generating strategy:", error);
    } finally {
      setIsStrategyLoading(false);
    }
  };

  // Alerts logic
  const alerts = debts.filter(d => {
    if (d.status === "quitada") return false;
    // Check if any installment is overdue
    const debtInstallments = installments.filter(i => i.debtId === d.id);
    const hasOverdue = debtInstallments.some(i => i.status === "atrasada" || (new Date(i.dueDate) < new Date() && i.status === "pendente"));
    return hasOverdue || (d.urgencyScore || 0) > 80;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-primary-dark">Dívidas</h2>
        <div className="flex gap-2">
          <button 
            onClick={() => checkOverdue()} 
            className="flex h-12 px-4 items-center justify-center rounded-2xl bg-white border border-gray-100 text-primary-dark font-bold text-xs uppercase tracking-widest hover:bg-gray-50 transition-colors"
            title="Verificar parcelas vencidas e aplicar multas"
          >
            <Clock size={18} className="mr-2" /> Verificar Atrasos
          </button>
          <button onClick={() => setIsAdding(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-red text-white shadow-lg shadow-primary-red/20 active:scale-90 transition-transform">
            <Plus size={24} />
          </button>
        </div>
      </div>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-2">
            <Bell size={14} className="text-primary-red" />
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-primary-red">Alertas Inteligentes</h3>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
            {alerts.map(alert => {
              const debtInstallments = installments.filter(i => i.debtId === alert.id);
              const nextInstallment = debtInstallments.find(i => i.status === "pendente");
              const isOverdue = debtInstallments.some(i => i.status === "atrasada" || (new Date(i.dueDate) < new Date() && i.status === "pendente"));
              
              return (
                <div key={alert.id} className="flex-shrink-0 w-72 rounded-3xl bg-white p-4 border border-red-100 shadow-sm flex items-start gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    isOverdue ? "bg-red-50 text-red-500" : "bg-orange-50 text-orange-500"
                  )}>
                    <AlertCircle size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-primary-dark truncate">{alert.name}</p>
                    <p className={cn("text-[10px] font-medium", isOverdue ? "text-red-500" : "text-orange-500")}>
                      {isOverdue ? "Parcela Vencida!" : (nextInstallment ? `Vence em ${getDaysRemaining(nextInstallment.dueDate)} dias` : "Urgência Alta")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-primary-red/10 p-4 text-primary-red">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest opacity-60">
            <AlertCircle size={12} /> Total em Aberto
          </div>
          <div className="mt-1 text-lg font-bold">{formatCurrency(totalDebt)}</div>
        </div>
        <div className="rounded-3xl bg-primary-green/10 p-4 text-primary-green">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest opacity-60">
            <CheckCircle size={12} /> Total Pago
          </div>
          <div className="mt-1 text-lg font-bold">{formatCurrency(totalPaid)}</div>
        </div>
        <div className="rounded-3xl bg-orange-500/10 p-4 text-orange-600">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest opacity-60">
            <TrendingUp size={12} /> Juros Acumulados
          </div>
          <div className="mt-1 text-lg font-bold">{formatCurrency(totalInterestAccrued)}</div>
        </div>
        <div className="rounded-3xl bg-blue-500/10 p-4 text-blue-600">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest opacity-60">
            <Sparkles size={12} /> Economia Gerada
          </div>
          <div className="mt-1 text-lg font-bold">{formatCurrency(totalSavings)}</div>
        </div>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
        <div className="relative w-full md:w-72">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar dívida ou credor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-gray-50 text-xs font-bold rounded-2xl border border-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-dark/10 transition-all"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto items-center">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-2xl px-3 py-1.5">
            <Filter size={14} className="text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-xs font-bold text-gray-600 border-none focus:ring-0 cursor-pointer"
            >
              <option value="all">Status: Todos</option>
              <option value="ativa">Ativas</option>
              <option value="atrasada">Atrasadas</option>
              <option value="quitada">Quitadas</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-2xl px-3 py-1.5">
            <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Ordenar:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-bold text-gray-600 border-none focus:ring-0 cursor-pointer"
            >
              <option value="urgency">Urgência (IA)</option>
              <option value="valueDesc">Maior Valor</option>
              <option value="valueAsc">Menor Valor</option>
              <option value="rateDesc">Maior Juros %</option>
              <option value="dueDate">Vencimento Próximo</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredDebts.map(debt => {
          const debtInstallments = installments.filter(i => i.debtId === debt.id);
          const nextInstallment = debtInstallments.find(i => i.status === "pendente");
          const daysRemaining = nextInstallment ? getDaysRemaining(nextInstallment.dueDate) : 0;
          const monthsRemaining = nextInstallment ? getMonthsRemaining(nextInstallment.dueDate) : 0;
          const isOverdue = debtInstallments.some(i => i.status === "atrasada" || (new Date(i.dueDate) < new Date() && i.status === "pendente"));
          const progress = debt.totalValue > 0 ? ((debt.totalValue - debt.remainingValue) / debt.totalValue) * 100 : 0;

          return (
            <motion.div 
              layout
              key={debt.id} 
              className={cn(
                "rounded-4xl border border-gray-100 p-6 premium-shadow transition-all relative overflow-hidden", 
                debt.status === "quitada" ? "bg-gray-50 opacity-60" : "bg-white"
              )}
            >
              {/* Urgency & Priority Badges */}
              <div className="absolute top-0 right-0 flex">
                {debt.status !== "quitada" && (
                  <>
                    {(debt.urgencyScore || 0) > 85 && (
                      <div className="bg-primary-dark text-primary-lime px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-bl-xl flex items-center gap-1">
                        <Zap size={10} className="fill-current" /> Pague Primeiro
                      </div>
                    )}
                    <div className={cn(
                      "px-4 py-1 text-[9px] font-black uppercase tracking-widest rounded-bl-xl flex items-center gap-2",
                      (debt.urgencyScore || 0) > 80 ? "bg-red-500 text-white" :
                      (debt.urgencyScore || 0) > 50 ? "bg-orange-500 text-white" :
                      (debt.urgencyScore || 0) > 20 ? "bg-blue-500 text-white" :
                      "bg-gray-500 text-white"
                    )}>
                      <span className="opacity-70">Urgência</span>
                      <span>{debt.urgencyScore || 0}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Risk Alert */}
              {debt.riskLevel && debt.riskLevel !== "baixo" && (
                <div className={cn(
                  "mb-4 p-3 rounded-2xl flex items-start gap-3 border",
                  debt.riskLevel === "critico" ? "bg-red-50 border-red-100 text-red-700" : "bg-orange-50 border-orange-100 text-orange-700"
                )}>
                  <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest mb-0.5">Risco {debt.riskLevel}</p>
                    <p className="text-[11px] font-medium leading-tight">{debt.riskReason}</p>
                  </div>
                </div>
              )}

              <div className="mb-6 flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm", 
                    debt.status === "quitada" ? "bg-primary-green/10 text-primary-green" : 
                    isOverdue ? "bg-red-100 text-red-600" : "bg-primary-dark/5 text-primary-dark"
                  )}>
                    {debt.status === "quitada" ? <CheckCircle size={28} /> : 
                     debt.type === "unica" ? <CreditCard size={28} /> :
                     <FileText size={28} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="text-lg font-bold text-primary-dark">{debt.name}</h3>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest",
                        debt.status === "quitada" ? "bg-green-100 text-green-700" :
                        debt.status === "atrasada" ? "bg-red-100 text-red-700" :
                        "bg-gray-100 text-gray-700"
                      )}>
                        {(debt.status || "ativa").replace("_", " ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      <span>{debt.creditor}</span>
                      <span>•</span>
                      <span>{debt.interestRate}% juros</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {debt.status !== "quitada" && nextInstallment && (
                    <button 
                      onClick={() => setPayingInstallment(nextInstallment)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary-green/10 text-primary-green hover:bg-primary-green hover:text-white transition-all"
                      title="Pagar Próxima Parcela"
                    >
                      <Plus size={20} />
                    </button>
                  )}
                  <button 
                    onClick={() => setEditingDebt(debt)}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 text-gray-400 hover:bg-primary-dark hover:text-white transition-all"
                  >
                    <Edit2 size={18} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Original</p>
                  <p className="text-sm font-bold text-gray-500">{formatCurrency(debt.originalValue || debt.totalValue)}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Restante</p>
                  <p className="text-sm font-black text-primary-dark">{formatCurrency(debt.remainingValue)}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Juros Pagos</p>
                  <p className="text-sm font-bold text-orange-600">{formatCurrency(debt.interestAccrued || 0)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Economia</p>
                  <p className="text-sm font-bold text-primary-green">{formatCurrency(debt.prepaymentSavings || 0)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Valor Restante</p>
                  <p className="text-xl font-black text-primary-dark">{formatCurrency(debt.remainingValue)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Próximo Vencimento</p>
                  <p className={cn("text-sm font-bold", isOverdue ? "text-red-600" : "text-primary-dark")}>
                    {formatDate(debt.dueDate)}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-6 space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                  <span className="text-gray-400">Progresso de Quitação</span>
                  <span className="text-primary-dark">{progress.toFixed(0)}%</span>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className={cn("h-full rounded-full", debt.status === "quitada" ? "bg-primary-green" : "bg-primary-red")}
                  />
                </div>
              </div>

              {/* Time Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="flex items-center gap-2 text-[11px] font-medium text-gray-500">
                  <Clock size={14} className="text-gray-400" />
                  <span>Criada há {getTimeSince(debt.startDate)}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-medium text-gray-500 justify-end">
                  <Calendar size={14} className="text-gray-400" />
                  {debt.status === "quitada" ? (
                    <span className="text-primary-green font-bold">Quitada</span>
                  ) : isOverdue ? (
                    <span className="text-red-600 font-bold">Atrasada há {Math.abs(daysRemaining)} dias</span>
                  ) : (
                    <div className="flex flex-col items-end">
                      <span>Faltam {daysRemaining} dias</span>
                      {monthsRemaining > 0 && <span className="text-[9px] opacity-70">~{monthsRemaining} meses restantes</span>}
                    </div>
                  )}
                </div>
              </div>

              {/* Intelligence Section */}
              {debt.status !== "quitada" && (
                <div className="space-y-3 pt-4 border-t border-gray-50">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => { setSimulatingDebt(debt); setShowSimulation(true); }}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-lime/10 text-primary-dark text-[10px] font-bold uppercase tracking-widest hover:bg-primary-lime/20 transition-colors"
                    >
                      <Target size={14} /> Simular Antecipação
                    </button>
                    <button 
                      onClick={handleGenerateStrategy}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-dark text-white text-[10px] font-bold uppercase tracking-widest hover:bg-primary-dark/90 transition-colors"
                    >
                      <Brain size={14} /> Ver Estratégia
                    </button>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-primary-lime/10 border border-primary-lime/20">
                    <Sparkles size={16} className="text-primary-dark mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-primary-dark uppercase tracking-widest mb-1">Análise de Urgência</p>
                      <p className="text-[11px] text-primary-dark/80 leading-relaxed font-medium">
                        <span className="font-bold capitalize">{debt.urgency}:</span> {debt.urgencyReason || "Calculando análise inteligente..."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-blue-50 border border-blue-100">
                    <Info size={16} className="text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1">Prioridade: {(debt.priority || "normal").replace("_", " ")}</p>
                      <p className="text-[11px] text-blue-800/80 leading-relaxed font-medium">
                        {debt.priorityReason || "Dívida com impacto moderado no seu score."}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Installments List (Expandable) */}
              <div className="mt-4">
                <button 
                  onClick={() => setExpandedDebt(expandedDebt === debt.id ? null : debt.id)}
                  className="w-full flex items-center justify-between py-2 text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-primary-dark transition-colors"
                >
                  <span>Parcelas ({debt.paidInstallments}/{debt.totalInstallments})</span>
                  <ChevronRight size={14} className={cn("transition-transform", expandedDebt === debt.id && "rotate-90")} />
                </button>
                
                <AnimatePresence>
                  {expandedDebt === debt.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2 space-y-2">
                        {debtInstallments.sort((a, b) => a.installmentNumber - b.installmentNumber).map((inst) => {
                          const isPaid = inst.status === "paga";
                          const isOverdue = inst.status === "atrasada" || (new Date(inst.dueDate) < new Date() && inst.status === "pendente");
                          
                          return (
                            <div key={inst.id} className="flex items-center justify-between p-2 rounded-xl bg-gray-50 border border-gray-100">
                              <div className="flex items-center gap-3">
                                <div className={cn(
                                  "w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold",
                                  isPaid ? "bg-primary-green text-primary-dark" : 
                                  isOverdue ? "bg-red-500 text-white" : "bg-gray-200 text-gray-400"
                                )}>
                                  {inst.installmentNumber}
                                </div>
                                <div>
                                  <p className={cn("text-[11px] font-medium", isPaid ? "text-gray-400 line-through" : "text-primary-dark")}>
                                    Parcela {inst.installmentNumber}
                                  </p>
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">
                                    {formatDate(inst.dueDate)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-[11px] font-bold text-primary-dark">{formatCurrency(inst.value)}</span>
                                {isPaid ? (
                                  <CheckCircle size={14} className="text-primary-green" />
                                ) : (
                                  inst.status === "pendente" && (
                                    <button 
                                      onClick={() => setPayingInstallment(inst)}
                                      className="text-[10px] font-bold text-primary-green hover:underline"
                                    >
                                      Pagar
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Delete Button (Moved to bottom for cleaner look) */}
              <div className="mt-6 flex justify-end">
                  <button 
                    onClick={async () => {
                      if (confirm("Deseja excluir esta dívida? Todas as parcelas vinculadas também serão excluídas.")) {
                        await deleteDebt(debt.id);
                      }
                    }} 
                    className="flex items-center gap-1 text-[10px] font-bold text-red-400 hover:text-red-600 transition-colors uppercase tracking-widest"
                  >
                    <Trash2 size={12} /> Excluir Dívida
                  </button>
              </div>
            </motion.div>
          );
        })}
        {debts.length === 0 ? (
          <div className="py-20 text-center text-gray-400 italic">Nenhuma dívida registrada.</div>
        ) : filteredDebts.length === 0 ? (
          <div className="py-20 text-center text-gray-400 italic">Nenhuma dívida encontrada para os filtros aplicados.</div>
        ) : null}
      </div>

      <AnimatePresence>
        {isAdding && <DebtForm onClose={() => setIsAdding(false)} userProfile={userProfile} />}
        {editingDebt && <DebtForm onClose={() => setEditingDebt(null)} initialData={editingDebt} userProfile={userProfile} />}
        {payingInstallment && <PaymentForm installment={payingInstallment} onClose={() => setPayingInstallment(null)} />}
        {showStrategy && <StrategyModal strategy={strategy} onClose={() => setShowStrategy(false)} />}
        {showSimulation && simulatingDebt && <SimulationModal debt={simulatingDebt} onClose={() => { setShowSimulation(false); setSimulatingDebt(null); }} />}
      </AnimatePresence>

      {/* History Section */}
      {history.length > 0 && (
        <div className="space-y-4 pt-8">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-gray-400" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Histórico de Eventos</h3>
            </div>
          </div>
          <div className="space-y-3">
            {history.slice(0, 10).map((event) => (
              <div key={event.id} className="flex items-center justify-between p-4 rounded-2xl bg-white border border-gray-50">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center",
                    event.action === "paid" ? "bg-green-50 text-green-500" :
                    event.action === "overdue" || event.action === "penalty_applied" ? "bg-red-50 text-red-500" :
                    "bg-gray-50 text-gray-400"
                  )}>
                    {event.action === "paid" ? <CheckCircle size={14} /> :
                     event.action === "penalty_applied" ? <ShieldAlert size={14} /> :
                     <Clock size={14} />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary-dark">{event.description}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{formatDate(event.date)}</p>
                  </div>
                </div>
                {event.value && (
                  <span className={cn(
                    "text-xs font-black",
                    event.action === "paid" ? "text-primary-green" : "text-primary-red"
                  )}>
                    {event.action === "paid" ? "-" : "+"}{formatCurrency(event.value)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StrategyModal({ strategy, onClose }: { strategy: any, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-2xl rounded-[40px] bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary-lime flex items-center justify-center text-primary-dark shadow-lg shadow-primary-lime/20">
              <Brain size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Estratégia de Quitação</h3>
              <p className="text-[10px] font-bold text-primary-lime uppercase tracking-widest bg-primary-dark px-2 py-0.5 rounded-full inline-block mt-1">IA Copiloto</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <div className="space-y-8">
          <div className="p-6 rounded-3xl bg-primary-dark text-white relative overflow-hidden">
            <Sparkles size={40} className="absolute -top-4 -right-4 text-primary-lime opacity-20 rotate-12" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary-lime mb-2">Método Recomendado</p>
            <h4 className="text-2xl font-black mb-3">{strategy.strategyName}</h4>
            <p className="text-sm text-gray-300 leading-relaxed">{strategy.explanation}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-primary-green/10 border border-primary-green/20">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary-green mb-1">Economia Estimada</p>
              <p className="text-xl font-black text-primary-dark">{formatCurrency(strategy.potentialSavings)}</p>
            </div>
            <div className="p-5 rounded-3xl bg-blue-50 border border-blue-100">
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600 mb-1">Tempo Estimado</p>
              <p className="text-xl font-black text-primary-dark">{strategy.estimatedTimeMonths} meses</p>
            </div>
          </div>

          {strategy.comparison && (
            <div className="space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-widest text-gray-400">Comparação de Métodos</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {strategy.comparison.avalanche && (
                  <div className="p-5 rounded-3xl bg-amber-50/60 border border-amber-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={18} className="text-amber-600" />
                      <span className="text-sm font-bold text-amber-900">Método Avalanche</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">Foco nas dívidas com as maiores taxas de juros primeiro. Economiza o máximo de juros.</p>
                    <div className="text-xs font-bold space-y-1 text-amber-950">
                      <div>Economia: <span className="font-extrabold text-amber-700">{formatCurrency(strategy.comparison.avalanche.savings)}</span></div>
                      <div>Tempo: <span className="font-extrabold text-amber-700">{strategy.comparison.avalanche.timeMonths} meses</span></div>
                    </div>
                    {strategy.comparison.avalanche.pros && (
                      <div className="text-[10px] text-amber-800 bg-white/50 p-2 rounded-xl">
                        <span className="font-bold text-amber-900">Prós:</span> {strategy.comparison.avalanche.pros.slice(0, 2).join(", ")}
                      </div>
                    )}
                  </div>
                )}

                {strategy.comparison.snowball && (
                  <div className="p-5 rounded-3xl bg-blue-50/60 border border-blue-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <Target size={18} className="text-blue-600" />
                      <span className="text-sm font-bold text-blue-900">Bola de Neve</span>
                    </div>
                    <p className="text-[11px] text-blue-800 leading-relaxed">Foco nas dívidas de menor valor primeiro. Gera vitórias psicológicas rápidas.</p>
                    <div className="text-xs font-bold space-y-1 text-blue-950">
                      <div>Economia: <span className="font-extrabold text-blue-700">{formatCurrency(strategy.comparison.snowball.savings)}</span></div>
                      <div>Tempo: <span className="font-extrabold text-blue-700">{strategy.comparison.snowball.timeMonths} meses</span></div>
                    </div>
                    {strategy.comparison.snowball.pros && (
                      <div className="text-[10px] text-blue-800 bg-white/50 p-2 rounded-xl">
                        <span className="font-bold text-blue-900">Prós:</span> {strategy.comparison.snowball.pros.slice(0, 2).join(", ")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h5 className="text-xs font-bold uppercase tracking-widest text-gray-400">Passos do Plano</h5>
            <div className="space-y-3">
              {strategy.steps.map((step: string, i: number) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100">
                  <div className="w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center text-xs font-bold text-primary-dark shrink-0">
                    {i + 1}
                  </div>
                  <p className="text-sm text-primary-dark font-medium leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h5 className="text-xs font-bold uppercase tracking-widest text-gray-400">Prioridade de Pagamento</h5>
            <div className="space-y-3">
              {strategy.priorityList.map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-primary-dark">
                      {i === 0 ? <Zap size={20} className="text-primary-lime fill-current" /> : <ArrowRight size={20} className="text-gray-300" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary-dark">{item.debtName || `Dívida ${i+1}`}</p>
                      <p className="text-[10px] text-gray-400 font-medium">{item.reason}</p>
                    </div>
                  </div>
                  {i === 0 && <span className="px-3 py-1 rounded-full bg-primary-lime text-primary-dark text-[9px] font-black uppercase tracking-widest">Foco Total</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function SimulationModal({ debt, onClose }: { debt: Debt, onClose: () => void }) {
  const [extraPayment, setExtraPayment] = useState("500");
  const { simulatePrepayment } = useDebts();
  
  const result = simulatePrepayment(debt.id, parseFloat(extraPayment) || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-lg rounded-[40px] bg-white p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-lime flex items-center justify-center text-primary-dark">
              <Target size={20} />
            </div>
            <h3 className="text-xl font-bold">Simulação de Antecipação</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-primary-lime/10 border border-primary-lime/20">
            <p className="text-[10px] font-bold text-primary-dark uppercase tracking-widest mb-2">Quanto você pode pagar a mais hoje?</p>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-dark font-bold">R$</span>
              <input 
                type="number" 
                value={extraPayment} 
                onChange={e => setExtraPayment(e.target.value)}
                className="w-full rounded-2xl border-none bg-white py-4 pl-12 pr-4 text-2xl font-black text-primary-dark shadow-inner focus:ring-2 focus:ring-primary-lime"
                placeholder="0,00"
              />
            </div>

            {/* Quick Amount Suggestion Buttons */}
            <div className="flex gap-2 flex-wrap mt-3">
              {[100, 200, 500, 1000].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setExtraPayment(amt.toString())}
                  className="flex-1 py-1.5 px-2 bg-white text-primary-dark text-[9px] font-black uppercase tracking-wider rounded-xl border border-primary-lime/30 hover:bg-primary-lime/25 transition-colors shadow-sm"
                >
                  +{formatCurrency(amt)}
                </button>
              ))}
            </div>

            {/* Interactive Amortization Slider */}
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-[8px] font-bold uppercase tracking-wider text-primary-dark/60">
                <span>Ajuste Rápido</span>
                <span>Max: {formatCurrency(Math.ceil(debt.remainingValue))}</span>
              </div>
              <input
                type="range"
                min="0"
                max={Math.ceil(debt.remainingValue)}
                step="50"
                value={Math.min(parseFloat(extraPayment) || 0, debt.remainingValue)}
                onChange={e => setExtraPayment(e.target.value)}
                className="w-full h-1 bg-primary-dark/10 rounded-lg appearance-none cursor-pointer accent-primary-dark"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-primary-dark text-white">
              <p className="text-[9px] font-bold uppercase tracking-widest text-primary-lime mb-1">Novo Custo Total</p>
              <p className="text-xl font-black">{formatCurrency(result.newTotalCost)}</p>
              <p className="text-[9px] text-gray-400 mt-1">Redução no custo final</p>
            </div>
            <div className="p-5 rounded-3xl bg-primary-green text-primary-dark">
              <p className="text-[9px] font-bold uppercase tracking-widest opacity-60 mb-1">Economia em Juros</p>
              <p className="text-xl font-black">{formatCurrency(result.savings)}</p>
              <p className="text-[9px] opacity-60 mt-1">Dinheiro que volta pro seu bolso</p>
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-blue-50 border border-blue-100 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600 mb-1">Tempo Reduzido</p>
              <p className="text-xl font-black text-primary-dark">~{result.monthsSaved} meses</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <Clock size={20} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
            <div className="flex items-start gap-3">
              <Info size={16} className="text-blue-500 mt-0.5 shrink-0" />
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Esta simulação estima a economia de juros futuros ao amortizar o saldo devedor agora. O cálculo é baseado na proporção do pagamento extra em relação ao saldo restante.
              </p>
            </div>
          </div>

          <button onClick={onClose} className="w-full rounded-2xl bg-primary-dark py-4 font-bold text-white shadow-xl active:scale-95 transition-transform">
            Entendido
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function PaymentForm({ installment, onClose }: { installment: Installment, onClose: () => void }) {
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [paymentValue, setPaymentValue] = useState(installment.value.toString());
  const [isProcessing, setIsProcessing] = useState(false);
  const { accounts } = useContas();
  const { payInstallment } = useDebts();

  const selectedAccount = accounts.find(acc => acc.id === selectedAccountId);
  const isBalanceInsufficient = selectedAccount ? selectedAccount.balance < (parseFloat(paymentValue) || 0) : false;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) {
      alert("Por favor, selecione uma conta para o pagamento.");
      return;
    }

    setIsProcessing(true);
    try {
      await payInstallment(installment.id, selectedAccountId, parseFloat(paymentValue));
      onClose();
    } catch (error) {
      console.error("Error paying installment:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="w-full max-w-lg rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold">Pagar Parcela</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>
        
        <div className="mb-6 p-4 rounded-2xl bg-gray-50 space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Detalhes da Parcela</p>
          <div className="flex justify-between items-center">
            <span className="text-sm font-bold text-primary-dark">Parcela {installment.installmentNumber}</span>
            <span className="text-lg font-black text-primary-dark">{formatCurrency(installment.value)}</span>
          </div>
          <p className="text-[10px] text-gray-400 font-medium">Vencimento: {formatDate(installment.dueDate)}</p>
        </div>
        
        <form onSubmit={handlePayment} className="space-y-6">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor do Pagamento</label>
            <input 
              type="number" 
              required 
              value={paymentValue} 
              onChange={e => setPaymentValue(e.target.value)}
              className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm font-bold"
              placeholder="0,00"
            />
            <p className="text-[9px] text-gray-400 mt-1">Pague um valor maior para reduzir juros futuros.</p>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Conta para Pagamento</label>
            <select 
              required 
              value={selectedAccountId} 
              onChange={e => setSelectedAccountId(e.target.value)}
              className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm"
            >
              <option value="">Selecione uma conta</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name} (Saldo: {formatCurrency(acc.balance)})</option>
              ))}
            </select>
          </div>

          {isBalanceInsufficient && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-[10px] text-red-600 font-bold">
              <AlertCircle size={14} />
              <span>Saldo insuficiente nesta conta!</span>
            </div>
          )}

          <button type="submit" disabled={isProcessing} className="w-full rounded-2xl bg-primary-green py-4 font-bold text-primary-dark shadow-xl shadow-primary-green/20 active:scale-95 transition-transform disabled:opacity-50">
            {isProcessing ? "Processando..." : "Confirmar Pagamento"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function DebtForm({ onClose, initialData, userProfile }: { onClose: () => void, initialData?: Debt, userProfile: UserProfile }) {
  const { addDebt, updateDebt } = useDebts();
  const [name, setName] = useState(initialData?.name || "");
  const [creditor, setCreditor] = useState(initialData?.creditor || "");
  const [originalValue, setOriginalValue] = useState(initialData?.originalValue?.toString() || initialData?.totalValue?.toString() || "");
  const [totalValue, setTotalValue] = useState(initialData?.totalValue?.toString() || "");
  const [interestRate, setInterestRate] = useState(initialData?.interestRate?.toString() || "");
  const [interestType, setInterestType] = useState<InterestType>(initialData?.interestType || "simples");
  const [type, setType] = useState<DebtType>(initialData?.type || "parcelada");
  const [startDate, setStartDate] = useState(initialData?.startDate || new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(initialData?.dueDate || new Date().toISOString().split("T")[0]);
  const [totalInstallments, setTotalInstallments] = useState(initialData?.totalInstallments?.toString() || "1");
  const [penaltyRate, setPenaltyRate] = useState(initialData?.penaltyRate?.toString() || "2");
  const [dailyInterestRate, setDailyInterestRate] = useState(initialData?.dailyInterestRate?.toString() || "0.033");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !totalValue || !interestRate) return;

    setIsAnalyzing(true);

    const tValue = parseFloat(totalValue) || 0;
    const tInst = Math.max(1, parseInt(totalInstallments) || 1);

    const debtData: any = {
      name,
      creditor,
      originalValue: parseFloat(originalValue) || parseFloat(totalValue),
      totalValue: tValue,
      interestRate: parseFloat(interestRate),
      interestType,
      type,
      startDate,
      dueDate,
      totalInstallments: tInst,
      penaltyRate: parseFloat(penaltyRate) || 0,
      dailyInterestRate: parseFloat(dailyInterestRate) || 0,
      status: "ativa" as DebtStatus,
      priority: "media" as DebtPriority,
    };

    try {
      if (initialData) {
        await updateDebt(initialData.id, debtData, userProfile);
      } else {
        await addDebt(debtData, userProfile);
      }
      onClose();
    } catch (error) {
      console.error("Error saving debt:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="w-full max-w-lg rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold">{initialData ? "Editar Dívida" : "Nova Dívida"}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <Plus className="rotate-45" size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Nome da Dívida</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="Ex: Cartão Nubank, Empréstimo" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Credor</label>
              <input type="text" value={creditor} onChange={e => setCreditor(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="Banco, Pessoa..." />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Tipo de Dívida</label>
              <select value={type} onChange={e => { const val = e.target.value as DebtType; setType(val); if (val === "unica") setTotalInstallments("1"); }} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm">
                <option value="parcelada">Parcelada</option>
                <option value="unica">Pagamento Único</option>
              </select>
            </div>
          </div>

          {type === "parcelada" && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Número Total de Parcelas</label>
              <input type="number" min="1" required value={totalInstallments} onChange={e => setTotalInstallments(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="Ex: 12" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor Principal (Original)</label>
              <input type="number" required value={originalValue} onChange={e => setOriginalValue(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="R$ 0,00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor Total (Com Juros)</label>
              <input type="number" required value={totalValue} onChange={e => setTotalValue(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="R$ 0,00" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Juros Mensais %</label>
              <input type="number" step="0.01" required value={interestRate} onChange={e => setInterestRate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Tipo de Juros</label>
              <select value={interestType} onChange={e => setInterestType(e.target.value as InterestType)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm">
                <option value="simples">Simples</option>
                <option value="composto">Composto</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Multa por Atraso %</label>
              <input type="number" step="0.01" value={penaltyRate} onChange={e => setPenaltyRate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="2.00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Juros Diários %</label>
              <input type="number" step="0.001" value={dailyInterestRate} onChange={e => setDailyInterestRate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" placeholder="0.033" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Data de Início</label>
              <input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Vencimento (1ª Parc)</label>
              <input type="date" required value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm" />
            </div>
          </div>

          <button type="submit" disabled={isAnalyzing} className="w-full rounded-2xl bg-primary-red py-4 font-bold text-white shadow-xl shadow-primary-red/20 active:scale-95 transition-transform flex items-center justify-center gap-2 disabled:opacity-50">
            {isAnalyzing ? (
              <>
                <Sparkles size={20} className="animate-pulse" />
                Analisando com IA...
              </>
            ) : (
              "Salvar Dívida"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
