import { useEffect, useState } from 'react';
import {
  Play,
  Square,
  Fuel,
  MapPin,
  Clock,
  TrendingUp,
  ChevronRight,
  Loader2,
  Package,
  Gauge,
  CheckCircle2,
} from 'lucide-react';
import {
  formatCurrency,
  formatDateBR,
  formatDuration,
  formatNumber,
  formatTimeBR,
} from '../lib/calculations';
import { captureCurrentLocation } from '../lib/geolocation';
import type { Shift, ShiftMetrics, UserSettings } from '../types';

interface HomePageProps {
  activeShift: Shift | null;
  recentShifts: ShiftMetrics[];
  monthSummary: {
    realProfit: number;
    cashProfit: number;
    avgHourlyRate: number;
    totalKm: number;
    shiftsCount: number;
  };
  effectiveKmPerLiter: number;
  hasMeasuredKmPerLiter: boolean;
  settings: UserSettings;
  onOpenStartShift: () => void;
  onOpenEndShift: () => void;
  onOpenRefuel: () => void;
  onSelectShift: (metrics: ShiftMetrics) => void;
  onCaptureActiveRegion: (
    shiftId: string,
    payload: { region: string; region_lat: number | null; region_lng: number | null }
  ) => Promise<void>;
  onCancelActiveShift: (shiftId: string) => Promise<void>;
}

function useElapsedTime(startedAt: string | null): string {
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    if (!startedAt) return;
    const update = () => {
      const diffSec = Math.max(
        0,
        Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
      );
      const h = Math.floor(diffSec / 3600);
      const m = Math.floor((diffSec % 3600) / 60);
      const s = diffSec % 60;
      const pad = (n: number) => String(n).padStart(2, '0');
      setElapsed(`${pad(h)}:${pad(m)}:${pad(s)}`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  return elapsed;
}

export function HomePage({
  activeShift,
  recentShifts,
  monthSummary,
  effectiveKmPerLiter,
  hasMeasuredKmPerLiter,
  settings,
  onOpenStartShift,
  onOpenEndShift,
  onOpenRefuel,
  onSelectShift,
  onCaptureActiveRegion,
  onCancelActiveShift,
}: HomePageProps) {
  const elapsed = useElapsedTime(activeShift?.started_at ?? null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function handleCaptureRegion() {
    if (!activeShift) return;
    setGpsBusy(true);
    setGpsMsg(null);
    try {
      const loc = await captureCurrentLocation();
      const label = loc.region ?? loc.address ?? `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
      await onCaptureActiveRegion(activeShift.id, {
        region: label,
        region_lat: loc.lat,
        region_lng: loc.lng,
      });
      setGpsMsg(`Região salva: ${label}`);
    } catch (err) {
      setGpsMsg(err instanceof Error ? err.message : 'Não foi possível capturar o GPS.');
    } finally {
      setGpsBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Cartão principal: Turno Ativo OU Iniciar Turno */}
      {activeShift ? (
        <section className="rounded-3xl bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 border border-emerald-500/35 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Turno em andamento
            </span>
            <span className="text-xs text-slate-400">
              Início às {formatTimeBR(activeShift.started_at)}
            </span>
          </div>

          <div className="text-center py-2">
            <p className="text-xs uppercase tracking-widest text-slate-400">
              Tempo decorrido
            </p>
            <p className="text-4xl font-mono font-extrabold tracking-tight text-slate-100 mt-1">
              {elapsed}
            </p>
            <div className="flex items-center justify-center gap-4 mt-3 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                Saída: <strong>{activeShift.odometer_start.toLocaleString('pt-BR')} km</strong>
              </span>
              {activeShift.region && (
                <span className="flex items-center gap-1 text-emerald-300">
                  <MapPin className="w-3.5 h-3.5" />
                  {activeShift.region}
                </span>
              )}
            </div>
          </div>

          {/* Capturar Bairro via GPS */}
          <button
            type="button"
            onClick={handleCaptureRegion}
            disabled={gpsBusy}
            className="w-full py-3 px-4 rounded-2xl bg-slate-950/80 hover:bg-slate-950 border border-slate-700/80 text-sm font-semibold text-amber-300 flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {gpsBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Capturando bairro via GPS...
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4" />
                {activeShift.region
                  ? 'Atualizar Bairro das Entregas (GPS)'
                  : 'Marcar Bairro das Entregas (GPS)'}
              </>
            )}
          </button>

          {gpsMsg && (
            <p className="text-center text-xs text-emerald-300 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {gpsMsg}
            </p>
          )}

          {/* Encerrar Turno */}
          <button
            type="button"
            onClick={onOpenEndShift}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
          >
            <Square className="w-4 h-4 fill-current" />
            Encerrar Turno e Calcular Lucro
          </button>

          {/* Cancelar turno aberto por engano */}
          <div className="pt-1 text-center">
            {!confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="text-[11px] text-slate-500 hover:text-rose-400 transition"
              >
                Abriu por engano? Cancelar turno
              </button>
            ) : (
              <div className="flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCancel(false);
                    void onCancelActiveShift(activeShift.id);
                  }}
                  className="text-rose-400 font-semibold hover:text-rose-300"
                >
                  Confirmar cancelamento
                </button>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-slate-800 p-5 shadow-xl space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Pronto para rodar?
            </p>
            <h1 className="text-xl font-bold text-slate-100 mt-0.5">
              Controle cada rota na ponta do lápis
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Inicie ao sair de casa e encerre ao voltar para medir seu lucro real e ganho por hora.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={onOpenStartShift}
              className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition"
            >
              <Play className="w-5 h-5 fill-current" />
              Iniciar Turno de Entregas
            </button>

            <button
              type="button"
              onClick={onOpenRefuel}
              className="w-full py-3 rounded-2xl bg-slate-950 hover:bg-slate-800/90 border border-slate-800 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <Fuel className="w-4 h-4 text-amber-400" />
              Registrar Abastecimento
            </button>
          </div>
        </section>
      )}

      {/* Resumo rápido dos últimos 30 dias */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Últimos 30 dias
          </h2>
          <span className="text-[11px] text-slate-500">
            Meta: {formatCurrency(settings.hourly_goal)}/h
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <p className="text-[11px] text-slate-400">
              {settings.include_maintenance_in_profit ? 'Lucro Real' : 'Lucro Caixa'}
            </p>
            <p
              className={`text-base font-bold mt-1 ${
                (settings.include_maintenance_in_profit
                  ? monthSummary.realProfit
                  : monthSummary.cashProfit) >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {formatCurrency(
                settings.include_maintenance_in_profit
                  ? monthSummary.realProfit
                  : monthSummary.cashProfit
              )}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {monthSummary.shiftsCount} {monthSummary.shiftsCount === 1 ? 'turno' : 'turnos'}
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <p className="text-[11px] text-slate-400">Ganho / Hora</p>
            <p
              className={`text-base font-bold mt-1 ${
                monthSummary.shiftsCount === 0
                  ? 'text-slate-300'
                  : monthSummary.avgHourlyRate >= settings.hourly_goal
                  ? 'text-emerald-400'
                  : monthSummary.avgHourlyRate >= settings.hourly_goal * 0.75
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
            >
              {formatCurrency(monthSummary.avgHourlyRate)}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {formatNumber(monthSummary.totalKm, 0)} km
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <p className="text-[11px] text-slate-400">Consumo</p>
            <p className="text-base font-bold text-amber-300 mt-1">
              {formatNumber(effectiveKmPerLiter, 1)}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              km/L {hasMeasuredKmPerLiter ? '(real)' : '(padrão)'}
            </p>
          </div>
        </div>
      </section>

      {/* Últimos Turnos */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Histórico de Turnos
          </h2>
          {activeShift && (
            <button
              type="button"
              onClick={onOpenRefuel}
              className="text-xs font-semibold text-amber-400 flex items-center gap-1"
            >
              <Fuel className="w-3.5 h-3.5" />
              Abastecer
            </button>
          )}
        </div>

        {recentShifts.length === 0 ? (
          <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center">
            <TrendingUp className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">
              Nenhum turno encerrado ainda
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Assim que você concluir sua primeira rota do Mercado Livre, ela aparece aqui com lucro real e ganho por hora.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentShifts.map((m) => (
              <button
                key={m.shift.id}
                type="button"
                onClick={() => onSelectShift(m)}
                className="w-full text-left bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-3.5 transition flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-100">
                      {formatDateBR(m.shift.started_at)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        m.verdict === 'great'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : m.verdict === 'warning'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {formatCurrency(m.netHourlyRate)}/h
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-slate-500" />
                      {formatNumber(m.distanceKm, 1)} km
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {formatDuration(m.durationHours)}
                    </span>
                    {m.shift.packages_count !== null && (
                      <span className="flex items-center gap-1">
                        <Package className="w-3 h-3 text-slate-500" />
                        {m.shift.packages_count} pct
                      </span>
                    )}
                    {m.shift.region && (
                      <span className="flex items-center gap-1 truncate max-w-[140px]">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="truncate">{m.shift.region}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        m.effectiveProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatCurrency(m.effectiveProfit)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Bruto {formatCurrency(m.shift.gross_earnings)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
