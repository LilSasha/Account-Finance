import type { DistributionRule, TransactionType } from '../types';
import { getCurrentYm, getLastSixMonths } from './format';

export interface SeedTx {
  id: string;
  type: TransactionType;
  name: string;
  category: string;
  amount: number;
  date: string;
  toBalance: number;
  parts?: Record<string, number>;
  investmentPart?: number;
}

export interface SeedGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  colorIndex: number;
}

export interface SeedBill {
  id: string;
  name: string;
  amount: number;
  day: number;
  category: string;
  paidMonths: Record<string, boolean>;
}

export const DEFAULT_DISTRIBUTION: DistributionRule[] = [
  { name: 'Emergência', percent: 30 },
  { name: 'Casa', percent: 25 },
  { name: 'Formação', percent: 20 },
  { name: 'Investimento', percent: 15 },
];

export function buildSampleDataset() {
  const months = getLastSixMonths(); // 6 months ending in current YM
  const ym = getCurrentYm();
  const [m0, m1, m2, m3, m4, m5] = months;

  const transactions: SeedTx[] = [
    { id: 'tx_s1', type: 'in', name: 'Entradas de clientes', category: 'Clientes', amount: 600000, date: `${m1}-15`, toBalance: 600000 },
    { id: 'tx_s2', type: 'out', name: 'Despesas do mês', category: 'Outros', amount: 250000, date: `${m1}-20`, toBalance: -250000 },
    { id: 'tx_s3', type: 'in', name: 'Entradas de clientes', category: 'Clientes', amount: 520000, date: `${m2}-15`, toBalance: 520000 },
    { id: 'tx_s4', type: 'out', name: 'Despesas do mês', category: 'Outros', amount: 300000, date: `${m2}-20`, toBalance: -300000 },
    { id: 'tx_s5', type: 'in', name: 'Entradas de clientes', category: 'Clientes', amount: 750000, date: `${m3}-15`, toBalance: 750000 },
    { id: 'tx_s6', type: 'out', name: 'Despesas do mês', category: 'Outros', amount: 320000, date: `${m3}-20`, toBalance: -320000 },
    { id: 'tx_s7', type: 'in', name: 'Entradas de clientes', category: 'Clientes', amount: 700000, date: `${m4}-15`, toBalance: 700000 },
    { id: 'tx_s8', type: 'out', name: 'Despesas do mês', category: 'Outros', amount: 280000, date: `${m4}-20`, toBalance: -280000 },
    { id: 'tx_s9', type: 'in', name: 'Workshop Hub', category: 'Clientes', amount: 180000, date: `${m5}-02`, toBalance: 180000 },
    { id: 'tx_s10', type: 'out', name: 'Farmácia', category: 'Saúde', amount: 32000, date: `${m5}-03`, toBalance: -32000 },
    {
      id: 'tx_s11',
      type: 'in',
      name: 'Design Consultoria',
      category: 'Clientes',
      amount: 240000,
      date: `${m5}-04`,
      toBalance: 168000,
      parts: { g_emergencia: 72000 },
    },
    { id: 'tx_s12', type: 'out', name: 'Combustível Bomba', category: 'Transporte', amount: 42000, date: `${m5}-05`, toBalance: -42000 },
    { id: 'tx_s13', type: 'out', name: 'Supermercado Kero', category: 'Alimentação', amount: 85000, date: `${m5}-06`, toBalance: -85000 },
    { id: 'tx_s14', type: 'out', name: 'Internet Zap Fibra', category: 'Telecom', amount: 25000, date: `${m5}-06`, toBalance: -25000 },
    {
      id: 'tx_s15',
      type: 'in',
      name: 'Tech Angola Soluções',
      category: 'Clientes',
      amount: 450000,
      date: `${m5}-07`,
      toBalance: 315000,
      parts: { g_emergencia: 135000 },
    },
  ];

  // Ensure oldest month isn't unused warning
  void m0;

  const net = transactions.reduce((sum, t) => sum + t.toBalance, 0);
  // Target starting visible balance of Kz 248.590,23 so users can also pay recurring bills smoothly
  const baseBalance = Math.round((248590.23 - net) * 100) / 100;

  const goals: SeedGoal[] = [
    { id: 'g_emergencia', name: 'Emergência', target: 1200000, saved: 780000, colorIndex: 0 },
    { id: 'g_formacao', name: 'Formação', target: 500000, saved: 310000, colorIndex: 1 },
    { id: 'g_casa', name: 'Casa', target: 860000, saved: 420000, colorIndex: 2 },
  ];

  const bills: SeedBill[] = [
    { id: 'b_renda', name: 'Renda', amount: 120000, day: 5, category: 'Habitação', paidMonths: { [ym]: true } },
    { id: 'b_ende', name: 'Energia ENDE', amount: 9500, day: 12, category: 'Habitação', paidMonths: { [ym]: true } },
    { id: 'b_zap', name: 'Internet Zap Fibra', amount: 25000, day: 23, category: 'Telecom', paidMonths: {} },
    { id: 'b_propina', name: 'Propina da Formação', amount: 63000, day: 28, category: 'Formação', paidMonths: {} },
  ];

  return {
    baseBalance,
    investmentSaved: 0,
    distribution: DEFAULT_DISTRIBUTION,
    transactions,
    goals,
    bills,
  };
}
