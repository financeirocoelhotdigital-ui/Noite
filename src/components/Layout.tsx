import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { Menu, Bell, Search, Plus, Home, List, Wallet, MessageSquare, Settings, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../lib/utils";
import Sidebar from "./Sidebar";
import { UserProfile, Debt, Receivable } from "../types";
import { FloatingAIChat } from "./FloatingAIChat";

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User;
  userProfile: UserProfile | null;
  onLogout: () => void;
  mostrarMensagem?: (msg: string) => void;
}

export function Layout({ children, activeTab, setActiveTab, user, userProfile, onLogout, mostrarMensagem }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setWindowWidth(width);
      // Auto-collapse on tablet
      if (width >= 768 && width < 1024) {
        setIsSidebarCollapsed(true);
      } else if (width >= 1024) {
        setIsSidebarCollapsed(false);
      }
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    
    // Registrar handler global para abrir a sidebar no mobile
    (window as any).openSidebar = () => {
      setIsSidebarOpen(true);
    };

    return () => {
      window.removeEventListener('resize', handleResize);
      delete (window as any).openSidebar;
    };
  }, []);

  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isDesktop = windowWidth >= 1024;
  
  const effectiveIsMini = isSidebarCollapsed || isTablet;

  const abrirReceita = () => {
    if (mostrarMensagem) mostrarMensagem("função abrirReceita executando");
    if (typeof window !== "undefined" && (window as any).abrirModalReceita) {
      (window as any).abrirModalReceita();
    } else {
      setActiveTab("income?add=income");
    }
    setIsQuickMenuOpen(false);
  };

  const abrirDespesa = () => {
    if (mostrarMensagem) mostrarMensagem("função abrirDespesa executando");
    if (typeof window !== "undefined" && (window as any).abrirModalDespesa) {
      (window as any).abrirModalDespesa();
    } else {
      setActiveTab("expenses?add=expense");
    }
    setIsQuickMenuOpen(false);
  };

  const abrirTransferencia = () => {
    if (mostrarMensagem) mostrarMensagem("função abrirTransferencia executando");
    if (typeof window !== "undefined" && (window as any).abrirModalTransferencia) {
      (window as any).abrirModalTransferencia();
    } else {
      setActiveTab("transfers?add=transfer");
    }
    setIsQuickMenuOpen(false);
  };

  const abrirDividas = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Dívidas");
      mostrarMensagem("função abrirDividas executando");
    }
    setActiveTab("debts");
    setIsQuickMenuOpen(false);
  };

  const abrirCartoes = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Cartões");
      mostrarMensagem("função abrirCartoes executando");
    }
    setActiveTab("cards");
    setIsQuickMenuOpen(false);
  };

  const abrirPatrimonio = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Patrimônio");
      mostrarMensagem("função abrirPatrimonio executando");
    }
    setActiveTab("wealth");
    setIsQuickMenuOpen(false);
  };

  const abrirInvestimentos = () => {
    if (mostrarMensagem) {
      mostrarMensagem("clicou Investimentos");
      mostrarMensagem("função abrirInvestimentos executando");
    }
    setActiveTab("investments");
    setIsQuickMenuOpen(false);
  };

  const allNavItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "statement", label: "Extrato" },
    { id: "income", label: "Receitas" },
    { id: "expenses", label: "Despesas" },
    { id: "accounts", label: "Contas" },
    { id: "piggy_banks", label: "Cofrinho" },
    { id: "goals", label: "Metas" },
    { id: "budgeting", label: "Orçamento" },
    { id: "debts", label: "Dívidas" },
    { id: "cards", label: "Cartões" },
    { id: "wealth", label: "Patrimônio" },
    { id: "investments", label: "Investimentos" },
    { id: "aichat", label: "IA Chat" },
    { id: "insights", label: "Insights" },
    { id: "diagnosis", label: "Diagnóstico" },
    { id: "reports", label: "Relatórios" },
    { id: "categories", label: "Categorias" },
    { id: "settings", label: "Configurações" },
  ];

  const navItems = [
    { id: "dashboard", icon: Home, label: "Início" },
    { id: "statement", icon: List, label: "Extrato" },
    { id: "quick_actions", icon: Plus, label: "Ações", isCenter: true },
    { id: "accounts", icon: Wallet, label: "Contas" },
    { id: "settings", icon: Settings, label: "Ajustes" },
  ];

  return (
    <div className="min-h-screen bg-bg-light font-sans text-gray-900 flex overflow-hidden">
      {/* Desktop & Tablet Layout Structure (>= 768px) */}
      {windowWidth >= 768 && (
        <div className="flex w-full h-screen overflow-hidden bg-bg-light">
          {/* Sidebar Container */}
          <motion.div 
            animate={{ width: effectiveIsMini ? 80 : 260 }}
            className="flex-shrink-0 z-30 border-r border-gray-100/50 bg-white"
          >
            <Sidebar 
              isOpen={true} 
              onClose={() => {}} 
              user={userProfile}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onLogout={onLogout}
              isMini={effectiveIsMini}
              onToggleMini={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              isDesktop={true}
              mostrarMensagem={mostrarMensagem}
            />
          </motion.div>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Top Action Bar (Desktop/Tablet) */}
            <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8 z-20 flex-shrink-0">
              <div className="flex items-center gap-6">
                <h1 className="text-xl font-black text-primary-dark tracking-tighter uppercase italic">
                  {allNavItems.find(i => i.id === activeTab)?.label || activeTab}
                </h1>
                <div className="h-6 w-px bg-gray-100"></div>
                <div className="relative hidden md:block">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Pesquisar..." 
                    className="bg-gray-50 border-none rounded-xl py-2.5 pl-10 pr-4 text-xs font-bold w-64 focus:ring-2 focus:ring-primary-lime/20 transition-all"
                  />
                </div>
              </div>

               <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 mr-4">
                  <button 
                    onClick={abrirReceita}
                    className="flex items-center gap-3 px-6 py-4 bg-emerald-50 text-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all active:scale-95 shadow-sm"
                  >
                    <Plus size={16} strokeWidth={3} />
                    <span className="hidden lg:inline">Nova Receita</span>
                  </button>
                  <button 
                    onClick={abrirDespesa}
                    className="flex items-center gap-3 px-6 py-4 bg-rose-50 text-rose-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all active:scale-95 shadow-sm"
                  >
                    <Plus size={16} strokeWidth={3} />
                    <span className="hidden lg:inline">Nova Despesa</span>
                  </button>
                  <button 
                    onClick={abrirTransferencia}
                    className="flex items-center gap-3 px-6 py-4 bg-blue-50 text-blue-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-all active:scale-95 shadow-sm"
                  >
                    <Plus size={16} strokeWidth={3} />
                    <span className="hidden lg:inline">Nova Transferência</span>
                  </button>
                </div>
                <button className="w-12 h-12 flex items-center justify-center rounded-xl hover:bg-gray-50 text-gray-400 transition-all active:scale-95 relative">
                  <Bell size={22} />
                  <span className="absolute top-3 right-3 w-2 h-2 bg-primary-red rounded-full border-2 border-white"></span>
                </button>
                <div className="h-8 w-px bg-gray-100 mx-2"></div>
                <div className="flex items-center gap-3">
                  <div className="text-right hidden xl:block">
                    <p className="text-xs font-black text-primary-dark uppercase tracking-tight">{userProfile?.displayName}</p>
                    <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">Premium Member</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-primary-dark text-primary-lime flex items-center justify-center font-black shadow-lg shadow-primary-dark/10">
                    {userProfile?.displayName?.charAt(0)}
                  </div>
                </div>
              </div>
            </header>

            {/* Content Area */}
            <div className="flex-1 flex overflow-hidden">
              <main className={cn(
                "flex-1 overflow-y-auto custom-scrollbar p-8 xl:p-12",
                activeTab === "dashboard" ? "bg-white" : "bg-bg-light"
              )}>
                <div className="max-w-7xl mx-auto w-full transition-all duration-300">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </div>
      )}

      {/* Floating AI Chat (All Platforms) */}
      {userProfile && <FloatingAIChat userProfile={userProfile} activeTab={activeTab} />}

      {/* Mobile Layout Structure (< 768px) */}
      {windowWidth < 768 && (
        <div className="flex flex-1 flex-col h-screen overflow-hidden relative">
        {/* Sidebar (Mobile Overlay) */}
        <Sidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)} 
          user={userProfile}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onLogout={onLogout}
          mostrarMensagem={mostrarMensagem}
        />

        {/* Header - Hidden on Dashboard for custom top area */}
        {activeTab !== "dashboard" && (
          <header className="h-20 flex items-center justify-between px-6 bg-white/80 backdrop-blur-xl sticky top-0 z-30 border-b border-gray-100/50">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2.5 -ml-2 rounded-2xl hover:bg-gray-50 transition-all active:scale-95"
              >
                <Menu size={22} className="text-gray-700" />
              </button>
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight text-primary-dark">
                  {navItems.find(item => item.id === activeTab)?.label || "FinAssist IA"}
                </span>
                <span className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">Premium Access</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => { if (mostrarMensagem) mostrarMensagem("Pesquisar clicado"); }}
                className="p-2.5 rounded-2xl hover:bg-gray-50 transition-all text-gray-400 hover:text-primary-dark active:scale-95"
              >
                <Search size={20} />
              </button>
              <button 
                onClick={() => { if (mostrarMensagem) mostrarMensagem("Notificações clicado"); }}
                className="p-2.5 rounded-2xl hover:bg-gray-50 transition-all text-gray-400 hover:text-primary-dark relative active:scale-95"
              >
                <Bell size={20} />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary-red rounded-full border-2 border-white"></span>
              </button>
            </div>
          </header>
        )}

        {/* Content */}
        <main className={cn(
          "flex-1 overflow-y-auto custom-scrollbar",
          activeTab === "dashboard" ? "bg-primary-dark" : "bg-bg-light"
        )}>
          <div className={cn(
            "max-w-7xl mx-auto",
            activeTab === "dashboard" ? "p-0" : "p-6 pb-32"
          )}>
            {children}
          </div>
        </main>

        {/* Bottom Navigation Bar (Mobile) */}
        <div className="fixed bottom-0 left-0 right-0 z-40">
          {/* Quick Actions Menu Overlay */}
          <AnimatePresence>
            {isQuickMenuOpen && (
              <>
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsQuickMenuOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-md z-[90]"
                />
                
                {/* Radial Buttons Container */}
                <div className="fixed bottom-24 left-1/2 z-[110] pointer-events-none">
                  {/* Receita (Top: -90°) */}
                  <motion.div
                    key="radial-income"
                    initial={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    animate={{ opacity: 1, x: "-50%", y: -120, scale: 1 }}
                    exit={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    transition={{ 
                      type: "spring", 
                      stiffness: 300, 
                      damping: 25,
                      scale: { delay: 0.05 },
                      opacity: { duration: 0.2 }
                    }}
                    className="absolute flex flex-col items-center gap-1.5 pointer-events-auto"
                  >
                    <button
                      onClick={() => {
                        if (mostrarMensagem) mostrarMensagem("clicou Receita");
                        abrirReceita();
                      }}
                      className="w-16 h-16 bg-emerald-500 text-white rounded-full shadow-2xl shadow-emerald-500/40 flex items-center justify-center active:scale-90 transition-transform"
                    >
                      <ArrowUpRight size={28} strokeWidth={2.5} />
                    </button>
                    <span className="text-[10px] font-black text-white uppercase tracking-widest drop-shadow-lg">Receita</span>
                  </motion.div>

                  {/* Despesa (Left: -150°) */}
                  <motion.div
                    key="radial-expense"
                    initial={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    animate={{ opacity: 1, x: "calc(-50% - 100px)", y: -40, scale: 1 }}
                    exit={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    transition={{ 
                      type: "spring", 
                      stiffness: 300, 
                      damping: 25, 
                      delay: 0.05,
                      scale: { delay: 0.1 },
                      opacity: { duration: 0.2 }
                    }}
                    className="absolute flex flex-col items-center gap-1.5 pointer-events-auto"
                  >
                    <button
                      onClick={() => {
                        if (mostrarMensagem) mostrarMensagem("clicou Despesa");
                        abrirDespesa();
                      }}
                      className="w-16 h-16 bg-rose-500 text-white rounded-full shadow-2xl shadow-rose-500/40 flex items-center justify-center active:scale-90 transition-transform"
                    >
                      <ArrowDownLeft size={28} strokeWidth={2.5} />
                    </button>
                    <span className="text-[10px] font-black text-white uppercase tracking-widest drop-shadow-lg">Despesa</span>
                  </motion.div>

                  {/* Transferência (Right: -30°) */}
                  <motion.div
                    key="radial-transfer"
                    initial={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    animate={{ opacity: 1, x: "calc(-50% + 100px)", y: -40, scale: 1 }}
                    exit={{ opacity: 0, x: "-50%", y: 0, scale: 0.1 }}
                    transition={{ 
                      type: "spring", 
                      stiffness: 300, 
                      damping: 25, 
                      delay: 0.1,
                      scale: { delay: 0.15 },
                      opacity: { duration: 0.2 }
                    }}
                    className="absolute flex flex-col items-center gap-1.5 pointer-events-auto"
                  >
                    <button
                      onClick={() => {
                        if (mostrarMensagem) mostrarMensagem("clicou Transf.");
                        abrirTransferencia();
                      }}
                      className="w-16 h-16 bg-blue-500 text-white rounded-full shadow-2xl shadow-blue-500/40 flex items-center justify-center active:scale-90 transition-transform"
                    >
                      <ArrowLeftRight size={28} strokeWidth={2.5} />
                    </button>
                    <span className="text-[10px] font-black text-white uppercase tracking-widest drop-shadow-lg">Transf.</span>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>

          <nav className="h-[calc(5rem+env(safe-area-inset-bottom,1.5rem))] bg-primary-dark rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.3)] flex items-start justify-around px-6 border-t border-white/5 pt-3 pb-[env(safe-area-inset-bottom,1.5rem)] relative z-[100]">
            {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.isCenter) {
                  setIsQuickMenuOpen(!isQuickMenuOpen);
                } else {
                  setActiveTab(item.id);
                  setIsQuickMenuOpen(false);
                }
              }}
              className={cn(
                "flex flex-col items-center justify-center transition-all relative",
                item.isCenter ? "w-16 h-16 -mt-12 bg-primary-lime rounded-full shadow-xl shadow-primary-lime/20 text-primary-dark border-4 border-primary-dark z-50" : "w-12 h-12",
                activeTab === item.id && !item.isCenter ? "text-primary-lime" : !item.isCenter ? "text-gray-400" : ""
              )}
            >
              <motion.div
                animate={{ rotate: item.isCenter && isQuickMenuOpen ? 45 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                {item.isCenter && isQuickMenuOpen ? (
                  <X size={28} strokeWidth={2.5} />
                ) : (
                  <item.icon size={item.isCenter ? 28 : 22} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                )}
              </motion.div>
              {!item.isCenter && (
                <span className={cn(
                  "text-[10px] font-bold mt-1 transition-all",
                  activeTab === item.id ? "opacity-100" : "opacity-0"
                )}>
                  {item.label}
                </span>
              )}
              {activeTab === item.id && !item.isCenter && (
                <span className="absolute -top-1 w-1 h-1 bg-primary-lime rounded-full shadow-[0_0_8px_rgba(212,240,109,0.8)]"></span>
              )}
            </button>
            ))}
          </nav>
        </div>
        </div>
      )}
    </div>
  );
}
