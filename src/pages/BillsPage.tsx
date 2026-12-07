import { useMemo, useState } from 'react';
import { AlertCircle, CalendarClock, Check, Plus, X } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import { EXPENSE_CATEGORIES, type Bill } from '../types';
import { formatKz, getCurrentYm, parseAmount } from '../utils/format';

interface BillsPageProps {
  openCreateSignal: number;
}

export function BillsPage({ openCreateSignal }: BillsPageProps) {
  const { bills, balance, createBill, togglePayBill, deleteBill } = useFinance();
  const ym = getCurrentYm();
  const todayDay = new Date().getDate();

  const [createOpen, setCreateOpen] = useState(false);
  const [lastSignal, setLastSignal] = useState(openCreateSignal);
  if (openCreateSignal !== lastSignal) {
    setLastSignal(openCreateSignal);
    setCreateOpen(true);
  }

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[4]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [lowBalBill, setLowBalBill] = useState<Bill | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...bills].sort((a, b) => a.day - b.day),
    [bills]
  );

  const { paidTotal, unpaidTotal } = useMemo(() => {
    let paid = 0;
    let unpaid = 0;
    for (const b of bills) {
      if (b.paidMonths?.[ym]) paid += b.amount;
      else unpaid += b.amount;
    }
    return { paidTotal: paid, unpaidTotal: unpaid };
  }, [bills, ym]);

  async function handlePayClick(bill: Bill) {
    const isPaid = Boolean(bill.paidMonths?.[ym]);
    if (!isPaid && bill.amount > balance) {
      setLowBalBill(bill);
      return;
    }
    setPendingId(bill.id);
    try {
      await togglePayBill(bill);
    } finally {
      setPendingId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const amt = parseAmount(amount);
    const d = Number.parseInt(day, 10);
    if (!name.trim() || amt <= 0 || !(d >= 1 && d <= 31)) {
      setErr(
        'Preenche o nome, um valor maior que zero e um dia entre 1 e 31.'
      );
      return;
    }
    setBusy(true);
    try {
      await createBill(name.trim(), amt, d, category);
      setName('');
      setAmount('');
      setDay('');
      setCreateOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5">
          <div className="text-xs text-[#646473] dark:text-[#9a9aae]">
            Por pagar este mês
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {formatKz(unpaidTotal)}
          </div>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5">
          <div className="text-xs text-[#646473] dark:text-[#9a9aae]">
            Pago este mês
          </div>
          <div className="text-2xl font-bold tabular-nums text-[#16a34a] dark:text-[#4ade80] mt-1">
            {formatKz(paidTotal)}
          </div>
        </div>
      </div>

      {/* Bills List */}
      <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5 sm:p-6">
        {sorted.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#646473] dark:text-[#9a9aae] mb-4">
              Sem contas fixas registadas. Adiciona a renda, energia, internet
              ou propinas.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar conta
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#e4e2ee]/70 dark:divide-[#262734]/80">
            {sorted.map((b) => {
              const isPaid = Boolean(b.paidMonths?.[ym]);
              const isOverdue = !isPaid && b.day < todayDay;
              return (
                <div
                  key={b.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-3.5"
                >
                  <div
                    className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                      isPaid
                        ? 'bg-[#e0f5e8] dark:bg-[#12301d] text-[#16a34a] dark:text-[#4ade80]'
                        : isOverdue
                          ? 'bg-[#fbe4e4] dark:bg-[#3b1a1c] text-[#dc2626] dark:text-[#f87171]'
                          : 'bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa]'
                    }`}
                  >
                    {isOverdue ? (
                      <AlertCircle className="w-[18px] h-[18px]" />
                    ) : (
                      <CalendarClock className="w-[18px] h-[18px]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {b.name}
                    </div>
                    <div className="text-xs text-[#646473] dark:text-[#9a9aae] flex items-center gap-1.5 flex-wrap">
                      <span className="tabular-nums">Vence dia {b.day}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.category}</span>
                      {isOverdue && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#dc2626] dark:text-[#f87171]">
                            Em atraso
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-auto shrink-0">
                    <span className="text-sm font-bold tabular-nums mr-1 whitespace-nowrap">
                      {formatKz(b.amount)}
                    </span>
                    <button
                      type="button"
                      disabled={pendingId === b.id}
                      onClick={() => void handlePayClick(b)}
                      className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                        isPaid
                          ? 'border border-[#16a34a] text-[#16a34a] dark:border-[#4ade80] dark:text-[#4ade80] hover:bg-[#e0f5e8]/60 dark:hover:bg-[#12301d]'
                          : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white'
                      }`}
                    >
                      {isPaid ? (
                        <>
                          Pago
                          <Check className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        'Pagar'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteBill(b.id)}
                      aria-label={`Remover ${b.name}`}
                      title="Remover conta"
                      className="w-8 h-8 rounded-xl border border-[#e4e2ee] dark:border-[#262734] text-[#646473] dark:text-[#9a9aae] hover:text-[#dc2626] hover:border-[#dc2626]/40 grid place-items-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* New Bill Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Conta recorrente"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Nome da conta
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="Ex.: Renda, Internet, Energia"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Valor previsto (Kz)
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
                Dia de vencimento
              </label>
              <input
                type="number"
                min={1}
                max={31}
                placeholder="1–31"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {err && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {err}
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
              {busy ? 'A registar…' : 'Registar conta'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Insufficient balance modal */}
      <Modal
        open={Boolean(lowBalBill)}
        onClose={() => setLowBalBill(null)}
        title="Saldo insuficiente"
      >
        <p className="text-sm text-[#646473] dark:text-[#9a9aae] leading-relaxed mb-6">
          Precisas de{' '}
          <strong className="tabular-nums text-[#111118] dark:text-white">
            {lowBalBill ? formatKz(lowBalBill.amount) : ''}
          </strong>{' '}
          para pagar {lowBalBill?.name} e tens{' '}
          <strong className="tabular-nums text-[#111118] dark:text-white">
            {formatKz(balance)}
          </strong>{' '}
          disponíveis. Regista uma entrada primeiro.
        </p>
        <button
          type="button"
          onClick={() => setLowBalBill(null)}
          className="w-full py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer"
        >
          Entendi
        </button>
      </Modal>
    </div>
  );
}
