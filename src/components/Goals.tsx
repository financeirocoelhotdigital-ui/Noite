import React, { useState, useEffect } from "react";
import { Goal, Account, GoalContribution } from "../types";
import { formatCurrency, cn, formatDate } from "../lib/utils";
import { 
  Target, Plus, Trash2, ChevronRight, Calendar, Edit2, 
  TrendingUp, Brain, Sparkles, AlertCircle, Info, 
  ArrowUpRight, ArrowDownRight, History, Settings,
  Clock, CheckCircle2, ShieldAlert, Calculator
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useMetas } from "../context/MetasContext";
import { useContas } from "../context/ContasContext";
import { useTransacoes } from "../context/TransacoesContext";
import { analyzeGoalsStrategy } from "../services/geminiService";

export function Goals() {
  const { goals, loading, createGoal, updateGoal, deleteGoal, addContribution } = useMetas();
  const { accounts } = useContas();
  const { transactions } = useTransacoes();
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showHistory, setShowHistory] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeGoalsStrategy(goals, transactions, accounts);
      setAiAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-green border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-3xl font-black tracking-tighter text-primary-dark uppercase italic">
            Meus Objetivos
          </h2>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-1">
            {goals.length} Metas Estratégicas Ativas
          </p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex h-14 w-14 items-center justify-center rounded-[24px] bg-primary-dark text-primary-green shadow-2xl shadow-primary-dark/20 active:scale-90 transition-all duration-300"
        >
          <Plus size={28} strokeWidth={3} />
        </button>
      </div>

      {/* AI Strategy Card */}
      <div className="rounded-[32px] bg-primary-dark p-6 text-white shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-green/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-primary-green/20 transition-all duration-700" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-primary-green/20 flex items-center justify-center text-primary-green">
                <Brain size={24} />
              </div>
              <div>
                <h3 className="text-lg font-black tracking-tight">Estrategista de Metas</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary-green/60">IA de Decisão Ativa</p>
              </div>
            </div>
            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="flex items-center gap-2 rounded-xl bg-primary-green px-4 py-2 text-[10px] font-black uppercase text-primary-dark hover:bg-white transition-colors disabled:opacity-50"
            >
              <Sparkles size={14} />
              {isAnalyzing ? "Analisando..." : "Gerar Estratégia"}
            </button>
          </div>

          {aiAnalysis ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 text-primary-green mb-1">
                  <ArrowUpRight size={16} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Foco Prioritário</span>
                </div>
                <p className="text-sm font-medium text-gray-200 leading-relaxed italic">
                  "{aiAnalysis.prioritySuggestion}"
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[8px] font-black uppercase tracking-widest text-gray-400 block mb-1">Visão de Futuro</span>
                  <p className="text-[10px] font-bold text-primary-green">{aiAnalysis.futureVision}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[8px] font-black uppercase tracking-widest text-gray-400 block mb-1">Status Geral</span>
                  <p className="text-[10px] font-bold text-primary-green">{aiAnalysis.healthCheck}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {aiAnalysis.tips.map((tip: string, i: number) => (
                  <div key={i} className="flex items-center gap-1.5 text-[9px] font-black uppercase bg-white/10 px-3 py-1.5 rounded-lg border border-white/5">
                    <CheckCircle2 size={10} className="text-primary-green" />
                    {tip}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-4 text-center">
              <p className="text-xs text-gray-400 italic">Clique em "Gerar Estratégia" para que a IA analise seu progresso e sugira o melhor caminho.</p>
            </div>
          )}
        </div>
      </div>

      {/* Goals List */}
      <div className="grid grid-cols-1 gap-4">
        {goals.map((goal, index) => (
          <GoalItem 
            key={goal.id} 
            goal={goal} 
            index={index}
            onEdit={() => setEditingGoal(goal)} 
            onAddValue={() => setEditingGoal({ ...goal, isAddingValue: true })}
            onViewHistory={() => setShowHistory(goal.id)}
          />
        ))}

        {goals.length === 0 && (
          <div className="py-20 text-center">
            <div className="h-20 w-20 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-300 mb-4">
              <Target size={40} />
            </div>
            <p className="text-sm font-bold text-gray-500">Nenhum objetivo estratégico definido.</p>
            <button 
              onClick={() => setIsAdding(true)}
              className="mt-4 text-xs font-black uppercase text-primary-green"
            >
              Começar agora
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {(isAdding || editingGoal) && (
          <GoalForm 
            onClose={() => {
              setIsAdding(false);
              setEditingGoal(null);
            }} 
            initialData={editingGoal}
            accounts={accounts}
          />
        )}
        {showHistory && (
          <GoalHistoryModal 
            goal={goals.find(g => g.id === showHistory)!} 
            onClose={() => setShowHistory(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function GoalItem({ goal, index, onEdit, onAddValue, onViewHistory }: { 
  goal: any, 
  index: number,
  onEdit: () => void, 
  onAddValue: () => void,
  onViewHistory: () => void
}) {
  const healthColors = {
    verde: "bg-emerald-500",
    amarelo: "bg-amber-500",
    vermelho: "bg-rose-500"
  };

  const healthText = {
    verde: "No Ritmo",
    amarelo: "Risco",
    vermelho: "Atrasado"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="group relative overflow-hidden rounded-[32px] bg-white border border-gray-100 p-6 premium-shadow hover:shadow-xl transition-all duration-300"
    >
      {/* Health Indicator Line */}
      <div className={cn("absolute top-0 left-0 right-0 h-1.5", healthColors[goal.health as keyof typeof healthColors])} />

      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gray-50 flex items-center justify-center text-primary-dark group-hover:scale-110 transition-transform duration-500">
            <Target size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-primary-dark tracking-tight leading-tight">{goal.name}</h3>
              <div className={cn("px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest text-white", healthColors[goal.health as keyof typeof healthColors])}>
                {healthText[goal.health as keyof typeof healthColors]}
              </div>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400">
                <Calendar size={12} />
                {formatDate(goal.deadline)}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400">
                <Clock size={12} />
                {goal.monthsRemaining} meses restantes
              </div>
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xl font-black text-primary-dark tracking-tighter">
            {formatCurrency(goal.currentValue)}
          </div>
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            Meta: {formatCurrency(goal.targetValue)}
          </div>
        </div>
      </div>

      {/* Progress Bars */}
      <div className="space-y-4 mb-6">
        <div className="space-y-1.5">
          <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-gray-400">
            <span>Progresso Financeiro</span>
            <span className="text-primary-dark">{Math.round(goal.financialProgress)}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100 p-0.5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${goal.financialProgress}%` }}
              className={cn("h-full rounded-full", healthColors[goal.health as keyof typeof healthColors])}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-gray-400">
            <span>Tempo Decorrido</span>
            <span className="text-gray-600">{Math.round(goal.timeProgress)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-50">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${goal.timeProgress}%` }}
              className="h-full bg-gray-200"
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
          <div className="flex items-center gap-1.5 text-gray-400 mb-1">
            <Calculator size={12} />
            <span className="text-[8px] font-black uppercase tracking-widest">Aporte Mensal Necessário</span>
          </div>
          <div className="text-sm font-black text-primary-dark">
            {formatCurrency(goal.monthlyNeeded)}
          </div>
        </div>
        <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
          <div className="flex items-center gap-1.5 text-gray-400 mb-1">
            <TrendingUp size={12} />
            <span className="text-[8px] font-black uppercase tracking-widest">Status de Ritmo</span>
          </div>
          <div className={cn("text-sm font-black", goal.isAhead ? "text-emerald-600" : "text-rose-600")}>
            {goal.isAhead ? "Adiantado" : "Atrasado"}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button 
          onClick={onAddValue}
          className="flex-1 h-12 rounded-2xl bg-primary-dark text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-primary-dark/10 active:scale-95 transition-all"
        >
          Aportar
        </button>
        <button 
          onClick={onViewHistory}
          className="h-12 w-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-primary-green hover:text-primary-dark transition-all"
        >
          <History size={18} />
        </button>
        <button 
          onClick={onEdit}
          className="h-12 w-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-primary-green hover:text-primary-dark transition-all"
        >
          <Settings size={18} />
        </button>
      </div>
    </motion.div>
  );
}

function GoalForm({ onClose, initialData, accounts }: { onClose: () => void, initialData?: any, accounts: Account[] }) {
  const { createGoal, updateGoal, deleteGoal, addContribution } = useMetas();
  
  const [name, setName] = useState(initialData?.name || "");
  const [targetValue, setTargetValue] = useState(initialData?.targetValue?.toString() || "");
  const [currentValue, setCurrentValue] = useState(initialData?.currentValue?.toString() || "0");
  const [deadline, setDeadline] = useState(initialData?.deadline || "");
  const [priority, setPriority] = useState(initialData?.priority || "media");
  const [category, setCategory] = useState(initialData?.category || "outros");
  const [linkedAccountId, setLinkedAccountId] = useState(initialData?.linkedAccountId || "");
  const [autoContributionPercentage, setAutoContributionPercentage] = useState(initialData?.autoContributionPercentage?.toString() || "");
  const [isDynamic, setIsDynamic] = useState(initialData?.isDynamic || false);
  
  const [isAddingValue, setIsAddingValue] = useState(initialData?.isAddingValue || false);
  const [contributionValue, setContributionValue] = useState("");
  const [loading, setLoading] = useState(false);

  // Simulator State
  const [simTarget, setSimTarget] = useState(initialData?.targetValue || 0);
  const [simDeadline, setSimDeadline] = useState(initialData?.deadline || "");
  const [simMonthly, setSimMonthly] = useState(0);

  useEffect(() => {
    if (simTarget && simDeadline) {
      const now = new Date();
      const dl = new Date(simDeadline);
      const diffMonths = Math.max(1, Math.ceil((dl.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.44)));
      setSimMonthly((simTarget - parseFloat(currentValue || "0")) / diffMonths);
    }
  }, [simTarget, simDeadline, currentValue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (isAddingValue && initialData) {
        await addContribution(initialData.id, parseFloat(contributionValue), "manual");
      } else {
        const data = {
          name,
          targetValue: parseFloat(targetValue),
          currentValue: parseFloat(currentValue),
          deadline,
          priority,
          category,
          linkedAccountId: linkedAccountId || null,
          autoContributionPercentage: autoContributionPercentage ? parseFloat(autoContributionPercentage) : null,
          isDynamic,
          status: initialData?.status || "active"
        };

        if (initialData?.id) {
          await updateGoal(initialData.id, data);
        } else {
          await createGoal(data as any);
        }
      }
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (confirm("Deseja excluir este objetivo permanentemente?")) {
      setLoading(true);
      await deleteGoal(initialData.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="w-full max-w-lg rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-dark text-primary-green flex items-center justify-center">
              {isAddingValue ? <TrendingUp size={20} /> : <Target size={20} />}
            </div>
            <h3 className="text-xl font-black text-primary-dark">
              {isAddingValue ? "Aportar Valor" : initialData ? "Editar Objetivo" : "Novo Objetivo"}
            </h3>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400">
            <Plus className="rotate-45" size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {isAddingValue ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor do Aporte</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-primary-dark">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    autoFocus
                    value={contributionValue}
                    onChange={e => setContributionValue(e.target.value)}
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 pl-12 pr-4 text-2xl font-black text-primary-dark focus:ring-2 focus:ring-primary-green/20"
                    placeholder="0,00"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-400 italic text-center">Este aporte será registrado no histórico do objetivo e impactará seu progresso real.</p>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Nome do Objetivo</label>
                <input 
                  type="text" 
                  required 
                  value={name} 
                  onChange={e => {
                    setName(e.target.value);
                    setSimTarget(parseFloat(targetValue) || 0);
                  }} 
                  className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20" 
                  placeholder="Ex: Reserva de Emergência" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor Meta</label>
                  <input 
                    type="number" 
                    required 
                    value={targetValue} 
                    onChange={e => {
                      setTargetValue(e.target.value);
                      setSimTarget(parseFloat(e.target.value) || 0);
                    }} 
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20" 
                    placeholder="R$ 0,00" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Prazo Final</label>
                  <input 
                    type="date" 
                    required 
                    value={deadline} 
                    onChange={e => {
                      setDeadline(e.target.value);
                      setSimDeadline(e.target.value);
                    }} 
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20" 
                  />
                </div>
              </div>

              {/* Simulator Preview */}
              {(simTarget > 0 && simDeadline) && (
                <div className="p-4 rounded-3xl bg-primary-green/10 border border-primary-green/20">
                  <div className="flex items-center gap-2 text-primary-green mb-2">
                    <Calculator size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Simulador em Tempo Real</span>
                  </div>
                  <p className="text-xs font-bold text-primary-dark">
                    Para atingir esta meta no prazo, você precisará guardar <span className="text-primary-green">{formatCurrency(simMonthly)}</span> por mês.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Prioridade</label>
                  <select 
                    value={priority} 
                    onChange={e => setPriority(e.target.value as any)}
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Categoria</label>
                  <select 
                    value={category} 
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20"
                  >
                    <option value="reserva">Reserva</option>
                    <option value="viagem">Viagem</option>
                    <option value="bem">Bem de Consumo</option>
                    <option value="educacao">Educação</option>
                    <option value="outros">Outros</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Conta Vinculada (Opcional)</label>
                <select 
                  value={linkedAccountId} 
                  onChange={e => setLinkedAccountId(e.target.value)}
                  className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20"
                >
                  <option value="">Nenhuma conta vinculada</option>
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                  ))}
                </select>
                <p className="text-[9px] text-gray-400 mt-1 italic">O saldo desta conta será usado automaticamente como progresso da meta.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Aporte Automático (% da Renda)</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={autoContributionPercentage} 
                    onChange={e => setAutoContributionPercentage(e.target.value)}
                    className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-bold text-primary-dark focus:ring-2 focus:ring-primary-green/20"
                    placeholder="Ex: 10"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">%</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 rounded-2xl bg-gray-50 border border-gray-100">
                <input 
                  type="checkbox" 
                  id="isDynamic"
                  checked={isDynamic}
                  onChange={e => setIsDynamic(e.target.checked)}
                  className="h-5 w-5 rounded-lg border-gray-300 text-primary-green focus:ring-primary-green"
                />
                <label htmlFor="isDynamic" className="flex flex-col cursor-pointer">
                  <span className="text-xs font-bold text-primary-dark">Meta Dinâmica (Inflação)</span>
                  <span className="text-[10px] text-gray-400">Ajustar valor da meta automaticamente com o tempo</span>
                </label>
              </div>
            </>
          )}

          <div className="flex gap-3">
            {initialData && !isAddingValue && (
              <button 
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="h-14 w-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition-colors"
              >
                <Trash2 size={24} />
              </button>
            )}
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 rounded-2xl bg-primary-dark py-4 font-black text-white uppercase tracking-widest shadow-xl shadow-primary-dark/10 active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? "Processando..." : isAddingValue ? "Confirmar Aporte" : initialData ? "Salvar Alterações" : "Criar Objetivo"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function GoalHistoryModal({ goal, onClose }: { goal: any, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="w-full max-w-lg rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-dark text-primary-green flex items-center justify-center">
              <History size={20} />
            </div>
            <div>
              <h3 className="text-xl font-black text-primary-dark">Histórico de Aportes</h3>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{goal.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400">
            <Plus className="rotate-45" size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {goal.history && goal.history.length > 0 ? (
            goal.history.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center",
                    item.type === "auto" ? "bg-primary-green/20 text-primary-green" : "bg-primary-dark/10 text-primary-dark"
                  )}>
                    {item.type === "auto" ? <Sparkles size={18} /> : <TrendingUp size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-primary-dark">
                      {item.type === "auto" ? "Aporte Automático" : "Aporte Manual"}
                    </p>
                    <p className="text-[10px] text-gray-400 font-medium">{formatDate(item.date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-emerald-600">+{formatCurrency(item.value)}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-gray-400 italic text-sm">Nenhum aporte registrado ainda.</div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
