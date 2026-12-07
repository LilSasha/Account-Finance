import { useEffect, useState } from 'react';
import {
  Lock,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  ShieldPlus,
  Sun,
  Trash2,
  Type,
  User as UserIcon,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import {
  FONT_SCALE_OPTIONS,
  type DistributionRule,
  type ThemeMode,
} from '../types';
import { formatKz, parseAmount } from '../utils/format';

export function SettingsPage() {
  const {
    profile,
    balance,
    unpaidBillsCurrentMonth,
    emergencyGoal,
    suggestedSweep,
    setTheme,
    fontScale,
    setFontScale,
    increaseFontScale,
    decreaseFontScale,
    updatePin,
    toggleSweep,
    executeSweep,
    saveProfileAndDistribution,
    loadSampleData,
    clearAllData,
    logout,
  } = useFinance();

  const [name, setName] = useState(profile?.name ?? '');
  const [dist, setDist] = useState<DistributionRule[]>(
    profile?.distribution ?? []
  );
  const [distErr, setDistErr] = useState('');
  const [saving, setSaving] = useState(false);

  // PIN modal
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  // Manual sweep modal
  const [sweepModalOpen, setSweepModalOpen] = useState(false);
  const [sweepAmt, setSweepAmt] = useState('');
  const [sweepErr, setSweepErr] = useState('');
  const [sweepBusy, setSweepBusy] = useState(false);

  // Reset sample confirmation (2-step)
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  // Zero-out / Start fresh modal
  const [zeroModalOpen, setZeroModalOpen] = useState(false);
  const [keepStructure, setKeepStructure] = useState(false);
  const [zeroBusy, setZeroBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setDist(profile.distribution);
  }, [profile]);

  const totalPct = dist.reduce((s, d) => s + (Number(d.percent) || 0), 0);
  const freePct = 100 - totalPct;

  async function handleSavePrefs(e: React.FormEvent) {
    e.preventDefault();
    setDistErr('');
    if (dist.some((d) => d.percent < 0) || totalPct > 100) {
      setDistErr('A soma das percentagens não pode passar de 100%.');
      return;
    }
    setSaving(true);
    try {
      await saveProfileAndDistribution(name, dist);
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    setPinErr('');
    if (!/^\d{4}$/.test(pin1)) {
      setPinErr('O PIN tem de ter exatamente 4 dígitos numéricos.');
      return;
    }
    if (pin1 !== pin2) {
      setPinErr('Os dois PINs não coincidem.');
      return;
    }
    setPinBusy(true);
    try {
      await updatePin(true, pin1);
      setPin1('');
      setPin2('');
      setPinModalOpen(false);
    } finally {
      setPinBusy(false);
    }
  }

  async function handlePinToggle() {
    if (profile?.pinEnabled) {
      await updatePin(false);
    } else {
      setPin1('');
      setPin2('');
      setPinErr('');
      setPinModalOpen(true);
    }
  }

  async function handleManualSweep(e: React.FormEvent) {
    e.preventDefault();
    setSweepErr('');
    const amt = parseAmount(sweepAmt);
    if (amt <= 0) {
      setSweepErr('Indica um valor maior que zero.');
      return;
    }
    if (amt > balance) {
      setSweepErr(`O valor ultrapassa o saldo disponível (${formatKz(balance)}).`);
      return;
    }
    setSweepBusy(true);
    try {
      await executeSweep(amt, emergencyGoal?.id);
      setSweepModalOpen(false);
    } finally {
      setSweepBusy(false);
    }
  }

  async function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setResetBusy(true);
    try {
      await loadSampleData();
      setConfirmReset(false);
    } finally {
      setResetBusy(false);
    }
  }

  const themeOptions: {
    id: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'light', label: 'Claro', icon: Sun },
    { id: 'dark', label: 'Escuro', icon: Moon },
    { id: 'system', label: 'Sistema', icon: Monitor },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      {/* Left Column: Profile, Theme, Security, Sweep, Account */}
      <div className="space-y-5">
        {/* Profile */}
        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] grid place-items-center shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-base truncate">
                {profile?.name || 'Utilizador'}
              </div>
              <div className="text-xs text-[#646473] dark:text-[#9a9aae] truncate">
                {profile?.email || ''}
              </div>
            </div>
          </div>

          <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
            Nome completo
          </label>
          <input
            type="text"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm"
          />
        </section>

        {/* Appearance / Theme & Font Size */}
        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold tracking-tight mb-3">
              Aparência
            </h2>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#f3f2f8] dark:bg-[#0f1017]">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = (profile?.theme ?? 'system') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void setTheme(opt.id)}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#7c3aed] text-white'
                        : 'text-[#646473] dark:text-[#9a9aae] hover:text-[#111118] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#e4e2ee] dark:border-[#262734]" />

          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="text-sm font-semibold flex items-center gap-2">
                <Type className="w-4 h-4 text-[#7c3aed] dark:text-[#a78bfa]" />
                Tamanho de letra
              </div>
              <span className="text-xs text-[#646473] dark:text-[#9a9aae] tabular-nums">
                {FONT_SCALE_OPTIONS.find((o) => o.id === fontScale)?.label} ·{' '}
                {FONT_SCALE_OPTIONS.find((o) => o.id === fontScale)?.percent}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={decreaseFontScale}
                disabled={fontScale === 'sm'}
                aria-label="Reduzir tamanho de letra"
                className="min-w-[46px] min-h-[44px] rounded-xl bg-[#f3f2f8] dark:bg-[#0f1017] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] active:scale-95 disabled:opacity-40 text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                A−
              </button>

              <div className="flex-1 grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#f3f2f8] dark:bg-[#0f1017]">
                {FONT_SCALE_OPTIONS.map((opt) => {
                  const active = fontScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontScale(opt.id)}
                      aria-label={`Letra ${opt.label}`}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#7c3aed] text-white'
                          : 'text-[#646473] dark:text-[#9a9aae] hover:text-[#111118] dark:hover:text-white'
                      }`}
                    >
                      {opt.short}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={increaseFontScale}
                disabled={fontScale === 'xl'}
                aria-label="Aumentar tamanho de letra"
                className="min-w-[46px] min-h-[44px] rounded-xl bg-[#f3f2f8] dark:bg-[#0f1017] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] active:scale-95 disabled:opacity-40 text-sm font-bold transition-all cursor-pointer shrink-0"
              >
                A+
              </button>
            </div>
          </div>
        </section>

        {/* Security (PIN) & Emergency Sweep */}
        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6 space-y-5">
          {/* PIN Lock */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#7c3aed] dark:text-[#a78bfa]" />
                Bloquear com PIN
              </div>
              <p className="text-xs text-[#646473] dark:text-[#9a9aae] mt-0.5">
                Pede um código de 4 dígitos ao abrir a sessão.
              </p>
              {profile?.pinEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setPin1('');
                    setPin2('');
                    setPinErr('');
                    setPinModalOpen(true);
                  }}
                  className="text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline mt-1.5 cursor-pointer"
                >
                  Alterar PIN
                </button>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(profile?.pinEnabled)}
              onClick={() => void handlePinToggle()}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
                profile?.pinEnabled
                  ? 'bg-[#7c3aed] justify-end'
                  : 'bg-[#d7d4e6] dark:bg-[#2a2b38] justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white block" />
            </button>
          </div>

          <div className="border-t border-[#e4e2ee] dark:border-[#262734]" />

          {/* Emergency Sweep */}
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-semibold flex items-center gap-2">
                  <ShieldPlus className="w-4 h-4 text-[#16a34a] dark:text-[#4ade80]" />
                  Enviar sobra para {emergencyGoal?.name || 'Emergência'}
                </div>
                <p className="text-xs text-[#646473] dark:text-[#9a9aae] mt-0.5">
                  Sugere transferir o saldo livre após descontar contas fixas
                  por pagar.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(profile?.sweepEnabled)}
                onClick={() => void toggleSweep()}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
                  profile?.sweepEnabled
                    ? 'bg-[#7c3aed] justify-end'
                    : 'bg-[#d7d4e6] dark:bg-[#2a2b38] justify-start'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white block" />
              </button>
            </div>

            {emergencyGoal && (
              <div className="mt-3 pt-3 border-t border-dashed border-[#e4e2ee] dark:border-[#262734] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-[#646473] dark:text-[#9a9aae] tabular-nums">
                  Sobra estimada:{' '}
                  <strong className="text-[#111118] dark:text-white">
                    {formatKz(suggestedSweep)}
                  </strong>{' '}
                  (contas por pagar: {formatKz(unpaidBillsCurrentMonth)})
                </div>
                <button
                  type="button"
                  disabled={balance <= 0}
                  onClick={() => {
                    setSweepAmt(
                      String(suggestedSweep > 0 ? suggestedSweep : balance).replace(
                        '.',
                        ','
                      )
                    );
                    setSweepErr('');
                    setSweepModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  Transferir sobra
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Account & Data actions */}
        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6 space-y-3">
          <h2 className="text-base font-bold tracking-tight">Conta e dados</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setKeepStructure(false);
                setZeroModalOpen(true);
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] active:scale-[0.98] text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Zerar tudo (começar do zero)
            </button>
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => void handleReset()}
              onBlur={() => setConfirmReset(false)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] hover:border-[#7c3aed] text-[#111118] dark:text-[#f8f8fc] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetBusy
                ? 'A repor…'
                : confirmReset
                  ? 'Confirmar: carregar exemplo'
                  : 'Carregar dados de exemplo'}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#7c3aed] text-[#7c3aed] dark:text-[#a78bfa] dark:border-[#a78bfa] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </section>
      </div>

      {/* Right Column: Distribution Percentages */}
      <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
        <h2 className="text-base font-bold tracking-tight mb-1">
          Distribuição das entradas (100%)
        </h2>
        <p className="text-xs text-[#646473] dark:text-[#9a9aae] mb-5">
          Define a percentagem que vai automaticamente para cada objectivo
          sempre que registares uma entrada com a divisão ativa.
        </p>

        <form onSubmit={handleSavePrefs} className="space-y-3.5">
          {dist.length === 0 ? (
            <p className="text-xs text-[#646473] dark:text-[#9a9aae] py-4">
              Ainda sem regras de distribuição. Cria objectivos para começar.
            </p>
          ) : (
            dist.map((rule, idx) => (
              <div
                key={rule.name}
                className="flex items-center justify-between gap-4"
              >
                <span className="text-sm font-medium truncate">{rule.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={rule.percent}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      setDist((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, percent: Number.isNaN(val) ? 0 : val }
                            : item
                        )
                      );
                      setDistErr('');
                    }}
                    className="w-20 px-3 py-2 rounded-xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm font-semibold text-right tabular-nums"
                  />
                  <span className="text-xs text-[#646473] dark:text-[#9a9aae]">
                    %
                  </span>
                </div>
              </div>
            ))
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[#e4e2ee] dark:border-[#262734] text-sm">
            <span className="font-medium">Gastos livres</span>
            <span
              className={`font-bold tabular-nums ${
                freePct < 0
                  ? 'text-[#dc2626] dark:text-[#f87171]'
                  : 'text-[#16a34a] dark:text-[#4ade80]'
              }`}
            >
              {freePct}%
            </span>
          </div>

          {(distErr || freePct < 0) && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {distErr || 'A soma passa de 100%. Reduz alguma percentagem.'}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || freePct < 0}
            className="w-full mt-2 py-3.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {saving ? 'A guardar…' : 'Guardar preferências'}
          </button>
        </form>
      </section>

      {/* PIN Setup Modal */}
      <Modal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title={profile?.pinEnabled ? 'Alterar PIN' : 'Definir PIN de bloqueio'}
      >
        <form onSubmit={handleSavePin} className="space-y-4">
          <p className="text-xs text-[#646473] dark:text-[#9a9aae]">
            O PIN é guardado de forma encriptada (SHA-256) e protege os teus
            saldos neste e noutros dispositivos.
          </p>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Novo PIN (4 dígitos)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={pin1}
              onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-center text-xl tracking-[0.5em] font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Confirmar PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-center text-xl tracking-[0.5em] font-bold tabular-nums"
            />
          </div>
          {pinErr && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {pinErr}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pinBusy}
              className="flex-1 py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {pinBusy ? 'A guardar…' : 'Guardar PIN'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manual Sweep Modal */}
      <Modal
        open={sweepModalOpen}
        onClose={() => setSweepModalOpen(false)}
        title={`Transferir para ${emergencyGoal?.name || 'Emergência'}`}
      >
        <form onSubmit={handleManualSweep} className="space-y-4">
          <p className="text-xs text-[#646473] dark:text-[#9a9aae] leading-relaxed">
            Saldo atual:{' '}
            <strong className="tabular-nums text-[#111118] dark:text-white">
              {formatKz(balance)}
            </strong>
            . Contas fixas por pagar este mês:{' '}
            <strong className="tabular-nums text-[#111118] dark:text-white">
              {formatKz(unpaidBillsCurrentMonth)}
            </strong>
            .
          </p>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              Valor a transferir (Kz)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={sweepAmt}
              onChange={(e) => setSweepAmt(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm font-semibold tabular-nums"
            />
          </div>
          {sweepErr && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {sweepErr}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSweepModalOpen(false)}
              className="flex-1 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sweepBusy}
              className="flex-1 py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {sweepBusy ? 'A transferir…' : 'Confirmar transferência'}
            </button>
          </div>
        </form>
      </Modal>
      {/* Zero-out / Start Fresh Confirmation Modal */}
      <Modal
        open={zeroModalOpen}
        onClose={() => !zeroBusy && setZeroModalOpen(false)}
        title="Zerar conta e começar do zero?"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#646473] dark:text-[#9a9aae] leading-relaxed">
            Esta ação apaga todos os movimentos e coloca o saldo, entradas,
            saídas e investimento em <strong className="text-[#111118] dark:text-white tabular-nums">Kz 0</strong>.
            Não pode ser desfeita.
          </p>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#f3f2f8] dark:bg-[#0f1017] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepStructure}
              onChange={(e) => setKeepStructure(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#7c3aed] rounded cursor-pointer shrink-0"
            />
            <span className="text-xs text-[#111118] dark:text-[#f8f8fc] leading-snug">
              <strong>Manter nomes dos objectivos e contas fixas</strong>
              <span className="block text-[#646473] dark:text-[#9a9aae] mt-0.5">
                Zera apenas os valores acumulados e pagamentos do mês. Desmarcado,
                apaga tudo completamente.
              </span>
            </span>
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled={zeroBusy}
              onClick={() => setZeroModalOpen(false)}
              className="flex-1 min-h-[48px] py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={zeroBusy}
              onClick={async () => {
                setZeroBusy(true);
                try {
                  await clearAllData(keepStructure);
                  setZeroModalOpen(false);
                } finally {
                  setZeroBusy(false);
                }
              }}
              className="flex-1 min-h-[48px] py-3 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {zeroBusy ? 'A zerar…' : 'Zerar agora'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
