import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { Modal } from '../components/Modal';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../context/FinanceContext';
import { GOAL_COLORS, type Goal, type PageRoute } from '../types';
import { formatKz, goalPercent, parseAmount } from '../utils/format';

interface GoalsPageProps {
  selectedGoalId: string | null;
  onSelectGoal: (goalId: string | null) => void;
  onNavigate: (route: PageRoute) => void;
  openCreateSignal: number;
}

export function GoalsPage({
  selectedGoalId,
  onSelectGoal,
  onNavigate,
  openCreateSignal,
}: GoalsPageProps) {
  const {
    profile,
    goals,
    sortedTransactions,
    freePercent,
    createGoal,
    withdrawFromGoal,
    updateGoal,
    deleteGoal,
  } = useFinance();

  const [createOpen, setCreateOpen] = useState(false);
  const [lastSignal, setLastSignal] = useState(openCreateSignal);
  if (openCreateSignal !== lastSignal) {
    setLastSignal(openCreateSignal);
    setCreateOpen(true);
  }

  // Create form state
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gPercent, setGPercent] = useState('');
  const [gErr, setGErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Detail modals
  const [wdOpen, setWdOpen] = useState(false);
  const [wdAmt, setWdAmt] = useState('');
  const [wdReason, setWdReason] = useState('');
  const [wdErr, setWdErr] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editErr, setEditErr] = useState('');

  const [delOpen, setDelOpen] = useState(false);

  const selectedGoal: Goal | null = useMemo(
    () => (selectedGoalId ? goals.find((g) => g.id === selectedGoalId) ?? null : null),
    [selectedGoalId, goals]
  );

  const totalSaved = useMemo(
    () => goals.reduce((sum, g) => sum + g.saved, 0),
    [goals]
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setGErr('');
    const name = gName.trim();
    const target = parseAmount(gTarget);
    const pct = gPercent.trim() === '' ? 0 : Math.round(parseAmount(gPercent));
    if (!name || target <= 0) {
      setGErr('Indica o nome e uma meta maior que zero.');
      return;
    }
    if (
      goals.some((g) => g.name.toLowerCase() === name.toLowerCase()) ||
      profile?.distribution.some(
        (d) => d.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setGErr('Já existe um objectivo ou regra com esse nome.');
      return;
    }
    if (pct < 0 || pct > freePercent) {
      setGErr(`A percentagem tem de estar entre 0 e ${freePercent}%.`);
      return;
    }
    setBusy(true);
    try {
      await createGoal(name, target, pct);
      setGName('');
      setGTarget('');
      setGPercent('');
      setCreateOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGoal) return;
    setWdErr('');
    const amt = parseAmount(wdAmt);
    if (amt <= 0 || amt > selectedGoal.saved) {
      setWdErr(
        `O valor tem de ser maior que zero e até ${formatKz(selectedGoal.saved)}.`
      );
      return;
    }
    setBusy(true);
    try {
      await withdrawFromGoal(selectedGoal, amt, wdReason);
      setWdAmt('');
      setWdReason('');
      setWdOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGoal) return;
    setEditErr('');
    const name = editName.trim();
    const target = parseAmount(editTarget);
    if (!name || target <= 0) {
      setEditErr('Indica um nome válido e uma meta maior que zero.');
      return;
    }
    if (
      name.toLowerCase() !== selectedGoal.name.toLowerCase() &&
      goals.some((g) => g.name.toLowerCase() === name.toLowerCase())
    ) {
      setEditErr('Já existe outro objectivo com esse nome.');
      return;
    }
    setBusy(true);
    try {
      await updateGoal(selectedGoal.id, name, target);
      setEditOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!selectedGoal) return;
    setBusy(true);
    try {
      await deleteGoal(selectedGoal);
      setDelOpen(false);
      onSelectGoal(null);
    } finally {
      setBusy(false);
    }
  }

  // Goal Detail View
  if (selectedGoal) {
    const p = goalPercent(selectedGoal.saved, selectedGoal.target);
    const goalRule = profile?.distribution.find(
      (d) => d.name === selectedGoal.name
    );
    const history = sortedTransactions.filter(
      (t) =>
        (t.parts && t.parts[selectedGoal.id] !== undefined) ||
        t.goalId === selectedGoal.id
    );

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onSelectGoal(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar aos objectivos
        </button>

        <section className="rounded-3xl bg-[#7c3aed] text-white p-6 sm:p-7">
          <div className="text-xs sm:text-sm text-[#e3d6ff]">
            Saldo acumulado · {selectedGoal.name}
          </div>
          <div className="text-3xl sm:text-4xl font-bold tabular-nums mt-1 mb-4">
            {formatKz(selectedGoal.saved)}
          </div>
          <div className="h-2.5 rounded-full bg-white/25 overflow-hidden mb-3">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${Math.min(100, p)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#e3d6ff] tabular-nums">
            <span>Progresso: {p}%</span>
            <span>Meta: {formatKz(selectedGoal.target)}</span>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setWdAmt('');
              setWdReason('');
              setWdErr('');
              setWdOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Wallet className="w-4 h-4" />
            Fazer levantamento
          </button>
          <button
            type="button"
            onClick={() => {
              setEditName(selectedGoal.name);
              setEditTarget(String(selectedGoal.target).replace('.', ','));
              setEditErr('');
              setEditOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#7c3aed] text-[#7c3aed] dark:text-[#a78bfa] dark:border-[#a78bfa] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" />
            Editar meta
          </button>
          <button
            type="button"
            onClick={() => setDelOpen(true)}
            className="sm:ml-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#dc2626]/50 text-[#dc2626] dark:text-[#f87171] hover:bg-[#fbe4e4] dark:hover:bg-[#3b1a1c] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            Apagar
          </button>
        </div>

        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
          <h2 className="text-base font-bold tracking-tight mb-2">
            Movimentos deste objectivo
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-[#646473] dark:text-[#9a9aae] py-6 text-center">
              Ainda sem movimentos neste objectivo.
            </p>
          ) : (
            <div>
              {history.map((t) => {
                if (t.type === 'wd') {
                  return (
                    <TransactionRow
                      key={t.id}
                      tx={t}
                      overrideAmount={t.amount}
                      overrideSign="-"
                    />
                  );
                }
                if (t.type === 'sweep') {
                  return (
                    <TransactionRow
                      key={t.id}
                      tx={t}
                      overrideAmount={t.amount}
                      overrideSign="+"
                    />
                  );
                }
                const share = t.parts?.[selectedGoal.id] ?? 0;
                return (
                  <TransactionRow
                    key={t.id}
                    tx={t}
                    overrideAmount={share}
                    overrideSign="+"
                    subtitleExtra={
                      goalRule ? `${goalRule.percent}% da entrada` : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Withdraw Modal */}
        <Modal
          open={wdOpen}
          onClose={() => setWdOpen(false)}
          title="Fazer levantamento"
        >
          <form onSubmit={handleWithdraw} className="space-y-4">
            <p className="text-xs text-[#646473] dark:text-[#9a9aae]">
              Disponível em {selectedGoal.name}:{' '}
              <strong className="tabular-nums text-[#111118] dark:text-white">
                {formatKz(selectedGoal.saved)}
              </strong>
              . O valor regressa ao saldo da conta.
            </p>
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Valor (Kz)
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={wdAmt}
                onChange={(e) => setWdAmt(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Motivo (opcional)
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="Ex.: Imprevisto"
                value={wdReason}
                onChange={(e) => setWdReason(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
              />
            </div>
            {wdErr && (
              <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
                {wdErr}
              </p>
            )}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setWdOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'A processar…' : 'Levantar'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Edit Goal Modal */}
        <Modal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title="Editar objectivo"
        >
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Nome
              </label>
              <input
                type="text"
                maxLength={80}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Meta (Kz)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={editTarget}
                onChange={(e) => setEditTarget(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
              />
            </div>
            {editErr && (
              <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
                {editErr}
              </p>
            )}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                Guardar
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Goal Confirmation Modal */}
        <Modal
          open={delOpen}
          onClose={() => setDelOpen(false)}
          title={`Apagar "${selectedGoal.name}"?`}
        >
          <p className="text-sm text-[#646473] dark:text-[#9a9aae] leading-relaxed mb-6">
            Os{' '}
            <strong className="tabular-nums text-[#111118] dark:text-white">
              {formatKz(selectedGoal.saved)}
            </strong>{' '}
            acumulados voltam ao saldo disponível da conta e a percentagem deste
            objectivo passa para gastos livres.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setDelOpen(false)}
              className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="flex-1 py-3 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'A apagar…' : 'Apagar'}
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  // Overview View
  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-[#7c3aed] text-white p-6 sm:p-7">
        <div className="text-xs sm:text-sm text-[#e3d6ff]">Total acumulado</div>
        <div className="text-3xl sm:text-4xl font-bold tabular-nums mt-1 mb-2">
          {formatKz(totalSaved)}
        </div>
        <div className="text-xs sm:text-sm text-[#e3d6ff] tabular-nums">
          {goals.length} {goals.length === 1 ? 'objectivo activo' : 'objectivos activos'} · Investimento acumulado:{' '}
          <strong className="text-white">
            {formatKz(profile?.investmentSaved ?? 0)}
          </strong>
        </div>
      </section>

      {goals.length === 0 ? (
        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-10 text-center">
          <p className="text-sm text-[#646473] dark:text-[#9a9aae] mb-4">
            Ainda não tens objectivos de poupança. Cria o primeiro para começar
            a dividir as tuas entradas automaticamente.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo objectivo
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const p = goalPercent(g.saved, g.target);
            const color = GOAL_COLORS[g.colorIndex % GOAL_COLORS.length];
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGoal(g.id)}
                className="text-left rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] hover:border-[#7c3aed] dark:hover:border-[#a78bfa] p-5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-bold text-base truncate">{g.name}</span>
                  <span className="text-sm font-bold tabular-nums">{p}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden mb-3">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, p)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
                  <span>Acumulado {formatKz(g.saved)}</span>
                  <span>Meta {formatKz(g.target)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Distribution breakdown */}
      <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold tracking-tight">
            Distribuição das entradas
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline cursor-pointer whitespace-nowrap"
          >
            Alterar percentagens
          </button>
        </div>

        <div className="space-y-3.5">
          {(profile?.distribution ?? []).map((rule, idx) => (
            <div key={rule.name}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium">{rule.name}</span>
                <span className="font-bold tabular-nums">{rule.percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, rule.percent)}%`,
                    backgroundColor: GOAL_COLORS[idx % GOAL_COLORS.length],
                  }}
                />
              </div>
            </div>
          ))}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-[#16a34a] dark:text-[#4ade80]">
                Gastos livres
              </span>
              <span className="font-bold tabular-nums text-[#16a34a] dark:text-[#4ade80]">
                {freePercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#16a34a] dark:bg-[#4ade80]"
                style={{ width: `${Math.min(100, freePercent)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Create Goal Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo objectivo"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Nome do objectivo
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="Ex.: Viagem, Carro, Negócio"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Meta (Kz)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={gTarget}
              onChange={(e) => setGTarget(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              % das entradas (livre: {freePercent}%)
            </label>
            <input
              type="number"
              min={0}
              max={freePercent}
              placeholder="Ex.: 10"
              value={gPercent}
              onChange={(e) => setGPercent(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
            />
          </div>
          {gErr && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {gErr}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'A criar…' : 'Criar objectivo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
