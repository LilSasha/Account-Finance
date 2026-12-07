import type { Transaction } from '../types';
import { formatNum } from './format';

const TYPE_LABEL: Record<Transaction['type'], string> = {
  in: 'Entrada',
  out: 'Saída',
  wd: 'Levantamento',
  sweep: 'Sobra para Emergência',
};

function escapeCsvCell(value: string): string {
  const needsQuotes = /[;"\n\r]/.test(value);
  const safe = value.replace(/"/g, '""');
  return needsQuotes ? `"${safe}"` : safe;
}

export function exportTransactionsCsv(
  transactions: Transaction[],
  filenamePrefix = 'mcaccount-movimentos'
): void {
  const headers = [
    'Data',
    'Tipo',
    'Descrição',
    'Categoria / Origem',
    'Valor (Kz)',
    'Impacto no Saldo (Kz)',
    'Investimento (Kz)',
  ];

  const rows = transactions.map((tx) => [
    tx.date,
    TYPE_LABEL[tx.type] ?? tx.type,
    tx.name,
    tx.category,
    formatNum(tx.amount, 2),
    formatNum(tx.toBalance, 2),
    formatNum(tx.investmentPart ?? 0, 2),
  ]);

  const csvBody = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(';'))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvBody], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
