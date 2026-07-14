import React, { useState } from "react";
import { 
  Plus, 
  Target, 
  TrendingUp, 
  TrendingDown, 
  History, 
  Settings, 
  Trash2, 
  ChevronRight, 
  Wallet, 
  AlertCircle,
  CheckCircle2,
  ArrowRightLeft,
  Calendar,
  Sparkles,
  Info,
  PiggyBank as PiggyIcon,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePiggyBanks } from "../context/PiggyBankContext";
import { useContas } from "../context/ContasContext";
import { PiggyBank, PiggyBankHistory } from "../types";
import { cn, formatCurrency } from "../lib/utils";

export default function PiggyBanks() {
  const { piggyBanks, loading, createPiggyBank, updatePiggyBank, deletePiggyBank, addMoney, withdrawMoney } = usePiggyBanks();
  const { accounts } = useContas();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState<PiggyBank | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [actionType, setActionType] = useState<"add" | "withdraw">("add");

  const totalSaved = piggyBanks.reduce((acc, bank) => acc + (bank.currentValue || 0), 0);
  const totalTarget = piggyBanks.reduce((acc, bank) => acc + (bank.targetValue || 0), 0);
  const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-lime border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col space-y-8 p-6 lg:p-10 max-w-7xl mx-auto w-full">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-primary-lime">
            <div className="p-2 rounded-xl bg-primary-lime/10">
              <PiggyIcon size={24} />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">Reserva e Objetivos</span>
          </div>
          <h1 className="text-4xl font-black text-primary-dark tracking-tighter lg:text-5xl">
            Cofrinhos <span className="text-gray-400">Inteligentes</span>
          </h1>
          <p className="text-gray-500 font-medium max-w-md">
            Guarde dinheiro de forma organizada e acompanhe seu progresso rumo à liberdade financeira.
          </p>
        </div>

        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-3 bg-primary-dark text-white px-8 py-4 rounded-3xl font-bold shadow-2xl shadow-primary-dark/20 hover:scale-105 active:scale-95 transition-all group"
        >
          <Plus size={20} className="group-hover:rotate-90 transition-transform" />
          <span>Criar Novo Cofrinho</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-xl shadow-gray-200/50 relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform">
            <Wallet size={80} />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4">Total Guardado</p>
          <h3 className="text-3xl font-black text-primary-dark tracking-tighter mb-2">
            {formatCurrency(totalSaved)}
          </h3>
          <div className="flex items-center gap-2 text-primary-green">
            <TrendingUp size={14} />
            <span className="text-xs font-bold">Patrimônio em crescimento</span>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-primary-dark p-8 rounded-[40px] shadow-2xl shadow-primary-dark/30 relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform text-white">
            <Target size={80} />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4">Meta Global</p>
          <h3 className="text-3xl font-black text-white tracking-tighter mb-2">
            {formatCurrency(totalTarget)}
          </h3>
          <div className="flex items-center gap-2 text-primary-lime">
            <Sparkles size={14} />
            <span className="text-xs font-bold">Faltam {formatCurrency(totalTarget - totalSaved)}</span>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-xl shadow-gray-200/50 flex flex-col justify-between"
        >
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4">Progresso Geral</p>
            <div className="flex items-end gap-2 mb-4">
              <span className="text-4xl font-black text-primary-dark tracking-tighter">{Math.round(overallProgress)}%</span>
              <span className="text-xs font-bold text-gray-400 mb-1.5 uppercase">concluído</span>
            </div>
          </div>
          <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${overallProgress}%` }}
              className="h-full bg-primary-lime rounded-full shadow-[0_0_12px_rgba(212,240,109,0.5)]"
            />
          </div>
        </motion.div>
      </div>

      {/* Piggy Banks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="popLayout">
          {piggyBanks.map((bank, index) => (
            <PiggyBankCard 
              key={bank.id} 
              bank={bank} 
              index={index}
              onAction={(type) => {
                setSelectedBank(bank);
                setActionType(type);
                setIsActionModalOpen(true);
              }}
              onEdit={() => {
                setSelectedBank(bank);
                setIsCreateModalOpen(true);
              }}
              onViewHistory={() => {
                setSelectedBank(bank);
                setIsHistoryModalOpen(true);
              }}
            />
          ))}
        </AnimatePresence>

        {piggyBanks.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center space-y-6">
            <div className="w-24 h-24 rounded-[40px] bg-gray-50 flex items-center justify-center text-gray-300">
              <PiggyIcon size={48} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-primary-dark">Nenhum cofrinho criado</h3>
              <p className="text-gray-400 max-w-xs mx-auto">Comece a guardar dinheiro para seus sonhos hoje mesmo.</p>
            </div>
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="text-primary-lime font-bold hover:underline"
            >
              Criar meu primeiro cofrinho
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <CreatePiggyBankModal 
            isOpen={isCreateModalOpen} 
            onClose={() => {
              setIsCreateModalOpen(false);
              setSelectedBank(null);
            }} 
            initialData={selectedBank}
            onSave={async (data) => {
              if (selectedBank) {
                await updatePiggyBank(selectedBank.id, data);
              } else {
                await createPiggyBank(data);
              }
              setIsCreateModalOpen(false);
              setSelectedBank(null);
            }}
            onDelete={async () => {
              if (selectedBank && confirm("Deseja realmente excluir este cofrinho?")) {
                await deletePiggyBank(selectedBank.id);
                setIsCreateModalOpen(false);
                setSelectedBank(null);
              }
            }}
          />
        )}

        {isActionModalOpen && selectedBank && (
          <PiggyBankActionModal 
            isOpen={isActionModalOpen}
            onClose={() => {
              setIsActionModalOpen(false);
              setSelectedBank(null);
            }}
            bank={selectedBank}
            type={actionType}
            accounts={accounts}
            onConfirm={async (value, accountId, description) => {
              if (actionType === "add") {
                await addMoney(selectedBank.id, value, accountId, description);
              } else {
                await withdrawMoney(selectedBank.id, value, accountId, description);
              }
              setIsActionModalOpen(false);
              setSelectedBank(null);
            }}
          />
        )}

        {isHistoryModalOpen && selectedBank && (
          <PiggyBankHistoryModal 
            isOpen={isHistoryModalOpen}
            onClose={() => {
              setIsHistoryModalOpen(false);
              setSelectedBank(null);
            }}
            bank={selectedBank}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PiggyBankHistoryModal({ isOpen, onClose, bank }: { isOpen: boolean, onClose: () => void, bank: PiggyBank }) {
  const history = [...(bank.history || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-dark/60 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-lg rounded-[48px] p-10 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white", bank.color)}>
              <span className="text-xl">{bank.icon}</span>
            </div>
            <div>
              <h2 className="text-2xl font-black text-primary-dark tracking-tighter">Histórico</h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{bank.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 rounded-full bg-gray-50 text-gray-400 hover:text-primary-dark transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
          {history.length === 0 ? (
            <div className="py-10 text-center text-gray-400 font-medium">Nenhuma movimentação registrada.</div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 rounded-3xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    item.type === "in" ? "bg-primary-green/10 text-primary-green" : "bg-rose-500/10 text-rose-500"
                  )}>
                    {item.type === "in" ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-primary-dark">{item.description}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{new Date(item.date).toLocaleDateString()} às {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <p className={cn(
                  "text-sm font-black",
                  item.type === "in" ? "text-primary-green" : "text-rose-500"
                )}>
                  {item.type === "in" ? "+" : "-"}{formatCurrency(item.value)}
                </p>
              </div>
            ))
          )}
        </div>

        <button 
          onClick={onClose}
          className="w-full mt-8 py-4 rounded-3xl bg-primary-dark text-white font-bold text-sm shadow-xl shadow-primary-dark/20 active:scale-95 transition-all"
        >
          Fechar
        </button>
      </motion.div>
    </div>
  );
}

function PiggyBankCard({ bank, index, onAction, onEdit, onViewHistory }: { 
  bank: PiggyBank, 
  index: number, 
  onAction: (type: "add" | "withdraw") => void,
  onEdit: () => void,
  onViewHistory: () => void
}) {
  const progress = (bank.currentValue / bank.targetValue) * 100;
  const isCompleted = bank.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      className="bg-white rounded-[40px] border border-gray-100 shadow-xl shadow-gray-200/50 overflow-hidden flex flex-col group"
    >
      <div className="p-8 space-y-6 flex-1">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg",
              bank.color || "bg-primary-dark"
            )}>
              <span className="text-2xl">{bank.icon || "💰"}</span>
            </div>
            <div>
              <h3 className="font-black text-primary-dark tracking-tight">{bank.name}</h3>
              <span className={cn(
                "text-[10px] font-black uppercase tracking-widest",
                isCompleted ? "text-primary-green" : "text-gray-400"
              )}>
                {isCompleted ? "Concluído" : "Em progresso"}
              </span>
            </div>
          </div>
          <button 
            onClick={onViewHistory}
            className="p-2 rounded-xl hover:bg-gray-50 text-gray-300 hover:text-primary-dark transition-colors"
            title="Ver Histórico"
          >
            <History size={18} />
          </button>
          <button 
            onClick={onEdit}
            className="p-2 rounded-xl hover:bg-gray-50 text-gray-300 hover:text-primary-dark transition-colors"
            title="Configurações"
          >
            <Settings size={18} />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <span className="text-2xl font-black text-primary-dark tracking-tighter">
              {formatCurrency(bank.currentValue)}
            </span>
            <span className="text-xs font-bold text-gray-400">
              de {formatCurrency(bank.targetValue)}
            </span>
          </div>
          <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              className={cn(
                "h-full rounded-full",
                isCompleted ? "bg-primary-green" : "bg-primary-lime"
              )}
            />
          </div>
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-400">
            <span>{Math.round(progress)}% atingido</span>
            {bank.autoSave && (
              <span className="flex items-center gap-1 text-primary-lime">
                <Zap size={10} className="fill-primary-lime" />
                Automático
              </span>
            )}
          </div>
        </div>

        {/* Intelligence Alert */}
        {!isCompleted && progress < 20 && (
          <div className="p-3 rounded-2xl bg-primary-orange/5 border border-primary-orange/10 flex items-center gap-3">
            <AlertCircle size={14} className="text-primary-orange" />
            <p className="text-[10px] font-bold text-primary-orange leading-tight">
              Progresso inicial. Considere aumentar os aportes mensais.
            </p>
          </div>
        )}
        {isCompleted && (
          <div className="p-3 rounded-2xl bg-primary-green/5 border border-primary-green/10 flex items-center gap-3">
            <CheckCircle2 size={14} className="text-primary-green" />
            <p className="text-[10px] font-bold text-primary-green leading-tight">
              Parabéns! Você atingiu sua meta.
            </p>
          </div>
        )}
      </div>

      <div className="p-4 bg-gray-50/50 border-t border-gray-100 grid grid-cols-2 gap-3">
        <button 
          onClick={() => onAction("withdraw")}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-gray-200 text-gray-600 font-bold text-xs hover:bg-gray-100 active:scale-95 transition-all"
        >
          <TrendingDown size={14} />
          Resgatar
        </button>
        <button 
          onClick={() => onAction("add")}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary-dark text-white font-bold text-xs hover:bg-primary-dark/90 active:scale-95 transition-all shadow-lg shadow-primary-dark/10"
        >
          <TrendingUp size={14} />
          Guardar
        </button>
      </div>
    </motion.div>
  );
}

function CreatePiggyBankModal({ isOpen, onClose, onSave, onDelete, initialData }: any) {
  const [name, setName] = useState(initialData?.name || "");
  const [targetValue, setTargetValue] = useState(initialData?.targetValue || "");
  const [icon, setIcon] = useState(initialData?.icon || "💰");
  const [color, setColor] = useState(initialData?.color || "bg-primary-dark");
  const [autoSave, setAutoSave] = useState(initialData?.autoSave || false);
  const [autoSaveType, setAutoSaveType] = useState(initialData?.autoSaveType || "fixed");
  const [autoSaveValue, setAutoSaveValue] = useState(initialData?.autoSaveValue || "");

  const COLORS = [
    { id: "bg-primary-dark", label: "Dark" },
    { id: "bg-primary-lime", label: "Lime" },
    { id: "bg-primary-green", label: "Green" },
    { id: "bg-primary-blue", label: "Blue" },
    { id: "bg-primary-purple", label: "Purple" },
    { id: "bg-primary-red", label: "Red" },
    { id: "bg-primary-orange", label: "Orange" },
  ];

  const ICONS = ["💰", "🏖️", "🚗", "🏠", "🎓", "🎮", "💍", "🏥", "🚀", "📱"];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-dark/60 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-xl rounded-[48px] p-10 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-black text-primary-dark tracking-tighter">
            {initialData ? "Editar" : "Novo"} <span className="text-gray-400">Cofrinho</span>
          </h2>
          <button onClick={onClose} className="p-3 rounded-full bg-gray-50 text-gray-400 hover:text-primary-dark transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-8 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Nome do Objetivo</label>
              <input 
                type="text" 
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ex: Viagem para o Japão"
                className="w-full px-6 py-4 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-primary-lime/50 font-bold text-primary-dark"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Valor Alvo (R$)</label>
              <input 
                type="number" 
                value={targetValue}
                onChange={e => setTargetValue(e.target.value)}
                placeholder="0,00"
                className="w-full px-6 py-4 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-primary-lime/50 font-bold text-primary-dark"
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Personalização</label>
            <div className="flex flex-wrap gap-3">
              {ICONS.map(i => (
                <button 
                  key={i}
                  onClick={() => setIcon(i)}
                  className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all",
                    icon === i ? "bg-primary-dark text-white scale-110 shadow-lg" : "bg-gray-50 hover:bg-gray-100"
                  )}
                >
                  {i}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              {COLORS.map(c => (
                <button 
                  key={c.id}
                  onClick={() => setColor(c.id)}
                  className={cn(
                    "w-10 h-10 rounded-xl transition-all",
                    c.id,
                    color === c.id ? "ring-4 ring-offset-2 ring-gray-200 scale-110" : "opacity-60 hover:opacity-100"
                  )}
                />
              ))}
            </div>
          </div>

          <div className="p-6 rounded-[32px] bg-gray-50 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary-lime/10 text-primary-lime">
                  <Zap size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-primary-dark uppercase tracking-tight">Guardar Automático</h4>
                  <p className="text-[10px] font-bold text-gray-400">Automatize seus aportes mensais</p>
                </div>
              </div>
              <button 
                onClick={() => setAutoSave(!autoSave)}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  autoSave ? "bg-primary-lime" : "bg-gray-300"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                  autoSave ? "left-7" : "left-1"
                )} />
              </button>
            </div>

            {autoSave && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-4 pt-4 border-t border-gray-200"
              >
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => setAutoSaveType("fixed")}
                    className={cn(
                      "py-3 rounded-2xl font-bold text-xs transition-all",
                      autoSaveType === "fixed" ? "bg-primary-dark text-white" : "bg-white text-gray-400"
                    )}
                  >
                    Valor Fixo
                  </button>
                  <button 
                    onClick={() => setAutoSaveType("surplus")}
                    className={cn(
                      "py-3 rounded-2xl font-bold text-xs transition-all",
                      autoSaveType === "surplus" ? "bg-primary-dark text-white" : "bg-white text-gray-400"
                    )}
                  >
                    Sobra do Saldo
                  </button>
                </div>
                {autoSaveType === "fixed" && (
                  <input 
                    type="number" 
                    value={autoSaveValue}
                    onChange={e => setAutoSaveValue(e.target.value)}
                    placeholder="Valor mensal (R$)"
                    className="w-full px-6 py-4 rounded-2xl bg-white border-none focus:ring-2 focus:ring-primary-lime/50 font-bold text-primary-dark"
                  />
                )}
                {autoSaveType === "surplus" && (
                  <p className="text-[10px] font-bold text-gray-400 italic px-2">
                    * Todo final de mês, o saldo restante em conta será transferido para este cofrinho.
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </div>

        <div className="mt-10 flex gap-4">
          {initialData && (
            <button 
              onClick={onDelete}
              className="p-4 rounded-3xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
            >
              <Trash2 size={24} />
            </button>
          )}
          <button 
            onClick={() => onSave({
              name,
              targetValue: Number(targetValue),
              icon,
              color,
              autoSave,
              autoSaveType,
              autoSaveValue: Number(autoSaveValue)
            })}
            disabled={!name || !targetValue}
            className="flex-1 bg-primary-dark text-white py-5 rounded-[32px] font-black text-lg shadow-2xl shadow-primary-dark/20 disabled:opacity-50 active:scale-95 transition-all"
          >
            {initialData ? "Salvar Alterações" : "Criar Cofrinho"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function PiggyBankActionModal({ isOpen, onClose, bank, type, accounts, onConfirm }: any) {
  const [value, setValue] = useState("");
  const [accountId, setAccountId] = useState("");
  const [description, setDescription] = useState("");

  const isAdd = type === "add";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-dark/60 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-md rounded-[48px] p-10 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center text-white",
              bank.color
            )}>
              <span className="text-xl">{bank.icon}</span>
            </div>
            <div>
              <h2 className="text-2xl font-black text-primary-dark tracking-tighter">
                {isAdd ? "Guardar" : "Resgatar"}
              </h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{bank.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 rounded-full bg-gray-50 text-gray-400 hover:text-primary-dark transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Valor (R$)</label>
            <div className="relative">
              <input 
                type="number" 
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder="0,00"
                className="w-full px-8 py-6 rounded-[32px] bg-gray-50 border-none focus:ring-4 focus:ring-primary-lime/20 font-black text-3xl text-primary-dark"
              />
              <div className={cn(
                "absolute right-6 top-1/2 -translate-y-1/2 p-2 rounded-xl",
                isAdd ? "bg-primary-green/10 text-primary-green" : "bg-rose-500/10 text-rose-500"
              )}>
                {isAdd ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">
              {isAdd ? "Origem (Opcional)" : "Destino (Opcional)"}
            </label>
            <select 
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
              className="w-full px-6 py-4 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-primary-lime/50 font-bold text-primary-dark text-sm appearance-none"
            >
              <option value="">Apenas registro manual</option>
              {accounts.map((acc: any) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatCurrency(acc.balance)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Descrição</label>
            <input 
              type="text" 
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Ex: Sobra do mês"
              className="w-full px-6 py-4 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-primary-lime/50 font-bold text-primary-dark text-sm"
            />
          </div>

          {isAdd && accountId && (
            <div className="p-4 rounded-2xl bg-primary-lime/5 border border-primary-lime/10 flex items-start gap-3">
              <Info size={14} className="text-primary-lime mt-0.5" />
              <p className="text-[10px] font-medium text-gray-500 leading-relaxed">
                Ao selecionar uma conta, o valor será deduzido do saldo e registrado como uma transferência interna.
              </p>
            </div>
          )}
        </div>

        <button 
          onClick={() => onConfirm(Number(value), accountId, description)}
          disabled={!value || Number(value) <= 0}
          className={cn(
            "w-full mt-10 py-5 rounded-[32px] font-black text-lg shadow-2xl transition-all active:scale-95 disabled:opacity-50",
            isAdd 
              ? "bg-primary-dark text-white shadow-primary-dark/20" 
              : "bg-white border-2 border-primary-dark text-primary-dark shadow-gray-200/50"
          )}
        >
          Confirmar {isAdd ? "Depósito" : "Resgate"}
        </button>
      </motion.div>
    </div>
  );
}
