import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Transaction, Account, Card, Emotion, TransactionType, Category, SubCategory, Tag as TagType, UserProfile } from "../types";
import { auth, db } from "../lib/firebase";
import { collection, query, where, getDocs, doc, runTransaction, increment } from "firebase/firestore";
import { formatCurrency, cn, cleanData } from "../lib/utils";
import { useFormat } from "../hooks/useFormat";
import { handleFirestoreError, OperationType } from "../lib/error-handler";
import { getBillingPeriod, syncInvoice } from "../lib/creditCardUtils";
import { ReceiptScanner } from "./ReceiptScanner";
import { StatementImporter } from "./StatementImporter";
import { Plus, Search, Filter, Trash2, Copy, Edit2, TrendingUp, TrendingDown, Smile, Meh, Frown, Zap, Angry, Heart, AlertTriangle, Brain, Repeat, Landmark as BankIconLucide, Sparkles, AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Download, Calendar, CreditCard, ArrowRight, Tag, MessageSquare, Store, User, Clock, Wallet, History, Camera, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BankIcon } from "./BankIcon";
import { IncomeForm } from "./Income.tsx";
import { ExpenseForm } from "./Expenses.tsx";
import { TransactionHistoryModal } from "./TransactionHistoryModal";
import { TransactionTableDesktop } from "./TransactionTableDesktop";
import { useTransacoes } from "../context/TransacoesContext";
import { useContas } from "../context/ContasContext";
import { useCartoes } from "../context/CartoesContext";
import { useCategorias } from "../context/CategoriasContext";
import { transacoes as transacoesMod } from "../modules/transacoesModule";

interface TransactionsProps {
  mode?: "income" | "expenses" | "statement" | "transfers" | "categories";
  onTabChange?: (tab: string) => void;
  userProfile: UserProfile;
  mostrarMensagem?: (msg: string) => void;
}

const EMOTIONS: { id: Emotion; icon: any; label: string; color: string }[] = [
  { id: "feliz", icon: Smile, label: "Feliz", color: "text-emerald-500" },
  { id: "neutro", icon: Meh, label: "Neutro", color: "text-gray-500" },
  { id: "triste", icon: Frown, label: "Triste", color: "text-blue-500" },
  { id: "ansioso", icon: Brain, label: "Ansioso", color: "text-purple-500" },
  { id: "irritado", icon: Angry, label: "Irritado", color: "text-red-500" },
  { id: "empolgado", icon: Zap, label: "Empolgado", color: "text-amber-500" },
  { id: "estressado", icon: AlertTriangle, label: "Estressado", color: "text-orange-500" },
  { id: "racional", icon: Heart, label: "Racional", color: "text-pink-500" },
  { id: "culpado", icon: Frown, label: "Culpado", color: "text-gray-700" },
  { id: "inseguro", icon: AlertTriangle, label: "Inseguro", color: "text-yellow-600" },
  { id: "motivado", icon: TrendingUp, label: "Motivado", color: "text-emerald-600" },
  { id: "impulsivo", icon: Zap, label: "Impulsivo", color: "text-rose-600" },
];

function StatementAnalysis({ transactions }: { transactions: Transaction[] }) {
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const { analyzeStatement } = await import("../services/geminiService");
      const result = await analyzeStatement(transactions);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl bg-primary-dark p-6 text-white shadow-xl shadow-primary-dark/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary-lime/20 flex items-center justify-center text-primary-lime">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary-lime">Análise do Extrato</h3>
            <p className="text-[10px] text-white/60 font-medium">Insights baseados em IA</p>
          </div>
        </div>
        {!analysis && (
          <button 
            onClick={handleAnalyze}
            disabled={loading}
            className="text-[10px] font-bold uppercase bg-primary-lime text-primary-dark px-4 py-2 rounded-xl active:scale-95 transition-transform"
          >
            {loading ? "Analisando..." : "Gerar Insights"}
          </button>
        )}
        {analysis && (
          <div className="text-right">
            <div className="text-2xl font-black text-primary-lime">{analysis.healthScore}</div>
            <div className="text-[8px] font-bold uppercase tracking-widest text-white/40">Saúde Financeira</div>
          </div>
        )}
      </div>

      {analysis && (
        <div className="space-y-4">
          <p className="text-xs text-white/80 leading-relaxed font-medium italic">"{analysis.summary}"</p>

          <div className="grid grid-cols-1 gap-3">
            {analysis.insights.map((insight: string, i: number) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-white/70">
                <div className="h-1.5 w-1.5 rounded-full bg-primary-lime mt-1.5 flex-shrink-0" />
                <span>{insight}</span>
              </div>
            ))}
          </div>

          {analysis.warnings.length > 0 && (
            <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20">
              <div className="flex items-center gap-2 text-red-400 mb-1">
                <AlertCircle size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">Alertas de Atenção</span>
              </div>
              <ul className="space-y-1">
                {analysis.warnings.map((warning: string, i: number) => (
                  <li key={i} className="text-[10px] text-red-200/70">• {warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TransferAnalysis({ transactions }: { transactions: Transaction[] }) {
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const { analyzeTransfers } = await import("../services/geminiService");
      const result = await analyzeTransfers(transactions);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl bg-blue-900 p-6 text-white shadow-xl shadow-blue-900/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-400/20 flex items-center justify-center text-blue-400">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-blue-400">Análise de Fluxo</h3>
            <p className="text-[10px] text-white/60 font-medium">Insights de Transferências</p>
          </div>
        </div>
        {!analysis && (
          <button 
            onClick={handleAnalyze}
            disabled={loading}
            className="text-[10px] font-bold uppercase bg-blue-500 text-white px-4 py-2 rounded-xl active:scale-95 transition-transform"
          >
            {loading ? "Analisando..." : "Analisar Padrões"}
          </button>
        )}
        {analysis && (
          <div className="text-right">
            <div className="text-2xl font-black text-blue-400">{analysis.efficiencyScore}</div>
            <div className="text-[8px] font-bold uppercase tracking-widest text-white/40">Eficiência</div>
          </div>
        )}
      </div>

      {analysis && (
        <div className="space-y-4">
          <p className="text-xs text-white/80 leading-relaxed font-medium italic">"{analysis.summary}"</p>

          <div className="grid grid-cols-1 gap-3">
            {analysis.patterns.map((pattern: string, i: number) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-white/70">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                <span>{pattern}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20">
            <div className="flex items-center gap-2 text-blue-400 mb-1">
              <Zap size={14} />
              <span className="text-[10px] font-black uppercase tracking-widest">Otimizações Sugeridas</span>
            </div>
            <ul className="space-y-1">
              {analysis.optimizationTips.map((tip: string, i: number) => (
                <li key={i} className="text-[10px] text-blue-200/70">• {tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function QuickTransfers({ accounts, onTransfer }: { accounts: Account[], onTransfer: (from: string, to: string) => void }) {
  // Get top 3 accounts by balance or usage
  const topAccounts = [...accounts].sort((a, b) => b.balance - a.balance).slice(0, 3);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Transferência Rápida</h3>
        <Zap size={12} className="text-amber-500" />
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {topAccounts.map(acc => (
          <button
            key={acc.id}
            onClick={() => {
              const otherAcc = accounts.find(a => a.id !== acc.id);
              if (otherAcc) onTransfer(acc.id, otherAcc.id);
            }}
            className="flex-shrink-0 flex flex-col items-center gap-2 p-4 rounded-3xl bg-white border border-gray-100 shadow-sm active:scale-95 transition-all"
          >
            <div className="h-10 w-10 rounded-2xl bg-gray-50 flex items-center justify-center">
              <BankIcon bankName={acc.name} className="h-6 w-6" size={12} />
            </div>
            <span className="text-[10px] font-bold text-primary-dark">{acc.name}</span>
          </button>
        ))}
        <button
          onClick={() => onTransfer("", "")}
          className="flex-shrink-0 flex flex-col items-center justify-center gap-2 p-4 rounded-3xl bg-gray-50 border border-dashed border-gray-300 active:scale-95 transition-all"
        >
          <div className="h-10 w-10 rounded-2xl flex items-center justify-center text-gray-400">
            <Plus size={20} />
          </div>
          <span className="text-[10px] font-bold text-gray-400">Outra</span>
        </button>
      </div>
    </div>
  );
}

export function Transactions({ 
  mode = "statement", 
  onTabChange,
  userProfile,
  mostrarMensagem
}: TransactionsProps) {
  const { formatCurrency, formatDate } = useFormat(userProfile);
  const { transactions } = useTransacoes();
  const { accounts } = useContas();
  const { cards } = useCartoes();
  const { categories, subCategories, tags } = useCategorias();
  
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAccountId = searchParams.get("accountId") || "all";
  const autoAdd = searchParams.get("add") || "";

  const [isAdding, setIsAdding] = useState(autoAdd === "transfer" || autoAdd === "true");
  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [addingType, setAddingType] = useState<TransactionType | null>(
    autoAdd === "transfer" ? "transfer" : null
  );

  React.useEffect(() => {
    const addParam = searchParams.get("add");
    if (addParam === "transfer") {
      setIsAdding(true);
      setAddingType("transfer");
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("add");
      setSearchParams(newParams, { replace: true });
    } else if (addParam === "true") {
      setIsAdding(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("add");
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  React.useEffect(() => {
    if (mode === "transfers") {
      (window as any).abrirModalTransferencia = () => {
        setIsAdding(true);
        setAddingType("transfer");
      };
    } else {
      (window as any).abrirModalStatement = () => {
        setIsAdding(true);
        setAddingType(null);
      };
    }
    return () => {
      delete (window as any).abrirModalTransferencia;
      delete (window as any).abrirModalStatement;
    };
  }, [mode]);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [filter, setFilter] = useState("");
  
  // Advanced Filters
  const [filterType, setFilterType] = useState<TransactionType | "all">("all");
  const [filterPeriod, setFilterPeriod] = useState<"day" | "week" | "month" | "custom">("month");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterAccount, setFilterAccount] = useState(initialAccountId);
  const [filterCard, setFilterCard] = useState("all");
  const [filterMinVal, setFilterMinVal] = useState("");
  const [filterMaxVal, setFilterMaxVal] = useState("");
  const [filterEmotion, setFilterEmotion] = useState<Emotion | "all">("all");
  const [filterReconciled, setFilterReconciled] = useState<"all" | "reconciled" | "pending">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [historyTransactionId, setHistoryTransactionId] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<"day" | "week" | "month">("day");

  const [quickTransferData, setQuickTransferData] = useState<{ from: string, to: string } | null>(null);

  const uniqueCategories = Array.from(new Set(transactions.map(t => t.category).filter(Boolean))).sort();

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = 
      t.category.toLowerCase().includes(filter.toLowerCase()) || 
      (t.notes?.toLowerCase().includes(filter.toLowerCase())) ||
      (t.title?.toLowerCase().includes(filter.toLowerCase())) ||
      (t.establishment?.toLowerCase().includes(filter.toLowerCase())) ||
      (t.incomeSource?.toLowerCase().includes(filter.toLowerCase())) ||
      t.value.toString().includes(filter);

    const matchesMode = 
      mode === "transfers" ? t.type === "transfer" : true;

    const matchesType = filterType === "all" || t.type === filterType;
    const matchesCategory = filterCategory === "all" || t.category === filterCategory;
    const matchesAccount = filterAccount === "all" || t.accountId === filterAccount || t.toAccountId === filterAccount;
    const matchesCard = filterCard === "all" || t.cardId === filterCard;
    const matchesEmotion = filterEmotion === "all" || t.emotion === filterEmotion;
    const matchesReconciled = 
      filterReconciled === "all" ? true :
      filterReconciled === "reconciled" ? t.reconciled === true :
      t.reconciled !== true;
    
    const val = t.value;
    const matchesMin = filterMinVal === "" || val >= parseFloat(filterMinVal);
    const matchesMax = filterMaxVal === "" || val <= parseFloat(filterMaxVal);

    // Period filtering
    const tDate = new Date(t.date);
    const now = new Date();
    let matchesPeriod = true;
    if (filterPeriod === "day") {
      matchesPeriod = tDate.toDateString() === now.toDateString();
    } else if (filterPeriod === "week") {
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      matchesPeriod = tDate >= weekAgo;
    } else if (filterPeriod === "month") {
      matchesPeriod = tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
    }

    return matchesSearch && matchesMode && matchesType && matchesCategory && matchesAccount && matchesCard && matchesMin && matchesMax && matchesEmotion && matchesPeriod && matchesReconciled;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Summary calculation
  const summary = {
    income: filteredTransactions.filter(t => t.type === "income").reduce((acc, t) => acc + t.value, 0),
    expense: filteredTransactions.filter(t => t.type === "expense").reduce((acc, t) => acc + t.value, 0),
    count: filteredTransactions.length,
    balance: 0
  };
  summary.balance = summary.income - summary.expense;

  // Grouping logic
  const groupedTransactions: { [key: string]: Transaction[] } = {};
  filteredTransactions.forEach(t => {
    const date = new Date(t.date);
    let key = "";
    if (groupBy === "day") key = date.toLocaleDateString("pt-BR");
    else if (groupBy === "week") {
      const firstDay = new Date(date.setDate(date.getDate() - date.getDay()));
      key = `Semana de ${firstDay.toLocaleDateString("pt-BR")}`;
    }
    else if (groupBy === "month") key = date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    
    if (!groupedTransactions[key]) groupedTransactions[key] = [];
    groupedTransactions[key].push(t);
  });

  const exportData = (format: "csv" | "excel" | "pdf") => {
    // Simulated export
    console.log(`Exporting as ${format}...`);
    alert(`Exportação para ${format.toUpperCase()} iniciada com ${filteredTransactions.length} registros.`);
  };

  const handleDelete = async (t: Transaction) => {
    if (window.confirm("Tem certeza que deseja excluir esta transação?")) {
      await transacoesMod.deletarTransacao(t);
    }
  };

  const handleDuplicate = async (t: Transaction) => {
    const { id, createdAt, ...rest } = t;
    await transacoesMod.registrarTransacao({
      ...rest,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    } as any);
  };

  return (
    <>
      {/* Desktop View */}
      <div className="hidden lg:block h-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-black tracking-tighter text-primary-dark uppercase italic">
              {mode === "transfers" ? "Transferências" : "Extrato"}
            </h2>
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-1">
              {summary.count} Movimentações Identificadas
            </p>
          </div>
          <div className="flex items-center gap-3">
            {mode !== "transfers" ? (
              <>
                <button onClick={() => setIsImporting(true)} className="px-6 py-3 bg-primary-dark text-white rounded-2xl font-bold text-sm hover:bg-primary-dark/90 transition-all">
                  Importar Extrato
                </button>
                <button 
                  onClick={() => {
                    setIsAdding(true);
                    setAddingType(null);
                  }} 
                  className="px-6 py-3 rounded-2xl font-bold text-sm bg-primary-lime text-primary-dark hover:bg-primary-lime/90 transition-all active:scale-95"
                >
                  Nova Transação
                </button>
              </>
            ) : (
              <button 
                onClick={() => {
                  setIsAdding(true);
                  setAddingType("transfer");
                }} 
                className="px-6 py-3 rounded-2xl font-bold text-sm bg-blue-600 text-white hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2 shadow-lg shadow-blue-500/10"
              >
                <Repeat size={16} strokeWidth={2.5} />
                Nova Transferência
              </button>
            )}
          </div>
        </div>
        
        <div className="h-[calc(100vh-250px)]">
          <TransactionTableDesktop 
            transactions={transactions} 
            userProfile={userProfile} 
            onEdit={(t) => setEditingTransaction(t)}
            onAdd={() => {
              setIsAdding(true);
              if (mode === "transfers") {
                setAddingType("transfer");
              }
            }}
            accounts={accounts}
            mode={mode}
            filterAccount={filterAccount}
          />
        </div>
      </div>

      {/* Mobile View */}
      <div className="lg:hidden space-y-6 pb-24">
        {/* Header with Title and Add Button */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-3xl font-black tracking-tighter text-primary-dark uppercase italic">
            {mode === "transfers" ? "Transferências" : "Extrato"}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <div className={cn("h-1.5 w-1.5 rounded-full animate-pulse", 
              mode === "transfers" ? "bg-blue-500" : "bg-primary-lime"
            )} />
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
              {summary.count} Movimentações Identificadas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {mode === "transfers" ? (
            <button 
              onClick={() => {
                setIsAdding(true);
                setAddingType("transfer");
              }}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/20 active:scale-95 transition-all duration-300"
            >
              <Repeat size={16} strokeWidth={3} />
              <span>Nova Transferência</span>
            </button>
          ) : (
            <>
              <button 
                onClick={() => setIsImporting(true)}
                className="flex h-14 w-14 items-center justify-center rounded-[24px] bg-primary-dark text-white shadow-2xl shadow-primary-dark/30 active:scale-90 transition-all duration-300"
                title="Importar Extrato"
              >
                <FileText size={24} strokeWidth={3} />
              </button>
              <button 
                onClick={() => setIsScanning(true)}
                className="flex h-14 w-14 items-center justify-center rounded-[24px] bg-primary-lime text-primary-dark shadow-2xl shadow-primary-lime/30 active:scale-90 transition-all duration-300"
                title="Escanear Nota Fiscal"
              >
                <Camera size={24} strokeWidth={3} />
              </button>
              <button 
                onClick={() => {
                  setIsAdding(true);
                  setAddingType(null);
                }}
                className="flex h-14 w-14 items-center justify-center rounded-[24px] shadow-2xl active:scale-90 transition-all duration-300 bg-primary-lime text-primary-dark shadow-primary-lime/30"
              >
                <Plus size={28} strokeWidth={3} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* AI Analysis Section */}
      {mode === "statement" && <StatementAnalysis transactions={transactions} />}
      {mode === "transfers" && <TransferAnalysis transactions={transactions} />}

      {/* Quick Transfers */}
      {mode === "transfers" && (
        <QuickTransfers 
          accounts={accounts} 
          onTransfer={(from, to) => {
            setQuickTransferData({ from, to });
            setIsAdding(true);
            setAddingType("transfer");
          }} 
        />
      )}

      {/* Period Summary Card */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[32px] bg-emerald-50/50 border border-emerald-100 p-5">
          <div className="flex items-center gap-2 text-emerald-600 mb-1">
            <TrendingUp size={14} />
            <span className="text-[9px] font-black uppercase tracking-widest">Entradas</span>
          </div>
          <div className="text-xl font-black text-emerald-700 tracking-tighter">
            {formatCurrency(summary.income)}
          </div>
        </div>
        <div className="rounded-[32px] bg-rose-50/50 border border-rose-100 p-5">
          <div className="flex items-center gap-2 text-rose-600 mb-1">
            <TrendingDown size={14} />
            <span className="text-[9px] font-black uppercase tracking-widest">Saídas</span>
          </div>
          <div className="text-xl font-black text-rose-700 tracking-tighter">
            {formatCurrency(summary.expense)}
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl py-2 -mx-4 px-4 space-y-3 border-b border-gray-100">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Pesquisar movimentação..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full rounded-2xl border-none bg-gray-100/80 py-3.5 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary-lime/20 transition-all"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl transition-all",
              showFilters ? "bg-primary-dark text-white" : "bg-gray-100 text-gray-500"
            )}
          >
            <Filter size={20} />
          </button>
          <div className="relative group">
            <button 
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-500"
              onClick={() => exportData("csv")}
            >
              <Download size={20} />
            </button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden space-y-4 pb-2"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-1">Período</label>
                  <select 
                    value={filterPeriod} 
                    onChange={(e: any) => setFilterPeriod(e.target.value)}
                    className="w-full rounded-xl border-none bg-gray-50 py-2.5 px-3 text-xs font-bold focus:ring-2 focus:ring-primary-lime/20"
                  >
                    <option value="day">Hoje</option>
                    <option value="week">Últimos 7 dias</option>
                    <option value="month">Este Mês</option>
                    <option value="custom">Personalizado</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-1">Agrupar por</label>
                  <select 
                    value={groupBy} 
                    onChange={(e: any) => setGroupBy(e.target.value)}
                    className="w-full rounded-xl border-none bg-gray-50 py-2.5 px-3 text-xs font-bold focus:ring-2 focus:ring-primary-lime/20"
                  >
                    <option value="day">Dia</option>
                    <option value="week">Semana</option>
                    <option value="month">Mês</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {mode === "transfers" ? (
                  <div className="rounded-xl border border-blue-100 bg-blue-50 py-2 px-2 text-[10px] font-black text-blue-700 text-center flex items-center justify-center gap-1">
                    <Repeat size={10} />
                    <span>Apenas Transf.</span>
                  </div>
                ) : (
                  <select 
                    value={filterType} 
                    onChange={(e: any) => setFilterType(e.target.value)}
                    className="rounded-xl border-none bg-gray-50 py-2 px-2 text-[10px] font-bold"
                  >
                    <option value="all">Tipos</option>
                    <option value="income">Receitas</option>
                    <option value="expense">Despesas</option>
                    <option value="transfer">Transf.</option>
                  </select>
                )}
                <select 
                  value={filterCategory} 
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="rounded-xl border-none bg-gray-50 py-2 px-2 text-[10px] font-bold"
                >
                  <option value="all">Categorias</option>
                  {uniqueCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select 
                  value={filterEmotion} 
                  onChange={(e: any) => setFilterEmotion(e.target.value)}
                  className="rounded-xl border-none bg-gray-50 py-2 px-2 text-[10px] font-bold"
                >
                  <option value="all">Emoções</option>
                  {EMOTIONS.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}
                </select>
                <select 
                  value={filterReconciled} 
                  onChange={(e: any) => setFilterReconciled(e.target.value)}
                  className="rounded-xl border-none bg-gray-50 py-2 px-2 text-[10px] font-bold"
                >
                  <option value="all">Conciliação</option>
                  <option value="reconciled">Conciliados</option>
                  <option value="pending">Pendentes</option>
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Grouped Transaction List */}
      <div className="space-y-8">
        {Object.entries(groupedTransactions).map(([group, items]) => (
          <div key={group} className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="h-px flex-1 bg-gray-100" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 whitespace-nowrap">
                {group}
              </span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
            <div className="space-y-3">
              {items.map((t, index) => (
                <TransactionItem 
                  key={t.id} 
                  transaction={t} 
                  index={index} 
                  accounts={accounts} 
                  cards={cards} 
                  filterAccount={filterAccount}
                  onEdit={() => setEditingTransaction(t)}
                  onDuplicate={() => handleDuplicate(t)}
                  onSelect={() => setSelectedTransaction(t)}
                  onViewHistory={() => setHistoryTransactionId(t.id)}
                />
              ))}
            </div>
          </div>
        ))}

        {filteredTransactions.length === 0 && (
          <div className="py-32 text-center space-y-4">
            <div className="h-20 w-20 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-300">
              <Search size={40} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-500">Nenhuma movimentação encontrada</p>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-1">Tente ajustar seus filtros</p>
            </div>
          </div>
        )}
      </div>

      {/* Modals and Forms */}
      <AnimatePresence>
        {isImporting && (
          <StatementImporter 
            onClose={() => setIsImporting(false)}
            accounts={accounts}
            cards={cards}
            categories={categories}
          />
        )}
        {isScanning && (
          <ReceiptScanner 
            onClose={() => setIsScanning(false)}
            accounts={accounts}
            cards={cards}
            categories={categories}
          />
        )}
        {isAdding && mode === "statement" && !addingType && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setIsAdding(false)}>
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              className="w-full max-w-lg rounded-t-[40px] md:rounded-[40px] bg-white p-8 pb-12 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="mb-8 text-center">
                <div className="h-1.5 w-12 rounded-full bg-gray-200 mx-auto mb-6" />
                <h3 className="text-xl font-black text-primary-dark uppercase tracking-tighter italic">O que deseja registrar?</h3>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">Selecione o tipo de movimentação</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button 
                  onClick={() => setAddingType("income")}
                  className="flex items-center gap-4 p-5 rounded-3xl bg-emerald-50 border border-emerald-100 group active:scale-95 transition-all"
                >
                  <div className="h-12 w-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <TrendingUp size={24} />
                  </div>
                  <div className="text-left">
                    <span className="block text-sm font-black text-emerald-700 uppercase tracking-tight">Nova Receita</span>
                    <span className="text-[10px] text-emerald-600/70 font-bold">Entrada de dinheiro no sistema</span>
                  </div>
                </button>

                <button 
                  onClick={() => setAddingType("expense")}
                  className="flex items-center gap-4 p-5 rounded-3xl bg-rose-50 border border-rose-100 group active:scale-95 transition-all"
                >
                  <div className="h-12 w-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
                    <TrendingDown size={24} />
                  </div>
                  <div className="text-left">
                    <span className="block text-sm font-black text-rose-700 uppercase tracking-tight">Nova Despesa</span>
                    <span className="text-[10px] text-rose-600/70 font-bold">Saída de dinheiro ou gasto</span>
                  </div>
                </button>

                <button 
                  onClick={() => setAddingType("transfer")}
                  className="flex items-center gap-4 p-5 rounded-3xl bg-blue-50 border border-blue-100 group active:scale-95 transition-all"
                >
                  <div className="h-12 w-12 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <Repeat size={24} />
                  </div>
                  <div className="text-left">
                    <span className="block text-sm font-black text-blue-700 uppercase tracking-tight">Transferência</span>
                    <span className="text-[10px] text-blue-600/70 font-bold">Movimentação entre suas contas</span>
                  </div>
                </button>
              </div>

              <button 
                onClick={() => setIsAdding(false)}
                className="w-full mt-6 py-4 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors"
              >
                Cancelar
              </button>
            </motion.div>
          </div>
        )}

        {isAdding && (mode === "transfers" || addingType === "transfer") && (
          <TransferForm 
            onClose={() => { setIsAdding(false); setAddingType(null); setQuickTransferData(null); }} 
            accounts={accounts} 
            quickData={quickTransferData}
            mostrarMensagem={mostrarMensagem}
          />
        )}
        {isAdding && addingType === "income" && (
          <IncomeForm 
            onClose={() => { setIsAdding(false); setAddingType(null); }} 
            accounts={accounts} 
            categories={categories}
            subCategories={subCategories}
            tags={tags}
            transactions={transactions}
          />
        )}
        {isAdding && addingType === "expense" && (
          <ExpenseForm 
            onClose={() => { setIsAdding(false); setAddingType(null); }} 
            accounts={accounts} 
            cards={cards} 
            categories={categories}
            subCategories={subCategories}
            tags={tags}
            transactions={transactions}
          />
        )}

        {editingTransaction && (
          editingTransaction.type === "income" ? (
            <IncomeForm 
              onClose={() => setEditingTransaction(null)} 
              accounts={accounts} 
              categories={categories}
              subCategories={subCategories}
              tags={tags}
              transactions={transactions}
              initialData={editingTransaction} 
            />
          ) : editingTransaction.type === "expense" ? (
            <ExpenseForm 
              onClose={() => setEditingTransaction(null)} 
              accounts={accounts} 
              cards={cards} 
              categories={categories}
              subCategories={subCategories}
              tags={tags}
              transactions={transactions}
              initialData={editingTransaction} 
            />
          ) : (
            <TransferForm onClose={() => setEditingTransaction(null)} accounts={accounts} initialData={editingTransaction} mostrarMensagem={mostrarMensagem} />
          )
        )}
        {selectedTransaction && (
          <TransactionDetails 
            transaction={selectedTransaction} 
            onClose={() => setSelectedTransaction(null)}
            onEdit={() => {
              setEditingTransaction(selectedTransaction);
              setSelectedTransaction(null);
            }}
            onDuplicate={() => {
              handleDuplicate(selectedTransaction);
              setSelectedTransaction(null);
            }}
            accounts={accounts}
            cards={cards}
          />
        )}

        {historyTransactionId && (
          <TransactionHistoryModal 
            transactionId={historyTransactionId} 
            onClose={() => setHistoryTransactionId(null)} 
          />
        )}
      </AnimatePresence>
    </div>
    </>
  );
}

function TransactionItem({ 
  transaction: t, 
  index, 
  accounts, 
  cards, 
  filterAccount,
  onEdit, 
  onDuplicate, 
  onSelect,
  onViewHistory
}: { 
  transaction: Transaction, 
  index: number, 
  accounts: Account[], 
  cards: Card[], 
  filterAccount?: string,
  onEdit: () => void, 
  onDuplicate: () => void, 
  onSelect: () => void,
  onViewHistory: () => void
}) {
  const emotion = EMOTIONS.find(e => e.id === t.emotion) || EMOTIONS[1];
  const account = accounts.find(a => a.id === t.accountId);
  const toAccount = accounts.find(a => a.id === t.toAccountId);
  const card = cards.find(c => c.id === t.cardId);
  const bankName = account?.institution || card?.bank;

  const isSent = filterAccount && filterAccount !== "all" && t.accountId === filterAccount;
  const isReceived = filterAccount && filterAccount !== "all" && t.toAccountId === filterAccount;

  const getTransferTitle = () => {
    if (isSent) return "Transferência enviada";
    if (isReceived) return "Transferência recebida";
    return t.notes || "Transferência";
  };

  const getTransferSubtitle = () => {
    if (isSent) return `Para: ${toAccount?.name || 'Conta destino'}`;
    if (isReceived) return `De: ${account?.name || 'Conta origem'}`;
    return `${account?.name || 'Origem'} ➔ ${toAccount?.name || 'Destino'}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onSelect}
      className="group relative overflow-hidden rounded-[32px] bg-white border border-gray-100 p-4 active:scale-[0.98] transition-all duration-300 hover:shadow-xl hover:shadow-gray-200/50 cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className={cn(
              "flex h-14 w-14 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 duration-500",
              t.type === "income" ? "bg-emerald-50 text-emerald-600" : 
              t.type === "transfer" ? "bg-blue-50 text-blue-600" : "bg-rose-50 text-rose-600"
            )}>
              {t.type === "transfer" ? <Repeat size={24} strokeWidth={2.5} /> : <emotion.icon size={24} strokeWidth={2.5} />}
            </div>
            {bankName && (
              <div className="absolute -bottom-1 -right-1 rounded-full border-4 border-white bg-white shadow-sm overflow-hidden">
                <BankIcon bankName={bankName} className="h-5 w-5" size={10} />
              </div>
            )}
          </div>
          
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-primary-dark tracking-tight">
                {t.type === "transfer" ? getTransferTitle() : t.establishment || t.incomeSource || t.category}
              </h4>
              {t.reconciled && (
                <CheckCircle2 size={12} className="text-emerald-500" />
              )}
              {t.isImpulsive && (
                <div className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                {t.type === "transfer" ? getTransferSubtitle() : t.category}
              </span>
              <span className="h-1 w-1 rounded-full bg-gray-200" />
              <span className="text-[10px] font-bold text-gray-400">
                {new Date(t.date).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}
              </span>
              {t.hasHistory && (
                <>
                  <span className="h-1 w-1 rounded-full bg-blue-400" />
                  <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">Alterado</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className={cn(
              "text-lg font-black tracking-tighter",
              t.type === "income" ? "text-emerald-600" : 
              t.type === "transfer" ? (isSent ? "text-rose-600" : isReceived ? "text-emerald-600" : "text-blue-600") : "text-primary-dark"
            )}>
              {t.type === "income" ? "+" : t.type === "transfer" ? (isSent ? "-" : isReceived ? "+" : "") : "-"}{formatCurrency(t.value)}
            </div>
            {t.totalInstallments && (
              <div className="text-[8px] font-black uppercase tracking-widest text-gray-400 mt-0.5">
                Parcela {t.currentInstallment}/{t.totalInstallments}
              </div>
            )}
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation();
              onViewHistory();
            }}
            className="h-10 w-10 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-primary-lime hover:text-primary-dark transition-all active:scale-90"
            title="Ver Histórico"
          >
            <History size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function TransactionDetails({ 
  transaction: t, 
  onClose, 
  onEdit, 
  onDuplicate,
  accounts, 
  cards 
}: { 
  transaction: Transaction, 
  onClose: () => void, 
  onEdit: () => void, 
  onDuplicate: () => void,
  accounts: Account[], 
  cards: Card[] 
}) {
  const emotion = EMOTIONS.find(e => e.id === t.emotion) || EMOTIONS[1];
  const account = accounts.find(a => a.id === t.accountId);
  const toAccount = accounts.find(a => a.id === t.toAccountId);
  const card = cards.find(c => c.id === t.cardId);
  const bankName = account?.institution || card?.bank;

  const handleDelete = async () => {
    if (confirm("Deseja excluir esta transação permanentemente?")) {
      await transacoesMod.deletarTransacao(t);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-primary-dark/60 backdrop-blur-md px-4 pb-8" onClick={onClose}>
      <motion.div 
        initial={{ y: "100%" }} 
        animate={{ y: 0 }} 
        exit={{ y: "100%" }} 
        className="w-full max-w-lg rounded-[48px] bg-white p-8 shadow-2xl overflow-hidden relative" 
        onClick={e => e.stopPropagation()}
      >
        {/* Decorative Background */}
        <div className={cn(
          "absolute top-0 left-0 right-0 h-32 opacity-10",
          t.type === "income" ? "bg-emerald-500" : t.type === "expense" ? "bg-rose-500" : "bg-blue-500"
        )} />

        <div className="relative z-10">
          <div className="flex justify-center mb-6">
            <div className="h-1.5 w-12 rounded-full bg-gray-200" />
          </div>

          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className={cn(
                "h-16 w-16 rounded-3xl flex items-center justify-center shadow-lg",
                t.type === "income" ? "bg-emerald-500 text-white" : t.type === "expense" ? "bg-rose-500 text-white" : "bg-blue-500 text-white"
              )}>
                {t.type === "transfer" ? <Repeat size={32} strokeWidth={2.5} /> : <emotion.icon size={32} strokeWidth={2.5} />}
              </div>
              <div>
                <h3 className="text-2xl font-black text-primary-dark tracking-tighter">
                  {t.type === "transfer" ? "Transferência" : t.establishment || t.incomeSource || t.category}
                </h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t.category}</p>
              </div>
            </div>
            <button onClick={onClose} className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 active:scale-90 transition-transform">
              <Plus className="rotate-45" size={20} />
            </button>
          </div>

          <div className="text-center mb-10">
            <div className={cn(
              "text-5xl font-black tracking-tighter mb-1",
              t.type === "income" ? "text-emerald-600" : t.type === "transfer" ? "text-blue-600" : "text-primary-dark"
            )}>
              {t.type === "income" ? "+" : t.type === "transfer" ? "" : "-"}{formatCurrency(t.value)}
            </div>
            <div className="flex items-center justify-center gap-2 text-gray-400">
              <Calendar size={14} />
              <span className="text-xs font-bold uppercase tracking-widest">
                {new Date(t.date).toLocaleDateString("pt-BR", { day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-10">
            <div className="p-4 rounded-3xl bg-gray-50 border border-gray-100">
              <div className="flex items-center gap-2 text-gray-400 mb-2">
                <BankIconLucide size={14} />
                <span className="text-[9px] font-black uppercase tracking-widest">
                  {t.type === "transfer" ? "Origem" : "Conta / Cartão"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {bankName && <BankIcon bankName={bankName} className="h-5 w-5" size={10} />}
                <span className="text-xs font-black text-primary-dark">{bankName || "Não informado"}</span>
              </div>
            </div>
            {t.type === "transfer" ? (
              <div className="p-4 rounded-3xl bg-blue-50 border border-blue-100">
                <div className="flex items-center gap-2 text-blue-400 mb-2">
                  <ArrowRight size={14} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Destino</span>
                </div>
                <div className="flex items-center gap-2">
                  {toAccount?.institution && <BankIcon bankName={toAccount.institution} className="h-5 w-5" size={10} />}
                  <span className="text-xs font-black text-blue-700">{toAccount?.name || "Não informado"}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-3xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-2 text-gray-400 mb-2">
                  <Smile size={14} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Sentimento</span>
                </div>
                <div className="flex items-center gap-2">
                  <emotion.icon size={16} className={emotion.color} />
                  <span className="text-xs font-black text-primary-dark">{emotion.label}</span>
                </div>
              </div>
            )}
          </div>

          {t.notes && (
            <div className="mb-10 p-5 rounded-3xl bg-primary-lime/5 border border-primary-lime/10 relative">
              <MessageSquare size={16} className="absolute -top-2 -left-2 text-primary-lime bg-white rounded-full p-0.5" />
              <p className="text-xs text-primary-dark font-medium leading-relaxed italic">"{t.notes}"</p>
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            <button onClick={handleDelete} className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-rose-50 text-rose-600 active:scale-95 transition-transform">
              <Trash2 size={18} />
              <span className="text-[8px] font-black uppercase tracking-widest">Excluir</span>
            </button>
            <button onClick={onEdit} className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-gray-100 text-gray-600 active:scale-95 transition-transform">
              <Edit2 size={18} />
              <span className="text-[8px] font-black uppercase tracking-widest">Editar</span>
            </button>
            <button onClick={onDuplicate} className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-blue-50 text-blue-600 active:scale-95 transition-transform">
              <Copy size={18} />
              <span className="text-[8px] font-black uppercase tracking-widest">Duplicar</span>
            </button>
            <button onClick={onClose} className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-primary-lime text-primary-dark active:scale-95 transition-transform shadow-lg shadow-primary-lime/10">
              <ArrowRight size={18} />
              <span className="text-[8px] font-black uppercase tracking-widest">Fechar</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function TransferForm({ onClose, accounts, initialData, quickData, mostrarMensagem }: { onClose: () => void, accounts: Account[], initialData?: Transaction, quickData?: { from: string, to: string } | null, mostrarMensagem?: (msg: string) => void }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(initialData?.value.toString() || "");
  const [date, setDate] = useState(initialData?.date ? new Date(initialData.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
  
  // Find a default account and a second/next account for pre-selection
  const defaultAccount = accounts.find(a => a.isDefault) || accounts[0];
  const nextAccount = accounts.find(a => a.id !== (defaultAccount?.id || ""));

  const [accountId, setAccountId] = useState(
    initialData?.transferType === "received" 
      ? initialData.toAccountId || "" 
      : initialData?.accountId || quickData?.from || defaultAccount?.id || ""
  );
  const [toAccountId, setToAccountId] = useState(
    initialData?.transferType === "received" 
      ? initialData.accountId || "" 
      : initialData?.toAccountId || quickData?.to || nextAccount?.id || ""
  );
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [error, setError] = useState<string | null>(null);

  const handleAccountIdChange = (val: string) => {
    setAccountId(val);
    if (val && val === toAccountId) {
      const otherAcc = accounts.find(a => a.id !== val);
      if (otherAcc) {
        setToAccountId(otherAcc.id);
      }
    }
  };

  const handleToAccountIdChange = (val: string) => {
    setToAccountId(val);
    if (val && val === accountId) {
      const otherAcc = accounts.find(a => a.id !== val);
      if (otherAcc) {
        setAccountId(otherAcc.id);
      }
    }
  };

  const selectedAccount = accounts.find(a => a.id === accountId);
  const isBelowThreshold = selectedAccount && selectedAccount.balanceThreshold !== undefined && (selectedAccount.balance - parseFloat(value || "0")) < selectedAccount.balanceThreshold;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!value || !accountId || !toAccountId) {
      setError("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    const normalizedValue = value.toString().replace(",", ".");
    const val = parseFloat(normalizedValue);
    if (isNaN(val) || val <= 0) {
      setError("O valor da transferência deve ser um número válido maior que zero.");
      return;
    }

    if (accountId === toAccountId) {
      setError("A conta de origem e destino não podem ser a mesma.");
      return;
    }

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      if (initialData) {
        await transacoesMod.atualizarTransacao(initialData.id, {
          type: "transfer",
          title: notes || "Transferência",
          value: val,
          date: new Date(date).toISOString(),
          accountId,
          toAccountId,
          notes,
          category: "Transferência",
          emotion: "racional",
          reconciled: false,
          createdAt: initialData.createdAt
        } as any, initialData);
        if (mostrarMensagem) {
          mostrarMensagem("Transferência atualizada com sucesso!");
        }
      } else {
        await transacoesMod.registrarTransacao({
          type: "transfer",
          title: notes || "Transferência",
          value: val,
          date: new Date(date).toISOString(),
          accountId,
          toAccountId,
          notes,
          category: "Transferência",
          emotion: "racional",
          reconciled: false,
          createdAt: new Date().toISOString()
        } as any);
        if (mostrarMensagem) {
          mostrarMensagem("Transferência realizada com sucesso!");
        }
      }
      onClose();
    } catch (err: any) {
      setError(err.message || "Erro ao processar transferência.");
      handleFirestoreError(err, OperationType.WRITE, "transfer/process");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div 
        initial={{ y: "100%", opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        exit={{ y: "100%", opacity: 0 }} 
        className="w-full max-w-lg rounded-t-[40px] md:rounded-[40px] bg-white p-8 pb-12 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar" 
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center"><Repeat size={20} /></div>
            <h3 className="text-xl font-bold">Transferência</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 p-2"><Plus className="rotate-45" /></button>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-3 text-rose-600">
            <AlertCircle size={20} />
            <p className="text-xs font-bold">{error}</p>
          </motion.div>
        )}

        {accounts.length < 2 ? (
          <div className="py-8 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mx-auto">
              <AlertCircle size={32} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-gray-850">Contas insuficientes</h4>
              <p className="text-xs text-gray-400 max-w-xs mx-auto">
                Você precisa ter pelo menos duas contas cadastradas para realizar uma transferência entre elas.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={onClose}
                className="mt-2 px-6 py-2.5 bg-gray-150 text-gray-700 rounded-xl text-xs font-bold active:scale-95 transition-transform"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onClose();
                  navigate("/accounts");
                }}
                className="mt-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold active:scale-95 transition-transform"
              >
                Cadastrar Conta
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Valor</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-blue-400">R$</span>
                <input type="number" step="0.01" required value={value} onChange={e => setValue(e.target.value)} className="w-full rounded-2xl border-none bg-blue-50/50 py-4 pl-12 pr-4 text-2xl font-bold text-blue-700 focus:ring-2 focus:ring-blue-500/20" placeholder="0,00" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">De (Origem)</label>
                <select required value={accountId} onChange={e => handleAccountIdChange(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm focus:ring-2 focus:ring-blue-500/20">
                  <option value="">Selecionar conta de origem...</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.name} (Saldo: {formatCurrency(a.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center -my-2 relative z-10">
                <div className="h-8 w-8 rounded-full bg-white border border-gray-100 shadow-sm flex items-center justify-center text-blue-500">
                  <ArrowRight size={16} className="rotate-90" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Para (Destino)</label>
                <select required value={toAccountId} onChange={e => handleToAccountIdChange(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm focus:ring-2 focus:ring-blue-500/20">
                  <option value="">Selecionar conta de destino...</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id} disabled={a.id === accountId}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isBelowThreshold && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-3 p-4 rounded-3xl bg-rose-50 border border-rose-100"
              >
                <AlertTriangle className="text-rose-500 shrink-0" size={20} />
                <div className="text-[10px] font-bold text-rose-600 uppercase tracking-tight">
                  Atenção: Esta transferência deixará o saldo da conta abaixo do limite de segurança ({formatCurrency(selectedAccount.balanceThreshold || 0)})
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Data</label>
                <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm focus:ring-2 focus:ring-blue-500/20" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Descrição (Opcional)</label>
                <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="w-full rounded-xl border-none bg-gray-50 py-3 px-4 text-sm focus:ring-2 focus:ring-blue-500/20" placeholder="Ex: Reserva" />
              </div>
            </div>

            <button type="submit" className="w-full rounded-2xl bg-blue-600 py-4 font-bold text-white shadow-xl shadow-blue-600/10 active:scale-95 transition-transform flex items-center justify-center gap-2">
              <Repeat size={20} />
              Confirmar Transferência
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}

function TransactionForm({ onClose, accounts, cards, initialData }: { onClose: () => void, accounts: Account[], cards: Card[], initialData?: Transaction }) {
  return null; // Deprecated in favor of specialized forms
}
