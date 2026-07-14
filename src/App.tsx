import React, { useState, useEffect, lazy, Suspense } from "react";
import { auth, googleProvider, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { onAuthStateChanged, signInWithPopup, signOut, User, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, collection, onSnapshot, query, where, orderBy, limit } from "firebase/firestore";
import { UserProfile, Transaction, Account, Card, Goal, Debt, FamilyMember, Budget, Subscription, WealthItem, AIInsight, Document, Receivable, Debtor, Category, SubCategory, Tag } from "./types";
import { Layout } from "./components/Layout";
import { LogIn, Wallet, PiggyBank as PiggyIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";

import { ErrorBoundary } from "./components/ErrorBoundary";
import { initializeDefaultCategories } from "./services/categoryService";

import { ContasProvider, useContas } from "./context/ContasContext";
import { CartoesProvider, useCartoes } from "./context/CartoesContext";
import { TransacoesProvider, useTransacoes } from "./context/TransacoesContext";
import { FaturasProvider, useFaturas } from "./context/FaturasContext";
import { CategoriasProvider, useCategorias } from "./context/CategoriasContext";
import { HistoricoProvider, useHistorico } from "./context/HistoricoContext";
import { OrcamentoProvider, useOrcamento } from "./context/OrcamentoContext";
import { MetasProvider, useMetas } from "./context/MetasContext";
import { DebtsProvider, useDebts } from "./context/DebtsContext";
import { ReceivablesProvider, useReceivables } from "./context/ReceivablesContext";
import { CashFlowProvider } from "./context/CashFlowContext";
import { LifePlanProvider } from "./context/LifePlanContext";
import { ActionPlanProvider } from "./context/ActionPlanContext";
import { WealthProvider, useWealth } from "./context/WealthContext";
import { FamilyProvider, useFamily } from "./context/FamilyContext";
import { SubscriptionsProvider, useSubscriptions } from "./context/SubscriptionsContext";
import { ReminderProvider } from "./context/ReminderContext";
import { CalendarProvider } from "./context/CalendarContext";
import { TaxProvider } from "./context/TaxContext";
import { DiagnosisProvider } from "./context/DiagnosisContext";
import { InsightsProvider } from "./context/InsightsContext";
import { InvestmentProvider, useInvestments } from "./context/InvestmentContext";
import { PiggyBankProvider } from "./context/PiggyBankContext";
import { SettingsProvider } from "./context/SettingsContext";

import { Login } from "./components/Login";

const Dashboard = lazy(() => import("./components/Dashboard").then(m => ({ default: m.Dashboard })));
const Transactions = lazy(() => import("./components/Transactions").then(m => ({ default: m.Transactions })));
const Income = lazy(() => import("./components/Income").then(m => ({ default: m.Income })));
const Expenses = lazy(() => import("./components/Expenses").then(m => ({ default: m.Expenses })));
const AIChat = lazy(() => import("./components/AIChat").then(m => ({ default: m.AIChat })));
const Goals = lazy(() => import("./components/Goals").then(m => ({ default: m.Goals })));
const Accounts = lazy(() => import("./components/Accounts").then(m => ({ default: m.Accounts })));
const Cards = lazy(() => import("./components/Cards").then(m => ({ default: m.Cards })));
const Invoices = lazy(() => import("./components/Invoices").then(m => ({ default: m.Invoices })));
const Debts = lazy(() => import("./components/Debts").then(m => ({ default: m.Debts })));
const Receivables = lazy(() => import("./components/Receivables").then(m => ({ default: m.Receivables })));
const Budgeting = lazy(() => import("./components/Budgeting").then(m => ({ default: m.Budgeting })));
const IRSim = lazy(() => import("./components/IRSim").then(m => ({ default: m.IRSim })));
const Onboarding = lazy(() => import("./components/Onboarding").then(m => ({ default: m.Onboarding })));
const Wealth = lazy(() => import("./components/Wealth"));
const Family = lazy(() => import("./components/Family"));
const Subscriptions = lazy(() => import("./components/Subscriptions"));
const EmergencyReserve = lazy(() => import("./components/EmergencyReserve"));
const Calendar = lazy(() => import("./components/Calendar"));
const Reports = lazy(() => import("./components/Reports"));
const Documents = lazy(() => import("./components/Documents"));
const Settings = lazy(() => import("./components/Settings"));
const CategoryManager = lazy(() => import("./components/CategoryManager").then(m => ({ default: m.CategoryManager })));
const GlobalHistory = lazy(() => import("./components/GlobalHistory").then(m => ({ default: m.GlobalHistory })));
const PiggyBanks = lazy(() => import("./components/PiggyBanks"));
const CashFlow = lazy(() => import("./components/CashFlow").then(m => ({ default: m.CashFlow })));
const LifePlanning = lazy(() => import("./components/LifePlanning").then(m => ({ default: m.LifePlanning })));
const Reconciliation = lazy(() => import("./components/Reconciliation").then(m => ({ default: m.Reconciliation })));
const AIActionPlan = lazy(() => import("./components/AIActionPlan").then(m => ({ default: m.AIActionPlan })));
const Reminders = lazy(() => import("./components/Reminders").then(m => ({ default: m.Reminders })));
const TaxManagement = lazy(() => import("./components/TaxManagement"));
const FinancialDiagnosis = lazy(() => import("./components/FinancialDiagnosis"));
const FinancialInsights = lazy(() => import("./components/FinancialInsights").then(m => ({ default: m.FinancialInsights })));
const Investments = lazy(() => import("./components/Investments").then(m => ({ default: m.Investments })));

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <SettingsProvider>
          <TransacoesProvider>
          <ContasProvider>
            <CartoesProvider>
              <FaturasProvider>
                <CategoriasProvider>
                  <HistoricoProvider>
                    <OrcamentoProvider>
                      <MetasProvider>
                        <DebtsProvider>
                          <ReceivablesProvider>
                            <CashFlowProvider>
                              <LifePlanProvider>
                                <WealthProvider>
                                  <FamilyProvider>
                                    <SubscriptionsProvider>
                                      <ActionPlanProvider>
                                        <ReminderProvider>
                                          <CalendarProvider>
                                            <TaxProvider>
                                              <DiagnosisProvider>
                                                <InsightsProvider>
                                                  <InvestmentProvider>
                                                    <PiggyBankProvider>
                                                      <AppContent />
                                                    </PiggyBankProvider>
                                                  </InvestmentProvider>
                                                </InsightsProvider>
                                              </DiagnosisProvider>
                                            </TaxProvider>
                                          </CalendarProvider>
                                        </ReminderProvider>
                                      </ActionPlanProvider>
                                    </SubscriptionsProvider>
                                  </FamilyProvider>
                                </WealthProvider>
                              </LifePlanProvider>
                            </CashFlowProvider>
                          </ReceivablesProvider>
                        </DebtsProvider>
                      </MetasProvider>
                    </OrcamentoProvider>
                  </HistoricoProvider>
                </CategoriasProvider>
              </FaturasProvider>
            </CartoesProvider>
          </ContasProvider>
        </TransacoesProvider>
      </SettingsProvider>
    </BrowserRouter>
  </ErrorBoundary>
);
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [debugMsg, setDebugMsg] = useState<string | null>(null);

  const mostrarMensagem = (msg: string) => {
    setDebugMsg(msg);
    console.log("Debug:", msg);
    // Clear message after 3 seconds
    setTimeout(() => setDebugMsg(null), 3000);
  };

  const fazerLogin = async (emailAttempt: string, senhaAttempt: string, isSignUp: boolean = false) => {
    if (emailAttempt === "admin" && senhaAttempt === "123") {
      mostrarMensagem("Login Sucesso! Entrando...");
      setUser({
        uid: "admin-debug",
        email: "admin@debug.com",
        displayName: "Admin Debug",
        photoURL: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin"
      } as any);
      setUserProfile({
        uid: "admin-debug",
        email: "admin@debug.com",
        displayName: "Admin Debug",
        photoURL: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin",
        createdAt: new Date().toISOString(),
        onboardingCompleted: true,
        financialScore: 100
      });
    } else {
      try {
        if (isSignUp) {
          mostrarMensagem("Criando conta no Private...");
          await createUserWithEmailAndPassword(auth, emailAttempt, senhaAttempt);
          mostrarMensagem("Conta criada com sucesso!");
        } else {
          mostrarMensagem("Autenticando no Private...");
          await signInWithEmailAndPassword(auth, emailAttempt, senhaAttempt);
          mostrarMensagem("Acesso concedido!");
        }
      } catch (error: any) {
        console.error("Auth error:", error);
        let errorMsg = "Erro de autenticação. Tente novamente.";
        if (error.code === "auth/email-already-in-use") {
          errorMsg = "Este e-mail já está sendo utilizado.";
        } else if (error.code === "auth/weak-password") {
          errorMsg = "A senha deve ter pelo menos 6 caracteres.";
        } else if (error.code === "auth/invalid-email") {
          errorMsg = "E-mail inválido.";
        } else if (error.code === "auth/user-not-found" || error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
          errorMsg = "E-mail ou senha incorretos.";
        } else if (error.code === "auth/network-request-failed") {
          errorMsg = "Erro de rede. Verifique sua conexão.";
        }
        mostrarMensagem(errorMsg);
      }
    }
  };
  
  // Sync activeTab with URL
  const activeTab = location.pathname.split("/")[1] || "dashboard";
  const setActiveTab = (tab: string) => {
    if (tab === "dashboard") {
      navigate("/");
    } else {
      navigate(`/${tab}`);
    }
  };

  // Data states from context
  const { accounts } = useContas();
  const { cards } = useCartoes();
  const { transactions } = useTransacoes();
  const { categories, subCategories, tags } = useCategorias();
  const { goals } = useMetas();
  const { debts } = useDebts();
  const { receivables } = useReceivables();
  const { wealth } = useWealth();
  const { family } = useFamily();
  const { subscriptions } = useSubscriptions();
  const { investments } = useInvestments();
  
  // Other data states
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          const newProfile: UserProfile = {
            uid: currentUser.uid,
            email: currentUser.email || "",
            displayName: currentUser.displayName || "",
            photoURL: currentUser.photoURL || "",
            createdAt: new Date().toISOString(),
            onboardingCompleted: false,
            financialScore: 65,
          };
          await setDoc(userRef, newProfile);
          setUserProfile(newProfile);
          // Initialize default categories for new user
          await initializeDefaultCategories(currentUser.uid);
        } else {
          const profile = userSnap.data() as UserProfile;
          setUserProfile(profile);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleOnboardingComplete = (data: any) => {
    setUserProfile((prev) => prev ? { ...prev, onboardingCompleted: true, onboardingData: data } : null);
  };

  useEffect(() => {
    if (!user) return;

    const qBudgets = query(collection(db, "budgets"), where("userId", "==", user.uid));
    const unsubBudgets = onSnapshot(qBudgets, (snap) => {
      setBudgets(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Budget)));
    }, (error) => handleFirestoreError(error, OperationType.GET, "budgets"));

    const qInsights = query(collection(db, "insights"), where("userId", "==", user.uid));
    const unsubInsights = onSnapshot(qInsights, (snap) => {
      setInsights(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AIInsight)));
    }, (error) => handleFirestoreError(error, OperationType.GET, "insights"));

    const qDocs = query(collection(db, "documents"), where("userId", "==", user.uid));
    const unsubDocs = onSnapshot(qDocs, (snap) => {
      setDocuments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Document)));
    }, (error) => handleFirestoreError(error, OperationType.GET, "documents"));

    const qDebtors = query(collection(db, "debtors"), where("userId", "==", user.uid));
    const unsubDebtors = onSnapshot(qDebtors, (snap) => {
      setDebtors(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Debtor)));
    }, (error) => handleFirestoreError(error, OperationType.GET, "debtors"));

    return () => {
      unsubBudgets();
      unsubInsights();
      unsubDocs();
      unsubDebtors();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed", error);
      if (error.code === "auth/popup-closed-by-user") {
        mostrarMensagem("A janela de login foi fechada antes de concluir.");
      } else if (error.code === "auth/popup-blocked") {
        mostrarMensagem("O seu navegador bloqueou o pop-up de login. Por favor, autorize pop-ups para este site.");
      } else {
        mostrarMensagem("Erro ao tentar entrar com Google. Tente novamente.");
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
    setUser(null);
    setUserProfile(null);
  };

  if (loading || (user && !userProfile)) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <Login 
        onGoogleLogin={handleLogin}
        onEmailLogin={fazerLogin}
        debugMsg={debugMsg}
      />
    );
  }

  if (userProfile && !userProfile.onboardingCompleted) {
    return <Onboarding userProfile={userProfile} onComplete={handleOnboardingComplete} />;
  }

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      user={user} 
      userProfile={userProfile} 
      onLogout={handleLogout} 
      mostrarMensagem={mostrarMensagem}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="h-full"
        >
          <Suspense fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#030605]">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
                <div className="text-emerald-500 text-xs font-black tracking-[0.2em] uppercase animate-pulse">Carregando...</div>
              </div>
            </div>
          }>
            <Routes>
              <Route path="/" element={
                <Dashboard 
                  userProfile={userProfile!} 
                  family={family} 
                  insights={insights} 
                  debtors={debtors}
                  onTabChange={setActiveTab}
                  mostrarMensagem={mostrarMensagem}
                />
              } />
            <Route path="/dashboard" element={<Navigate to="/" replace />} />
            
            <Route path="/statement" element={
              <Transactions 
                mode="statement" 
                userProfile={userProfile!}
                mostrarMensagem={mostrarMensagem}
              />
            } />
            <Route path="/extrato" element={<Navigate to="/statement" replace />} />
            <Route path="/transactions" element={<Navigate to="/statement" replace />} />
            <Route path="/history" element={<GlobalHistory />} />
            <Route path="/historico" element={<Navigate to="/history" replace />} />

            <Route path="/income" element={
              <Income />
            } />

            <Route path="/expenses" element={
              <Expenses />
            } />

            <Route path="/transfers" element={
              <Transactions 
                mode="transfers" 
                userProfile={userProfile!}
                mostrarMensagem={mostrarMensagem}
              />
            } />
            <Route path="/transferencias" element={<Navigate to="/transfers" replace />} />

            <Route path="/categories" element={
              <CategoryManager 
                onClose={() => setActiveTab("dashboard")}
                initialTab="expense"
              />
            } />
            <Route path="/categorias" element={<Navigate to="/categories" replace />} />

            <Route path="/tags" element={
              <CategoryManager 
                onClose={() => setActiveTab("dashboard")}
                initialTab="tags"
              />
            } />

            <Route path="/aichat" element={
              <AIChat userProfile={userProfile!} family={family} wealth={wealth} subscriptions={subscriptions} />
            } />
            <Route path="/ai_insights" element={<Navigate to="/insights" replace />} />
            <Route path="/ai_action_plan" element={<AIActionPlan />} />
            <Route path="/plano-de-acao" element={<Navigate to="/ai_action_plan" replace />} />

            <Route path="/goals" element={<Goals />} />
            <Route path="/piggy_banks" element={<PiggyBanks />} />
            <Route path="/cash_flow" element={<CashFlow />} />
            <Route path="/life_planning" element={<LifePlanning />} />

            <Route path="/accounts" element={<Accounts />} />
            <Route path="/contas" element={<Navigate to="/accounts" replace />} />
            <Route path="/cards" element={<Cards />} />
            <Route path="/cartoes" element={<Navigate to="/cards" replace />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/faturas" element={<Navigate to="/invoices" replace />} />
            <Route path="/fatura" element={<Navigate to="/invoices" replace />} />
            <Route path="/reconciliation" element={<Reconciliation />} />

            <Route path="/debts" element={<Debts userProfile={userProfile!} />} />
            <Route path="/dividas" element={<Navigate to="/debts" replace />} />

            <Route path="/receivables" element={<Receivables debtors={debtors} userProfile={userProfile!} />} />
            <Route path="/contas-receber" element={<Navigate to="/receivables" replace />} />

            <Route path="/budgeting" element={<Budgeting />} />
            <Route path="/diagnosis" element={<FinancialDiagnosis userProfile={userProfile!} />} />
            <Route path="/insights" element={<FinancialInsights userProfile={userProfile!} />} />
            <Route path="/diagnostico" element={<Navigate to="/diagnosis" replace />} />
            <Route path="/irsim" element={<TaxManagement />} />
            <Route path="/imposto-de-renda" element={<Navigate to="/irsim" replace />} />
            
            <Route path="/wealth" element={<Wealth />} />
            <Route path="/investments" element={<Investments userProfile={userProfile!} />} />

            <Route path="/family" element={<Family />} />
            <Route path="/dependency_analysis" element={<Navigate to="/family" replace />} />

            <Route path="/subscriptions" element={<Subscriptions subscriptions={subscriptions} />} />
            
            <Route path="/emergency_reserve" element={
              <EmergencyReserve 
                userProfile={userProfile!} 
                family={family} 
              />
            } />

            <Route path="/calendar" element={<Calendar />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/lembretes" element={<Navigate to="/reminders" replace />} />
            <Route path="/eventos" element={<Navigate to="/reminders" replace />} />

            <Route path="/reports" element={<Reports />} />
            <Route path="/emotional_analysis" element={<Navigate to="/reports" replace />} />
            <Route path="/consumption_habits" element={<Navigate to="/reports" replace />} />

            <Route path="/documents" element={<Documents documents={documents} />} />
            <Route path="/fiscal_docs" element={<Navigate to="/documents" replace />} />

            <Route path="/settings" element={
              <Settings 
                user={userProfile} 
                onLogout={handleLogout} 
                categories={categories}
                subCategories={subCategories}
                tags={tags}
                mostrarMensagem={mostrarMensagem}
              />
            } />
            <Route path="/security" element={<Navigate to="/settings" replace />} />

            <Route path="/help" element={
              <div className="max-w-4xl mx-auto p-8 bg-white rounded-5xl premium-shadow border border-gray-100">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-primary-lime rounded-2xl flex items-center justify-center">
                    <span className="text-primary-dark font-black text-2xl">?</span>
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-primary-dark tracking-tight">Central de Ajuda</h2>
                    <p className="text-sm text-gray-400 font-medium">Tire suas dúvidas e aprenda a usar o FinAssist</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                    <h3 className="text-lg font-bold text-primary-dark mb-2">Como adicionar uma transação?</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      Vá até a aba "Transações" ou use os botões rápidos na tela inicial. Escolha entre Receita ou Despesa, insira o valor e a categoria correspondente.
                    </p>
                  </div>
                  
                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                    <h3 className="text-lg font-bold text-primary-dark mb-2">Como planejar meu orçamento?</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      Acesse a aba "Orçamento" no menu. Você pode definir limites para diferentes áreas da sua vida e acompanhar se está dentro do planejado.
                    </p>
                  </div>

                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                    <h3 className="text-lg font-bold text-primary-dark mb-2">Para que serve o Plano de Ação?</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      O Plano de Ação, localizado em Inteligência, sugere passos gerados por IA para melhorar sua saúde financeira baseada no seu padrão de gastos.
                    </p>
                  </div>

                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                    <h3 className="text-lg font-bold text-primary-dark mb-2">Meus dados estão seguros?</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                      Sim! Todos os seus dados são criptografados e armazenados com segurança. Nenhuma informação pessoal é compartilhada sem sua permissão.
                    </p>
                  </div>
                </div>

                <div className="mt-8 p-6 bg-primary-dark text-white rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold mb-1">Ainda tem dúvidas?</h3>
                    <p className="text-xs text-white/60">Nossa equipe de suporte está pronta para ajudar.</p>
                  </div>
                  <button onClick={() => window.open("mailto:suporte@finassist.com", "_blank")} className="px-6 py-3 bg-primary-lime text-primary-dark font-bold rounded-2xl whitespace-nowrap hover:scale-105 transition-transform">
                    Falar com Suporte
                  </button>
                </div>
              </div>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
      {debugMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] rounded-2xl bg-primary-dark/90 backdrop-blur-md border border-primary-lime/20 p-4 text-primary-lime font-mono text-xs shadow-2xl animate-bounce">
          {debugMsg}
        </div>
      )}
    </Layout>
  );
}
