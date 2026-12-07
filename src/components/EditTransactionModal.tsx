import { useEffect, useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  INCOME_ORIGINS,
  type Transaction,
} from '../types';
import { parseAmount } from '../utils/format';
import { Modal } from './Modal';

interface EditTransactionModalProps {
  tx: Transaction | null;
  onClose: () => void;
  onSave: (
    tx: Transaction,
    data: { name: string; category: string; amount: number; date: string }
  ) => Promise<void>;
}

export function EditTransactionModal({
  tx,
  onClose,
  onSave,
}: EditTransactionModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!tx) return;
    setName(tx.name);
    setAmount(String(tx.amount).replace('.', ','));
    setCategory(tx.category);
    setDate(tx.date);
    setError('');
  }, [tx]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tx) return;
    const parsed = parseAmount(amount);
    if (parsed <= 0) {
      setError('Indica um valor maior que zero.');
      return;
    }
    if (!name.trim()) {
      setError('Indica uma descrição para o movimento.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Indica uma data válida.');
      return;
    }
    setSaving(true);
    try {
      await onSave(tx, {
        name: name.trim(),
        category: category.trim() || tx.category,
        amount: parsed,
        date,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const options =
    tx?.type === 'in'
      ? [...INCOME_ORIGINS]
      : tx?.type === 'out'
        ? [...EXPENSE_CATEGORIES]
        : [tx?.category || 'Outros'];

  return (
    <Modal open={Boolean(tx)} onClose={onClose} title="Editar movimento">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
            Descrição
          </label>
          <input
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Valor (Kz)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Data
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
            {tx?.type === 'in' ? 'Origem' : 'Categoria'}
          </label>
          <select
            value={options.includes(category as never) ? category : options[0]}
            onChange={(e) => setCategory(e.target.value)}
            disabled={tx?.type === 'wd' || tx?.type === 'sweep'}
            className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm disabled:opacity-60"
          >
            {options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {tx?.type === 'in' && tx.parts && Object.keys(tx.parts).length > 0 && (
          <p className="text-xs text-[#646473] dark:text-[#9a9aae] leading-relaxed">
            Como esta entrada foi dividida pelos objectivos, ao alterar o valor
            as fatias de cada objectivo serão ajustadas proporcionalmente.
          </p>
        )}

        {error && (
          <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold hover:bg-[#f3f2f8] dark:hover:bg-[#1f202c] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 px-4 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {saving ? 'A guardar…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
