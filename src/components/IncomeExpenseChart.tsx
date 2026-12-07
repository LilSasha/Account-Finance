import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MONTH_NAMES, type Transaction } from '../types';
import { formatKz, getLastSixMonths } from '../utils/format';

interface ChartProps {
  transactions: Transaction[];
}

export function IncomeExpenseChart({ transactions }: ChartProps) {
  const data = useMemo(() => {
    const months = getLastSixMonths();
    return months.map((ym) => {
      const mIdx = Number(ym.slice(5, 7)) - 1;
      const entradas = transactions
        .filter((t) => t.type === 'in' && t.date.startsWith(ym))
        .reduce((sum, t) => sum + t.amount, 0);
      const saidas = transactions
        .filter((t) => t.type === 'out' && t.date.startsWith(ym))
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        month: MONTH_NAMES[mIdx] ?? ym,
        entradas,
        saidas,
      };
    });
  }, [transactions]);

  const hasData = data.some((d) => d.entradas > 0 || d.saidas > 0);

  if (!hasData) {
    return (
      <div className="h-[190px] flex items-center justify-center text-xs text-[#646473] dark:text-[#9a9aae]">
        Regista entradas ou saídas para visualizar a evolução dos últimos 6 meses.
      </div>
    );
  }

  return (
    <div>
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 4, left: -18, bottom: 0 }}
            barGap={5}
            barCategoryGap="24%"
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-[#e4e2ee] dark:text-[#262734]"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#8a8a9e', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#8a8a9e', fontSize: 11 }}
              tickFormatter={(val: number) =>
                val >= 1000000
                  ? `${(val / 1000000).toFixed(1)}M`
                  : val >= 1000
                    ? `${Math.round(val / 1000)}k`
                    : String(val)
              }
            />
            <Tooltip
              cursor={{ fill: 'rgba(124, 58, 237, 0.08)' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-2xl bg-[#111118] text-white px-3.5 py-2.5 text-xs shadow-lg border border-white/10">
                    <div className="font-semibold mb-1.5">{label}</div>
                    {payload.map((entry) => (
                      <div
                        key={String(entry.dataKey)}
                        className="flex items-center justify-between gap-4 py-0.5"
                      >
                        <span className="flex items-center gap-1.5 text-white/80">
                          <span
                            className="w-2 h-2 rounded-xs inline-block"
                            style={{ backgroundColor: String(entry.color) }}
                          />
                          {entry.dataKey === 'entradas' ? 'Entradas' : 'Saídas'}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatKz(Number(entry.value ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            <Bar
              dataKey="entradas"
              fill="#7c3aed"
              radius={[6, 6, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="saidas"
              fill="#f68b24"
              radius={[6, 6, 0, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-4 mt-3 text-xs text-[#646473] dark:text-[#9a9aae]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#7c3aed]" />
          Entradas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#f68b24]" />
          Saídas
        </span>
      </div>
    </div>
  );
}
