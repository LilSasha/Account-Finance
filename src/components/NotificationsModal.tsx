import { AlertCircle, ArrowDownLeft, Bell, Target } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatKz, getCurrentYm, goalPercent } from '../utils/format';
import { Modal } from './Modal';

export function useUrgentNotificationCount(): number {
  const { bills } = useFinance();
  const ym = getCurrentYm();
  const today = new Date().getDate();
  return bills.filter((b) => !b.paidMonths?.[ym] && b.day - today <= 3).length;
}

export function NotificationsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { bills, goals, sortedTransactions } = useFinance();
  const ym = getCurrentYm();
  const today = new Date().getDate();

  const dueBills = [...bills]
    .filter((b) => !b.paidMonths?.[ym] && b.day - today <= 3)
    .sort((a, b) => a.day - b.day);

  const lastIncome = sortedTransactions.find((t) => t.type === 'in');

  const isEmpty = dueBills.length === 0 && goals.length === 0 && !lastIncome;

  return (
    <Modal open={open} onClose={onClose} title="Notificações">
      {isEmpty ? (
        <div className="py-8 text-center text-sm text-[#646473] dark:text-[#9a9aae]">
          <Bell className="w-6 h-6 mx-auto mb-2 opacity-50" />
          Sem alertas por agora.
        </div>
      ) : (
        <div className="divide-y divide-[#e4e2ee] dark:divide-[#262734]">
          {dueBills.map((b) => {
            const diff = b.day - today;
            const label =
              diff < 0
                ? 'Em atraso'
                : diff === 0
                  ? 'Vence hoje'
                  : `Vence em ${diff} dia${diff > 1 ? 's' : ''}`;
            return (
              <div key={b.id} className="flex items-start gap-3 py-3">
                <div className="w-9 h-9 rounded-xl bg-[#fbe4e4] dark:bg-[#3b1a1c] text-[#dc2626] dark:text-[#f87171] grid place-items-center shrink-0">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
                    {b.name} · {formatKz(b.amount)}
                  </div>
                </div>
              </div>
            );
          })}

          {goals.map((g) => (
            <div key={g.id} className="flex items-start gap-3 py-3">
              <div className="w-9 h-9 rounded-xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] grid place-items-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium">
                  {g.name} está nos{' '}
                  <span className="tabular-nums font-semibold">
                    {goalPercent(g.saved, g.target)}%
                  </span>
                </div>
                <div className="text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
                  Faltam {formatKz(Math.max(0, g.target - g.saved))} para a meta
                </div>
              </div>
            </div>
          ))}

          {lastIncome && (
            <div className="flex items-start gap-3 py-3">
              <div className="w-9 h-9 rounded-xl bg-[#e0f5e8] dark:bg-[#12301d] text-[#16a34a] dark:text-[#4ade80] grid place-items-center shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium">Última entrada</div>
                <div className="text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
                  {lastIncome.name} · +{formatKz(lastIncome.amount)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
