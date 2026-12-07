import { useEffect, useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { EXPENSE_CATEGORIES, INCOME_ORIGINS } from '../types';
import { formatKz, parseAmount } from '../utils/format';

const TILE_BG = ['#7c3aed', '#f68b24', '#12505e'] as const;

interface QuickTxFormProps {
  initialMode?: 'in' | 'out';
  onSuccess?: () => void;
}

export function QuickTxForm({
  initialMode = 'in',
  onSuccess,
}: QuickTxFormProps) {
  const { profile, goals, balance, addTransaction } = useFinance();

  const [mode, setMode] = useState<'in' | 'out'>(initialMode);
  const [amountStr, setAmountStr] = useState('');
  const [desc, setDesc] = useState('');
  const [origin, setOrigin] = useState<string>(INCOME_ORIGINS[0]);
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [split, setSplit] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const parsedInput = parseAmount(amountStr);

  const splitPreview = useMemo(() => {
    if (mode !== 'in' || !split || parsedInput <= 0 || !profile) return null;
    const rows: { label: string; amount: number; percent: number }[] = [];
    let used = 0;
    for (const rule of profile.distribution) {
      if (rule.percent <= 0) continue;
      const hasGoal = goals.some((g) => g.name === rule.name);
      if (!hasGoal && rule.name !== 'Investimento') continue;
      const share = Math.round(((parsedInput * rule.percent) / 100) * 100) / 100;
      rows.push({ label: rule.name, amount: share, percent: rule.percent });
      used += share;
    }
    if (rows.length === 0) return null;
    return {
      rows,
      toBalance: Math.round((parsedInput - used) * 100) / 100,
    };
  }, [mode, split, parsedInput, profile, goals]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const amt = parseAmount(amountStr);
    if (amt <= 0) {
      setError('Indica um valor maior que zero.');
      return;
    }
    if (mode === 'out' && amt > balance) {
      setError(`Saldo insuficiente: tens ${formatKz(balance)}.`);
      return;
    }
    setSubmitting(true);
    try {
      await addTransaction({
        type: mode,
        amount: amt,
        name: desc.trim(),
        category: mode === 'in' ? origin : category,
        split: mode === 'in' ? split : false,
      });
      setAmountStr('');
      setDesc('');
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Segmented Mode Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#ece8fd] dark:bg-[#241d45] mb-4">
        <button
          type="button"
          onClick={() => {
            setMode('in');
            setError('');
          }}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'in'
              ? 'bg-[#7c3aed] text-white'
              : 'text-[#646473] dark:text-[#c8c8d8] hover:text-[#111118] dark:hover:text-white'
          }`}
        >
          Entrada
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('out');
            setError('');
          }}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'out'
              ? 'bg-[#dc2626] text-white'
              : 'text-[#646473] dark:text-[#c8c8d8] hover:text-[#111118] dark:hover:text-white'
          }`}
        >
          Saída
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
            Valor (Kz)
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl border-2 border-[#7c3aed]/40 focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-lg font-bold tabular-nums"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
            Descrição (opcional)
          </label>
          <input
            type="text"
            maxLength={120}
            placeholder={mode === 'in' ? 'Ex.: Cliente X' : 'Ex.: Almoço'}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-2">
            {mode === 'in' ? 'Origem do dinheiro' : 'Categoria do gasto'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(mode === 'in' ? INCOME_ORIGINS : EXPENSE_CATEGORIES).map(
              (item, idx) => {
                const active = (mode === 'in' ? origin : category) === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      mode === 'in' ? setOrigin(item) : setCategory(item)
                    }
                    style={{ backgroundColor: TILE_BG[idx % 3] }}
                    className={`min-h-[46px] px-2.5 py-3 rounded-2xl text-left text-xs font-semibold text-white transition-all cursor-pointer truncate active:scale-[0.97] ${
                      active
                        ? 'ring-2 ring-offset-2 ring-[#111118] dark:ring-white dark:ring-offset-[#16171f] opacity-100'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {item}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {mode === 'in' && (
          <div className="pt-1">
            <div className="flex items-center justify-between gap-3 min-h-[44px]">
              <span className="text-sm font-medium">
                Dividir pelos objectivos
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={split}
                onClick={() => setSplit((s) => !s)}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
                  split
                    ? 'bg-[#7c3aed] justify-end'
                    : 'bg-[#d7d4e6] dark:bg-[#2a2b38] justify-start'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white block" />
              </button>
            </div>

            {splitPreview && (
              <div className="mt-2 pt-3 border-t border-[#e4e2ee] dark:border-[#262734] space-y-1.5 text-xs">
                {splitPreview.rows.map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center justify-between text-[#646473] dark:text-[#9a9aae]"
                  >
                    <span>
                      {r.label} ({r.percent}%)
                    </span>
                    <span className="tabular-nums font-medium text-[#111118] dark:text-[#f8f8fc]">
                      {formatKz(r.amount)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-1 font-semibold">
                  <span>Saldo livre</span>
                  <span className="tabular-nums text-[#16a34a] dark:text-[#4ade80]">
                    +{formatKz(splitPreview.toBalance)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#fbe4e4]/80 dark:bg-[#3b1a1c]/80 border border-[#f5bcbc] dark:border-[#7f1d1d] px-3.5 py-2.5 text-xs text-[#dc2626] dark:text-[#fca5a5] font-medium"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full min-h-[50px] px-4 rounded-2xl text-white text-sm font-semibold transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 ${
            mode === 'out'
              ? 'bg-[#dc2626] hover:bg-[#b91c1c]'
              : 'bg-[#7c3aed] hover:bg-[#6d28d9]'
          }`}
        >
          {submitting
            ? 'A guardar…'
            : mode === 'in'
              ? 'Adicionar dinheiro'
              : 'Registar saída'}
        </button>
      </form>
    </div>
  );
}
