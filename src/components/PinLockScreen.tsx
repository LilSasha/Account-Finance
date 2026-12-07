import { useCallback, useEffect, useState } from 'react';
import { Delete, Lock, LogOut } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface PinLockScreenProps {
  userName: string;
  onVerify: (pin: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

export function PinLockScreen({
  userName,
  onVerify,
  onSignOut,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const submitPin = useCallback(
    async (pin: string) => {
      setChecking(true);
      setError('');
      try {
        const ok = await onVerify(pin);
        if (!ok) {
          setError('PIN incorrecto. Tenta novamente.');
          setDigits('');
        }
      } finally {
        setChecking(false);
      }
    },
    [onVerify]
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (checking) return;
      setError('');
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + d;
        if (next.length === 4) {
          void submitPin(next);
        }
        return next;
      });
    },
    [checking, submitPin]
  );

  const popDigit = useCallback(() => {
    if (checking) return;
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  }, [checking]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        popDigit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pushDigit, popDigit]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#f3f2f8] dark:bg-[#0a0b10] text-[#111118] dark:text-[#f8f8fc]">
      <div className="w-full max-w-sm bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] rounded-3xl p-8 text-center">
        <div className="flex justify-center mb-6">
          <BrandMark size="sm" />
        </div>

        <div className="w-12 h-12 rounded-2xl bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] grid place-items-center mx-auto mb-3">
          <Lock className="w-5 h-5" />
        </div>

        <h1 className="text-xl font-bold tracking-tight">Sessão bloqueada</h1>
        <p className="text-xs text-[#646473] dark:text-[#9a9aae] mt-1 mb-6">
          {userName} · Introduz o PIN de 4 dígitos
        </p>

        {/* PIN Indicators */}
        <div
          className="flex items-center justify-center gap-4 mb-3"
          aria-label={`${digits.length} de 4 dígitos introduzidos`}
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                idx < digits.length
                  ? 'bg-[#7c3aed] border-[#7c3aed]'
                  : 'border-[#c8c5d8] dark:border-[#3c3e52] bg-transparent'
              }`}
            />
          ))}
        </div>

        <div className="min-h-5 text-xs text-[#dc2626] dark:text-[#f87171] font-medium mb-4">
          {error}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              disabled={checking}
              onClick={() => pushDigit(k)}
              className="h-14 rounded-2xl bg-[#f3f2f8] dark:bg-[#1f202c] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] active:scale-95 text-lg font-semibold tabular-nums transition-all cursor-pointer"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void onSignOut()}
            title="Terminar sessão"
            aria-label="Terminar sessão"
            className="h-14 rounded-2xl text-[#646473] dark:text-[#9a9aae] hover:bg-[#f3f2f8] dark:hover:bg-[#1f202c] grid place-items-center transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={checking}
            onClick={() => pushDigit('0')}
            className="h-14 rounded-2xl bg-[#f3f2f8] dark:bg-[#1f202c] hover:bg-[#ece8fd] dark:hover:bg-[#241d45] active:scale-95 text-lg font-semibold tabular-nums transition-all cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={checking || digits.length === 0}
            onClick={popDigit}
            aria-label="Apagar dígito"
            className="h-14 rounded-2xl text-[#646473] dark:text-[#9a9aae] hover:bg-[#f3f2f8] dark:hover:bg-[#1f202c] disabled:opacity-40 grid place-items-center transition-colors cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
