import React from "react";
import { 
  Home, 
  TrendingUp, 
  TrendingDown, 
  PlusCircle, 
  List, 
  Repeat, 
  Tags, 
  Layers,
  History, 
  CreditCard, 
  Wallet, 
  Target, 
  ShieldCheck, 
  AlertCircle, 
  Users, 
  PieChart, 
  Calendar, 
  FileText, 
  CloudUpload, 
  MessageSquare, 
  Sparkles, 
  Heart, 
  Zap, 
  Brain, 
  Settings, 
  LogOut, 
  HelpCircle, 
  ChevronRight,
  Star,
  Bell,
  Calculator,
  Briefcase,
  Award,
  Menu,
  Landmark,
  PiggyBank as PiggyIcon
} from "lucide-react";
import { UserProfile, AIMode, Debt, Receivable } from "../types";
import { cn, getDaysRemaining } from "../lib/utils";
import { motion, AnimatePresence } from "framer-motion";

import { useDebts } from "../context/DebtsContext";
import { useReceivables } from "../context/ReceivablesContext";
import { useReminders } from "../context/ReminderContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isMini?: boolean;
  onToggleMini?: () => void;
  isDesktop?: boolean;
  mostrarMensagem?: (msg: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  onClose, 
  user, 
  activeTab, 
  setActiveTab, 
  onLogout,
  isMini = false,
  onToggleMini,
  isDesktop = false,
  mostrarMensagem
}) => {
  const { debts } = useDebts();
  const { receivables } = useReceivables();
  const { reminders, userEvents } = useReminders();
  const overdueCount = debts.filter(d => d.status !== "quitada" && getDaysRemaining(d.dueDate) < 0).length;
  const criticalCount = debts.filter(d => d.status !== "quitada" && d.urgency === "critica").length;

  const overdueReceivables = receivables.filter(r => r.status !== "recebido" && getDaysRemaining(r.dueDate) < 0).length;
  const highRiskReceivables = receivables.filter(r => r.status !== "recebido" && (r.risk === "alto" || r.risk === "critico")).length;

  const activeReminders = reminders.filter(r => r.status === "ativo").length;
  const overdueReminders = reminders.filter(r => r.status === "ativo" && new Date(r.date) < new Date()).length;
  const overdueEvents = userEvents.filter(e => e.status === "atrasado").length;
  const totalAlerts = overdueReminders + overdueEvents;

  const handleLogoutClick = () => {
    if (mostrarMensagem) mostrarMensagem("Saindo...");
    try {
      if (onClose) onClose();
      onLogout();
    } catch (error) {
      console.error("Erro no logout sidebar:", error);
    }
  };

  const menuGroups = [
    {
      title: "Geral",
      items: [
        { id: "dashboard", label: "Dashboard", icon: Home },
        { id: "reports", label: "Relatórios", icon: PieChart },
      ]
    },
    {
      title: "Financeiro",
      items: [
        { id: "income", label: "Receitas", icon: TrendingUp },
        { id: "expenses", label: "Despesas", icon: TrendingDown },
        { id: "transfers", label: "Transferências", icon: Repeat },
        { id: "statement", label: "Extrato", icon: List },
        { id: "cash_flow", label: "Fluxo de Caixa", icon: Layers },
        { id: "accounts", label: "Contas", icon: Wallet },
        { id: "cards", label: "Cartões", icon: CreditCard },
        { id: "invoices", label: "Faturas", icon: FileText },
        { id: "reconciliation", label: "Conciliação", icon: ShieldCheck },
        { 
          id: "debts", 
          label: "Dívidas", 
          icon: AlertCircle,
          badge: overdueCount > 0 ? overdueCount : (criticalCount > 0 ? "!" : null),
          badgeColor: overdueCount > 0 ? "bg-primary-red" : "bg-primary-dark"
        },
        { 
          id: "receivables", 
          label: "A Receber", 
          icon: TrendingUp, // TrendingUp already used for income, maybe Star? Let's keep TrendingUp or use Users (if people owe you)
          badge: overdueReceivables > 0 ? overdueReceivables : (highRiskReceivables > 0 ? "!" : null),
          badgeColor: overdueReceivables > 0 ? "bg-primary-red" : "bg-primary-dark"
        },
        { id: "budgeting", label: "Orçamento", icon: PieChart },
        { id: "subscriptions", label: "Assinaturas", icon: Repeat },
        { id: "irsim", label: "Imposto de Renda", icon: Calculator },
      ]
    },
    {
      title: "Patrimônio",
      items: [
        { id: "wealth", label: "Patrimônio", icon: Briefcase },
        { id: "investments", label: "Investimentos", icon: Landmark },
        { id: "piggy_banks", label: "Cofrinho", icon: PiggyIcon },
        { id: "goals", label: "Metas", icon: Target },
        { id: "emergency_reserve", label: "R. Emergência", icon: ShieldCheck },
        { id: "life_planning", label: "Plano de Vida", icon: Heart },
        { id: "family", label: "Família", icon: Users },
      ]
    },
    {
      title: "Produtividade",
      items: [
        { 
          id: "reminders", 
          label: "Tarefas", 
          icon: Bell,
          badge: totalAlerts > 0 ? totalAlerts : null,
          badgeColor: "bg-primary-red"
        },
        { id: "calendar", label: "Calendário", icon: Calendar },
        { id: "documents", label: "Documentos", icon: FileText },
      ]
    },
    {
      title: "Inteligência",
      items: [
        { id: "aichat", label: "IA / Chat", icon: MessageSquare },
        { id: "insights", label: "Insights", icon: Sparkles },
        { id: "diagnosis", label: "Diagnóstico", icon: Award },
        { id: "ai_action_plan", label: "Plano de Ação", icon: Brain },
      ]
    },
    {
      title: "Sistema",
      items: [
        { id: "categories", label: "Categorias", icon: Tags },
        { id: "history", label: "Histórico Global", icon: History },
        { id: "settings", label: "Configurações", icon: Settings },
      ]
    }
  ];

  return (
    <>
      {/* Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-[105] md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ 
          width: isMini ? 80 : 260,
          x: (isOpen || isDesktop) ? 0 : "-100%" 
        }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className={cn(
          "fixed top-0 left-0 h-screen bg-primary-dark z-[999] shadow-2xl flex flex-col overflow-hidden transition-all duration-300",
          "md:relative md:translate-x-0 md:z-0 md:shadow-none"
        )}
      >
        {/* Top Bar with Logo and Toggle */}
        <div className={cn(
          "flex items-center justify-between px-6 py-8",
          isMini ? "flex-col gap-6 px-0" : ""
        )}>
          {!isMini && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-lime rounded-xl flex items-center justify-center shadow-lg shadow-primary-lime/20">
                <Zap className="text-primary-dark" size={20} fill="currentColor" />
              </div>
              <span className="text-xl font-black text-white tracking-tighter uppercase italic">FinAssist</span>
            </div>
          )}
          {isMini && (
            <div className="w-10 h-10 bg-primary-lime rounded-xl flex items-center justify-center shadow-lg shadow-primary-lime/20">
              <Zap className="text-primary-dark" size={20} fill="currentColor" />
            </div>
          )}
          <button 
            onClick={onToggleMini}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-white/50 hover:bg-white/10 hover:text-white transition-all active:scale-95"
          >
            <Menu size={20} />
          </button>
        </div>

        {/* Header (Profile) - Hidden on Desktop per request */}
        {!isMini && !isDesktop && (
          <div className="px-6 mb-8">
            <div className="bg-white/5 rounded-3xl p-4 border border-white/5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-lime/20 flex-shrink-0 flex items-center justify-center overflow-hidden border border-white/10">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ""} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="text-primary-lime font-black text-sm">{user?.displayName?.charAt(0) || "U"}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xs font-black text-white truncate tracking-tight uppercase">
                    {user?.displayName || "Usuário"}
                  </h2>
                  <p className="text-[9px] text-primary-lime/60 truncate font-black uppercase tracking-widest">Premium</p>
                </div>
              </div>
            </div>
          </div>
        )}

         {/* Quick Access - Hidden on Desktop per request */}
        <AnimatePresence>
          {!isMini && !isDesktop && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="px-4 py-4 grid grid-cols-4 gap-2 flex-shrink-0 overflow-hidden"
            >
              <button 
                onClick={() => { setActiveTab("income?add=income"); onClose(); }}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-full aspect-square rounded-2xl bg-white/5 flex items-center justify-center text-primary-lime transition-all hover:bg-primary-lime hover:text-primary-dark active:scale-90 border border-white/5">
                  <PlusCircle size={18} />
                </div>
                <span className="text-[8px] font-black text-white/40 uppercase tracking-widest group-hover:text-white transition-colors truncate w-full text-center">Receita</span>
              </button>
              <button 
                onClick={() => { setActiveTab("expenses?add=expense"); onClose(); }}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-full aspect-square rounded-2xl bg-white/5 flex items-center justify-center text-rose-400 transition-all hover:bg-rose-500 hover:text-white active:scale-90 border border-white/5">
                  <PlusCircle size={18} />
                </div>
                <span className="text-[8px] font-black text-white/40 uppercase tracking-widest group-hover:text-white transition-colors truncate w-full text-center">Despesa</span>
              </button>
              <button 
                onClick={() => { setActiveTab("transfers?add=transfer"); onClose(); }}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-full aspect-square rounded-2xl bg-white/5 flex items-center justify-center text-blue-400 transition-all hover:bg-blue-500 hover:text-white active:scale-90 border border-white/5">
                  <Repeat size={18} />
                </div>
                <span className="text-[8px] font-black text-white/40 uppercase tracking-widest group-hover:text-white transition-colors truncate w-full text-center">Transf.</span>
              </button>
              <button 
                onClick={() => { setActiveTab("statement"); onClose(); }}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-full aspect-square rounded-2xl bg-white/5 flex items-center justify-center text-white/60 transition-all hover:bg-white/10 hover:text-white active:scale-90 border border-white/5">
                  <List size={18} />
                </div>
                <span className="text-[8px] font-black text-white/40 uppercase tracking-widest group-hover:text-white transition-colors truncate w-full text-center">Extrato</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Menu Items */}
        <div className={cn(
          "flex-1 overflow-y-auto custom-scrollbar",
          isMini ? "px-3 py-4" : "px-4 py-6"
        )}>
          {menuGroups.map((group, idx) => (
            <div key={idx} className="mb-8 last:mb-4">
              <AnimatePresence mode="wait">
                {!isMini && (
                  <motion.h3 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-4 mb-3 text-[9px] uppercase tracking-[0.4em] font-black text-white/20"
                  >
                    {group.title}
                  </motion.h3>
                )}
              </AnimatePresence>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { 
                      if (mostrarMensagem) mostrarMensagem(`clicou ${item.label}`);
                      setActiveTab(item.id); 
                      onClose(); 
                    }}
                    className={cn(
                      "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                      isMini ? "justify-center px-0" : "",
                      activeTab === item.id 
                        ? "bg-primary-lime text-primary-dark shadow-lg shadow-primary-lime/10" 
                        : "text-white/50 hover:bg-white/5 hover:text-white"
                    )}
                    title={isMini ? item.label : ""}
                  >
                    <item.icon size={18} className={cn(
                      "transition-colors relative z-10 flex-shrink-0",
                      activeTab === item.id ? "text-primary-dark" : "text-white/30 group-hover:text-white"
                    )} />
                    <AnimatePresence mode="wait">
                      {!isMini && (
                        <motion.div 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="flex-1 flex items-center gap-2 overflow-hidden"
                        >
                          <span className={cn(
                            "text-[11px] font-black flex-1 text-left relative z-10 tracking-tight truncate uppercase",
                            activeTab === item.id ? "text-primary-dark" : "text-inherit"
                          )}>
                            {item.label}
                          </span>
                          {(item as any).badge && (
                            <span className={cn(
                              "relative z-10 px-2 py-0.5 rounded-full text-[9px] font-black text-white",
                              activeTab === item.id ? "bg-primary-dark" : "bg-primary-red"
                            )}>
                              {(item as any).badge}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className={cn(
          "p-6 flex-shrink-0 relative z-50",
          isMini ? "p-4" : "p-6",
          !isDesktop && "pb-[calc(6rem+env(safe-area-inset-bottom,20px))]"
        )}>
          <button 
            onClick={handleLogoutClick}
            className={cn(
              "w-full flex items-center justify-center gap-3 px-4 py-4 rounded-2xl text-white/50 font-black text-[10px] uppercase tracking-widest hover:bg-white/5 hover:text-white transition-all active:scale-95 border border-white/10",
              isMini ? "px-0" : "px-4"
            )}
            title={isMini ? "Sair da Conta" : ""}
          >
            <LogOut size={16} />
            <AnimatePresence mode="wait">
              {!isMini && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  Sair da Conta
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
