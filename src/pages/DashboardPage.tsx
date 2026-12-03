import { useMemo, useState } from 'react';
import {
  Download,
  TrendingUp,
  MapPin,
  Clock,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  formatCurrency,
  formatDateBR,
  formatDuration,
  formatNumber,
} from '../lib/calculations';
import { exportToExcel } from '../lib/exportExcel';
import type {
  PeriodFilter,
  RefuelSummary,
  ShiftMetrics,
  UserSettings,
} from '../types';

interface DashboardPageProps {
  shiftMetrics: ShiftMetrics[];
  refuelSummary: RefuelSummary;
  settings: UserSettings;
}

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: 'month', label: 'Mês atual' },
  { id: 'all', label: 'Tudo' },
];

const PIE_COLORS = ['#10b981', '#f59e0b', '#64748b', '#38bdf8'];

export function DashboardPage({
  shiftMetrics,
  refuelSummary,
  settings,
}: DashboardPageProps) {
  const [period, setPeriod] = useState<PeriodFilter>('30d');

  const filtered = useMemo(() => {
    const now = new Date();
    return shiftMetrics.filter((m) => {
      const dt = new Date(m.shift.started_at);
      if (period === '7d') {
        return now.getTime() - dt.getTime() <= 7 * 24 * 3600 * 1000;
      }
      if (period === '30d') {
        return now.getTime() - dt.getTime() <= 30 * 24 * 3600 * 1000;
      }
      if (period === 'month') {
        return (
          dt.getMonth() === now.getMonth() &&
          dt.getFullYear() === now.getFullYear()
        );
      }
      return true;
    });
  }, [shiftMetrics, period]);

  const totals = useMemo(() => {
    const gross = filtered.reduce((acc, m) => acc + m.shift.gross_earnings, 0);
    const fuel = filtered.reduce((acc, m) => acc + m.estimatedFuelCost, 0);
    const extras = filtered.reduce((acc, m) => acc + m.extraExpenses, 0);
    const maintenance = filtered.reduce((acc, m) => acc + m.maintenanceCost, 0);
    const cashProfit = filtered.reduce((acc, m) => acc + m.cashProfit, 0);
    const realProfit = filtered.reduce((acc, m) => acc + m.realProfit, 0);
    const effectiveProfit = settings.include_maintenance_in_profit
      ? realProfit
      : cashProfit;
    const km = filtered.reduce((acc, m) => acc + m.distanceKm, 0);
    const hours = filtered.reduce((acc, m) => acc + m.durationHours, 0);
    const packages = filtered.reduce(
      (acc, m) => acc + (m.shift.packages_count ?? 0),
      0
    );

    const hourlyRate = hours > 0 ? effectiveProfit / hours : 0;
    const revenuePerKm = km > 0 ? gross / km : 0;
    const costPerKm =
      km > 0
        ? (fuel +
            extras +
            (settings.include_maintenance_in_profit ? maintenance : 0)) /
          km
        : 0;

    let verdict: 'great' | 'warning' | 'bad' = 'great';
    if (effectiveProfit <= 0 || hourlyRate < settings.hourly_goal * 0.75) {
      verdict = 'bad';
    } else if (hourlyRate < settings.hourly_goal) {
      verdict = 'warning';
    }

    return {
      gross,
      fuel,
      extras,
      maintenance,
      cashProfit,
      realProfit,
      effectiveProfit,
      km,
      hours,
      packages,
      hourlyRate,
      revenuePerKm,
      costPerKm,
      verdict,
    };
  }, [filtered, settings]);

  // Gráfico de barras (últimos 10 turnos do período em ordem cronológica)
  const barData = useMemo(() => {
    return [...filtered]
      .reverse()
      .slice(-10)
      .map((m) => ({
        label: formatDateBR(m.shift.started_at).slice(0, 5),
        lucro: Number(m.effectiveProfit.toFixed(2)),
        combustivel: Number(m.estimatedFuelCost.toFixed(2)),
      }));
  }, [filtered]);

  // Composição do faturamento
  const pieData = useMemo(() => {
    const items = [
      { name: 'Lucro Real', value: Math.max(0, Number(totals.realProfit.toFixed(2))) },
      { name: 'Combustível', value: Number(totals.fuel.toFixed(2)) },
      { name: 'Desgaste', value: Number(totals.maintenance.toFixed(2)) },
      { name: 'Extras', value: Number(totals.extras.toFixed(2)) },
    ];
    return items.filter((i) => i.value > 0);
  }, [totals]);

  // Ranking por Região/Bairro
  const regionRanking = useMemo(() => {
    const map = new Map<
      string,
      { region: string; count: number; profit: number; hours: number; km: number }
    >();
    for (const m of filtered) {
      const key = m.shift.region?.trim() || 'Sem região';
      const cur = map.get(key) ?? {
        region: key,
        count: 0,
        profit: 0,
        hours: 0,
        km: 0,
      };
      cur.count += 1;
      cur.profit += m.effectiveProfit;
      cur.hours += m.durationHours;
      cur.km += m.distanceKm;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .map((r) => ({
        ...r,
        hourlyRate: r.hours > 0 ? r.profit / r.hours : 0,
      }))
      .sort((a, b) => b.hourlyRate - a.hourlyRate)
      .slice(0, 6);
  }, [filtered]);

  const periodLabel =
    PERIOD_OPTIONS.find((p) => p.id === period)?.label ?? 'Período';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Vale a Pena?</h1>
          <p className="text-xs text-slate-400">
            Rentabilidade real das suas entregas
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportToExcel(filtered, refuelSummary, settings, periodLabel)
          }
          disabled={filtered.length === 0 && refuelSummary.entries.length === 0}
          className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-semibold text-xs flex items-center gap-1.5 transition disabled:opacity-40"
        >
          <Download className="w-4 h-4" />
          Excel
        </button>
      </div>

      {/* Filtros de período */}
      <div className="grid grid-cols-4 gap-1.5 bg-slate-900 p-1 rounded-2xl border border-slate-800">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setPeriod(opt.id)}
            className={`py-2 rounded-xl text-xs font-semibold transition ${
              period === opt.id
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-3xl p-8 text-center">
          <TrendingUp className="w-9 h-9 text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-300">
            Sem turnos concluídos neste período
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Encerre pelo menos um turno para ver o veredito de rentabilidade e os gráficos.
          </p>
        </div>
      ) : (
        <>
          {/* Cartão Veredito */}
          <section
            className={`rounded-3xl p-5 border shadow-xl space-y-3 ${
              totals.verdict === 'great'
                ? 'bg-gradient-to-br from-emerald-950/70 to-slate-900 border-emerald-500/35'
                : totals.verdict === 'warning'
                ? 'bg-gradient-to-br from-amber-950/60 to-slate-900 border-amber-500/35'
                : 'bg-gradient-to-br from-rose-950/60 to-slate-900 border-rose-500/35'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {totals.verdict === 'great' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : totals.verdict === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400" />
                )}
                <span className="text-sm font-bold text-slate-100">
                  {totals.verdict === 'great'
                    ? 'Está compensando!'
                    : totals.verdict === 'warning'
                    ? 'No limite da sua meta'
                    : 'Abaixo da sua meta'}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Meta: {formatCurrency(settings.hourly_goal)}/h
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <p className="text-xs text-slate-400">Ganho Líquido / Hora</p>
                <p className="text-2xl font-extrabold text-slate-100">
                  {formatCurrency(totals.hourlyRate)}
                  <span className="text-sm font-normal text-slate-400">/h</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">
                  {settings.include_maintenance_in_profit
                    ? 'Lucro Real Total'
                    : 'Lucro no Bolso'}
                </p>
                <p
                  className={`text-2xl font-extrabold ${
                    totals.effectiveProfit >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatCurrency(totals.effectiveProfit)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
              <div>
                <p className="text-slate-400 text-[10px]">Bruto ML</p>
                <p className="font-bold text-slate-200">
                  {formatCurrency(totals.gross)}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px]">Caixa imediato</p>
                <p className="font-bold text-slate-200">
                  {formatCurrency(totals.cashProfit)}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px]">Margem líquida</p>
                <p className="font-bold text-amber-300">
                  {totals.gross > 0
                    ? `${formatNumber((totals.effectiveProfit / totals.gross) * 100, 1)}%`
                    : '0%'}
                </p>
              </div>
            </div>
          </section>

          {/* Métricas operacionais */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                Receita vs. Custo / km
              </p>
              <p className="text-sm font-bold text-slate-100 mt-1">
                <span className="text-emerald-400">
                  {formatCurrency(totals.revenuePerKm)}
                </span>{' '}
                /{' '}
                <span className="text-rose-300">
                  {formatCurrency(totals.costPerKm)}
                </span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {formatNumber(totals.km, 1)} km em {filtered.length} turnos
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Tempo & Pacotes
              </p>
              <p className="text-sm font-bold text-slate-100 mt-1">
                {formatDuration(totals.hours)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {totals.packages > 0
                  ? `${totals.packages} pacotes entregues`
                  : 'Pacotes não informados'}
              </p>
            </div>
          </div>

          {/* Gráfico 1: Lucro vs Combustível por turno */}
          <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lucro vs. Combustível por Turno
            </h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Bar dataKey="lucro" name="Lucro" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar
                    dataKey="combustivel"
                    name="Combustível"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Gráfico 2: Para onde vai o faturamento */}
          {pieData.length > 0 && (
            <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Divisão do Faturamento Bruto
              </h2>
              <div className="grid grid-cols-2 items-center gap-2">
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={64}
                        paddingAngle={3}
                      >
                        {pieData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid #334155',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 text-xs">
                  {pieData.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                          }}
                        />
                        {item.name}
                      </span>
                      <span className="font-bold text-slate-100">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Ranking de Regiões */}
          {regionRanking.length > 0 && (
            <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                Ranking de Regiões (R$/hora)
              </h2>
              <div className="space-y-2">
                {regionRanking.map((r) => (
                  <div
                    key={r.region}
                    className="flex items-center justify-between bg-slate-950/80 border border-slate-800/80 rounded-xl px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-100 truncate">
                        {r.region}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {r.count} {r.count === 1 ? 'turno' : 'turnos'} •{' '}
                        {formatNumber(r.km, 0)} km
                      </p>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <p
                        className={`font-bold ${
                          r.hourlyRate >= settings.hourly_goal
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {formatCurrency(r.hourlyRate)}/h
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatCurrency(r.profit)} lucro
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
