import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  ShieldPlus,
  Trash2,
} from 'lucide-react';
import type { Transaction } from '../types';
import { formatKz, formatShortDate } from '../utils/format';

interface TransactionRowProps {
  tx: Transaction;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  overrideAmount?: number;
  overrideSign?: '+' | '-';
  subtitleExtra?: string;
}

export function TransactionRow({
  tx,
  onEdit,
  onDelete,
  overrideAmount,
  overrideSign,
  subtitleExtra,
}: TransactionRowProps) {
  const isPositive =
    overrideSign !== undefined
      ? overrideSign === '+'
      : tx.type === 'in' || tx.type === 'wd';
  const isSweep = tx.type === 'sweep';
  const displayAmount = overrideAmount ?? tx.amount;

  const typeMeta =
    tx.type === 'wd'
      ? 'Levantamento'
      : tx.type === 'sweep'
        ? 'Sobra · Emergência'
        : tx.category;

  return (
    <div className="group flex items-center gap-3 py-3 border-b last:border-b-0 border-[#e4e2ee]/70 dark:border-[#262734]/80">
      <div
        className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
          isSweep
            ? 'bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa]'
            : isPositive
              ? 'bg-[#e0f5e8] dark:bg-[#12301d] text-[#16a34a] dark:text-[#4ade80]'
              : 'bg-[#fbe4e4] dark:bg-[#3b1a1c] text-[#dc2626] dark:text-[#f87171]'
        }`}
        aria-hidden="true"
      >
        {isSweep ? (
          <ShieldPlus className="w-[18px] h-[18px]" />
        ) : isPositive ? (
          <ArrowDownLeft className="w-[18px] h-[18px]" />
        ) : (
          <ArrowUpRight className="w-[18px] h-[18px]" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-[#111118] dark:text-[#f8f8fc] truncate">
          {tx.name}
        </div>
        <div className="text-xs text-[#646473] dark:text-[#9a9aae] flex items-center gap-1.5 flex-wrap">
          <span className="tabular-nums">{formatShortDate(tx.date)}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{typeMeta}</span>
          {subtitleExtra && (
            <>
              <span aria-hidden="true">·</span>
              <span>{subtitleExtra}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`text-sm font-bold tabular-nums whitespace-nowrap ${
            isSweep
              ? 'text-[#7c3aed] dark:text-[#a78bfa]'
              : isPositive
                ? 'text-[#16a34a] dark:text-[#4ade80]'
                : 'text-[#dc2626] dark:text-[#f87171]'
          }`}
        >
          {isPositive ? '+' : '-'}
          {formatKz(displayAmount)}
        </span>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-0.5 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(tx)}
                aria-label={`Editar ${tx.name}`}
                title="Editar movimento"
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl grid place-items-center text-[#646473] dark:text-[#9a9aae] hover:text-[#7c3aed] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(tx)}
                aria-label={`Apagar ${tx.name}`}
                title="Apagar movimento"
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl grid place-items-center text-[#646473] dark:text-[#9a9aae] hover:text-[#dc2626] hover:bg-[#fbe4e4] dark:hover:bg-[#3b1a1c] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
