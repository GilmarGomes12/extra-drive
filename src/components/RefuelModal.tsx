import { useState, type FormEvent } from 'react';
import { X, Fuel, Loader2, Check, Gauge } from 'lucide-react';
import { FUEL_LABELS } from '../lib/calculations';
import type { FuelType } from '../types';

interface RefuelModalProps {
  suggestedOdometer: number | null;
  defaultFuelType: FuelType;
  defaultFuelPrice: number;
  onClose: () => void;
  onConfirm: (payload: {
    refueled_at: string;
    odometer: number;
    fuel_type: FuelType;
    total_amount: number;
    price_per_liter: number;
    liters: number;
    full_tank: boolean;
    station_name: string | null;
    notes: string | null;
  }) => Promise<void>;
}

const FUEL_TYPES: FuelType[] = ['gasolina', 'etanol', 'gnv', 'diesel'];

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function RefuelModal({
  suggestedOdometer,
  defaultFuelType,
  defaultFuelPrice,
  onClose,
  onConfirm,
}: RefuelModalProps) {
  const [refueledAt, setRefueledAt] = useState(() => toLocalDateTimeInput(new Date()));
  const [odometer, setOdometer] = useState(
    suggestedOdometer ? String(suggestedOdometer) : ''
  );
  const [fuelType, setFuelType] = useState<FuelType>(defaultFuelType);
  const [totalAmount, setTotalAmount] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState(
    defaultFuelPrice > 0 ? String(defaultFuelPrice) : ''
  );
  const [liters, setLiters] = useState('');
  const [fullTank, setFullTank] = useState(true);
  const [stationName, setStationName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTotalChange(val: string) {
    setTotalAmount(val);
    const t = Number(val.replace(',', '.'));
    const p = Number(pricePerLiter.replace(',', '.'));
    if (t > 0 && p > 0) {
      setLiters((t / p).toFixed(2));
    }
  }

  function handlePriceChange(val: string) {
    setPricePerLiter(val);
    const t = Number(totalAmount.replace(',', '.'));
    const p = Number(val.replace(',', '.'));
    if (t > 0 && p > 0) {
      setLiters((t / p).toFixed(2));
    }
  }

  function handleLitersChange(val: string) {
    setLiters(val);
    const l = Number(val.replace(',', '.'));
    const p = Number(pricePerLiter.replace(',', '.'));
    const t = Number(totalAmount.replace(',', '.'));
    if (l > 0 && p > 0) {
      setTotalAmount((l * p).toFixed(2));
    } else if (l > 0 && t > 0) {
      setPricePerLiter((t / l).toFixed(3));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const odoVal = Number(odometer.replace(',', '.'));
    const totalVal = Number(totalAmount.replace(',', '.'));
    const priceVal = Number(pricePerLiter.replace(',', '.'));
    const litersVal = Number(liters.replace(',', '.'));

    if (!Number.isFinite(odoVal) || odoVal <= 0) {
      setError('Informe o hodômetro atual do carro.');
      return;
    }
    if (!Number.isFinite(totalVal) || totalVal <= 0) {
      setError('Informe o valor total abastecido.');
      return;
    }
    if (!Number.isFinite(priceVal) || priceVal <= 0 || !Number.isFinite(litersVal) || litersVal <= 0) {
      setError('Informe o preço por litro (ou os litros abastecidos).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onConfirm({
        refueled_at: new Date(refueledAt).toISOString(),
        odometer: odoVal,
        fuel_type: fuelType,
        total_amount: Number(totalVal.toFixed(2)),
        price_per_liter: Number(priceVal.toFixed(3)),
        liters: Number(litersVal.toFixed(3)),
        full_tank: fullTank,
        station_name: stationName.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar abastecimento.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom max-h-[94dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Registrar Abastecimento</h2>
            <p className="text-xs text-slate-400">
              Usado para calcular seu km/L real e o custo por km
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
          {/* Tipo de combustível */}
          <div className="grid grid-cols-4 gap-1.5">
            {FUEL_TYPES.map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => setFuelType(ft)}
                className={`py-2 rounded-xl text-xs font-semibold border transition ${
                  fuelType === ft
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {FUEL_LABELS[ft]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hodômetro (km) *
              </label>
              <div className="relative">
                <Gauge className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  required
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  placeholder="84310"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-3 text-base font-bold text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Valor Pago (R$) *
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                required
                autoFocus
                value={totalAmount}
                onChange={(e) => handleTotalChange(e.target.value)}
                placeholder="150,00"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-3 text-base font-bold text-amber-300 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Preço / Litro (R$) *
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.001"
                required
                value={pricePerLiter}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="6,09"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Litros (calculado auto)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                required
                value={liters}
                onChange={(e) => handleLitersChange(e.target.value)}
                placeholder="24,63"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Toggle Tanque Cheio */}
          <button
            type="button"
            onClick={() => setFullTank((v) => !v)}
            className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
              fullTank
                ? 'bg-emerald-500/10 border-emerald-500/40'
                : 'bg-slate-950 border-slate-800'
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Completei o tanque
              </p>
              <p className="text-[11px] text-slate-400">
                {fullTank
                  ? 'Permite calcular o consumo exato (km/L) desde o último tanque cheio.'
                  : 'Abastecimento parcial — os litros serão acumulados até você encher o tanque.'}
              </p>
            </div>
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ml-3 ${
                fullTank
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-transparent'
              }`}
            >
              <Check className="w-4 h-4" strokeWidth={3} />
            </div>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Data / hora
              </label>
              <input
                type="datetime-local"
                value={refueledAt}
                onChange={(e) => setRefueledAt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Posto (opcional)
              </label>
              <input
                type="text"
                value={stationName}
                onChange={(e) => setStationName(e.target.value)}
                placeholder="Ex: Shell Av. Brasil"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Aditivada, promoção no app do posto..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            />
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
                <Fuel className="w-5 h-5" />
                Salvar Abastecimento
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
