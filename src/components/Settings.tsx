import React, { useState, useEffect } from "react";
import { UserProfile, Category, SubCategory, Tag, UserSettings } from "../types";
import { 
  Settings as SettingsIcon, 
  User, 
  Bell, 
  Shield, 
  Palette, 
  Globe, 
  CreditCard, 
  Trash2, 
  ChevronRight, 
  HelpCircle, 
  LogOut,
  Lock,
  Smartphone,
  Moon,
  Languages,
  Coins,
  CalendarDays,
  Database,
  Download,
  Upload,
  MessageCircle,
  Star,
  Sparkles,
  Fingerprint,
  RefreshCw,
  FileText,
  Mail,
  Camera,
  Key,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  X,
  Check,
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../lib/utils";
import { auth, db } from "../lib/firebase";
import { signOut, updateProfile, updatePassword, updateEmail } from "firebase/auth";
import { collection, query, where, getDocs, deleteDoc, doc, writeBatch, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { CategoryManager } from "./CategoryManager";
import { useSettings } from "../context/SettingsContext";

interface SettingsProps {
  user: UserProfile | null;
  onLogout: () => void;
  categories: Category[];
  subCategories: SubCategory[];
  tags: Tag[];
  mostrarMensagem?: (msg: string) => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onLogout, categories, subCategories, tags, mostrarMensagem }) => {
  const { settings, updateSetting, updateProfile: updateProfileSetting, resetAllData, exportData, importData, logout, executarResetCompleto, testeClique, setTesteClique } = useSettings();
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);

  const [confirmModalContent, setConfirmModalContent] = useState<{
    title: string;
    description: string;
    actionLabel: string;
    requirePrompt?: string;
    promptHint?: string;
    onConfirm: () => void;
  } | null>(null);
  const [promptValue, setPromptValue] = useState("");

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = windowWidth < 768;

  // Form states
  const [profileForm, setProfileForm] = useState({
    displayName: settings.name || user?.displayName || "",
    photoURL: user?.photoURL || ""
  });
  const [emailForm, setEmailForm] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    new: "",
    confirm: ""
  });

  const handleLogout = async () => {
    if (mostrarMensagem) mostrarMensagem("Saindo...");
    try {
      await logout(onLogout);
    } catch (error) {
      console.error("Erro no logout:", error);
      onLogout();
    }
  };

  const handleToggle = async (id: string, currentValue: boolean) => {
    const settingsMap: { [key: string]: keyof UserSettings } = {
      "pin_lock": "pinEnabled",
      "biometrics": "biometricsEnabled",
      "theme": "theme",
      "auto_backup": "autoBackupEnabled",
      "notif_enabled": "notificationsEnabled",
      "spending_alerts": "spendingAlertsEnabled",
      "goal_alerts": "goalAlertsEnabled",
      "ai_enabled": "aiEnabled",
      "sound_enabled": "soundEnabled",
      "vibration_enabled": "vibrationEnabled"
    };

    const field = settingsMap[id];
    if (!field) return;

    let newValue: any = !currentValue;
    if (id === "theme") {
      newValue = currentValue ? "light" : "dark";
    }

    await updateSetting(field as keyof UserSettings, newValue);
  };

  const handleUpdateSetting = async (field: keyof UserSettings, value: any) => {
    await updateSetting(field as keyof UserSettings, value);
    setActiveModal(null);
    if (field === 'currency' || field === 'dateFormat' || field === 'language') {
      window.location.reload();
    }
  };

  const handleResetData = () => {
    if (!user) return;
    
    setConfirmModalContent({
      title: "Resetar Dados",
      description: "ATENÇÃO: Isto apagará TODAS as suas transações, contas, metas, dívidas e patrimônio. Esta ação não pode ser desfeita. Deseja continuar?",
      actionLabel: "Apagar Todos os Dados",
      requirePrompt: "APAGAR TUDO",
      promptHint: "Para confirmar, digite 'APAGAR TUDO':",
      onConfirm: async () => {
        setIsSaving(true);
        if (mostrarMensagem) mostrarMensagem("Limpando dados financeiros...");

        try {
          const collectionsToClear = [
            "transactions", "accounts", "goals", "debts", "receivables", 
            "subscriptions", "wealth", "investments", "budgets", "insights",
            "debtors", "documents", "cards", "invoices", "transactionHistory", 
            "family", "family_incomes", "family_goals", "reminders", "user_events", 
            "actionPlans", "actionItems", "diagnoses", "strategic_insights",
            "investment_contributions", "score_history", "user_badges",
            "reconciliationHistory", "lifePlans", "lifePlanSimulations",
            "debtHistory", "installments"
          ];

          for (const collName of collectionsToClear) {
            try {
              const q = query(collection(db, collName), where("userId", "==", user.uid));
              const snapshot = await getDocs(q);
              if (!snapshot.empty) {
                 const batch = writeBatch(db);
                 snapshot.forEach(doc => batch.delete(doc.ref));
                 await batch.commit();
              }
            } catch (e) {
              console.warn(`Aviso no resetData: não foi possível limpar ${collName}`, e);
            }
          }

          if (mostrarMensagem) mostrarMensagem("Dados financeiros resetados com sucesso.");
          window.location.reload();
        } catch (error) {
          console.error("Erro ao resetar dados:", error);
          if (mostrarMensagem) mostrarMensagem("Houve erros durante a limpeza.");
        } finally {
          setIsSaving(false);
          setConfirmModalContent(null);
        }
      }
    });
  };

  const handleExportData = async () => {
    if (!user) return;
    try {
      await exportData(user.uid);
    } catch (error) {
      console.error("Erro ao exportar dados:", error);
      alert("Erro ao exportar dados.");
    }
  };

  const handleImportData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setConfirmModalContent({
      title: "Importar Dados",
      description: "Deseja importar os dados? Isso pode duplicar dados existentes caso não tenha resetado o aplicativo antes.",
      actionLabel: "Importar",
      onConfirm: async () => {
        setIsSaving(true);
        try {
          await importData(user.uid, file);
          if (mostrarMensagem) mostrarMensagem("Importação concluída com sucesso!");
          window.location.reload();
        } catch (error: any) {
          console.error("Erro ao importar dados:", error);
          if (mostrarMensagem) mostrarMensagem(`Erro ao importar: ${error.message}`);
        } finally {
          setIsSaving(false);
          setConfirmModalContent(null);
        }
      }
    });
  };

  const [isResetting, setIsResetting] = useState(false);

  const handleResetApp = () => {
    if (isResetting) return;
    if (!user) {
      if (mostrarMensagem) mostrarMensagem("Usuário não autenticado");
      return;
    }
    
    setConfirmModalContent({
      title: "Resetar Aplicativo",
      description: "TEM CERTEZA?\n\nTodos os dados locais serão apagados permanentemente e a tela será reiniciada.\nEsta ação não pode ser desfeita.",
      actionLabel: "Resetar Aplicativo",
      onConfirm: async () => {
        setIsResetting(true);
        if (mostrarMensagem) mostrarMensagem("Iniciando reset...");
        
        try {
          const collectionsToClear = [
            "transactions", "accounts", "goals", "debts", "receivables", 
            "subscriptions", "wealth", "investments", "budgets", "insights",
            "debtors", "documents", "cards", "invoices", "categories",
            "subCategories", "tags", "transactionHistory", "family",
            "family_incomes", "family_goals", "reminders", "user_events", 
            "actionPlans", "actionItems", "diagnoses", "strategic_insights",
            "investment_contributions", "score_history", "user_badges",
            "reconciliationHistory", "lifePlans", "lifePlanSimulations",
            "debtHistory", "installments"
          ];

          let clearedCount = 0;
          for (const collName of collectionsToClear) {
            if (mostrarMensagem) mostrarMensagem(`Apagando ${collName}...`);
            try {
              const q = query(collection(db, collName), where("userId", "==", user.uid));
              const snapshot = await getDocs(q);
              if (!snapshot.empty) {
                 const batch = writeBatch(db);
                 snapshot.forEach(doc => batch.delete(doc.ref));
                 await batch.commit();
              }
              clearedCount++;
            } catch (e) {
              console.warn(`Aviso no reset: não foi possível limpar coleção ${collName}`, e);
            }
          }

          if (mostrarMensagem) mostrarMensagem("Limpando cache...");
          localStorage.clear();
          sessionStorage.clear();
          
          try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, { 
              settings: {
                 theme: 'light',
                 notificationsEnabled: true,
                 currency: 'BRL (R$)',
                 biometricsEnabled: false
              },
              onboardingCompleted: false,
              onboardingData: null,
              financialScore: 0
            });
          } catch(e) {
            console.warn("Falha ao resetar infos do user_doc", e);
          }

          if (mostrarMensagem) mostrarMensagem("Aplicativo resetado com sucesso!");
          window.location.replace("/");
        } catch (error) {
          console.error("Erro principal ao resetar app:", error);
          if (mostrarMensagem) mostrarMensagem("Houve erros durante o reset.");
          setIsResetting(false);
          setConfirmModalContent(null);
        }
      }
    });
  };

  const handleDeleteAccount = () => {
    if (!user) return;
    
    setConfirmModalContent({
      title: "Excluir Minha Conta",
      description: "TEM CERTEZA? Esta ação é IRREVERSÍVEL e apagará todos os seus dados e sua conta permanentemente.",
      actionLabel: "Excluir Conta Definitivamente",
      requirePrompt: user.email || "",
      promptHint: "Para confirmar a exclusão definitiva, digite seu e-mail:",
      onConfirm: async () => {
        setIsSaving(true);
        try {
          const collectionsToDelete = [
            "transactions", "accounts", "goals", "debts", "receivables", 
            "subscriptions", "wealth", "investments", "budgets", "insights", 
            "documents", "debtors", "categories", "subCategories", "tags"
          ];
          
          const batch = writeBatch(db);
          for (const collName of collectionsToDelete) {
            const q = query(collection(db, collName), where("userId", "==", user.uid));
            const snapshot = await getDocs(q);
            snapshot.forEach((doc) => batch.delete(doc.ref));
          }
          
          batch.delete(doc(db, "users", user.uid));
          await batch.commit();

          if (auth.currentUser) {
            await auth.currentUser.delete();
          }
          
          if (mostrarMensagem) mostrarMensagem("Sua conta e dados foram excluídos.");
          onLogout();
        } catch (error: any) {
          console.error("Erro ao excluir conta:", error);
          if (error.code === 'auth/requires-recent-login') {
            if (mostrarMensagem) mostrarMensagem("ERRO: Faça login novamente para excluir a conta.");
          } else {
            if (mostrarMensagem) mostrarMensagem("Erro ao excluir conta. Alguns dados mantidos.");
          }
        } finally {
          setIsSaving(false);
          setConfirmModalContent(null);
        }
      }
    });
  };

  const handleItemClick = (id: string, isSwitch?: boolean, currentValue?: any) => {
    if (isSwitch) {
      handleToggle(id, !!currentValue);
      return;
    }

    if (id === "logout") {
      handleLogout();
    } else if (id === "categories") {
      setShowCategoryManager(true);
    } else if (id === "reset_data") {
      handleResetData();
    } else if (id === "reset_app") {
      handleResetApp();
    } else if (id === "export_data") {
      handleExportData();
    } else if (id === "import_data") {
      document.getElementById("import-file-input")?.click();
    } else if (id === "contact_support") {
      window.open("mailto:suporte@finassist.com", "_blank");
    } else if (id === "rate_app") {
      window.open("https://play.google.com/store", "_blank");
    } else if (id === "delete_account") {
      handleDeleteAccount();
    } else {
      setActiveModal(id);
    }
  };

  const desktopSettingsGroups = [
    {
      title: "Conta",
      items: [
        { id: "edit_profile", label: "Editar Perfil", icon: User, description: "Nome e foto de perfil" },
        { id: "edit_email", label: "E-mail", icon: Mail, description: user?.email || "Alterar e-mail da conta" },
        { id: "change_password", label: "Senha", icon: Key, description: "Alterar sua senha de acesso" },
      ]
    },
    {
      title: "Segurança",
      items: [
        { id: "pin_lock", label: "Bloqueio por PIN", icon: Lock, description: "Exigir PIN ao abrir o app", isSwitch: true, value: settings.pinEnabled },
        { id: "biometrics", label: "Biometria", icon: Fingerprint, description: "Touch ID / Face ID", isSwitch: true, value: settings.biometricsEnabled },
        { id: "auto_lock", label: "Bloqueio Automático", icon: Smartphone, description: settings.autoLockTime || "Após 5 minutos de inatividade" },
      ]
    },
    {
      title: "Preferências",
      items: [
        { id: "theme", label: "Tema Escuro", icon: Moon, description: "Alternar entre claro e escuro", isSwitch: true, value: settings.theme === "dark" },
        { id: "language", label: "Idioma", icon: Languages, description: settings.language === "pt" ? "Português (Brasil)" : settings.language },
        { id: "currency", label: "Moeda", icon: Coins, description: settings.currency || "Real (R$)" },
        { id: "date_format", label: "Formato de Data", icon: CalendarDays, description: settings.dateFormat || "DD/MM/AAAA" },
      ]
    },
    {
      title: "Financeiro",
      items: [
        { id: "categories", label: "Categorias e Tags", icon: CreditCard, description: "Gerenciar categorias de gastos" },
        { id: "default_goals", label: "Metas Padrão", icon: Star, description: "Configurar metas sugeridas" },
        { id: "reset_data", label: "Resetar Dados", icon: RefreshCw, description: "Limpar todo o histórico financeiro", color: "text-orange-500" },
      ]
    },
    {
      title: "Dados",
      items: [
        { id: "auto_backup", label: "Backup Automático", icon: Database, description: "Sincronizar com a nuvem", isSwitch: true, value: settings.autoBackupEnabled },
        { id: "export_data", label: "Exportar Dados", icon: Download, description: "Baixar backup em JSON" },
        { id: "import_data", label: "Importar Dados", icon: Upload, description: "Restaurar de um arquivo" },
        { id: "reset_app", label: "Resetar Aplicativo", icon: RefreshCw, description: "Apagar tudo e voltar ao início", color: "text-red-500" },
      ]
    },
    {
      title: "Notificações",
      items: [
        { id: "notif_enabled", label: "Ativar Notificações", icon: Bell, description: "Alertas gerais do app", isSwitch: true, value: settings.notificationsEnabled },
        { id: "spending_alerts", label: "Alertas de Gastos", icon: AlertCircle, description: "Aviso ao atingir 80% do orçamento", isSwitch: true, value: settings.spendingAlertsEnabled },
        { id: "goal_alerts", label: "Alertas de Metas", icon: Star, description: "Progresso e conquistas", isSwitch: true, value: settings.goalAlertsEnabled },
      ]
    },
    {
      title: "IA e Assistente",
      items: [
        { id: "ai_enabled", label: "Ativar Assistente IA", icon: Sparkles, description: "Insights e sugestões automáticas", isSwitch: true, value: settings.aiEnabled },
        { id: "ai_level", label: "Nível de Sugestões", icon: TrendingUp, description: settings.aiSuggestionLevel === "proactive" ? "Proativo" : "Reativo" },
        { id: "ai_tone", label: "Tom de Voz", icon: MessageCircle, description: settings.aiTone === "formal" ? "Formal" : "Informal" },
      ]
    },
    {
      title: "Suporte",
      items: [
        { id: "help_center", label: "Central de Ajuda", icon: HelpCircle, description: "Dúvidas frequentes" },
        { id: "contact_support", label: "Falar com Suporte", icon: MessageCircle, description: "Chat ou E-mail" },
        { id: "rate_app", label: "Avaliar App", icon: Star, description: "Deixe sua opinião na loja" },
      ]
    }
  ];

  const mobileSettingsGroups = [
    {
      title: "Conta",
      items: [
        { id: "edit_profile", label: "Perfil", icon: User, description: "Alterar nome e foto" },
        { id: "edit_email", label: "Alterar E-mail", icon: Mail, description: user?.email },
        { id: "logout", label: "Sair da Conta", icon: LogOut, description: "Encerrar sessão atual", color: "text-rose-500" },
      ]
    },
    {
      title: "App",
      items: [
        { id: "theme", label: "Tema Escuro", icon: Moon, description: "Alternar entre claro/escuro", isSwitch: true, value: settings.theme === "dark" },
        { id: "notif_enabled", label: "Notificações", icon: Bell, description: "Alertas e avisos", isSwitch: true, value: settings.notificationsEnabled },
        { id: "language", label: "Idioma", icon: Globe, description: settings.language === "pt" ? "Português" : "English" },
        { id: "sound_enabled", label: "Sons", icon: Bell, description: "Efeitos sonoros", isSwitch: true, value: settings.soundEnabled },
        { id: "vibration_enabled", label: "Vibração", icon: Smartphone, description: "Resposta tátil", isSwitch: true, value: settings.vibrationEnabled },
      ]
    },
    {
      title: "Dados",
      items: [
        { id: "auto_backup", label: "Backup na Nuvem", icon: Database, description: "Sincronização automática", isSwitch: true, value: settings.autoBackupEnabled },
        { id: "export_data", label: "Exportar Dados", icon: Download, description: "Baixar backup JSON" },
        { id: "reset_app", label: "Resetar Aplicativo", icon: RefreshCw, description: "Limpar tudo e recomeçar", color: "text-red-500" },
      ]
    },
    {
      title: "Suporte",
      items: [
        { id: "contact_support", label: "Fale Conosco", icon: MessageCircle, description: "Suporte técnico" },
        { id: "help_center", label: "Sobre o App", icon: HelpCircle, description: "Informações e versão" },
        { id: "terms", label: "Termos e Políticas", icon: FileText, description: "Privacidade e uso" },
      ]
    }
  ];

  if (showCategoryManager) {
    return (
      <CategoryManager 
        onClose={() => setShowCategoryManager(false)}
      />
    );
  }

  return (
    <>
      {isMobile ? (
        <div className="pb-32 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <header className="mb-8">
            <h1 className="text-3xl font-black text-primary-dark uppercase tracking-tighter italic">Ajustes</h1>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Configurações Gerais</p>
          </header>

          <div className="space-y-8">
            {mobileSettingsGroups.map((group, idx) => (
              <div key={idx} className="space-y-4">
                <h3 className="px-2 text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">{group.title}</h3>
                <div className="bg-white rounded-[2.5rem] p-2 border border-gray-100 shadow-xl shadow-gray-200/40 divide-y divide-gray-50">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (item.id === "logout") {
                          handleLogout();
                        } else if (item.isSwitch) {
                          handleToggle(item.id, item.value || false);
                        } else {
                          handleItemClick(item.id);
                        }
                      }}
                      className="w-full flex items-center justify-between p-5 active:bg-gray-100 transition-all group cursor-pointer"
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors border shadow-sm",
                          item.color ? "bg-rose-50 text-rose-500 border-rose-100" : "bg-white text-gray-700 border-gray-200"
                        )}>
                          <item.icon size={22} strokeWidth={2.5} />
                        </div>
                        <div className="text-left">
                          <p className={cn("text-[13px] font-black uppercase tracking-tight", item.color || "text-primary-dark")}>
                            {item.label}
                          </p>
                          {item.description && (
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider truncate max-w-[180px]">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {item.isSwitch ? (
                        <div className={cn(
                          "w-14 h-7 rounded-full relative p-1 transition-all duration-500 ease-spring",
                          item.value ? "bg-emerald-500 shadow-lg shadow-emerald-500/20" : "bg-gray-200"
                        )}>
                          <motion.div 
                            animate={{ 
                              x: item.value ? 28 : 0
                            }}
                            className={cn(
                              "w-5 h-5 rounded-full shadow-md transition-colors duration-300",
                              "bg-white"
                            )}
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-gray-50 text-gray-400 active:text-primary-dark transition-colors">
                          <ChevronRight size={18} strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="text-center pt-8 pb-4 opacity-40">
              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Versão 2.0.0</p>
              <p className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">ID: {user?.uid?.substring(0, 8)}</p>
            </div>
          </div>

          {/* Categories Manager Overlay */}
          {showCategoryManager && (
            <div className="fixed inset-0 z-[200] bg-white lg:hidden overflow-y-auto">
               <CategoryManager onClose={() => setShowCategoryManager(false)} />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary-dark">Configurações</h1>
              <p className="text-sm text-gray-500">Gerencie sua conta e preferências</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              {desktopSettingsGroups.map((group, idx) => (
                <div key={idx} className="bg-white rounded-4xl border border-gray-100 premium-shadow overflow-hidden">
                  <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">{group.title}</h3>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleItemClick(item.id, item.isSwitch, item.value)}
                        className="w-full flex items-center justify-between p-6 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                            item.color || "bg-primary-green/10 text-primary-dark group-hover:bg-primary-dark group-hover:text-white"
                          )}>
                            <item.icon size={20} />
                          </div>
                          <div className="text-left">
                            <p className={cn("text-sm font-bold", item.color || "text-primary-dark")}>{item.label}</p>
                            <p className="text-xs text-gray-500">{item.description}</p>
                          </div>
                        </div>
                        {item.isSwitch ? (
                          <div className={cn(
                            "w-12 h-6 rounded-full relative p-1 transition-all duration-300",
                            item.value ? "bg-primary-green" : "bg-gray-200"
                          )}>
                            <motion.div 
                              animate={{ x: item.value ? 24 : 0 }}
                              className="w-4 h-4 bg-white rounded-full shadow-sm" 
                            />
                          </div>
                        ) : (
                          <ChevronRight size={18} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Debug Section */}
              <div className="bg-gray-900 rounded-4xl p-6 text-white overflow-hidden">
                <div className="flex flex-col gap-2 mb-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Debug: Estado Global</h3>
                    <button 
                      onClick={() => setShowDebug(!showDebug)}
                      className="text-[10px] bg-white/10 px-2 py-1 rounded-lg hover:bg-white/20 transition-colors"
                    >
                      {showDebug ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                    <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Status do botão:</p>
                    <p className={cn(
                      "text-sm font-mono font-bold",
                      testeClique === "nenhum clique" ? "text-gray-500" : "text-primary-green"
                    )}>
                      {testeClique}
                    </p>
                  </div>
                </div>
                {showDebug && (
                  <pre className="text-[10px] font-mono text-primary-green bg-black/30 p-4 rounded-2xl overflow-x-auto">
                    {JSON.stringify(settings, null, 2)}
                  </pre>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-4xl p-8 border border-gray-100 premium-shadow text-center">
                <div className="w-20 h-20 rounded-full bg-primary-green/10 flex items-center justify-center mx-auto mb-4 border-2 border-white shadow-lg overflow-hidden relative group">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ""} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User className="w-10 h-10 text-primary-dark" />
                  )}
                  <button className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white" size={20} />
                  </button>
                </div>
                <h3 className="font-bold text-primary-dark">{settings.name || user?.displayName || "Usuário"}</h3>
                <p className="text-xs text-gray-500 mb-6">{user?.email}</p>
                <button 
                  onClick={handleLogout}
                  className="mt-2 w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut size={18} />
                  Sair da Conta
                </button>
              </div>

              <div className="bg-primary-dark rounded-4xl p-6 text-white">
                <h3 className="text-sm font-bold mb-4">Sobre o App</h3>
                <div className="space-y-4">
                  <div className="justify-between items-center text-xs flex">
                    <span className="text-gray-400">Versão</span>
                    <span className="font-bold">1.2.0 (Premium)</span>
                  </div>
                  <div className="justify-between items-center text-xs flex">
                    <span className="text-gray-400">Última Sincronização</span>
                    <span className="font-bold">Agora mesmo</span>
                  </div>
                  <div className="justify-between items-center text-xs flex">
                    <span className="text-gray-400">Armazenamento IA</span>
                    <span className="font-bold">14.2 MB / 100 MB</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => handleItemClick("delete_account")}
                className="w-full p-6 bg-red-50 text-red-500 rounded-4xl border border-red-100 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
              >
                <Trash2 size={18} />
                Excluir Minha Conta
              </button>
            </div>
          </div>

          <input 
            type="file" 
            id="import-file-input" 
            className="hidden" 
            accept=".json" 
            onChange={handleImportData} 
          />
        </div>
      )}

      {/* Modals for Settings */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="absolute inset-0 bg-primary-dark/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 max-h-[80vh] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-black text-primary-dark tracking-tight">
                    {activeModal === "edit_profile" ? "Editar Perfil" : 
                     activeModal === "edit_email" ? "Alterar E-mail" :
                     activeModal === "change_password" ? "Alterar Senha" :
                     activeModal === "currency" ? "Escolher Moeda" :
                     activeModal === "language" ? "Escolher Idioma" :
                     activeModal === "date_format" ? "Formato de Data" :
                     activeModal === "ai_level" ? "Nível da IA" :
                     activeModal === "ai_tone" ? "Tom de Voz IA" :
                     activeModal === "auto_lock" ? "Bloqueio Automático" :
                     activeModal === "help_center" ? "Central de Ajuda" :
                     activeModal === "default_goals" ? "Metas Padrão" :
                     activeModal === "terms" ? "Termos e Políticas" :
                     "Configuração"}
                  </h2>
                  <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                    <X size={24} className="text-gray-400" />
                  </button>
                </div>

                {activeModal === "default_goals" && (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 mb-4">Selecione metas sugeridas para adicionar ao seu plano:</p>
                    {[
                      { label: "Reserva de Emergência", value: 10000 },
                      { label: "Viagem de Férias", value: 5000 },
                      { label: "Aposentadoria", value: 500000 },
                      { label: "Comprar Carro", value: 40000 }
                    ].map((goal) => (
                      <button 
                        key={goal.label}
                        onClick={async () => {
                          if (!user) return;
                          try {
                            await addDoc(collection(db, "goals"), {
                              userId: user.uid,
                              title: goal.label,
                              targetValue: goal.value,
                              currentValue: 0,
                              deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
                              category: "Geral",
                              status: "em_andamento",
                              createdAt: serverTimestamp()
                            });
                            alert(`Meta "${goal.label}" adicionada!`);
                          } catch (error) {
                            alert("Erro ao adicionar meta.");
                          }
                        }}
                        className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:bg-gray-100 transition-all font-bold text-primary-dark"
                      >
                        <span>{goal.label}</span>
                        <Plus size={18} />
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "edit_profile" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Nome de Exibição</label>
                      <input 
                        type="text"
                        value={profileForm.displayName}
                        onChange={(e) => setProfileForm({...profileForm, displayName: e.target.value})}
                        className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-dark/5 font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">URL da Foto</label>
                      <input 
                        type="text"
                        value={profileForm.photoURL}
                        onChange={(e) => setProfileForm({...profileForm, photoURL: e.target.value})}
                        className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-dark/5 font-bold"
                      />
                    </div>
                    <button 
                      disabled={isSaving}
                      onClick={async () => {
                        if (!auth.currentUser) return;
                        setIsSaving(true);
                        try {
                          await updateProfile(auth.currentUser, {
                            displayName: profileForm.displayName,
                            photoURL: profileForm.photoURL
                          });
                          await updateProfileSetting({
                            displayName: profileForm.displayName,
                            photoURL: profileForm.photoURL
                          });
                          await updateSetting("name", profileForm.displayName);
                          alert("Perfil atualizado!");
                          setActiveModal(null);
                        } catch (error) {
                          alert("Erro ao atualizar perfil.");
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="w-full py-5 bg-primary-dark text-white rounded-2xl font-black text-lg shadow-xl shadow-primary-dark/20 hover:bg-primary-dark/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? "Salvando..." : "Salvar Alterações"}
                    </button>
                  </div>
                )}

                {activeModal === "edit_email" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Novo E-mail</label>
                      <input 
                        type="email"
                        value={emailForm}
                        onChange={(e) => setEmailForm(e.target.value)}
                        placeholder="exemplo@email.com"
                        className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-dark/5 font-bold"
                      />
                    </div>
                    <button 
                      disabled={isSaving}
                      onClick={async () => {
                        if (!auth.currentUser) return;
                        setIsSaving(true);
                        try {
                          await updateEmail(auth.currentUser, emailForm);
                          alert("E-mail atualizado!");
                          setActiveModal(null);
                        } catch (error: any) {
                          alert(error.message || "Erro ao atualizar e-mail.");
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="w-full py-5 bg-primary-dark text-white rounded-2xl font-black text-lg shadow-xl shadow-primary-dark/20 hover:bg-primary-dark/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? "Atualizando..." : "Atualizar E-mail"}
                    </button>
                  </div>
                )}

                {activeModal === "change_password" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Nova Senha</label>
                      <input 
                        type="password"
                        value={passwordForm.new}
                        onChange={(e) => setPasswordForm({...passwordForm, new: e.target.value})}
                        className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-dark/5 font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Confirmar Senha</label>
                      <input 
                        type="password"
                        value={passwordForm.confirm}
                        onChange={(e) => setPasswordForm({...passwordForm, confirm: e.target.value})}
                        className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-dark/5 font-bold"
                      />
                    </div>
                    <button 
                      disabled={isSaving}
                      onClick={async () => {
                        if (!auth.currentUser) return;
                        if (passwordForm.new !== passwordForm.confirm) {
                          alert("As senhas não coincidem.");
                          return;
                        }
                        setIsSaving(true);
                        try {
                          await updatePassword(auth.currentUser, passwordForm.new);
                          alert("Senha atualizada!");
                          setActiveModal(null);
                        } catch (error: any) {
                          alert(error.message || "Erro ao atualizar senha.");
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="w-full py-5 bg-primary-dark text-white rounded-2xl font-black text-lg shadow-xl shadow-primary-dark/20 hover:bg-primary-dark/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? "Atualizando..." : "Atualizar Senha"}
                    </button>
                  </div>
                )}

                {activeModal === "currency" && (
                  <div className="grid grid-cols-1 gap-3">
                    {["BRL (R$)", "USD ($)", "EUR (€)", "GBP (£)"].map((curr) => (
                      <button 
                        key={curr}
                        onClick={() => handleUpdateSetting("currency", curr)}
                        className={cn(
                          "flex items-center justify-between p-5 rounded-2xl border transition-all font-bold",
                          (settings.currency || "BRL (R$)") === curr ? "bg-primary-green/10 border-primary-green text-primary-dark" : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {curr}
                        {(settings.currency || "BRL (R$)") === curr && <Check size={20} />}
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "language" && (
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: "pt", label: "Português (Brasil)" },
                      { id: "en", label: "English (US)" },
                      { id: "es", label: "Español" }
                    ].map((lang) => (
                      <button 
                        key={lang.id}
                        onClick={() => handleUpdateSetting("language", lang.id)}
                        className={cn(
                          "flex items-center justify-between p-5 rounded-2xl border transition-all font-bold",
                          (settings.language || "pt") === lang.id ? "bg-primary-green/10 border-primary-green text-primary-dark" : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {lang.label}
                        {(settings.language || "pt") === lang.id && <Check size={20} />}
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "date_format" && (
                  <div className="grid grid-cols-1 gap-3">
                    {["DD/MM/AAAA", "MM/DD/AAAA", "AAAA-MM-DD"].map((fmt) => (
                      <button 
                        key={fmt}
                        onClick={() => handleUpdateSetting("dateFormat", fmt)}
                        className={cn(
                          "flex items-center justify-between p-5 rounded-2xl border transition-all font-bold",
                          (settings.dateFormat || "DD/MM/AAAA") === fmt ? "bg-primary-green/10 border-primary-green text-primary-dark" : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {fmt}
                        {(settings.dateFormat || "DD/MM/AAAA") === fmt && <Check size={20} />}
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "ai_level" && (
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: "proactive", label: "Proativo", desc: "IA sugere insights sem você pedir" },
                      { id: "reactive", label: "Reativo", desc: "IA responde apenas quando solicitada" }
                    ].map((lvl) => (
                      <button 
                        key={lvl.id}
                        onClick={() => handleUpdateSetting("aiSuggestionLevel", lvl.id as any)}
                        className={cn(
                          "flex flex-col items-start p-5 rounded-2xl border transition-all",
                          (settings.aiSuggestionLevel || "proactive") === lvl.id ? "bg-primary-green/10 border-primary-green" : "bg-gray-50 border-gray-100 hover:bg-gray-100"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-bold text-primary-dark">{lvl.label}</span>
                          {(settings.aiSuggestionLevel || "proactive") === lvl.id && <Check size={20} className="text-primary-dark" />}
                        </div>
                        <span className="text-xs text-gray-500">{lvl.desc}</span>
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "ai_tone" && (
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: "informal", label: "Informal", desc: "Linguagem amigável e descontraída" },
                      { id: "formal", label: "Formal", desc: "Linguagem técnica e direta" }
                    ].map((tone) => (
                      <button 
                        key={tone.id}
                        onClick={() => handleUpdateSetting("aiTone", tone.id as any)}
                        className={cn(
                          "flex flex-col items-start p-5 rounded-2xl border transition-all",
                          (settings.aiTone || "informal") === tone.id ? "bg-primary-green/10 border-primary-green" : "bg-gray-50 border-gray-100 hover:bg-gray-100"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-bold text-primary-dark">{tone.label}</span>
                          {(settings.aiTone || "informal") === tone.id && <Check size={20} className="text-primary-dark" />}
                        </div>
                        <span className="text-xs text-gray-500">{tone.desc}</span>
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "auto_lock" && (
                  <div className="grid grid-cols-1 gap-3">
                    {["Imediato", "Após 1 minuto", "Após 5 minutos", "Após 15 minutos", "Nunca"].map((time) => (
                      <button 
                        key={time}
                        onClick={() => handleUpdateSetting("autoLockTime", time)}
                        className={cn(
                          "flex items-center justify-between p-5 rounded-2xl border transition-all font-bold",
                          (settings.autoLockTime || "Após 5 minutos") === time ? "bg-primary-green/10 border-primary-green text-primary-dark" : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {time}
                        {(settings.autoLockTime || "Após 5 minutos") === time && <Check size={20} />}
                      </button>
                    ))}
                  </div>
                )}

                {activeModal === "help_center" && (
                  <div className="space-y-6">
                    <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                      <h4 className="font-bold text-primary-dark mb-2">Como resetar meus dados?</h4>
                      <p className="text-sm text-gray-500">Vá em Financeiro &gt; Resetar Dados e siga as instruções de confirmação.</p>
                    </div>
                    <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                      <h4 className="font-bold text-primary-dark mb-2">O backup é seguro?</h4>
                      <p className="text-sm text-gray-500">Sim, todos os seus dados são criptografados e armazenados com segurança na nuvem do Google.</p>
                    </div>
                    <button 
                      onClick={() => setActiveModal(null)}
                      className="w-full py-4 bg-primary-dark text-white rounded-2xl font-bold"
                    >
                      Fechar
                    </button>
                  </div>
                )}

                {activeModal === "terms" && (
                  <div className="space-y-6">
                    <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                      <h4 className="font-bold text-primary-dark mb-2">Termos de Uso</h4>
                      <p className="text-sm text-gray-500 mb-4">Ao usar o FinAssist, você concorda que todas as informações registradas são de sua responsabilidade e que o aplicativo não fornece aconselhamento financeiro profissional.</p>
                      <h4 className="font-bold text-primary-dark mb-2">Política de Privacidade</h4>
                      <p className="text-sm text-gray-500">Seus dados são armazenados localmente e/ou em nossos servidores (se estiver com backup ativado) e nunca são compartilhados ou vendidos para terceiros. Você pode apagar todos os seus dados a qualquer momento em "Resetar Dados".</p>
                    </div>
                    <button 
                      onClick={() => setActiveModal(null)}
                      className="w-full py-4 bg-primary-dark text-white rounded-2xl font-bold"
                    >
                      Entendido
                    </button>
                  </div>
                )}

                {!["edit_profile", "edit_email", "change_password", "currency", "language", "date_format", "ai_level", "ai_tone", "auto_lock", "help_center", "default_goals", "terms"].includes(activeModal) && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-primary-lime/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="text-primary-dark" size={32} />
                    </div>
                    <p className="text-gray-500 font-medium">Esta funcionalidade está sendo preparada para a próxima atualização premium.</p>
                    <button 
                      onClick={() => setActiveModal(null)}
                      className="mt-8 w-full py-4 bg-primary-dark text-white rounded-2xl font-bold"
                    >
                      Entendi
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {confirmModalContent && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl relative"
            >
              <div className="w-16 h-16 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} className="text-rose-500" />
              </div>
              <h3 className="text-xl font-black text-center text-primary-dark mb-4 tracking-tight">{confirmModalContent.title}</h3>
              <p className="text-center text-gray-500 mb-6 text-sm font-medium whitespace-pre-wrap">
                {confirmModalContent.description}
              </p>
              
              {confirmModalContent.requirePrompt && (
                <div className="mb-6">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 text-center">
                    {confirmModalContent.promptHint || "Digite para confirmar"}
                  </label>
                  <input
                    type="text"
                    value={promptValue}
                    onChange={(e) => setPromptValue(e.target.value)}
                    placeholder={confirmModalContent.requirePrompt}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-4 px-4 text-center font-bold text-rose-500 outline-none focus:border-rose-500 transition-colors"
                  />
                </div>
              )}

              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    setConfirmModalContent(null);
                    setPromptValue("");
                  }}
                  className="flex-1 py-4 font-bold text-gray-500 bg-gray-100 rounded-2xl hover:bg-gray-200 transition-colors"
                  disabled={isSaving || isResetting}
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    if (confirmModalContent.requirePrompt && promptValue !== confirmModalContent.requirePrompt) {
                      if (mostrarMensagem) mostrarMensagem("Confirmação incorreta.");
                      return;
                    }
                    confirmModalContent.onConfirm();
                  }}
                  disabled={isSaving || isResetting || (confirmModalContent.requirePrompt ? promptValue !== confirmModalContent.requirePrompt : false)}
                  className="flex-1 py-4 font-bold text-white bg-rose-500 rounded-2xl shadow-lg shadow-rose-500/20 hover:bg-rose-600 focus:bg-rose-600 transition-all disabled:opacity-50"
                >
                  {isSaving || isResetting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                  ) : (
                    confirmModalContent.actionLabel
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Settings;
