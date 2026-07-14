import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | undefined | null, currencyCode?: string) {
  const safeValue = typeof value === "number" && !isNaN(value) ? value : 0;
  
  let codeStr = currencyCode;
  if (!codeStr) {
    try {
      const saved = localStorage.getItem('app_settings');
      if (saved) {
        const settings = JSON.parse(saved);
        if (settings.currency) codeStr = settings.currency;
      }
    } catch(e) {}
    if (!codeStr) codeStr = "BRL (R$)";
  }

  const code = codeStr.split(" ")[0]; // Extract BRL, USD, etc.
  const locale = code === "BRL" ? "pt-BR" : code === "USD" ? "en-US" : code === "EUR" ? "de-DE" : "en-GB";
  
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
  }).format(safeValue);
}

export function cleanData<T extends object>(data: T): T {
  const clean: any = {};
  Object.keys(data).forEach(key => {
    const val = (data as any)[key];
    if (val !== undefined) {
      clean[key] = val;
    }
  });
  return clean;
}

export function formatDate(date: string | undefined | null, format?: string) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  
  let formatStr = format;
  if (!formatStr) {
    try {
      const saved = localStorage.getItem('app_settings');
      if (saved) {
        const settings = JSON.parse(saved);
        if (settings.dateFormat) formatStr = settings.dateFormat;
      }
    } catch(e) {}
    if (!formatStr) formatStr = "DD/MM/AAAA";
  }

  if (formatStr === "MM/DD/AAAA") {
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  } else if (formatStr === "AAAA-MM-DD") {
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  }
  
  return d.toLocaleDateString("pt-BR");
}

export function getDaysRemaining(dueDate: string | undefined | null) {
  if (!dueDate) return 0;
  const d = new Date(dueDate);
  if (isNaN(d.getTime())) return 0;
  const diff = d.getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getMonthsRemaining(dueDate: string | undefined | null) {
  if (!dueDate) return 0;
  const d = new Date(dueDate);
  if (isNaN(d.getTime())) return 0;
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const months = diff / (1000 * 60 * 60 * 24 * 30.44);
  return Math.max(0, Math.ceil(months));
}

export function getTimeSince(date: string | undefined | null) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  const diff = new Date().getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return "Futuro";
  if (days === 0) return "Hoje";
  if (days < 30) return `${days} ${days === 1 ? 'dia' : 'dias'}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? 'ano' : 'anos'}`;
}

export function formatBillingPeriod(month: number, year: number) {
  const months = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  return `${months[month - 1]} ${year}`;
}
