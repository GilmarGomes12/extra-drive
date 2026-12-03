import { useMemo, useState, type FormEvent } from 'react';
import {
  X,
  CheckCircle2,
  MapPin,
  Loader2,
  Gauge,
  DollarSign,
  Package,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import {
  computeShiftMetrics,
  formatCurrency,
  formatDuration,
  formatNumber,
} from '../lib/calculations';
import { captureCurrentLocation } from '../lib/geolocation';
import type { GeoLocationResult, Shift, UserSettings } from '../types';

interface EndShiftModalProps {
  shift: Shift;
  settings: UserSettings;
  effectiveKmPerLiter: number;
  effectiveFuelPrice: number;
  onClose: () => void;
  onConfirm: (
    shiftId: string,
    payload: {
      odometer_end: number;
      ended_at: string;
      gross_earnings: number;
      packages_count: number | null;
      returned_packages: number;
      region: string | null;
      tolls_expense: number;
      parking_expense: number;
      food_expense: number;
      other_expense: number;
      end_lat: number | null;
      end_lng: number | null;
      end_address: string | null;
      fuel_km_per_liter_used: number;
      fuel_price_used: number;
      maintenance_rate_used: number;
      notes: string | null;
    }
  ) => Promise<void>;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function parseMoney(v: string): number {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function EndShiftModal({
  shift,
  settings,
  effectiveKmPerLiter,
  effectiveFuelPrice,
  onClose,
  onConfirm,
}: EndShiftModalProps) {
  const [odometerEnd, setOdometerEnd] = useState('');
  const [grossEarnings, setGrossEarnings] = useState('');
  const [endedAt, setEndedAt] = useState(() => toLocalDateTimeInput(new Date()));
  const [packagesCount, setPackagesCount] = useState('');
  const [returnedPackages, setReturnedPackages] = useState('0');
  const [region, setRegion] = useState(shift.region ?? '');
  const [tolls, setTolls] = useState('');
  const [parking, setParking] = useState('');
  const [food, setFood] = useState('');
  const [other, setOther] = useState('');
  const [notes, setNotes] = useState(shift.notes ?? '');
  const [showOptional, setShowOptional] = useState(true);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [endGeo, setEndGeo] = useState<GeoLocationResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const odoEndNum = Number(odometerEnd.replace(',', '.'));
  const grossNum = Number(grossEarnings.replace(',', '.'));
  const validDistance =
    Number.isFinite(odoEndNum) && odoEndNum >= shift.odometer_start;

  // Preview financeiro em tempo real
  const preview = useMemo(() => {
    if (!validDistance || !Number.isFinite(grossNum) || grossNum <= 0) return null;
    const simulated: Shift = {
      ...shift,
      status: 'completed',
      odometer_end: odoEndNum,
      ended_at: new Date(endedAt).toISOString(),
      gross_earnings: grossNum,
      packages_count: packagesCount ? Number(packagesCount) : null,
      returned_packages: Number(returnedPackages) || 0,
      tolls_expense: parseMoney(tolls),
      parking_expense: parseMoney(parking),
      food_expense: parseMoney(food),
      other_expense: parseMoney(other),
      fuel_km_per_liter_used: effectiveKmPerLiter,
      fuel_price_used: effectiveFuelPrice,
      maintenance_rate_used: settings.maintenance_cost_per_km,
    };
    return computeShiftMetrics(
      simulated,
      settings,
      effectiveKmPerLiter,
      effectiveFuelPrice
    );
  }, [
    validDistance,
    grossNum,
    shift,
    odoEndNum,
    endedAt,
    packagesCount,
    returnedPackages,
    tolls,
    parking,
    food,
    other,
    effectiveKmPerLiter,
    effectiveFuelPrice,
    settings,
  ]);

  async function handleCaptureRegionGps() {
    setGpsLoading(true);
    try {
      const loc = await captureCurrentLocation();
      setEndGeo(loc);
      if (loc.region) setRegion(loc.region);
    } catch {
      // Silencioso para não atrapalhar digitação manual
    } finally {
      setGpsLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validDistance) {
      setError(
        `O hodômetro final deve ser maior ou igual ao inicial (${shift.odometer_start} km).`
      );
      return;
    }
    if (!Number.isFinite(grossNum) || grossNum < 0) {
      setError('Informe o valor recebido do Mercado Livre.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      let finalGeo = endGeo;
      if (!finalGeo) {
        try {
          finalGeo = await captureCurrentLocation();
        } catch {
          finalGeo = null;
        }
      }

      await onConfirm(shift.id, {
        odometer_end: odoEndNum,
        ended_at: new Date(endedAt).toISOString(),
        gross_earnings: grossNum,
        packages_count: packagesCount ? Number(packagesCount) : null,
        returned_packages: Number(returnedPackages) || 0,
        region: region.trim() || finalGeo?.region || null,
        tolls_expense: parseMoney(tolls),
        parking_expense: parseMoney(parking),
        food_expense: parseMoney(food),
        other_expense: parseMoney(other),
        end_lat: finalGeo?.lat ?? null,
        end_lng: finalGeo?.lng ?? null,
        end_address: finalGeo?.address ?? null,
        fuel_km_per_liter_used: effectiveKmPerLiter,
        fuel_price_used: effectiveFuelPrice,
        maintenance_rate_used: settings.maintenance_cost_per_km,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao encerrar turno.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom max-h-[94dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Encerrar Turno</h2>
            <p className="text-xs text-slate-400">
              Início: {shift.odometer_start.toLocaleString('pt-BR')} km
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campos Obrigatórios */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hodômetro Final *
              </label>
              <div className="relative">
                <Gauge className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  required
                  autoFocus
                  value={odometerEnd}
                  onChange={(e) => setOdometerEnd(e.target.value)}
                  placeholder={String(shift.odometer_start + 60)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-3 text-base font-bold text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
              {validDistance && (
                <p className="text-[11px] text-emerald-400 font-medium mt-1">
                  +{formatNumber(odoEndNum - shift.odometer_start, 1)} km rodados
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Valor ML (R$) *
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  required
                  value={grossEarnings}
                  onChange={(e) => setGrossEarnings(e.target.value)}
                  placeholder="220,00"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-3 text-base font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Região + GPS */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Região / Bairro predominante
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Ex: Zona Sul, Centro, Bairro X..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleCaptureRegionGps}
                disabled={gpsLoading}
                className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-300 flex items-center gap-1.5 shrink-0"
              >
                {gpsLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4" />
                )}
                GPS
              </button>
            </div>
          </div>

          {/* Toggle opcionais */}
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs font-medium text-slate-300"
          >
            <span>Pacotes, gastos avulsos e observações (opcional)</span>
            {showOptional ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {showOptional && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/70">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Pacotes entregues
                  </label>
                  <div className="relative">
                    <Package className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={packagesCount}
                      onChange={(e) => setPackagesCount(e.target.value)}
                      placeholder="Ex: 48"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Pacotes devolvidos
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={returnedPackages}
                    onChange={(e) => setReturnedPackages(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Pedágio (R$)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={tolls}
                    onChange={(e) => setTolls(e.target.value)}
                    placeholder="0,00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Estacionamento (R$)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                    placeholder="0,00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Lanche / Água (R$)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={food}
                    onChange={(e) => setFood(e.target.value)}
                    placeholder="0,00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Outros gastos (R$)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={other}
                    onChange={(e) => setOther(e.target.value)}
                    placeholder="0,00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Horário de encerramento
                </label>
                <input
                  type="datetime-local"
                  value={endedAt}
                  onChange={(e) => setEndedAt(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Observações da rota
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Muitos prédios sem elevador, trânsito pesado, rota tranquila..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>
            </div>
          )}

          {/* Preview Financeiro ao Vivo */}
          {preview && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Resultado deste turno
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    preview.verdict === 'great'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : preview.verdict === 'warning'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {preview.verdict === 'great'
                    ? 'Compensou!'
                    : preview.verdict === 'warning'
                    ? 'No limite'
                    : 'Abaixo da meta'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900/90 rounded-xl p-2">
                  <p className="text-[10px] text-slate-400">Lucro Real</p>
                  <p
                    className={`text-sm font-bold ${
                      preview.realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatCurrency(preview.realProfit)}
                  </p>
                </div>
                <div className="bg-slate-900/90 rounded-xl p-2">
                  <p className="text-[10px] text-slate-400">Ganho / Hora</p>
                  <p className="text-sm font-bold text-amber-300">
                    {formatCurrency(preview.netHourlyRate)}/h
                  </p>
                </div>
                <div className="bg-slate-900/90 rounded-xl p-2">
                  <p className="text-[10px] text-slate-400">Tempo</p>
                  <p className="text-sm font-bold text-slate-200">
                    {formatDuration(preview.durationHours)}
                  </p>
                </div>
              </div>

              <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                <span>
                  Combustível est.: <strong className="text-slate-200">{formatCurrency(preview.estimatedFuelCost)}</strong>
                </span>
                <span>
                  Caixa imediato: <strong className="text-slate-200">{formatCurrency(preview.cashProfit)}</strong>
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-base shadow-lg shadow-emerald-500/20 transition disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Salvar e Encerrar Turno
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
