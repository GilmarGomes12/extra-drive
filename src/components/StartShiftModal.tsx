import { useEffect, useState, type FormEvent } from 'react';
import { X, Play, MapPin, Loader2, Gauge, Clock } from 'lucide-react';
import { captureCurrentLocation } from '../lib/geolocation';
import type { GeoLocationResult } from '../types';

interface StartShiftModalProps {
  suggestedOdometer: number | null;
  onClose: () => void;
  onConfirm: (payload: {
    odometer_start: number;
    started_at: string;
    start_lat: number | null;
    start_lng: number | null;
    start_address: string | null;
    region: string | null;
  }) => Promise<void>;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function StartShiftModal({
  suggestedOdometer,
  onClose,
  onConfirm,
}: StartShiftModalProps) {
  const [odometer, setOdometer] = useState(
    suggestedOdometer ? String(suggestedOdometer) : ''
  );
  const [startedAt, setStartedAt] = useState(() => toLocalDateTimeInput(new Date()));
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsData, setGpsData] = useState<GeoLocationResult | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCaptureGps() {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const result = await captureCurrentLocation();
      setGpsData(result);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'GPS indisponível.');
    } finally {
      setGpsLoading(false);
    }
  }

  // Tenta capturar o GPS automaticamente ao abrir (sem travar se negado)
  useEffect(() => {
    void handleCaptureGps();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const odoVal = Number(odometer.replace(',', '.'));
    if (!Number.isFinite(odoVal) || odoVal <= 0) {
      setError('Informe o hodômetro atual do painel.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onConfirm({
        odometer_start: odoVal,
        started_at: new Date(startedAt).toISOString(),
        start_lat: gpsData?.lat ?? null,
        start_lng: gpsData?.lng ?? null,
        start_address: gpsData?.address ?? null,
        region: null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar turno.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Iniciar Turno</h2>
            <p className="text-xs text-slate-400">
              Anote o hodômetro saindo de casa para contar o deslocamento real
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
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Hodômetro Inicial (km do painel) *
            </label>
            <div className="relative">
              <Gauge className="w-5 h-5 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                required
                autoFocus
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                placeholder="Ex: 84250"
                className="w-full bg-slate-950 border border-slate-700 rounded-2xl pl-11 pr-14 py-3.5 text-lg font-bold text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                KM
              </span>
            </div>
            {suggestedOdometer && (
              <p className="text-[11px] text-slate-500 mt-1">
                Último hodômetro registrado: {suggestedOdometer.toLocaleString('pt-BR')} km
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Data e hora de início
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="datetime-local"
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Bloco GPS */}
          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <MapPin
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  gpsData ? 'text-emerald-400' : 'text-slate-500'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-300">
                  Local de saída (GPS)
                </p>
                {gpsLoading ? (
                  <p className="text-[11px] text-amber-300 flex items-center gap-1 mt-0.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Obtendo localização...
                  </p>
                ) : gpsData ? (
                  <p className="text-[11px] text-emerald-300 truncate mt-0.5">
                    {gpsData.address ?? `${gpsData.lat.toFixed(4)}, ${gpsData.lng.toFixed(4)}`}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {gpsError ?? 'Opcional — você pode iniciar mesmo sem GPS'}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCaptureGps}
              disabled={gpsLoading}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 shrink-0 disabled:opacity-50"
            >
              {gpsData ? 'Atualizar' : 'Capturar'}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-base shadow-lg shadow-amber-500/20 transition disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                Iniciar Turno Agora
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
