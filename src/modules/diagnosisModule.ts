import { db } from "../lib/firebase";
import { collection, addDoc, query, where, getDocs, orderBy, limit, doc, updateDoc, setDoc } from "firebase/firestore";
import { FinancialDiagnosis, UserBadge, ScoreHistory, UserLevel, Badge, Transaction, Account, Goal, Debt, Budget, CashFlowPoint } from "../types";

export const BADGES: Badge[] = [
  {
    id: "controlador_gastos",
    name: "Controlador de Gastos",
    description: "Manteve as despesas abaixo das receitas por 3 meses consecutivos.",
    icon: "Target",
    category: "gastos",
    condition: "Despesas < Receitas por 3 meses"
  },
  {
    id: "livre_dividas",
    name: "Livre de Dívidas",
    description: "Não possui dívidas ativas no momento.",
    icon: "ShieldCheck",
    category: "dividas",
    condition: "Zero dívidas ativas"
  },
  {
    id: "investidor_iniciante",
    name: "Investidor Iniciante",
    description: "Possui pelo menos um investimento ou meta de investimento.",
    icon: "TrendingUp",
    category: "investimentos",
    condition: "Possui investimentos"
  },
  {
    id: "planejador",
    name: "Planejador",
    description: "Possui um plano de vida estruturado e metas definidas.",
    icon: "Map",
    category: "planejamento",
    condition: "Plano de vida + 3 metas"
  },
  {
    id: "organizado",
    name: "Mestre da Organização",
    description: "Categorizou 100% das transações no último mês.",
    icon: "LayoutGrid",
    category: "organizacao",
    condition: "100% transações categorizadas"
  }
];

export const diagnosisModule = {
  async getLatestDiagnosis(userId: string): Promise<FinancialDiagnosis | null> {
    const q = query(
      collection(db, "diagnoses"),
      where("userId", "==", userId),
      orderBy("createdAt", "desc"),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() } as FinancialDiagnosis;
  },

  async getScoreHistory(userId: string): Promise<ScoreHistory[]> {
    const q = query(
      collection(db, "score_history"),
      where("userId", "==", userId),
      orderBy("date", "asc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as ScoreHistory));
  },

  async getUserBadges(userId: string): Promise<UserBadge[]> {
    const q = query(
      collection(db, "user_badges"),
      where("userId", "==", userId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as UserBadge));
  },

  calculateScore(data: {
    transactions: Transaction[];
    accounts: Account[];
    goals: Goal[];
    debts: Debt[];
    budgets: Budget[];
    cashFlow: CashFlowPoint[];
  }): { score: number; level: UserLevel; strengths: string[]; weaknesses: string[]; risks: string[] } {
    let score = 60; // Base score
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const risks: string[] = [];

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // 1. Spending Control
    const monthlyTransactions = data.transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const income = monthlyTransactions.filter(t => t.type === "income").reduce((acc, t) => acc + t.value, 0);
    const expense = monthlyTransactions.filter(t => t.type === "expense").reduce((acc, t) => acc + t.value, 0);

    if (income > expense && income > 0) {
      score += 15;
      strengths.push("Suas receitas superam suas despesas este mês.");
    } else if (expense > income && income > 0) {
      score -= 20;
      weaknesses.push("Você está gastando mais do que ganha este mês.");
      risks.push("Risco de endividamento por déficit mensal.");
    }

    // 2. Debt Level
    const activeDebts = data.debts.filter(d => d.status === "ativa");
    const totalDebt = activeDebts.reduce((acc, d) => acc + d.remainingValue, 0);
    
    if (totalDebt === 0) {
      score += 15;
      strengths.push("Você não possui dívidas ativas.");
    } else {
      const annualIncome = income * 12;
      if (annualIncome > 0 && totalDebt > annualIncome * 0.5) {
        score -= 25;
        weaknesses.push("Seu nível de endividamento está muito alto em relação à sua renda.");
        risks.push("Risco crítico de insolvência financeira.");
      } else {
        score -= 10;
        weaknesses.push("Você possui dívidas pendentes que consomem parte da sua renda.");
      }
    }

    // 3. Goals
    const activeGoals = data.goals.filter(g => g.status === "active");
    if (activeGoals.length >= 3) {
      score += 10;
      strengths.push("Você tem um bom planejamento com múltiplas metas ativas.");
    } else if (activeGoals.length > 0) {
      score += 5;
      strengths.push("Você possui metas financeiras definidas.");
    } else {
      score -= 5;
      weaknesses.push("Você não possui metas financeiras ativas.");
    }

    // 4. Cash Flow
    const negativePoints = data.cashFlow.filter(p => p.balance < 0);
    if (negativePoints.length > 0) {
      score -= 20;
      risks.push("Projeção de saldo negativo detectada no fluxo de caixa futuro.");
    } else {
      score += 10;
      strengths.push("Seu fluxo de caixa projetado está saudável.");
    }

    // 5. Organization
    const uncategorized = monthlyTransactions.filter(t => !t.category || t.category === "Outros");
    if (monthlyTransactions.length > 0 && uncategorized.length / monthlyTransactions.length < 0.1) {
      score += 10;
      strengths.push("Excelente organização e categorização de gastos.");
    } else if (uncategorized.length > 0) {
      score -= 5;
      weaknesses.push("Muitas transações sem categorização adequada.");
    }

    score = Math.min(100, Math.max(0, score));

    let level: UserLevel = "iniciante";
    if (score >= 90) level = "expert";
    else if (score >= 75) level = "avancado";
    else if (score >= 50) level = "intermediario";

    return { score, level, strengths, weaknesses, risks };
  },

  async saveDiagnosis(userId: string, diagnosis: Omit<FinancialDiagnosis, "id" | "createdAt">) {
    const docRef = await addDoc(collection(db, "diagnoses"), {
      ...diagnosis,
      userId,
      createdAt: new Date().toISOString()
    });

    // Save score history
    await addDoc(collection(db, "score_history"), {
      userId,
      score: diagnosis.score,
      date: new Date().toISOString(),
      reason: "Atualização periódica de diagnóstico"
    });

    // Update user profile score
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, { financialScore: diagnosis.score });

    return docRef.id;
  },

  async checkAndUnlockBadges(userId: string, data: any): Promise<Badge[]> {
    const userBadges = await this.getUserBadges(userId);
    const unlockedBadgeIds = userBadges.map(ub => ub.badgeId);
    const newlyUnlocked: Badge[] = [];

    for (const badge of BADGES) {
      if (unlockedBadgeIds.includes(badge.id)) continue;

      let shouldUnlock = false;
      
      if (badge.id === "livre_dividas") {
        const activeDebts = data.debts.filter((d: Debt) => d.status === "ativa");
        if (activeDebts.length === 0) shouldUnlock = true;
      }

      if (badge.id === "planejador") {
        const activeGoals = data.goals.filter((g: Goal) => g.status === "active");
        if (activeGoals.length >= 3 && data.lifePlan) shouldUnlock = true;
      }

      if (badge.id === "investidor_iniciante") {
        const hasInvestments = data.accounts.some((a: Account) => a.type === "investimento") || 
                             data.goals.some((g: Goal) => g.category === "reserva");
        if (hasInvestments) shouldUnlock = true;
      }

      if (shouldUnlock) {
        await addDoc(collection(db, "user_badges"), {
          userId,
          badgeId: badge.id,
          unlockedAt: new Date().toISOString()
        });
        newlyUnlocked.push(badge);
      }
    }

    return newlyUnlocked;
  }
};
