import React, { useState, useMemo, useEffect } from "react";
import { useInvestments } from "../context/InvestmentContext";
import { useMetas } from "../context/MetasContext";
import { Investment, InvestmentType, UserProfile, InvestmentContribution } from "../types";
import { 
  TrendingUp, 
  Plus, 
  PieChart, 
  ArrowUpRight, 
  ArrowDownRight, 
  DollarSign, 
  Calendar, 
  Target, 
  ChevronRight,
  Info,
  Zap,
  BarChart3,
  LineChart as LineChartIcon,
  RefreshCw,
  Trash2,
  X,
  PlusCircle,
  MinusCircle,
  TrendingDown
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, addMonths, parseISO, isAfter, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell,
  PieChart as RePieChart,
  Pie
} from "recharts";
import { formatCurrency, cn } from "../lib/utils";

interface InvestmentsProps {
  userProfile: UserProfile;
}

export const Investments: React.FC<InvestmentsProps> = ({ userProfile }) => {
  const { 
    investments, 
    contributions, 
    loading, 
    addInvestment, 
    deleteInvestment, 
    addContribution,
    calculateInvestmentYield 
  } = useInvestments();
  
  const [isAdding, setIsAdding] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [isAddingContribution, setIsAddingContribution] = useState(false);
  const [contributionType, setContributionType] = useState<"aporte" | "resgate">("aporte");

  const activeInvestments = investments.filter(i => i.status === "active");
  
  const totals = useMemo(() => {
    let totalInvested = 0;
    let totalCurrent = 0;
    let totalMonthlyGain = 0;
    
    activeInvestments.forEach(inv => {
      const yields = calculateInvestmentYield(inv);
      totalInvested += inv.investedValue;
      totalCurrent += yields.currentValue;
      totalMonthlyGain += yields.monthlyGain;
    });
    
    return {
      totalInvested,
      totalCurrent,
      totalYield: totalCurrent - totalInvested,
      yieldPercentage: totalInvested > 0 ? ((totalCurrent - totalInvested) / totalInvested) * 100 : 0,
      totalMonthlyGain
    };
  }, [activeInvestments, calculateInvestmentYield]);

  const distributionData = useMemo(() => {
    const types: { [key: string]: number } = {};
    activeInvestments.forEach(inv => {
      const yields = calculateInvestmentYield(inv);
      types[inv.type] = (types[inv.type] || 0) + yields.currentValue;
    });
    
    return Object.entries(types).map(([name, value]) => ({
      name: name.toUpperCase(),
      value
    }));
  }, [activeInvestments, calculateInvestmentYield]);

  const COLORS = ["#D4F06D", "#1A1A1A", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEEAD"];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="animate-spin text-primary-green" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-primary-dark tracking-tight">Investimentos</h1>
          <p className="text-gray-500 font-medium">Gestão profissional e projeções de crescimento</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-primary-dark text-white rounded-2xl font-bold shadow-xl shadow-primary-dark/20 hover:bg-primary-dark/90 transition-all active:scale-95"
        >
          <Plus size={20} />
          <span>Novo Investimento</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[32px] border border-gray-100 premium-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-green/10 flex items-center justify-center text-primary-green">
              <DollarSign size={20} />
            </div>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Patrimônio Investido</span>
          </div>
          <h3 className="text-2xl font-black text-primary-dark">{formatCurrency(totals.totalCurrent)}</h3>
          <div className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-600">
            <ArrowUpRight size={14} />
            <span>{totals.yieldPercentage.toFixed(2)}% de rendimento total</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[32px] border border-gray-100 premium-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <TrendingUp size={20} />
            </div>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Ganhos Mensais Est.</span>
          </div>
          <h3 className="text-2xl font-black text-primary-dark">{formatCurrency(totals.totalMonthlyGain)}</h3>
          <p className="mt-2 text-xs font-medium text-gray-400">Baseado no rendimento atual</p>
        </div>

        <div className="bg-white p-6 rounded-[32px] border border-gray-100 premium-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
              <Zap size={20} />
            </div>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Rendimento Acumulado</span>
          </div>
          <h3 className="text-2xl font-black text-primary-dark">{formatCurrency(totals.totalYield)}</h3>
          <p className="mt-2 text-xs font-medium text-gray-400">Lucro real sobre o investido</p>
        </div>

        <div className="bg-primary-dark p-6 rounded-[32px] text-white overflow-hidden relative">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-lime flex items-center justify-center text-primary-dark">
                <Target size={20} />
              </div>
              <span className="text-xs font-bold text-white/40 uppercase tracking-widest">Meta de Patrimônio</span>
            </div>
            <h3 className="text-2xl font-black">R$ 1.000.000</h3>
            <div className="mt-3 w-full bg-white/10 rounded-full h-1.5">
              <div className="bg-primary-lime h-full rounded-full" style={{ width: `${Math.min((totals.totalCurrent / 1000000) * 100, 100)}%` }}></div>
            </div>
          </div>
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-primary-lime/10 rounded-full blur-3xl"></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Investment List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xl font-bold text-primary-dark">Meus Ativos</h2>
            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-400 hover:text-primary-dark transition-colors">
                <BarChart3 size={20} />
              </button>
              <button className="p-2 text-gray-400 hover:text-primary-dark transition-colors">
                <LineChartIcon size={20} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {activeInvestments.map((inv) => {
              const yields = calculateInvestmentYield(inv);
              return (
                <motion.div 
                  key={inv.id}
                  layoutId={inv.id}
                  onClick={() => setSelectedInvestment(inv)}
                  className="bg-white p-6 rounded-[32px] border border-gray-100 premium-shadow hover:border-primary-green/30 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold",
                        inv.type === "acoes" ? "bg-blue-600" : 
                        inv.type === "cripto" ? "bg-orange-500" : 
                        inv.type === "cdb" ? "bg-emerald-600" : "bg-primary-dark"
                      )}>
                        {inv.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-primary-dark group-hover:text-primary-green transition-colors">{inv.name}</h4>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{inv.type}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-primary-dark">{formatCurrency(yields.currentValue)}</p>
                      <div className="flex items-center justify-end gap-1 text-xs font-bold text-emerald-600">
                        <ArrowUpRight size={12} />
                        <span>{((yields.totalYield / inv.investedValue) * 100).toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-50">
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Investido</span>
                      <p className="text-sm font-bold text-gray-700">{formatCurrency(inv.investedValue)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Rendimento</span>
                      <p className="text-sm font-bold text-emerald-600">+{formatCurrency(yields.totalYield)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Taxa Mensal</span>
                      <p className="text-sm font-bold text-primary-dark">{inv.monthlyYield}%</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {activeInvestments.length === 0 && (
              <div className="py-20 text-center bg-gray-50 rounded-[40px] border-2 border-dashed border-gray-200">
                <TrendingUp className="mx-auto text-gray-300 mb-4" size={48} />
                <h3 className="text-lg font-bold text-gray-500">Comece a investir hoje</h3>
                <p className="text-gray-400 max-w-xs mx-auto mt-2">Cadastre seus investimentos e acompanhe seu patrimônio crescer com inteligência.</p>
                <button 
                  onClick={() => setIsAdding(true)}
                  className="mt-6 px-8 py-3 bg-primary-dark text-white rounded-2xl font-bold"
                >
                  Adicionar Primeiro Ativo
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Analysis */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[40px] border border-gray-100 premium-shadow">
            <h3 className="text-lg font-bold text-primary-dark mb-6">Alocação de Ativos</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                </RePieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-3">
              {distributionData.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">{item.name}</span>
                  </div>
                  <span className="text-sm font-bold text-primary-dark">
                    {((item.value / totals.totalCurrent) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-primary-lime p-8 rounded-[40px] premium-shadow relative overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-primary-dark flex items-center justify-center text-primary-lime mb-4">
                <Zap size={24} />
              </div>
              <h3 className="text-xl font-black text-primary-dark mb-2">Insight da IA</h3>
              <p className="text-sm text-primary-dark/70 font-medium leading-relaxed mb-6">
                Sua carteira está 80% concentrada em Renda Fixa. Considere diversificar 10% em Ações para aumentar seu rendimento anual em até 4%.
              </p>
              <button className="w-full py-4 bg-primary-dark text-white rounded-2xl font-bold text-sm hover:bg-primary-dark/90 transition-all">
                Analisar Carteira
              </button>
            </div>
            <div className="absolute -right-12 -top-12 w-40 h-40 bg-white/20 rounded-full blur-3xl"></div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isAdding && (
          <InvestmentForm 
            onClose={() => setIsAdding(false)} 
            onSubmit={addInvestment}
          />
        )}
        
        {selectedInvestment && (
          <InvestmentDetail 
            investment={selectedInvestment}
            contributions={contributions.filter(c => c.investmentId === selectedInvestment.id)}
            onClose={() => setSelectedInvestment(null)}
            onDelete={deleteInvestment}
            onAddContribution={(type, value) => {
              addContribution({
                investmentId: selectedInvestment.id,
                type,
                value,
                date: new Date().toISOString()
              });
            }}
            calculateYield={calculateInvestmentYield}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

function InvestmentForm({ onClose, onSubmit }: { onClose: () => void, onSubmit: any }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<InvestmentType>("cdb");
  const [value, setValue] = useState("");
  const [monthlyYield, setMonthlyYield] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !value || !monthlyYield) return;

    await onSubmit({
      name,
      type,
      investedValue: parseFloat(value),
      monthlyYield: parseFloat(monthlyYield),
      annualYield: (Math.pow(1 + parseFloat(monthlyYield) / 100, 12) - 1) * 100,
      startDate: new Date(startDate).toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-white rounded-[40px] p-8 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-black text-primary-dark">Novo Investimento</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Nome do Ativo</label>
            <input 
              type="text" 
              required 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-primary-green transition-all" 
              placeholder="Ex: CDB Banco Inter, Ações PETR4" 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Tipo</label>
              <select 
                value={type} 
                onChange={e => setType(e.target.value as any)} 
                className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-primary-green transition-all"
              >
                <option value="cdb">CDB</option>
                <option value="poupanca">Poupança</option>
                <option value="acoes">Ações</option>
                <option value="cripto">Criptomoedas</option>
                <option value="fundo">Fundos</option>
                <option value="tesouro">Tesouro Direto</option>
                <option value="lci">LCI</option>
                <option value="lca">LCA</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Data de Início</label>
              <input 
                type="date" 
                required 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)} 
                className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-primary-green transition-all" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Valor Inicial</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={value} 
                onChange={e => setValue(e.target.value)} 
                className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-primary-green transition-all" 
                placeholder="R$ 0,00" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Rendimento Mensal (%)</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={monthlyYield} 
                onChange={e => setMonthlyYield(e.target.value)} 
                className="w-full rounded-2xl border-none bg-gray-50 py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-primary-green transition-all" 
                placeholder="0,00%" 
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full rounded-2xl bg-primary-dark py-5 font-bold text-white shadow-xl shadow-primary-dark/20 active:scale-95 transition-all mt-4"
          >
            Criar Investimento
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function InvestmentDetail({ 
  investment, 
  contributions, 
  onClose, 
  onDelete, 
  onAddContribution,
  calculateYield 
}: { 
  investment: Investment, 
  contributions: InvestmentContribution[], 
  onClose: () => void, 
  onDelete: any,
  onAddContribution: (type: "aporte" | "resgate", value: number) => void,
  calculateYield: any
}) {
  const [isAddingValue, setIsAddingValue] = useState(false);
  const [contributionType, setContributionType] = useState<"aporte" | "resgate">("aporte");
  const [contributionValue, setContributionValue] = useState("");
  const [projectionYears, setProjectionYears] = useState(5);
  const [monthlyAporte, setMonthlyAporte] = useState(500);

  const yields = calculateYield(investment);

  const projectionData = useMemo(() => {
    const data = [];
    let currentVal = yields.currentValue;
    const monthlyRate = investment.monthlyYield / 100;
    
    for (let i = 0; i <= projectionYears * 12; i++) {
      if (i > 0) {
        currentVal = (currentVal + monthlyAporte) * (1 + monthlyRate);
      }
      
      if (i % 6 === 0 || i === projectionYears * 12) {
        data.push({
          month: i,
          label: i === 0 ? "Hoje" : `${Math.floor(i / 12)}a ${i % 12}m`,
          value: currentVal
        });
      }
    }
    return data;
  }, [yields.currentValue, investment.monthlyYield, projectionYears, monthlyAporte]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="w-full max-w-4xl bg-gray-50 rounded-[48px] shadow-2xl overflow-hidden my-8"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Section */}
        <div className="bg-white p-8 md:p-12">
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-6">
              <div className={cn(
                "w-20 h-20 rounded-[32px] flex items-center justify-center text-white text-3xl font-black shadow-lg",
                investment.type === "acoes" ? "bg-blue-600" : 
                investment.type === "cripto" ? "bg-orange-500" : 
                investment.type === "cdb" ? "bg-emerald-600" : "bg-primary-dark"
              )}>
                {investment.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-3xl font-black text-primary-dark">{investment.name}</h2>
                <div className="flex items-center gap-3 mt-1">
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500 uppercase tracking-widest">{investment.type}</span>
                  <span className="text-xs font-medium text-gray-400">Iniciado em {format(parseISO(investment.startDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  if (confirm("Deseja excluir este investimento?")) {
                    onDelete(investment.id);
                    onClose();
                  }
                }}
                className="p-3 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all"
              >
                <Trash2 size={24} />
              </button>
              <button onClick={onClose} className="p-3 text-gray-400 hover:bg-gray-100 rounded-2xl transition-all">
                <X size={24} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-gray-50 p-8 rounded-[32px]">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Valor Atual</span>
              <h3 className="text-3xl font-black text-primary-dark">{formatCurrency(yields.currentValue)}</h3>
              <div className="mt-2 flex items-center gap-1 text-sm font-bold text-emerald-600">
                <ArrowUpRight size={16} />
                <span>+{formatCurrency(yields.totalYield)}</span>
              </div>
            </div>

            <div className="bg-gray-50 p-8 rounded-[32px]">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Rendimento Mensal</span>
              <h3 className="text-3xl font-black text-primary-dark">{investment.monthlyYield}%</h3>
              <p className="mt-2 text-sm font-bold text-emerald-600">~{formatCurrency(yields.monthlyGain)}/mês</p>
            </div>

            <div className="bg-gray-50 p-8 rounded-[32px] flex flex-col justify-center">
              <div className="flex gap-3">
                <button 
                  onClick={() => { setContributionType("aporte"); setIsAddingValue(true); }}
                  className="flex-1 py-4 bg-primary-dark text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-primary-dark/90 transition-all"
                >
                  <PlusCircle size={18} /> Aporte
                </button>
                <button 
                  onClick={() => { setContributionType("resgate"); setIsAddingValue(true); }}
                  className="flex-1 py-4 bg-white border border-gray-200 text-primary-dark rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 transition-all"
                >
                  <MinusCircle size={18} /> Resgate
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-8 md:p-12 space-y-12">
          {/* Projection Section */}
          <div className="bg-white p-8 md:p-10 rounded-[40px] premium-shadow">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
              <div>
                <h3 className="text-xl font-black text-primary-dark">Projeção de Crescimento</h3>
                <p className="text-sm text-gray-400 font-medium">Simule o futuro do seu investimento com aportes mensais</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-gray-50 p-2 rounded-2xl flex items-center gap-2">
                  {[1, 2, 5, 10].map(y => (
                    <button 
                      key={y}
                      onClick={() => setProjectionYears(y)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                        projectionYears === y ? "bg-primary-dark text-white" : "text-gray-400 hover:text-primary-dark"
                      )}
                    >
                      {y} anos
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
              <div className="md:col-span-1 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Aporte Mensal</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
                    <input 
                      type="number" 
                      value={monthlyAporte}
                      onChange={e => setMonthlyAporte(parseFloat(e.target.value) || 0)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary-green"
                    />
                  </div>
                </div>
                <div className="p-5 bg-primary-lime/20 rounded-2xl border border-primary-lime/30">
                  <span className="text-[10px] font-bold text-primary-dark/60 uppercase tracking-widest block mb-1">Valor Final Estimado</span>
                  <p className="text-xl font-black text-primary-dark">{formatCurrency(projectionData[projectionData.length - 1].value)}</p>
                  <p className="text-[10px] font-bold text-emerald-700 mt-1">Lucro de {formatCurrency(projectionData[projectionData.length - 1].value - yields.currentValue - (monthlyAporte * projectionYears * 12))}</p>
                </div>
              </div>
              <div className="md:col-span-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={projectionData}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D4F06D" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#D4F06D" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="label" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fontWeight: 'bold', fill: '#9ca3af' }} 
                    />
                    <YAxis 
                      hide 
                    />
                    <Tooltip 
                      formatter={(value: number) => [formatCurrency(value), "Valor Estimado"]}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#D4F06D" 
                      strokeWidth={4}
                      fillOpacity={1} 
                      fill="url(#colorValue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* History Section */}
          <div>
            <h3 className="text-xl font-black text-primary-dark mb-6 px-2">Histórico de Movimentações</h3>
            <div className="space-y-3">
              {contributions.length > 0 ? contributions.map((c) => (
                <div key={c.id} className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      c.type === "aporte" ? "bg-emerald-50 text-emerald-600" : 
                      c.type === "resgate" ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
                    )}>
                      {c.type === "aporte" ? <PlusCircle size={20} /> : 
                       c.type === "resgate" ? <MinusCircle size={20} /> : <TrendingUp size={20} />}
                    </div>
                    <div>
                      <p className="font-bold text-primary-dark capitalize">{c.type}</p>
                      <p className="text-xs text-gray-400">{format(parseISO(c.date), "dd 'de' MMMM, HH:mm", { locale: ptBR })}</p>
                    </div>
                  </div>
                  <p className={cn(
                    "font-black",
                    c.type === "aporte" ? "text-emerald-600" : 
                    c.type === "resgate" ? "text-rose-600" : "text-blue-600"
                  )}>
                    {c.type === "resgate" ? "-" : "+"}{formatCurrency(c.value)}
                  </p>
                </div>
              )) : (
                <div className="py-12 text-center bg-white rounded-[40px] border border-gray-100">
                  <p className="text-gray-400 font-medium">Nenhuma movimentação registrada.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add Contribution Modal */}
        <AnimatePresence>
          {isAddingValue && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-4" onClick={() => setIsAddingValue(false)}>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <h4 className="text-xl font-black text-primary-dark mb-6">
                  {contributionType === "aporte" ? "Realizar Aporte" : "Realizar Resgate"}
                </h4>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Valor</label>
                    <input 
                      type="number" 
                      autoFocus
                      value={contributionValue}
                      onChange={e => setContributionValue(e.target.value)}
                      className="w-full py-4 px-6 bg-gray-50 border-none rounded-2xl text-lg font-black focus:ring-2 focus:ring-primary-green"
                      placeholder="R$ 0,00"
                    />
                  </div>
                  <button 
                    onClick={() => {
                      if (contributionValue) {
                        onAddContribution(contributionType, parseFloat(contributionValue));
                        setIsAddingValue(false);
                        setContributionValue("");
                      }
                    }}
                    className={cn(
                      "w-full py-5 rounded-2xl font-bold text-white shadow-xl transition-all active:scale-95",
                      contributionType === "aporte" ? "bg-emerald-600 shadow-emerald-600/20" : "bg-rose-600 shadow-rose-600/20"
                    )}
                  >
                    Confirmar {contributionType === "aporte" ? "Aporte" : "Resgate"}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
