import { useState } from 'react';
import {
  X,
  Trash2,
  MapPin,
  Clock,
  Gauge,
  Package,
  ExternalLink,
  Fuel,
  Wrench,
  Receipt,
} from 'lucide-react';
import {
  formatCurrency,
  formatDateBR,
  formatDuration,
  formatNumber,
  formatTimeBR,
} from '../lib/calculations';
import type { ShiftMetrics } from '../types';

interface ShiftDetailModalProps {
  metrics: ShiftMetrics;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
}

export function ShiftDetailModal({
  metrics,
  onClose,
  onDelete,
}: ShiftDetailModalProps) {
  const { shift } = metrics;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(shift.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom max-h-[92dvh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-100">
                Turno de {formatDateBR(shift.started_at)}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  metrics.verdict === 'great'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : metrics.verdict === 'warning'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {metrics.verdict === 'great'
                  ? 'Compensou'
                  : metrics.verdict === 'warning'
                  ? 'No limite'
                  : 'Abaixo da meta'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {formatTimeBR(shift.started_at)} →{' '}
              {shift.ended_at ? formatTimeBR(shift.ended_at) : '--:--'} (
              {formatDuration(metrics.durationHours)})
              {shift.region ? ` • ${shift.region}` : ''}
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

        {/* KPIs principais */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 text-center">
            <p className="text-[11px] text-slate-400">Lucro Real</p>
            <p
              className={`text-base font-bold mt-0.5 ${
                metrics.realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatCurrency(metrics.realProfit)}
            </p>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 text-center">
            <p className="text-[11px] text-slate-400">Ganho / Hora</p>
            <p className="text-base font-bold text-amber-300 mt-0.5">
              {formatCurrency(metrics.netHourlyRate)}/h
            </p>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 text-center">
            <p className="text-[11px] text-slate-400">Distância</p>
            <p className="text-base font-bold text-slate-100 mt-0.5">
              {formatNumber(metrics.distanceKm, 1)} km
            </p>
          </div>
        </div>

        {/* Detalhamento financeiro */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-2.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Demonstrativo Financeiro
          </p>
          <div className="flex justify-between">
            <span className="text-slate-300">Receita Bruta (Mercado Livre)</span>
            <span className="font-bold text-emerald-300">
              +{formatCurrency(shift.gross_earnings)}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5 text-amber-400" />
              Combustível ({formatNumber(metrics.estimatedLiters, 2)} L @{' '}
              {formatNumber(metrics.kmPerLiterUsed, 1)} km/L)
            </span>
            <span className="text-rose-300 font-medium">
              -{formatCurrency(metrics.estimatedFuelCost)}
            </span>
          </div>
          {metrics.extraExpenses > 0 && (
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-sky-400" />
                Gastos avulsos (pedágio/lanche/estac.)
              </span>
              <span className="text-rose-300 font-medium">
                -{formatCurrency(metrics.extraExpenses)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-slate-800/80">
            <span className="text-slate-300 font-medium">Lucro no Bolso (Caixa)</span>
            <span className="font-bold text-slate-100">
              {formatCurrency(metrics.cashProfit)}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-slate-400" />
              Provisão desgaste ({formatCurrency(metrics.maintenanceRateUsed)}/km)
            </span>
            <span className="text-amber-300 font-medium">
              -{formatCurrency(metrics.maintenanceCost)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-800">
            <span className="text-slate-100 font-bold">Lucro Líquido Real</span>
            <span
              className={`font-bold ${
                metrics.realProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatCurrency(metrics.realProfit)}
            </span>
          </div>
        </div>

        {/* Métricas operacionais */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex items-center gap-2.5">
            <Gauge className="w-4 h-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-slate-500">Hodômetro</p>
              <p className="font-semibold text-slate-200">
                {shift.odometer_start} → {shift.odometer_end ?? '-'} km
              </p>
            </div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-slate-500">Receita / Custo km</p>
              <p className="font-semibold text-slate-200">
                {formatCurrency(metrics.revenuePerKm)} / {formatCurrency(metrics.costPerKm)}
              </p>
            </div>
          </div>
          {shift.packages_count !== null && (
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex items-center gap-2.5 col-span-2">
              <Package className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-slate-500">Pacotes</p>
                <p className="font-semibold text-slate-200">
                  {shift.packages_count} entregues
                  {shift.returned_packages > 0
                    ? ` (${shift.returned_packages} devolvidos)`
                    : ''}
                  {metrics.earningsPerPackage !== null
                    ? ` • ${formatCurrency(metrics.earningsPerPackage)}/pacote`
                    : ''}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pontos GPS */}
        {(shift.start_lat || shift.region_lat || shift.end_lat) && (
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-2 text-xs">
            <p className="font-semibold text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              Pontos GPS registrados
            </p>
            {shift.start_lat && shift.start_lng && (
              <a
                href={`https://maps.google.com/?q=${shift.start_lat},${shift.start_lng}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between text-slate-300 hover:text-amber-300"
              >
                <span className="truncate">
                  Início: {shift.start_address ?? `${shift.start_lat.toFixed(4)}, ${shift.start_lng.toFixed(4)}`}
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
              </a>
            )}
            {shift.end_lat && shift.end_lng && (
              <a
                href={`https://maps.google.com/?q=${shift.end_lat},${shift.end_lng}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between text-slate-300 hover:text-amber-300"
              >
                <span className="truncate">
                  Fim: {shift.end_address ?? `${shift.end_lat.toFixed(4)}, ${shift.end_lng.toFixed(4)}`}
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
              </a>
            )}
          </div>
        )}

        {shift.notes && (
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-300">
            <p className="text-slate-500 mb-1">Observações</p>
            <p>{shift.notes}</p>
          </div>
        )}

        {/* Excluir turno */}
        <div className="pt-2 border-t border-slate-800">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full py-2.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Trash2 className="w-4 h-4" />
              Excluir este turno
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                {deleting ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
