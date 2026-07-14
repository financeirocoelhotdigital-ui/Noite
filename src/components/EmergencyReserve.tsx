import React, { useState, useEffect, useMemo } from "react";
import { formatCurrency, cn } from "../lib/utils";
import { ShieldCheck, Plus, AlertCircle, TrendingUp, TrendingDown, Calculator, Sparkles, Zap, ShieldAlert, Info, ArrowRight, Clock, Target, Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Transaction, Debt, UserProfile, FamilyMember, Account } from "../types";
import { analyzeFinancialProtection } from "../services/geminiService";
import { calculateFinancialProtection } from "../lib/financialCalculations";

import { useTransacoes } from "../context/TransacoesContext";
import { useContas } from "../context/ContasContext";
import { useDebts } from "../context/DebtsContext";

interface EmergencyReserveProps {
  userProfile: UserProfile;
  family: FamilyMember[];
}

const EmergencyReserve: React.FC<EmergencyReserveProps> = ({ userProfile, family }) => {
  const { transactions } = useTransacoes();
  const { accounts } = useContas();
  const { debts } = useDebts();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [simulationScenario, setSimulationScenario] = useState<"perda_renda" | "aumento_despesas" | "divida_inesperada">("perda_renda");

  // 1. CÁLCULOS AUTOMÁTICOS (USANDO UTILITÁRIO)
  const stats = useMemo(() => calculateFinancialProtection(accounts, transactions, debts, userProfile, family), [accounts, transactions, debts, userProfile, family]);
  const { currentReserve, monthlyExpenses, idealMonths, targetValue, monthsCovered, securityScore, daysSurvival } = stats;

  const essentialExpenses = useMemo(() => {
    const essentialCategories = ["Moradia", "Alimentação", "Saúde", "Transporte", "Educação", "Serviços Essenciais"];
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);
    
    const essential = transactions
      .filter(t => t.type === "expense" && new Date(t.date) >= last30Days && (t.essential || essentialCategories.includes(t.category)))
      .reduce((acc, curr) => acc + curr.value, 0);
    
    return essential || (monthlyExpenses * 0.7);
  }, [transactions, monthlyExpenses]);

  const securityLevel = useMemo(() => {
    if (securityScore <= 30) return { label: "Crítico", color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/20" };
    if (securityScore <= 60) return { label: "Risco", color: "text-orange-500", bg: "bg-orange-500/10", border: "border-orange-500/20" };
    if (securityScore <= 80) return { label: "Estável", color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" };
    return { label: "Seguro", color: "text-primary-green", bg: "bg-primary-green/10", border: "border-primary-green/20" };
  }, [securityScore]);

  useEffect(() => {
    const fetchAnalysis = async () => {
      setIsAnalyzing(true);
      const analysis = await analyzeFinancialProtection({
        currentReserve,
        monthlyExpenses,
        essentialExpenses,
        debts,
        income: userProfile?.onboardingData?.monthlyIncome || 5000,
        incomeType: userProfile?.onboardingData?.incomeType || "fixa",
        dependents: family.length,
        riskTolerance: userProfile?.onboardingData?.riskTolerance || "moderado"
      });
      setAiAnalysis(analysis);
      setIsAnalyzing(false);
    };

    fetchAnalysis();
  }, [currentReserve, monthlyExpenses, essentialExpenses, debts, userProfile, family]);

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark tracking-tight">Proteção Financeira</h1>
          <p className="text-sm text-gray-500 font-medium">Sistema inteligente de segurança e reserva</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowSimulator(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-dark text-white rounded-xl font-bold text-xs shadow-lg hover:bg-black transition-all active:scale-95"
          >
            <Zap size={16} />
            <span>Simular Crise</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary-green text-primary-dark rounded-xl font-bold text-xs shadow-lg shadow-primary-green/20 hover:bg-primary-green/90 transition-all active:scale-95">
            <Plus size={16} />
            <span>Novo Aporte</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Card - Financial Security Score */}
          <div className="bg-white rounded-4xl p-8 border border-gray-100 premium-shadow relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Score de Segurança Financeira</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <h2 className="text-6xl font-black text-primary-dark">{securityScore}</h2>
                  <span className="text-xl font-bold text-gray-300">/100</span>
                </div>
                <div className={cn("mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest", securityLevel.bg, securityLevel.color, securityLevel.border, "border")}>
                  <ShieldCheck size={14} />
                  {securityLevel.label}
                </div>
                <p className="mt-6 text-sm text-gray-500 leading-relaxed font-medium">
                  Seu nível de proteção é baseado na cobertura de gastos, dívidas e estabilidade. 
                  {securityScore < 60 ? " Sua segurança está em risco, priorize sua reserva." : " Você possui uma base sólida de segurança."}
                </p>
              </div>
              
              <div className="flex flex-col items-center justify-center">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-100" />
                    <motion.circle 
                      cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" 
                      strokeDasharray={502.4}
                      initial={{ strokeDashoffset: 502.4 }}
                      animate={{ strokeDashoffset: 502.4 - (502.4 * securityScore) / 100 }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className={cn(securityLevel.color)}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <ShieldCheck size={40} className={cn(securityLevel.color)} />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-2">Nível de Proteção</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -right-12 -top-12 w-64 h-64 bg-primary-green/5 rounded-full blur-3xl"></div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 premium-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary-green/10 flex items-center justify-center text-primary-dark">
                  <Clock size={20} />
                </div>
                <span className="text-[10px] font-black text-primary-green bg-primary-green/10 px-2 py-1 rounded-lg uppercase tracking-widest">Automático</span>
              </div>
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cobertura de Sobrevivência</h4>
              <div className="mt-2 flex items-baseline gap-1">
                <p className="text-3xl font-black text-primary-dark">{monthsCovered.toFixed(1)}</p>
                <p className="text-sm font-bold text-gray-400">meses</p>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-500">
                <TrendingUp size={14} className="text-primary-green" />
                <span>{Math.round(daysSurvival)} dias de sobrevivência total</span>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 premium-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <Target size={20} />
                </div>
                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg uppercase tracking-widest">Meta Ideal</span>
              </div>
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reserva de Proteção Ideal</h4>
              <div className="mt-2 flex items-baseline gap-1">
                <p className="text-2xl font-black text-primary-dark">{formatCurrency(targetValue)}</p>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-500">
                <Info size={14} className="text-blue-500" />
                <span>Baseado em {idealMonths} meses de custo de vida</span>
              </div>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="bg-white rounded-4xl p-6 border border-gray-100 premium-shadow">
            <h3 className="text-sm font-bold text-primary-dark mb-6 flex items-center gap-2">
              <Calculator size={18} className="text-primary-green" />
              Análise de Custo de Vida
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Custo Mensal Total</span>
                  <span className="text-sm font-black text-primary-dark">{formatCurrency(monthlyExpenses)}</span>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-dark w-full" />
                </div>
                <p className="text-[10px] text-gray-400 leading-relaxed">Média de gastos reais dos últimos 30 dias detectados automaticamente.</p>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Custo Essencial (Sobrevivência)</span>
                  <span className="text-sm font-black text-primary-green">{formatCurrency(essentialExpenses)}</span>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-green" style={{ width: `${(essentialExpenses / monthlyExpenses) * 100}%` }} />
                </div>
                <p className="text-[10px] text-gray-400 leading-relaxed">Gastos vitais (moradia, alimentação, saúde) que não podem ser cortados.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* IA Protection Analysis */}
          <div className="bg-primary-dark rounded-4xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-primary-lime" />
                IA de Proteção Financeira
              </h3>
              {isAnalyzing ? (
                <div className="flex flex-col items-center py-4 gap-3">
                  <div className="w-8 h-8 border-4 border-primary-lime/30 border-t-primary-lime rounded-full animate-spin" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary-lime">Analisando Riscos...</p>
                </div>
              ) : aiAnalysis ? (
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="text-[10px] font-black text-primary-lime uppercase tracking-widest mb-2">Alertas de Segurança</p>
                    <ul className="space-y-2">
                      {aiAnalysis.alerts.map((alert: string, i: number) => (
                        <li key={i} className="text-[11px] text-gray-300 leading-relaxed flex items-start gap-2">
                          <ShieldAlert size={12} className="text-red-400 mt-0.5 flex-shrink-0" />
                          {alert}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="text-[10px] font-black text-primary-lime uppercase tracking-widest mb-2">Plano de Ação</p>
                    <ul className="space-y-2">
                      {aiAnalysis.recommendations.map((rec: string, i: number) => (
                        <li key={i} className="text-[11px] text-gray-300 leading-relaxed flex items-start gap-2">
                          <ArrowRight size={12} className="text-primary-lime mt-0.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-300 leading-relaxed font-medium">
                  Sua reserva de emergência deve estar em um investimento de alta liquidez e baixo risco.
                </p>
              )}
            </div>
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-primary-lime/10 rounded-full blur-2xl"></div>
          </div>

          {/* Automatic Plan */}
          <div className="bg-white rounded-4xl p-6 border border-gray-100 premium-shadow">
            <h3 className="text-sm font-bold text-primary-dark mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-primary-green" />
              Plano de Reserva
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Valor Faltante</span>
                <span className="text-sm font-black text-primary-red">{formatCurrency(Math.max(targetValue - currentReserve, 0))}</span>
              </div>
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Sugestão de Aporte</p>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-black text-primary-dark">{formatCurrency((targetValue - currentReserve) / 12 > 0 ? (targetValue - currentReserve) / 12 : 0)}</p>
                  <span className="text-[10px] font-bold text-gray-400">/mês</span>
                </div>
                <p className="mt-2 text-[10px] text-gray-500 font-medium">Tempo estimado: 12 meses para segurança total.</p>
              </div>
              <button 
                onClick={() => setShowPlan(true)}
                className="w-full py-3 rounded-2xl bg-primary-green/10 text-primary-green font-bold text-xs hover:bg-primary-green hover:text-primary-dark transition-all"
              >
                Criar Plano Automático
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Crisis Simulator Modal */}
      <AnimatePresence>
        {showSimulator && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSimulator(false)}
              className="absolute inset-0 bg-primary-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-4xl p-8 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
                    <Zap size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-dark">Simulador de Crise</h3>
                    <p className="text-xs text-gray-500 font-medium">Teste sua resiliência financeira</p>
                  </div>
                </div>
                <button onClick={() => setShowSimulator(false)} className="text-gray-400 hover:text-primary-dark transition-colors">
                  <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex gap-2">
                  {(["perda_renda", "aumento_despesas", "divida_inesperada"] as const).map(scenario => (
                    <button
                      key={scenario}
                      onClick={() => setSimulationScenario(scenario)}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                        simulationScenario === scenario ? "bg-primary-dark text-white" : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                      )}
                    >
                      {scenario.replace("_", " ")}
                    </button>
                  ))}
                </div>

                <div className="p-6 rounded-3xl bg-red-50 border border-red-100 text-center">
                  <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-2">Resultado da Simulação</p>
                  <div className="flex flex-col items-center gap-1">
                    <p className="text-4xl font-black text-primary-dark">
                      {simulationScenario === "perda_renda" ? Math.round(daysSurvival) : 
                       simulationScenario === "aumento_despesas" ? Math.round(daysSurvival * 0.7) : 
                       Math.round(Math.max(0, (currentReserve - 5000) / monthlyExpenses * 30))}
                    </p>
                    <p className="text-sm font-bold text-gray-500">dias de sobrevivência</p>
                  </div>
                  <div className="mt-6 pt-6 border-t border-red-100">
                    <p className="text-xs text-red-800 leading-relaxed font-medium">
                      {simulationScenario === "perda_renda" ? "Em caso de perda total de renda, você consegue manter seus gastos atuais por este período." :
                       simulationScenario === "aumento_despesas" ? "Com um aumento de 30% nas despesas, sua reserva duraria significativamente menos." :
                       "Uma dívida inesperada de R$ 5.000,00 reduziria drasticamente sua margem de segurança."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 rounded-2xl bg-primary-lime/10 border border-primary-lime/20">
                  <ShieldCheck size={20} className="text-primary-dark" />
                  <p className="text-xs text-primary-dark font-bold">
                    Data estimada de colapso: {new Date(Date.now() + daysSurvival * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EmergencyReserve;
