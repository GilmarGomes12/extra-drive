import { useState } from 'react';
import {
  Fuel,
  Plus,
  Trash2,
  CheckCircle2,
  CircleDot,
  Gauge,
  Info,
} from 'lucide-react';
import {
  FUEL_LABELS,
  formatCurrency,
  formatDateBR,
  formatNumber,
} from '../lib/calculations';
import type { FuelType, RefuelSummary } from '../types';

interface RefuelsPageProps {
  refuelSummary: RefuelSummary;
  defaultKmPerLiter: number;
  onOpenRefuel: () => void;
  onDeleteRefuel: (id: string) => Promise<void>;
}

export function RefuelsPage({
  refuelSummary,
  defaultKmPerLiter,
  onOpenRefuel,
  onDeleteRefuel,
}: RefuelsPageProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const fuelTypesWithData = (
    Object.keys(refuelSummary.byFuelType) as FuelType[]
  ).filter((ft) => refuelSummary.byFuelType[ft].count > 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Abastecimentos</h1>
          <p className="text-xs text-slate-400">
            Histórico de combustível e consumo real do carro
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRefuel}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition"
        >
          <Plus className="w-4 h-4" strokeWidth={2.8} />
          Abastecer
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
          <p className="text-[11px] text-slate-400">Média Real</p>
          <p className="text-base font-bold text-amber-300 mt-1">
            {formatNumber(
              refuelSummary.overallAvgKmPerLiter ?? defaultKmPerLiter,
              2
            )}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            km/L {refuelSummary.overallAvgKmPerLiter ? '(medido)' : '(padrão)'}
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
          <p className="text-[11px] text-slate-400">Total Gasto</p>
          <p className="text-base font-bold text-slate-100 mt-1">
            {formatCurrency(refuelSummary.totalSpent)}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {formatNumber(refuelSummary.totalLiters, 1)} L
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
          <p className="text-[11px] text-slate-400">Último Litro</p>
          <p className="text-base font-bold text-emerald-400 mt-1">
            {refuelSummary.latestFuelPrice
              ? formatCurrency(refuelSummary.latestFuelPrice)
              : '--'}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {refuelSummary.entries.length} registros
          </p>
        </div>
      </div>

      {/* Explicação útil se ainda não fechou ciclo tanque cheio -> tanque cheio */}
      {!refuelSummary.overallAvgKmPerLiter && (
        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-start gap-2.5 text-xs text-sky-200/90">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <p>
            Para calcular o <strong>km/L real</strong>, registre pelo menos{' '}
            <strong>2 abastecimentos com "Completei o tanque"</strong>. Abastecimentos
            parciais no meio são acumulados automaticamente sem distorcer a média!
          </p>
        </div>
      )}

      {/* Comparativo Gasolina vs Etanol (quando houver dados) */}
      {fuelTypesWithData.length > 0 && (
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Comparativo por Combustível
          </h2>
          <div className="space-y-2">
            {fuelTypesWithData.map((ft) => {
              const info = refuelSummary.byFuelType[ft];
              return (
                <div
                  key={ft}
                  className="flex items-center justify-between bg-slate-950/80 border border-slate-800/80 rounded-xl px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-100">{FUEL_LABELS[ft]}</p>
                    <p className="text-[11px] text-slate-500">
                      Média {formatCurrency(info.avgPrice)}/L • {info.count}x
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-amber-300">
                      {info.avgKmPerLiter
                        ? `${formatNumber(info.avgKmPerLiter, 2)} km/L`
                        : 'Aguardando ciclo'}
                    </p>
                    {info.avgCostPerKm && (
                      <p className="text-[11px] text-emerald-400">
                        {formatCurrency(info.avgCostPerKm)} / km
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lista de abastecimentos */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
          Histórico
        </h2>

        {refuelSummary.entries.length === 0 ? (
          <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center">
            <Fuel className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">
              Nenhum abastecimento registrado
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Registre sua próxima ida ao posto para acompanhar o consumo real nas entregas.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {refuelSummary.entries.map((item) => (
              <div
                key={item.refuel.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        {formatDateBR(item.refuel.refueled_at)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-semibold text-amber-300">
                        {FUEL_LABELS[item.refuel.fuel_type]}
                      </span>
                      {item.refuel.full_tank ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Tanque cheio
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                          <CircleDot className="w-3 h-3" />
                          Parcial
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Gauge className="w-3 h-3 text-slate-500" />
                        {item.refuel.odometer.toLocaleString('pt-BR')} km
                      </span>
                      <span>
                        {formatNumber(item.refuel.liters, 2)} L ×{' '}
                        {formatCurrency(item.refuel.price_per_liter)}
                      </span>
                      {item.refuel.station_name && (
                        <span className="text-slate-500">{item.refuel.station_name}</span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-100">
                      {formatCurrency(item.refuel.total_amount)}
                    </p>
                    {item.kmPerLiter !== null && (
                      <p className="text-[11px] font-bold text-emerald-400">
                        {formatNumber(item.kmPerLiter, 2)} km/L
                      </p>
                    )}
                  </div>
                </div>

                {item.cycleKm !== null && item.costPerKm !== null && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                    <span>
                      Ciclo: <strong className="text-slate-200">{formatNumber(item.cycleKm, 1)} km</strong> rodados
                    </span>
                    <span>
                      Custo: <strong className="text-amber-300">{formatCurrency(item.costPerKm)}/km</strong>
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500 truncate">
                    {item.refuel.notes ?? ''}
                  </span>
                  {confirmId === item.refuel.id ? (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="text-slate-400"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null);
                          void onDeleteRefuel(item.refuel.id);
                        }}
                        className="text-rose-400 font-bold"
                      >
                        Confirmar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(item.refuel.id)}
                      className="text-slate-600 hover:text-rose-400 p-1 transition"
                      aria-label="Excluir abastecimento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
