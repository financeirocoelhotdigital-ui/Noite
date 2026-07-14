import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Trophy, 
  Target, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight,
  Zap,
  Star,
  Award,
  BarChart3,
  RefreshCw,
  BrainCircuit
} from "lucide-react";
import { useDiagnosis } from "../context/DiagnosisContext";
import { useTransacoes } from "../context/TransacoesContext";
import { useContas } from "../context/ContasContext";
import { useMetas } from "../context/MetasContext";
import { useDebts } from "../context/DebtsContext";
import { useOrcamento } from "../context/OrcamentoContext";
import { useCashFlow } from "../context/CashFlowContext";
import { useLifePlan } from "../context/LifePlanContext";
import { getFinancialDiagnosis } from "../services/geminiService";
import { diagnosisModule } from "../modules/diagnosisModule";
import { FinancialDiagnosis as IFinancialDiagnosis, UserProfile } from "../types";

interface FinancialDiagnosisProps {
  userProfile: UserProfile;
}

const FinancialDiagnosis: React.FC<FinancialDiagnosisProps> = ({ userProfile }) => {
  const { diagnosis, userBadges, scoreHistory, availableBadges, refreshDiagnosis, isLoading } = useDiagnosis();
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const { transactions } = useTransacoes();
  const { accounts } = useContas();
  const { goals } = useMetas();
  const { debts } = useDebts();
  const { budgets } = useOrcamento();
  const { projection } = useCashFlow();
  const { lifePlan } = useLifePlan();

  const handleGenerateAIDiagnosis = async () => {
    if (!userProfile) return;
    setIsGeneratingAI(true);
    try {
      const result = await getFinancialDiagnosis(userProfile, {
        transactions,
        accounts,
        goals,
        debts,
        budget: budgets,
        cashFlow: projection,
        lifePlan
      });
      setAiAnalysis(result);
      
      // Update diagnosis in DB with AI analysis
      if (diagnosis) {
        await diagnosisModule.saveDiagnosis(userProfile.uid, {
          ...diagnosis,
          aiAnalysis: result.analysis,
          strengths: result.strengths,
          weaknesses: result.weaknesses,
          risks: result.risks,
          recommendations: result.recommendations
        });
        await refreshDiagnosis();
      }
    } catch (error) {
      console.error("Error generating AI diagnosis:", error);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500";
    if (score >= 60) return "text-blue-500";
    if (score >= 40) return "text-amber-500";
    return "text-rose-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-emerald-500/10 border-emerald-500/20";
    if (score >= 60) return "bg-blue-500/10 border-blue-500/20";
    if (score >= 40) return "bg-amber-500/10 border-amber-500/20";
    return "bg-rose-500/10 border-rose-500/20";
  };

  const getLevelLabel = (level: string) => {
    switch (level) {
      case "expert": return "Expert Financeiro";
      case "avancado": return "Avançado";
      case "intermediario": return "Intermediário";
      default: return "Iniciante";
    }
  };

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header & Score */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-2 p-8 rounded-3xl border ${diagnosis ? getScoreBg(diagnosis.score) : 'bg-white border-gray-100'} shadow-sm flex flex-col md:flex-row items-center gap-8`}
        >
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-gray-100 dark:text-gray-800"
              />
              <motion.circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                strokeDasharray={552.92}
                initial={{ strokeDashoffset: 552.92 }}
                animate={{ strokeDashoffset: 552.92 - (552.92 * (diagnosis?.score || 0)) / 100 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className={diagnosis ? getScoreColor(diagnosis.score) : 'text-blue-500'}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className={`text-5xl font-bold ${diagnosis ? getScoreColor(diagnosis.score) : 'text-gray-900'}`}>
                {diagnosis?.score || 0}
              </span>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Score</span>
            </div>
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {diagnosis ? getLevelLabel(diagnosis.level) : "Calculando seu nível..."}
              </h2>
              <p className="text-gray-500 mt-1">
                Seu score financeiro reflete sua saúde e hábitos atuais.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <button 
                onClick={refreshDiagnosis}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Atualizar Score
              </button>
              <button 
                onClick={handleGenerateAIDiagnosis}
                disabled={isGeneratingAI || !diagnosis}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 rounded-xl text-sm font-medium text-white hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
              >
                <BrainCircuit className={`w-4 h-4 ${isGeneratingAI ? 'animate-pulse' : ''}`} />
                Diagnóstico IA
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"
        >
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            Evolução do Score
          </h3>
          <div className="h-48 flex items-end gap-2">
            {scoreHistory.slice(-7).map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                <div className="relative w-full">
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${h.score}%` }}
                    className={`w-full rounded-t-lg transition-all group-hover:opacity-80 ${getScoreColor(h.score).replace('text-', 'bg-')}`}
                  />
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {h.score}
                  </div>
                </div>
                <span className="text-[10px] text-gray-400 font-medium">
                  {new Date(h.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                </span>
              </div>
            ))}
            {scoreHistory.length === 0 && (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                Sem histórico disponível
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Badges Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            Minhas Insígnias
          </h3>
          <span className="text-sm font-medium text-gray-500">
            {userBadges.length} de {availableBadges.length} conquistadas
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {availableBadges.map((badge) => {
            const isUnlocked = userBadges.some(ub => ub.badgeId === badge.id);
            const unlockedDate = userBadges.find(ub => ub.badgeId === badge.id)?.unlockedAt;

            return (
              <motion.div
                key={badge.id}
                whileHover={{ y: -5 }}
                className={`p-6 rounded-3xl border transition-all text-center flex flex-col items-center gap-3 ${
                  isUnlocked 
                    ? 'bg-white border-amber-100 shadow-md' 
                    : 'bg-gray-50 border-gray-100 opacity-60 grayscale'
                }`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                  isUnlocked ? 'bg-amber-50 text-amber-500' : 'bg-gray-200 text-gray-400'
                }`}>
                  <Award className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{badge.name}</h4>
                  <p className="text-[10px] text-gray-500 mt-1 leading-tight">{badge.description}</p>
                </div>
                {isUnlocked && (
                  <div className="mt-auto pt-2 border-t border-amber-50 w-full">
                    <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider">
                      Conquistada em {new Date(unlockedDate!).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Diagnosis Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strengths & Weaknesses */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Pontos Fortes
            </h3>
            <div className="space-y-3">
              {diagnosis?.strengths.map((s, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-emerald-50 rounded-2xl border border-emerald-100/50">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <p className="text-sm text-emerald-800 font-medium">{s}</p>
                </div>
              ))}
              {(!diagnosis || diagnosis.strengths.length === 0) && (
                <p className="text-sm text-gray-400 italic">Nenhum ponto forte identificado ainda.</p>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <ArrowDownRight className="w-5 h-5 text-rose-500" />
              Pontos de Atenção
            </h3>
            <div className="space-y-3">
              {diagnosis?.weaknesses.map((w, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-rose-50 rounded-2xl border border-rose-100/50">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <p className="text-sm text-rose-800 font-medium">{w}</p>
                </div>
              ))}
              {(!diagnosis || diagnosis.weaknesses.length === 0) && (
                <p className="text-sm text-gray-400 italic">Nenhum ponto de atenção identificado.</p>
              )}
            </div>
          </div>
        </div>

        {/* AI Analysis & Risks */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Riscos Detectados
            </h3>
            <div className="space-y-3">
              {diagnosis?.risks.map((r, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-amber-50 rounded-2xl border border-amber-100/50">
                  <Zap className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-amber-800 font-medium">{r}</p>
                </div>
              ))}
              {(!diagnosis || diagnosis.risks.length === 0) && (
                <p className="text-sm text-gray-400 italic">Nenhum risco crítico detectado.</p>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-3xl text-white shadow-lg relative overflow-hidden">
            <BrainCircuit className="absolute top-4 right-4 w-24 h-24 opacity-10 -rotate-12" />
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-300" />
              Análise do Especialista IA
            </h3>
            <div className="relative z-10">
              {aiAnalysis || diagnosis?.aiAnalysis ? (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-blue-50">
                    {aiAnalysis?.analysis || diagnosis?.aiAnalysis}
                  </p>
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-200">Recomendações:</h4>
                    {(aiAnalysis?.recommendations || diagnosis?.recommendations || []).map((rec: string, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-sm bg-white/10 p-2 rounded-xl border border-white/10">
                        <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-sm text-blue-100 mb-4">
                    Clique no botão acima para gerar um diagnóstico completo usando Inteligência Artificial.
                  </p>
                  <button 
                    onClick={handleGenerateAIDiagnosis}
                    disabled={isGeneratingAI}
                    className="px-6 py-2 bg-white text-blue-600 rounded-xl font-bold text-sm hover:bg-blue-50 transition-colors shadow-md"
                  >
                    {isGeneratingAI ? "Analisando..." : "Gerar Análise Agora"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialDiagnosis;
