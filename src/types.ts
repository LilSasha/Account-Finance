import type { Timestamp } from 'firebase/firestore';

export type ThemeMode = 'light' | 'dark' | 'system';

export type FontScale = 'sm' | 'md' | 'lg' | 'xl';

export const FONT_SCALE_OPTIONS: {
  id: FontScale;
  short: string;
  label: string;
  percent: string;
}[] = [
  { id: 'sm', short: 'P', label: 'Pequena', percent: '88%' },
  { id: 'md', short: 'M', label: 'Normal', percent: '100%' },
  { id: 'lg', short: 'G', label: 'Grande', percent: '112%' },
  { id: 'xl', short: 'GG', label: 'Muito grande', percent: '125%' },
];

export type TransactionType = 'in' | 'out' | 'wd' | 'sweep';

export type CurrencyCode = 'Kz' | 'USD' | 'EUR';

export type PageRoute =
  | 'home'
  | 'goals'
  | 'moves'
  | 'bills'
  | 'conv'
  | 'settings';

export interface DistributionRule {
  name: string;
  percent: number;
}

export interface ExchangeRates {
  usd: number;
  eur: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  baseBalance: number;
  investmentSaved: number;
  hideBalance: boolean;
  theme: ThemeMode;
  rates: ExchangeRates;
  pinEnabled: boolean;
  pinHash: string;
  sweepEnabled: boolean;
  lastSweepMonth: string;
  distribution: DistributionRule[];
  seeded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  name: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  toBalance: number;
  parts?: Record<string, number>;
  investmentPart?: number;
  goalId?: string;
  billRef?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Goal {
  id: string;
  ownerId: string;
  name: string;
  target: number;
  saved: number;
  colorIndex: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Bill {
  id: string;
  ownerId: string;
  name: string;
  amount: number;
  day: number;
  category: string;
  paidMonths: Record<string, boolean>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind?: 'ok' | 'err' | 'info';
}

export const INCOME_ORIGINS = [
  'Salário',
  'Clientes',
  'Vendas',
  'Família',
  'Investimento',
  'Outros',
] as const;

export const EXPENSE_CATEGORIES = [
  'Alimentação',
  'Transporte',
  'Telecom',
  'Saúde',
  'Habitação',
  'Formação',
  'Lazer',
  'Outros',
] as const;

export const GOAL_COLORS = [
  '#7c3aed',
  '#f68b24',
  '#12505e',
  '#a78bfa',
  '#64748b',
] as const;

export const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export const MONTH_NAMES_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;
