import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { EditTransactionModal } from '../components/EditTransactionModal';
import { Modal } from '../components/Modal';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../context/FinanceContext';
import type { Transaction } from '../types';
import { exportTransactionsCsv } from '../utils/csv';
import { formatKz, getCurrentYm, getTodayIso } from '../utils/format';

type TypeFilter = 'all' | 'in' | 'out' | 'wd';
type PeriodFilter = 'week' | 'month' | 'year';

export function MovesPage() {
  const {
    sortedTransactions,
    editTransaction,
    deleteTransaction,
    pushToast,
  } = useFinance();

  const [queryText, setQueryText] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return sortedTransactions.filter((t) => {
      if (typeFilter === 'in' && t.type !== 'in') return false;
      if (typeFilter === 'out' && t.type !== 'out' && t.type !== 'sweep') return false;
      if (typeFilter === 'wd' && t.type !== 'wd') return false;
      if (!q) return true;
      return `${t.name} ${t.category} ${t.date}`.toLowerCase().includes(q);
    });
  }, [sortedTransactions, typeFilter, queryText]);

  const periodStats = useMemo(() => {
    const todayIso = getTodayIso();
    const ym = getCurrentYm();
    const year = todayIso.slice(0, 4);
    const nowMs = new Date(`${todayIso}T00:00:00`).getTime();

    const inPeriod = sortedTransactions.filter((t) => {
      if (period === 'week') {
        const dMs = new Date(`${t.date}T00:00:00`).getTime();
        return nowMs - dMs < 7 * 86400000 && dMs <= nowMs;
      }
      if (period === 'month') return t.date.startsWith(ym);
      return t.date.startsWith(year);
    });

    const totalIn = inPeriod
      .filter((t) => t.type === 'in')
      .reduce((s, t) => s + t.amount, 0);
    const outs = inPeriod.filter((t) => t.type === 'out');
    const totalOut = outs.reduce((s, t) => s + t.amount, 0);

    const byCat: Record<string, number> = {};
    for (const o of outs) {
      byCat[o.category] = (byCat[o.category] ?? 0) + o.amount;
    }
    const categories = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

    return { totalIn, totalOut, categories };
  }, [sortedTransactions, period]);

  function handleExportCsv() {
    if (filtered.length === 0) {
      pushToast('Não há movimentos para exportar com os filtros atuais.', 'info');
      return;
    }
    exportTransactionsCsv(filtered);
    pushToast(`${filtered.length} movimentos exportados em CSV.`);
  }

  async function confirmDelete() {
    if (!deletingTx) return;
    setBusyDelete(true);
    try {
      await deleteTransaction(deletingTx);
      setDeletingTx(null);
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5 items-start">
      {/* Transactions List Card */}
      <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#646473] dark:text-[#9a9aae] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar por cliente, gasto ou motivo"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] hover:border-[#7c3aed] hover:text-[#7c3aed] dark:hover:text-[#a78bfa] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex items-center gap-1.5 flex-wrap mb-4">
          {(
            [
              ['all', 'Tudo'],
              ['in', 'Entradas'],
              ['out', 'Gastos'],
              ['wd', 'Levantamentos'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === id
                  ? 'bg-[#7c3aed] text-white'
                  : 'bg-[#f3f2f8] dark:bg-[#1f202c] text-[#646473] dark:text-[#c8c8d8] hover:text-[#111118] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'registo' : 'registos'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-[#646473] dark:text-[#9a9aae] py-10 text-center">
            Nenhum movimento encontrado.
          </p>
        ) : (
          <div>
            {filtered.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                onEdit={(item) => setEditingTx(item)}
                onDelete={(item) => setDeletingTx(item)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Summary & Category Breakdown */}
      <div className="space-y-4">
        <div className="grid grid-cols-3 p-1 rounded-2xl bg-[#ece8fd] dark:bg-[#241d45]">
          {(
            [
              ['week', 'Semana'],
              ['month', 'Mês'],
              ['year', 'Ano'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                period === id
                  ? 'bg-[#7c3aed] text-white'
                  : 'text-[#646473] dark:text-[#c8c8d8] hover:text-[#111118] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-4">
            <div className="text-xs text-[#646473] dark:text-[#9a9aae]">
              Entradas
            </div>
            <div className="text-base sm:text-lg font-bold tabular-nums text-[#16a34a] dark:text-[#4ade80] mt-1">
              +{formatKz(periodStats.totalIn)}
            </div>
          </div>
          <div className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-4">
            <div className="text-xs text-[#646473] dark:text-[#9a9aae]">
              Saídas
            </div>
            <div className="text-base sm:text-lg font-bold tabular-nums text-[#dc2626] dark:text-[#f87171] mt-1">
              -{formatKz(periodStats.totalOut)}
            </div>
          </div>
        </div>

        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
          <h2 className="text-base font-bold tracking-tight mb-4">
            Gastos por categoria
          </h2>
          {periodStats.categories.length === 0 ? (
            <p className="text-xs text-[#646473] dark:text-[#9a9aae]">
              Sem gastos registados neste período.
            </p>
          ) : (
            <div className="space-y-3.5">
              {periodStats.categories.map(([cat, val]) => {
                const share =
                  periodStats.totalOut > 0
                    ? Math.round((val / periodStats.totalOut) * 100)
                    : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                      <span className="font-medium truncate">{cat}</span>
                      <span className="tabular-nums text-[#646473] dark:text-[#9a9aae] whitespace-nowrap">
                        {formatKz(val)} ·{' '}
                        <strong className="text-[#111118] dark:text-white">
                          {share}%
                        </strong>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#f68b24]"
                        style={{ width: `${Math.min(100, share)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Edit Modal */}
      <EditTransactionModal
        tx={editingTx}
        onClose={() => setEditingTx(null)}
        onSave={editTransaction}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        title="Apagar movimento?"
      >
        <p className="text-sm text-[#646473] dark:text-[#9a9aae] leading-relaxed mb-6">
          Vais apagar{' '}
          <strong className="text-[#111118] dark:text-white">
            {deletingTx?.name}
          </strong>{' '}
          ({deletingTx ? formatKz(deletingTx.amount) : ''}). O saldo da conta e
          eventuais valores divididos em objectivos ou contas fixas serão
          revertidos automaticamente.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setDeletingTx(null)}
            className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busyDelete}
            onClick={() => void confirmDelete()}
            className="flex-1 py-3 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {busyDelete ? 'A apagar…' : 'Apagar'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
