import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Database,
  Eye,
  EyeOff,
  ShieldPlus,
  X,
} from 'lucide-react';
import { IncomeExpenseChart } from '../components/IncomeExpenseChart';
import { QuickTxForm } from '../components/QuickTxForm';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../context/FinanceContext';
import { GOAL_COLORS, type PageRoute } from '../types';
import { formatKz, getCurrentYm, goalPercent } from '../utils/format';

interface HomePageProps {
  onNavigate: (route: PageRoute, goalId?: string) => void;
  onOpenQuickAdd: (mode: 'in' | 'out') => void;
}

export function HomePage({ onNavigate, onOpenQuickAdd }: HomePageProps) {
  const {
    profile,
    transactions,
    sortedTransactions,
    goals,
    balance,
    toggleHideBalance,
    loadSampleData,
    emergencyGoal,
    suggestedSweep,
    sweepBannerVisible,
    dismissSweepBanner,
    executeSweep,
  } = useFinance();

  const [seeding, setSeeding] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  const ym = getCurrentYm();

  const { monthIn, monthOut } = useMemo(() => {
    const inMonth = transactions.filter((t) => t.date.startsWith(ym));
    return {
      monthIn: inMonth
        .filter((t) => t.type === 'in')
        .reduce((s, t) => s + t.amount, 0),
      monthOut: inMonth
        .filter((t) => t.type === 'out')
        .reduce((s, t) => s + t.amount, 0),
    };
  }, [transactions, ym]);

  async function handleSeed() {
    setSeeding(true);
    try {
      await loadSampleData();
    } finally {
      setSeeding(false);
    }
  }

  async function handleSweepNow() {
    if (!emergencyGoal || suggestedSweep <= 0) return;
    setSweeping(true);
    try {
      await executeSweep(suggestedSweep, emergencyGoal.id);
    } finally {
      setSweeping(false);
    }
  }

  const showEmptyStarter =
    !profile?.seeded && transactions.length === 0 && goals.length === 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* First-time starter banner */}
      {showEmptyStarter && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] rounded-3xl p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] grid place-items-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold">Conta pronta a usar</div>
              <p className="text-xs text-[#646473] dark:text-[#9a9aae] mt-0.5 leading-relaxed">
                Começa do zero ou carrega dados de exemplo para explorar
                gráficos, objectivos e contas fixas.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] hover:opacity-90 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'A carregar…' : 'Carregar dados de exemplo'}
          </button>
        </div>
      )}

      {/* Emergency Sweep Suggestion Banner */}
      {sweepBannerVisible && emergencyGoal && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] rounded-3xl p-4 sm:px-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#e0f5e8] dark:bg-[#12301d] text-[#16a34a] dark:text-[#4ade80] grid place-items-center shrink-0">
              <ShieldPlus className="w-[18px] h-[18px]" />
            </div>
            <div className="text-xs sm:text-sm min-w-0 leading-snug">
              <span className="font-semibold">Sobra disponível: </span>
              <span className="tabular-nums font-bold text-[#16a34a] dark:text-[#4ade80]">
                {formatKz(suggestedSweep)}
              </span>{' '}
              <span className="text-[#646473] dark:text-[#9a9aae]">
                Enviar para {emergencyGoal.name}?
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={sweeping}
              onClick={() => void handleSweepNow()}
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {sweeping ? 'A transferir…' : 'Transferir agora'}
            </button>
            <button
              type="button"
              onClick={dismissSweepBanner}
              aria-label="Dispensar sugestão"
              className="w-10 h-10 rounded-xl grid place-items-center text-[#646473] hover:bg-[#f3f2f8] dark:hover:bg-[#262734] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 sm:gap-5 items-start">
        {/* Primary Column */}
        <div className="space-y-4 sm:space-y-5 min-w-0">
          {/* Hero Balance Card */}
          <section className="rounded-3xl bg-[#7c3aed] text-white p-5 sm:p-7 relative overflow-hidden">
            <div
              className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/10 pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm text-[#e3d6ff] font-medium">
                Saldo disponível
              </span>
              <button
                type="button"
                onClick={() => void toggleHideBalance()}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-white/18 hover:bg-white/25 active:scale-95 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                {profile?.hideBalance ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Mostrar
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Ocultar
                  </>
                )}
              </button>
            </div>

            <div className="relative z-10 text-[30px] sm:text-4xl font-bold tracking-tight tabular-nums mt-2 mb-5">
              {profile?.hideBalance ? 'Kz ••••••' : formatKz(balance)}
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-3 pt-4 border-t border-white/20">
              <div>
                <div className="text-[11px] sm:text-xs text-[#e3d6ff]">
                  Entradas do mês
                </div>
                <div className="text-sm sm:text-lg font-bold tabular-nums mt-0.5 truncate">
                  {profile?.hideBalance ? '••••' : `+${formatKz(monthIn)}`}
                </div>
              </div>
              <div>
                <div className="text-[11px] sm:text-xs text-[#e3d6ff]">
                  Saídas do mês
                </div>
                <div className="text-sm sm:text-lg font-bold tabular-nums mt-0.5 truncate">
                  {profile?.hideBalance ? '••••' : `-${formatKz(monthOut)}`}
                </div>
              </div>
            </div>
          </section>

          {/* Mobile Quick Action Row (opens slide-up bottom sheet) */}
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('in')}
              className="min-h-[52px] px-4 rounded-2xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] active:scale-[0.98] flex items-center justify-center gap-2 text-sm font-semibold text-[#16a34a] dark:text-[#4ade80] transition-transform cursor-pointer"
            >
              <ArrowDownLeft className="w-5 h-5 shrink-0" />
              <span>Entrada</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('out')}
              className="min-h-[52px] px-4 rounded-2xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] active:scale-[0.98] flex items-center justify-center gap-2 text-sm font-semibold text-[#dc2626] dark:text-[#f87171] transition-transform cursor-pointer"
            >
              <ArrowUpRight className="w-5 h-5 shrink-0" />
              <span>Saída</span>
            </button>
          </div>

          {/* Mobile Horizontal Swipeable Goals Strip */}
          {goals.length > 0 && (
            <section className="lg:hidden">
              <div className="flex items-center justify-between mb-2.5 px-0.5">
                <h2 className="text-sm font-bold tracking-tight">Objectivos</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] py-1 cursor-pointer"
                >
                  Ver todos
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 -mx-4 px-4">
                {goals.map((g) => {
                  const p = goalPercent(g.saved, g.target);
                  const color = GOAL_COLORS[g.colorIndex % GOAL_COLORS.length];
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onNavigate('goals', g.id)}
                      className="snap-start shrink-0 w-[205px] text-left rounded-2xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-4 active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className="font-semibold truncate">{g.name}</span>
                        <span className="font-bold tabular-nums">{p}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden mb-2">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, p)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-[#646473] dark:text-[#9a9aae] tabular-nums truncate">
                        {formatKz(g.saved)} de {formatKz(g.target)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recent Movements (prioritized above chart on mobile for fast scanning) */}
          <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h2 className="text-base font-bold tracking-tight">
                Movimentos recentes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('moves')}
                className="inline-flex items-center gap-1 min-h-[36px] text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline cursor-pointer whitespace-nowrap"
              >
                Ver todos
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {sortedTransactions.length === 0 ? (
              <p className="text-sm text-[#646473] dark:text-[#9a9aae] py-6 text-center">
                Ainda sem movimentos. Toca em <strong>Entrada</strong> para
                registar o primeiro.
              </p>
            ) : (
              <div>
                {sortedTransactions.slice(0, 4).map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </div>
            )}
          </section>

          {/* 6-Month Chart */}
          <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold tracking-tight">
                Entradas e saídas
              </h2>
              <span className="text-xs text-[#646473] dark:text-[#9a9aae]">
                Últimos 6 meses
              </span>
            </div>
            <IncomeExpenseChart transactions={transactions} />
          </section>
        </div>

        {/* Desktop Right Column (inline QuickTxForm + Goals card) */}
        <div className="hidden lg:block space-y-5">
          <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
            <h2 className="text-base font-bold tracking-tight mb-4">
              Registar movimento
            </h2>
            <QuickTxForm />
          </section>

          <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold tracking-tight">Objectivos</h2>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline cursor-pointer whitespace-nowrap"
              >
                Gerir
              </button>
            </div>
            {goals.length === 0 ? (
              <p className="text-xs text-[#646473] dark:text-[#9a9aae]">
                Sem objectivos ativos. Cria a tua primeira meta em Objectivos.
              </p>
            ) : (
              <div className="space-y-4">
                {goals.map((g) => {
                  const p = goalPercent(g.saved, g.target);
                  const color = GOAL_COLORS[g.colorIndex % GOAL_COLORS.length];
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onNavigate('goals', g.id)}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium group-hover:text-[#7c3aed] dark:group-hover:text-[#a78bfa] transition-colors">
                          {g.name}
                        </span>
                        <span className="font-bold tabular-nums">{p}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#e4e2ee] dark:bg-[#2a2b38] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, p)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
