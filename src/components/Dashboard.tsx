import React, { useState } from "react";
import { Receivable, Transaction, Account, Card, Goal, Debt, FamilyMember, Budget, AIInsight, UserProfile, WealthItem, Debtor } from "../types";
import { cn } from "../lib/utils";
import { useFormat } from "../hooks/useFormat";
import { TrendingUp, TrendingDown, CreditCard, Wallet, Target, AlertCircle, PieChart, Users, Calculator, ChevronRight, Plus, Heart, Bell, Search, ArrowUpRight, ArrowDownRight, Sparkles, Landmark, ShieldCheck, Zap, Calendar, Trophy, Star, Menu } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { motion } from "framer-motion";
import { differenceInDays } from "date-fns";
import { BankIcon } from "./BankIcon";
import { calculateFinancialProtection } from "../lib/financialCalculations";
import { useContas } from "../context/ContasContext";
import { useCartoes } from "../context/CartoesContext";
import { useTransacoes } from "../context/TransacoesContext";
import { useCategorias } from "../context/CategoriasContext";

import { useOrcamento } from "../context/OrcamentoContext";
import { useMetas } from "../context/MetasContext";

import { useDebts } from "../context/DebtsContext";
import { useReceivables } from "../context/ReceivablesContext";
import { useWealth } from "../context/WealthContext";
import { useInvestments } from "../context/InvestmentContext";

import { useActionPlan } from "../context/ActionPlanContext";
import { useReminders } from "../context/ReminderContext";
import { useDiagnosis } from "../context/DiagnosisContext";
import { useInsights } from "../context/InsightsContext";
import { DashboardDesktop } from "./DashboardDesktop";

interface DashboardProps {
  userProfile: UserProfile;
  family: FamilyMember[];
  insights: AIInsight[];
  debtors: Debtor[];
  onTabChange: (tab: string) => void;
  mostrarMensagem?: (msg: string) => void;
}

export function Dashboard({ userProfile, family, insights, debtors, onTabChange, mostrarMensagem }: DashboardProps) {
  const { formatCurrency, formatDate } = useFormat(userProfile);
  const { accounts } = useContas();
  const { cards } = useCartoes();
  const { transactions } = useTransacoes();
  const { stats } = useOrcamento();
  const { goals, stats: goalsStats } = useMetas();
  const { debts } = useDebts();
  const { receivables } = useReceivables();
  const { wealth } = useWealth();
  const { investments } = useInvestments();
  
  const totalBalance = accounts.reduce((acc, curr) => acc + curr.balance, 0);
  const totalWealth = wealth.reduce((acc, curr) => acc + curr.value, 0);
  const totalInvestments = investments.reduce((acc, curr) => acc + curr.currentValue, 0);
  const totalIncome = transactions.filter(t => t.type === "income").reduce((acc, curr) => acc + curr.value, 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((acc, curr) => acc + curr.value, 0);
  const totalDebts = debts.filter(d => d.status !== "quitada").reduce((acc, curr) => acc + curr.remainingValue, 0);
  const totalReceivables = receivables.filter(r => r.status !== "recebido").reduce((acc, curr) => acc + curr.remainingValue, 0);
  const netWorth = (totalBalance + totalWealth + totalInvestments + totalReceivables) - totalDebts;

  // Chart Data Processing
  const [timeRange, setTimeRange] = useState<"week" | "month">("month");

  const getChartData = () => {
    const now = new Date();
    const days = timeRange === "week" ? 7 : 30;
    const data: any[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      
      const dayTransactions = transactions.filter(t => t.date.startsWith(dateStr));
      
      const income = dayTransactions
        .filter(t => t.type === "income")
        .reduce((acc, curr) => acc + curr.value, 0);
      
      const expense = dayTransactions
        .filter(t => t.type === "expense")
        .reduce((acc, curr) => acc + curr.value, 0);
      
      // Assuming transfers are transactions with category "Transferência" or similar
      // Since there's no explicit transfer type, we'll look for the category
      const transfer = dayTransactions
        .filter(t => t.category.toLowerCase().includes("transferência") || t.category.toLowerCase().includes("transfer"))
        .reduce((acc, curr) => acc + curr.value, 0);

      data.push({
        name: d.toLocaleDateString("pt-BR", { day: "2-digit" }),
        fullDate: d.toLocaleDateString("pt-BR"),
        income,
        expense,
        transfer,
      });
    }
    return data;
  };

  const chartData = getChartData();

  // Smart Alerts Logic
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const thisMonthIncome = transactions
    .filter(t => t.type === "income" && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear)
    .reduce((acc, curr) => acc + curr.value, 0);
    
  const lastMonthIncome = transactions
    .filter(t => t.type === "income" && new Date(t.date).getMonth() === (currentMonth === 0 ? 11 : currentMonth - 1) && new Date(t.date).getFullYear() === (currentMonth === 0 ? currentYear - 1 : currentYear))
    .reduce((acc, curr) => acc + curr.value, 0);

  const impulsiveExpenses = transactions.filter(t => t.type === "expense" && t.isImpulsive);
  const budgetExceeded = totalExpense > totalIncome && totalIncome > 0;
  const incomeDropped = lastMonthIncome > 0 && thisMonthIncome < lastMonthIncome * 0.9;

  const { securityScore, monthsCovered, idealMonths } = calculateFinancialProtection(accounts, transactions, debts, userProfile, family);
  const { actionItems } = useActionPlan();
  const { reminders, userEvents } = useReminders();
  const { diagnosis, userBadges, scoreHistory } = useDiagnosis();
  const { insights: strategicInsights } = useInsights();
  const scoreDropped = scoreHistory.length >= 2 && scoreHistory[scoreHistory.length - 1].score < scoreHistory[scoreHistory.length - 2].score;

  const accountsToReconcile = accounts.filter(acc => {
    if (!acc.lastReconciliation) return true;
    const daysSinceRec = differenceInDays(new Date(), new Date(acc.lastReconciliation));
    return daysSinceRec > 7;
  });

  const pendingActionItems = actionItems.filter(a => a.status === "pendente");
  const urgentActions = pendingActionItems.filter(a => a.priority === "urgente");

  const upcomingReminders = reminders
    .filter(r => r.status === "ativo")
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  const upcomingEvents = userEvents
    .filter(e => e.status !== "concluido")
    .sort((a, b) => new Date(a.dateInicio).getTime() - new Date(b.dateInicio).getTime())
    .slice(0, 3);

  // Emotional Analysis
  const emotions = transactions.filter(t => t.emotion).map(t => t.emotion);
  const dominantEmotion = emotions.length > 0 
    ? emotions.reduce((acc, curr) => {
        acc[curr!] = (acc[curr!] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    : null;
  
  const topEmotion = dominantEmotion 
    ? Object.entries(dominantEmotion).sort((a, b) => b[1] - a[1])[0][0]
    : "Nenhuma";

  const abrirDividas = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Dívidas");
      mostrarMensagem("abrindo tela Dívidas");
    }
    onTabChange("debts");
  };

  const abrirCartoes = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Cartões");
      mostrarMensagem("abrindo tela Cartões");
    }
    onTabChange("cards");
  };

  const abrirPatrimonio = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Patrimônio");
      mostrarMensagem("abrindo tela Patrimônio");
    }
    onTabChange("wealth");
  };

  const abrirInvestimentos = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Investimentos");
      mostrarMensagem("abrindo tela Investimentos");
    }
    onTabChange("investments");
  };

  const emotionEmojis: Record<string, string> = {
    feliz: "😊", neutro: "😐", triste: "😢", ansioso: "😰", irritado: "😠",
    empolgado: "🤩", estressado: "😫", racional: "🧠", culpado: "😔",
    inseguro: "😟", motivado: "💪", impulsivo: "⚡"
  };

  return (
    <>
      {/* Desktop View */}
      <div className="hidden lg:block">
        <DashboardDesktop 
          userProfile={userProfile}
          family={family}
          insights={insights}
          debtors={debtors}
          onTabChange={onTabChange}
        />
      </div>

      {/* Mobile View */}
      <div className="lg:hidden bg-bg-light min-h-screen">
        {/* Top Green Area */}
      <section className="bg-primary-dark text-white rounded-b-5xl pb-12 pt-8 px-6 relative overflow-hidden">
        {/* Background Accents */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-lime/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-green/5 rounded-full blur-3xl -ml-24 -mb-24"></div>

        {/* Header */}
        <div className="flex items-center justify-between mb-10 relative z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                if ((window as any).openSidebar) {
                  (window as any).openSidebar();
                } else if (mostrarMensagem) {
                  mostrarMensagem("Menu");
                }
              }}
              className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 backdrop-blur-xl text-white/80 hover:bg-white/10 transition-all active:scale-95"
              aria-label="Abrir Menu"
            >
              <Menu size={20} />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10 backdrop-blur-xl overflow-hidden flex-shrink-0">
              {userProfile.photoURL ? (
                <img src={userProfile.photoURL} alt={userProfile.displayName} className="w-full h-full object-cover rounded-2xl" referrerPolicy="no-referrer" />
              ) : (
                <Users className="w-6 h-6 text-primary-lime" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-white/50 font-bold uppercase tracking-wide">Olá, bem-vindo</p>
              <h1 className="text-sm font-black tracking-tight truncate max-w-[120px]">{userProfile.displayName || "Usuário"}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => { if (mostrarMensagem) mostrarMensagem("Pesquisar clicado (Dashboard)"); }}
              className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 backdrop-blur-xl text-white/80 hover:bg-white/10 transition-all active:scale-95"
            >
              <Search size={20} />
            </button>
            <button 
              onClick={() => { if (mostrarMensagem) mostrarMensagem("Notificações clicado (Dashboard)"); }}
              className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 backdrop-blur-xl text-white/80 hover:bg-white/10 transition-all relative active:scale-95"
            >
              <Bell size={20} />
              <span className="absolute top-3 right-3 w-2 h-2 bg-primary-red rounded-full border-2 border-primary-dark"></span>
            </button>
          </div>
        </div>

        {/* Balance Display */}
        <div className="mb-10 text-center relative z-10">
          <p className="text-xs text-white/40 font-bold uppercase tracking-[0.2em] mb-2">Saldo Total Disponível</p>
          <h2 className="text-5xl font-bold tracking-tighter mb-2">
            {formatCurrency(totalBalance)}
          </h2>
          <div className="flex items-center justify-center gap-2 text-primary-lime text-xs font-bold">
            <ArrowUpRight size={14} />
            <span>+2.4% este mês</span>
          </div>
        </div>

        {/* Financial Protection Score Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-10 bg-white/10 rounded-4xl p-6 border border-white/10 backdrop-blur-xl relative overflow-hidden group cursor-pointer"
          onClick={() => onTabChange("emergency_reserve")}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary-lime/20 flex items-center justify-center text-primary-lime">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Proteção Financeira</h3>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-widest">Nível de Segurança</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-primary-lime">{securityScore}</span>
              <span className="text-xs font-bold text-white/30">/100</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-white/40 uppercase tracking-widest">
              <span>{monthsCovered.toFixed(1)} meses de cobertura</span>
              <span>Meta: {idealMonths} meses</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-lime transition-all duration-1000" 
                style={{ width: `${Math.min((monthsCovered / idealMonths) * 100, 100)}%` }} 
              />
            </div>
          </div>
          
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-primary-lime animate-pulse" />
              <span className="text-[10px] font-bold text-white/60">IA: {securityScore < 60 ? "Risco detectado" : "Proteção estável"}</span>
            </div>
            <ChevronRight size={16} className="text-white/30 group-hover:text-white transition-colors" />
          </div>
        </motion.div>

        {/* Financial Diagnosis Score Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-10 bg-gradient-to-br from-amber-500/20 to-amber-600/10 rounded-4xl p-6 border border-amber-500/20 backdrop-blur-xl relative overflow-hidden group cursor-pointer"
          onClick={() => onTabChange("diagnosis")}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                <Trophy size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Score & Insígnias</h3>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-widest">Diagnóstico de Saúde</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-amber-400">{diagnosis?.score || 0}</span>
              <span className="text-xs font-bold text-white/30">/100</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex -space-x-2">
              {userBadges.slice(0, 5).map((ub, i) => (
                <div key={i} className="w-8 h-8 rounded-full bg-amber-500 border-2 border-primary-dark flex items-center justify-center text-[10px] font-black text-primary-dark">
                  <Star size={12} fill="currentColor" />
                </div>
              ))}
              {userBadges.length > 5 && (
                <div className="w-8 h-8 rounded-full bg-white/10 border-2 border-primary-dark flex items-center justify-center text-[10px] font-bold text-white">
                  +{userBadges.length - 5}
                </div>
              )}
              {userBadges.length === 0 && (
                <span className="text-[10px] font-bold text-white/40 italic">Nenhuma insígnia ainda</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Ver Diagnóstico</span>
              <ChevronRight size={16} className="text-white/30 group-hover:text-white transition-colors" />
            </div>
          </div>
        </motion.div>

        {/* AI Strategic Insights Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-10 bg-gradient-to-br from-indigo-600/20 to-indigo-700/10 rounded-4xl p-6 border border-indigo-500/20 backdrop-blur-xl relative overflow-hidden group cursor-pointer"
          onClick={() => onTabChange("ai_insights")}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Zap size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Insights Estratégicos</h3>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-widest">Sugestões da IA</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-indigo-400">
                {strategicInsights.filter(i => i.status === "ativo").length}
              </span>
              <span className="text-xs font-bold text-white/30"> ativos</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex-1 pr-4">
              {strategicInsights.filter(i => i.status === "ativo").length > 0 ? (
                <p className="text-xs font-medium text-white/70 line-clamp-1 italic">
                  "{strategicInsights.filter(i => i.status === "ativo")[0].title}"
                </p>
              ) : (
                <p className="text-xs font-medium text-white/40 italic">Nenhum insight novo disponível</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Ver Todos</span>
              <ChevronRight size={16} className="text-white/30 group-hover:text-white transition-colors" />
            </div>
          </div>
        </motion.div>

        {/* Receivables Summary Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-10 bg-white/5 rounded-4xl p-6 border border-white/5 backdrop-blur-xl relative overflow-hidden group cursor-pointer"
          onClick={() => onTabChange("receivables")}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                <Calculator size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Dinheiro Emprestado</h3>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-widest">Total a Receber</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-white">{formatCurrency(totalReceivables)}</span>
              <div className="flex items-center justify-end gap-1 text-[10px] font-bold text-blue-400 mt-1">
                <ArrowUpRight size={12} />
                <span>{receivables.filter(r => r.status !== "recebido").length} pendentes</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Chart */}
        <div className="w-full relative z-10 -mx-6 px-2" style={{ width: 'calc(100% + 3rem)' }}>
          <div className="flex items-center justify-between mb-4 px-4">
            <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">Fluxo de Caixa</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => setTimeRange("week")}
                className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold transition-all",
                  timeRange === "week" ? "bg-primary-lime text-primary-dark" : "bg-white/5 text-white/60 border border-white/5"
                )}
              >
                7D
              </button>
              <button 
                onClick={() => setTimeRange("month")}
                className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold transition-all",
                  timeRange === "month" ? "bg-primary-lime text-primary-dark" : "bg-white/5 text-white/60 border border-white/5"
                )}
              >
                30D
              </button>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontWeight: "bold" }}
                  dy={10}
                />
                <YAxis 
                  hide={true}
                  domain={['auto', 'auto']}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#06261F", 
                    border: "1px solid rgba(255,255,255,0.1)", 
                    borderRadius: "16px", 
                    fontSize: "11px", 
                    color: "#fff",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
                    padding: "12px"
                  }}
                  itemStyle={{ padding: "2px 0" }}
                  labelStyle={{ marginBottom: "8px", color: "rgba(255,255,255,0.5)", fontWeight: "bold" }}
                  formatter={(value: number) => [formatCurrency(value), ""]}
                  labelFormatter={(label, data) => {
                    const item = data[0]?.payload;
                    return item ? item.fullDate : label;
                  }}
                  cursor={{ stroke: "rgba(255,255,255,0.1)", strokeWidth: 1 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="income" 
                  name="Receita"
                  stroke="#10B981" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#10B981", strokeWidth: 2, stroke: "#06261F" }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  animationDuration={1500}
                />
                <Line 
                  type="monotone" 
                  dataKey="expense" 
                  name="Despesa"
                  stroke="#F87171" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#F87171", strokeWidth: 2, stroke: "#06261F" }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  animationDuration={1500}
                />
                <Line 
                  type="monotone" 
                  dataKey="transfer" 
                  name="Transferência"
                  stroke="#60A5FA" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#60A5FA", strokeWidth: 2, stroke: "#06261F" }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  animationDuration={1500}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom White Area */}
      <div className="px-6 -mt-6 pb-32 relative z-20">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={abrirPatrimonio}
            className="bg-white rounded-4xl p-6 premium-shadow border border-white cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary-dark/5 flex items-center justify-center text-primary-dark group-hover:bg-primary-dark group-hover:text-white transition-all">
                  <Landmark size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Patrimônio Líquido</p>
                  <h3 className="text-2xl font-bold tracking-tight text-primary-dark">{formatCurrency(netWorth)}</h3>
                </div>
              </div>
              <ChevronRight size={20} className="text-gray-300 group-hover:text-primary-dark transition-colors" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-bg-light rounded-3xl p-4 border border-gray-100/50">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-primary-green"></div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Ativos</span>
                </div>
                <p className="text-lg font-bold text-primary-dark">{formatCurrency(totalWealth + totalInvestments)}</p>
              </div>
              <div 
                onClick={(e) => { e.stopPropagation(); abrirDividas(); }}
                className="bg-bg-light rounded-3xl p-4 border border-gray-100/50 active:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full bg-primary-red"></div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dívidas</span>
                </div>
                <p className="text-lg font-bold text-primary-red">{formatCurrency(totalDebts)}</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onClick={abrirInvestimentos}
            className="bg-primary-dark rounded-4xl p-6 premium-shadow border border-primary-dark cursor-pointer group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-green/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-primary-lime group-hover:bg-primary-lime group-hover:text-primary-dark transition-all">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Investimentos</p>
                  <h3 className="text-2xl font-bold tracking-tight text-white">{formatCurrency(totalInvestments)}</h3>
                </div>
              </div>
              <ChevronRight size={20} className="text-white/30 group-hover:text-white transition-colors" />
            </div>
            
            <div className="grid grid-cols-2 gap-4 relative z-10">
              <div className="bg-white/5 rounded-3xl p-4 border border-white/5">
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider mb-1">Rendimento</p>
                <div className="flex items-center gap-1 text-primary-lime">
                  <ArrowUpRight size={14} />
                  <span className="text-lg font-bold">+R$ 1.240</span>
                </div>
              </div>
              <div className="bg-white/5 rounded-3xl p-4 border border-white/5">
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider mb-1">Projeção 12m</p>
                <p className="text-lg font-bold text-white">{formatCurrency(totalInvestments * 1.12)}</p>
              </div>
            </div>
          </motion.div>

          {/* Cartões Card (Added for Mobile) */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            onClick={abrirCartoes}
            className="bg-white rounded-4xl p-6 premium-shadow border border-white cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary-dark/5 flex items-center justify-center text-primary-dark group-hover:bg-primary-dark group-hover:text-white transition-all">
                  <CreditCard size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cartões de Crédito</p>
                  <h3 className="text-2xl font-bold tracking-tight text-primary-dark">{cards.length} {cards.length === 1 ? "Cartão" : "Cartões"}</h3>
                </div>
              </div>
              <ChevronRight size={20} className="text-gray-300 group-hover:text-primary-dark transition-colors" />
            </div>
          </motion.div>
        </div>

        {/* Secondary Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mb-8">
          {/* Emotional Balance */}
          <div onClick={() => onTabChange("emotional_analysis")} className="cursor-pointer">
            <CardWrapper title="Clima Financeiro" icon={Heart} color="red">
              <div className="flex items-center gap-4">
                <div className="text-5xl drop-shadow-sm">{emotionEmojis[topEmotion] || "✨"}</div>
                <div>
                  <div className="text-base font-bold capitalize text-primary-dark">{topEmotion}</div>
                  <div className="text-xs text-gray-400 font-medium">Sentimento dominante nas suas compras</div>
                </div>
              </div>
            </CardWrapper>
          </div>

          {/* Budget Progress */}
          <div onClick={() => onTabChange("budgeting")} className="cursor-pointer">
            <CardWrapper title="Orçamento Mensal" icon={PieChart} color="green">
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Gasto Atual</p>
                    <p className="text-lg font-bold text-primary-dark">{formatCurrency(stats.spentTotal)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Planejado</p>
                    <p className="text-sm font-bold text-gray-500">{formatCurrency(stats.plannedTotal)}</p>
                  </div>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, stats.plannedTotal > 0 ? (stats.spentTotal / stats.plannedTotal) * 100 : 0)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={cn(
                      "h-full rounded-full transition-all",
                      stats.plannedTotal > 0 && (stats.spentTotal / stats.plannedTotal) > 0.9 ? "bg-primary-red" : "bg-primary-green"
                    )}
                  />
                </div>
                {stats.plannedTotal > 0 && (
                  <p className="text-[10px] font-bold text-gray-400 text-center">
                    {((stats.spentTotal / stats.plannedTotal) * 100).toFixed(0)}% do orçamento utilizado
                  </p>
                )}
              </div>
            </CardWrapper>
          </div>

          {/* Goals Health */}
          <div onClick={() => onTabChange("goals")} className="cursor-pointer">
            <CardWrapper title="Saúde das Metas" icon={Target} color="lime">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Acumulado</p>
                    <p className="text-lg font-bold text-primary-dark">{formatCurrency(goalsStats.totalSaved)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Saúde Geral</p>
                    <div className="flex items-center gap-1.5 justify-end">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        goalsStats.health === "verde" ? "bg-emerald-500" : goalsStats.health === "amarelo" ? "bg-amber-500" : "bg-rose-500"
                      )}></div>
                      <span className="text-xs font-bold text-primary-dark capitalize">{goalsStats.health === "verde" ? "No Ritmo" : goalsStats.health === "amarelo" ? "Risco" : "Atrasado"}</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center p-2 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <p className="text-[8px] font-black uppercase text-emerald-600 mb-0.5">No Ritmo</p>
                    <p className="text-xs font-black text-emerald-700">{goals.filter(g => g.health === "verde").length}</p>
                  </div>
                  <div className="text-center p-2 rounded-2xl bg-amber-50 border border-amber-100">
                    <p className="text-[8px] font-black uppercase text-amber-600 mb-0.5">Risco</p>
                    <p className="text-xs font-black text-amber-700">{goals.filter(g => g.health === "amarelo").length}</p>
                  </div>
                  <div className="text-center p-2 rounded-2xl bg-rose-50 border border-rose-100">
                    <p className="text-[8px] font-black uppercase text-rose-600 mb-0.5">Atrasado</p>
                    <p className="text-xs font-black text-rose-700">{goals.filter(g => g.health === "vermelho").length}</p>
                  </div>
                </div>
              </div>
            </CardWrapper>
          </div>
        </div>

        {/* Smart Alerts */}
        {(budgetExceeded || incomeDropped || impulsiveExpenses.length > 0 || accountsToReconcile.length > 0 || urgentActions.length > 0 || scoreDropped || upcomingReminders.some(r => new Date(r.date) < new Date())) && (
          <div className="mb-8 space-y-4">
            {scoreDropped && (
              <div className="bg-amber-50 border border-amber-100 rounded-4xl p-6 flex items-start gap-4 cursor-pointer hover:bg-amber-100/50 transition-colors" onClick={() => onTabChange("diagnosis")}>
                <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                  <TrendingDown size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-amber-600 uppercase tracking-widest mb-1">Score em Queda</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Seu score financeiro diminuiu recentemente. Veja o diagnóstico para entender o que aconteceu e como recuperar.
                  </p>
                </div>
                <ChevronRight size={20} className="text-amber-300 self-center" />
              </div>
            )}
            {upcomingReminders.some(r => new Date(r.date) < new Date()) && (
              <div className="bg-red-50 border border-red-100 rounded-4xl p-6 flex items-start gap-4 cursor-pointer hover:bg-red-100/50 transition-colors" onClick={() => onTabChange("reminders")}>
                <div className="w-12 h-12 rounded-2xl bg-red-500 flex items-center justify-center text-white shadow-lg shadow-red-500/20">
                  <Bell size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-red-600 uppercase tracking-widest mb-1">Lembretes Atrasados</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Você tem lembretes financeiros que já venceram. Verifique para evitar multas.
                  </p>
                </div>
                <ChevronRight size={20} className="text-red-300 self-center" />
              </div>
            )}
            {urgentActions.length > 0 && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-4xl p-6 flex items-start gap-4 cursor-pointer hover:bg-indigo-100/50 transition-colors" onClick={() => onTabChange("ai_action_plan")}>
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
                  <Sparkles size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-1">Ações Urgentes</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Você tem {urgentActions.length} {urgentActions.length === 1 ? "ação urgente pendente" : "ações urgentes pendentes"} no seu plano de ação.
                  </p>
                </div>
                <ChevronRight size={20} className="text-indigo-300 self-center" />
              </div>
            )}
            {accountsToReconcile.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-4xl p-6 flex items-start gap-4 cursor-pointer hover:bg-emerald-100/50 transition-colors" onClick={() => onTabChange("reconciliation")}>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                  <ShieldCheck size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-emerald-600 uppercase tracking-widest mb-1">Conciliação Pendente</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    {accountsToReconcile.length === 1 
                      ? `A conta ${accountsToReconcile[0].name} não é conciliada há mais de 7 dias.`
                      : `Você tem ${accountsToReconcile.length} contas que não são conciliadas há mais de 7 dias.`}
                  </p>
                </div>
                <ChevronRight size={20} className="text-emerald-300 self-center" />
              </div>
            )}
            {budgetExceeded && (
              <div className="bg-rose-50 border border-rose-100 rounded-4xl p-6 flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
                  <AlertCircle size={24} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-rose-600 uppercase tracking-widest mb-1">Orçamento Excedido</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Seus gastos totais superaram suas receitas este mês. Revise suas despesas essenciais.
                  </p>
                </div>
              </div>
            )}
            {incomeDropped && (
              <div className="bg-amber-50 border border-amber-100 rounded-4xl p-6 flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                  <TrendingDown size={24} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-600 uppercase tracking-widest mb-1">Queda de Receita</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Sua receita este mês está significativamente menor que no mês passado. Verifique suas fontes de renda.
                  </p>
                </div>
              </div>
            )}
            {impulsiveExpenses.length > 0 && (
              <div className="bg-purple-50 border border-purple-100 rounded-4xl p-6 flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
                  <Zap size={24} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-purple-600 uppercase tracking-widest mb-1">Gastos Impulsivos</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-medium">
                    Detectamos {impulsiveExpenses.length} gastos marcados como impulsivos. Isso pode comprometer suas metas.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* AI Insight */}
        <div className="mb-8">
          <div className="bg-primary-dark rounded-4xl p-6 text-white relative overflow-hidden premium-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-lime/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
            <div className="flex items-start gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-primary-lime flex items-center justify-center text-primary-dark shadow-lg shadow-primary-lime/20">
                <Sparkles size={24} />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-primary-lime uppercase tracking-widest mb-2">Insight da IA</h4>
                <p className="text-sm text-white/80 leading-relaxed font-medium italic">
                  {strategicInsights.filter(i => i.status === "ativo").length > 0 
                    ? `"${strategicInsights.filter(i => i.status === "ativo")[0].description}"`
                    : '"Seu gasto com alimentação subiu 15% este mês. Tente reduzir jantares fora para atingir sua meta de viagem mais rápido."'}
                </p>
                {strategicInsights.filter(i => i.status === "ativo").length > 0 && (
                  <button 
                    onClick={() => onTabChange("ai_insights")}
                    className="mt-3 text-xs font-bold text-primary-lime flex items-center gap-1 underline underline-offset-4"
                  >
                    Ver sugestão completa <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Collection Alerts */}
        {receivables.some(r => r.status === "atrasado" || r.risk === "critico") && (
          <div className="mb-8">
            <div className="bg-primary-red/10 border border-primary-red/20 rounded-4xl p-6 relative overflow-hidden">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-red flex items-center justify-center text-white shadow-lg shadow-primary-red/20">
                  <AlertCircle size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-primary-red uppercase tracking-widest mb-1">Alertas de Cobrança</h4>
                  <p className="text-sm text-primary-dark/80 leading-relaxed font-medium">
                    Você tem {receivables.filter(r => r.status === "atrasado").length} cobranças atrasadas e {receivables.filter(r => r.risk === "critico").length} de alto risco.
                  </p>
                  <button 
                    onClick={() => onTabChange("receivables")}
                    className="mt-3 text-xs font-bold text-primary-red flex items-center gap-1 underline underline-offset-4"
                  >
                    Ver prioridades de cobrança <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Transactions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Reminders List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Próximos Lembretes</h3>
              <button 
                onClick={() => onTabChange("reminders")}
                className="text-xs font-bold text-primary-dark flex items-center gap-1"
              >
                Ver Todos <ChevronRight size={14} />
              </button>
            </div>
            <div className="space-y-3">
              {upcomingReminders.map((r, idx) => (
                <div key={r.id} className="flex items-center justify-between rounded-3xl bg-white p-4 premium-shadow border border-white">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      new Date(r.date) < new Date() ? "bg-red-50 text-red-500" : "bg-primary-green/10 text-primary-green"
                    )}>
                      <Bell size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-primary-dark">{r.title}</div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {new Date(r.date).toLocaleDateString("pt-BR")}
                      </div>
                    </div>
                  </div>
                  {r.actionData?.value && (
                    <div className="text-sm font-bold text-primary-dark">
                      {formatCurrency(r.actionData.value)}
                    </div>
                  )}
                </div>
              ))}
              {upcomingReminders.length === 0 && (
                <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                  <p className="text-xs text-gray-400 font-bold">Nenhum lembrete próximo</p>
                </div>
              )}
            </div>
          </div>

          {/* Events List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Eventos Agendados</h3>
              <button 
                onClick={() => onTabChange("reminders")}
                className="text-xs font-bold text-primary-dark flex items-center gap-1"
              >
                Ver Todos <ChevronRight size={14} />
              </button>
            </div>
            <div className="space-y-3">
              {upcomingEvents.map((e, idx) => (
                <div key={e.id} className="flex items-center justify-between rounded-3xl bg-white p-4 premium-shadow border border-white">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-primary-dark">{e.name}</div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {new Date(e.dateInicio).toLocaleDateString("pt-BR")}
                      </div>
                    </div>
                  </div>
                  <div className="px-2 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-500 uppercase">
                    {e.type}
                  </div>
                </div>
              ))}
              {upcomingEvents.length === 0 && (
                <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                  <p className="text-xs text-gray-400 font-bold">Nenhum evento agendado</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Últimas Transações</h3>
            <button 
              onClick={() => onTabChange("statement")}
              className="text-xs font-bold text-primary-dark flex items-center gap-1"
            >
              Ver Todas <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {transactions.slice(0, 5).map((t, idx) => {
              const account = accounts.find(a => a.id === t.accountId);
              const card = cards.find(c => c.id === t.cardId);
              const bankName = account?.institution || card?.bank;
              const displayName = account?.name || card?.name;

              return (
                <motion.div 
                  key={t.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="flex items-center justify-between rounded-3xl bg-white p-4 premium-shadow border border-white active:scale-98 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl",
                        t.type === "income" ? "bg-primary-green/10 text-primary-green" : "bg-primary-red/10 text-primary-red"
                      )}>
                        {t.type === "income" ? <ArrowUpRight size={22} /> : <ArrowDownRight size={22} />}
                      </div>
                      {bankName && (
                        <div className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-white shadow-sm">
                          <BankIcon bankName={bankName} className="h-5 w-5 rounded-full" size={10} />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-primary-dark">{t.category}</div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {new Date(t.date).toLocaleDateString("pt-BR")} • {emotionEmojis[t.emotion!] || "✨"}
                        {displayName && <span className="ml-1">• {displayName}</span>}
                      </div>
                    </div>
                  </div>
                  <div className={cn(
                    "text-base font-bold",
                    t.type === "income" ? "text-primary-green" : "text-primary-dark"
                  )}>
                    {t.type === "income" ? "+" : "-"}{formatCurrency(t.value)}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  </>
);
}

function CardWrapper({ title, icon: Icon, children, color = "dark" }: { title: string, icon: any, children: React.ReactNode, color?: string }) {
  const colorClasses: any = {
    dark: "bg-primary-dark/5 text-primary-dark",
    red: "bg-primary-red/10 text-primary-red",
    green: "bg-primary-green/10 text-primary-green",
    lime: "bg-primary-lime/20 text-primary-dark",
  };

  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="rounded-4xl bg-white p-6 premium-shadow border border-white transition-all"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-2xl", colorClasses[color])}>
            <Icon size={20} />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{title}</span>
        </div>
        <ChevronRight size={18} className="text-gray-200" />
      </div>
      {children}
    </motion.div>
  );
}
