import { useEffect, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { CurrencyCode } from '../types';
import { formatNum, parseAmount } from '../utils/format';

const CURRENCIES: { code: CurrencyCode; name: string }[] = [
  { code: 'Kz', name: 'Kwanza angolano' },
  { code: 'USD', name: 'Dólar americano' },
  { code: 'EUR', name: 'Euro' },
];

export function ConverterPage() {
  const { profile, saveRates } = useFinance();
  const usdRate = profile?.rates.usd ?? 912;
  const eurRate = profile?.rates.eur ?? 1060;

  const [amountStr, setAmountStr] = useState('100000');
  const [fromCur, setFromCur] = useState<CurrencyCode>('Kz');
  const [toCur, setToCur] = useState<CurrencyCode>('USD');

  const [usdInput, setUsdInput] = useState(formatNum(usdRate, 2));
  const [eurInput, setEurInput] = useState(formatNum(eurRate, 2));
  const [rateErr, setRateErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUsdInput(formatNum(usdRate, 2));
    setEurInput(formatNum(eurRate, 2));
  }, [usdRate, eurRate]);

  const rateMap: Record<CurrencyCode, number> = {
    Kz: 1,
    USD: usdRate,
    EUR: eurRate,
  };

  const amount = parseAmount(amountStr);
  const converted = (amount * rateMap[fromCur]) / rateMap[toCur];

  function handleSwap() {
    setFromCur(toCur);
    setToCur(fromCur);
  }

  async function handleSaveRates(e: React.FormEvent) {
    e.preventDefault();
    setRateErr('');
    const nextUsd = parseAmount(usdInput);
    const nextEur = parseAmount(eurInput);
    if (nextUsd <= 0 || nextEur <= 0) {
      setRateErr('As taxas de câmbio têm de ser maiores que zero.');
      return;
    }
    setSaving(true);
    try {
      await saveRates({ usd: nextUsd, eur: nextEur });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start">
      <div className="space-y-5">
        <section className="rounded-3xl bg-[#7c3aed] text-white p-6 sm:p-7">
          <div className="text-xs text-[#e3d6ff] mb-2">Tenho</div>
          <div className="flex items-center gap-2 mb-3">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setFromCur(c.code)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  fromCur === c.code
                    ? 'bg-white text-[#7c3aed]'
                    : 'bg-white/18 text-white hover:bg-white/25'
                }`}
              >
                {c.code}
              </button>
            ))}
          </div>

          <input
            type="text"
            inputMode="decimal"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            aria-label="Valor a converter"
            className="w-full px-4 py-3.5 rounded-2xl bg-white text-[#111118] text-xl font-bold tabular-nums border-0"
          />

          <div className="flex justify-center my-4">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#7c3aed] hover:bg-white/90 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Trocar moedas
            </button>
          </div>

          <div className="text-xs text-[#e3d6ff] mb-2">Recebo</div>
          <div className="flex items-center gap-2 mb-3">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setToCur(c.code)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  toCur === c.code
                    ? 'bg-white text-[#7c3aed]'
                    : 'bg-white/18 text-white hover:bg-white/25'
                }`}
              >
                {c.code}
              </button>
            ))}
          </div>

          <div className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight mt-2">
            {toCur} {formatNum(converted, 2)}
          </div>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
          <h2 className="text-base font-bold tracking-tight mb-3">
            Mesmo valor noutras moedas
          </h2>
          <div className="divide-y divide-[#e4e2ee]/70 dark:divide-[#262734]/80">
            {CURRENCIES.map((c) => {
              const eq = (amount * rateMap[fromCur]) / rateMap[c.code];
              return (
                <div
                  key={c.code}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <span className="font-semibold">{c.code}</span>
                    <span className="text-xs text-[#646473] dark:text-[#9a9aae] ml-2">
                      {c.name}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums">
                    {formatNum(eq, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Editable Reference Rates */}
      <section className="rounded-3xl bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] p-6">
        <h2 className="text-base font-bold tracking-tight mb-4">
          Taxas de referência
        </h2>
        <form onSubmit={handleSaveRates} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              1 USD = Kz
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={usdInput}
              onChange={(e) => setUsdInput(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#646473] dark:text-[#9a9aae] mb-1.5">
              1 EUR = Kz
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={eurInput}
              onChange={(e) => setEurInput(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-[#e4e2ee] dark:border-[#262734] focus:border-[#7c3aed] bg-[#f8f7fc] dark:bg-[#0f1017] text-sm font-semibold tabular-nums"
            />
          </div>
          <p className="text-xs text-[#646473] dark:text-[#9a9aae] leading-relaxed">
            Estas taxas são tuas e ficam sincronizadas na conta. Confirma sempre
            a taxa oficial do BNA antes de fazer operações.
          </p>
          {rateErr && (
            <p className="text-xs text-[#dc2626] dark:text-[#f87171] font-medium">
              {rateErr}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'A guardar…' : 'Guardar taxas'}
          </button>
        </form>
      </section>
    </div>
  );
}
