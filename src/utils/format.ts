import { MONTH_NAMES, MONTH_NAMES_FULL } from '../types';

export function formatNum(n: number, decimals = 2): string {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatKz(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  const hasCents = Math.abs(safe % 1) > 0.004;
  return `Kz ${hasCents ? formatNum(safe, 2) : formatNum(safe, 0)}`;
}

export function parseAmount(raw: string | number): number {
  let v = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!v) return 0;
  if (v.includes(',')) {
    v = v.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(v)) {
    v = v.replace(/\./g, '');
  }
  const parsed = Number.parseFloat(v);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100) / 100;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function getCurrentYm(): string {
  return getTodayIso().slice(0, 7);
}

export function getPreviousYm(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || isoDate.length < 10) return isoDate;
  const day = Number(isoDate.slice(8, 10));
  const monthIdx = Number(isoDate.slice(5, 7)) - 1;
  return `${day} ${MONTH_NAMES[monthIdx] ?? ''}`;
}

export function formatMonthLabel(ym: string): string {
  const year = ym.slice(0, 4);
  const monthIdx = Number(ym.slice(5, 7)) - 1;
  return `${MONTH_NAMES_FULL[monthIdx] ?? ym} de ${year}`;
}

export function getLastSixMonths(): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return result;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 19) return 'Boa tarde';
  return 'Boa noite';
}

export function getFirstName(fullName?: string | null): string {
  if (!fullName) return '';
  return fullName.trim().split(/\s+/)[0] ?? '';
}

export function goalPercent(saved: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(999, Math.round((saved / target) * 100));
}

export function makeId(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36).slice(-5);
  return `${prefix}${ts}${rand}`;
}

export async function hashPin(pin: string, uid: string): Promise<string> {
  const payload = `mcaccount.pin.v1:${uid}:${pin}`;
  const buffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(payload)
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
