import type {
  FuelType,
  FuelTypeStats,
  Refuel,
  RefuelEntryMetrics,
  RefuelSummary,
  Shift,
  ShiftMetrics,
  UserSettings,
} from '../types';

export const DEFAULT_SETTINGS: UserSettings = {
  vehicle_name: 'Meu Carro',
  default_km_per_liter: 10.0,
  default_fuel_price: 6.0,
  default_fuel_type: 'gasolina',
  maintenance_cost_per_km: 0.25,
  include_maintenance_in_profit: true,
  hourly_goal: 30.0,
};

export const FUEL_LABELS: Record<FuelType, string> = {
  gasolina: 'Gasolina',
  etanol: 'Etanol',
  gnv: 'GNV',
  diesel: 'Diesel',
};

export function computeRefuelSummary(refuels: Refuel[]): RefuelSummary {
  const sortedAsc = [...refuels].sort((a, b) => {
    if (a.odometer !== b.odometer) return a.odometer - b.odometer;
    return new Date(a.refueled_at).getTime() - new Date(b.refueled_at).getTime();
  });

  const cycleById = new Map<
    string,
    { kmPerLiter: number; cycleKm: number; cycleLiters: number; costPerKm: number }
  >();

  let totalCycleKm = 0;
  let totalCycleLiters = 0;
  const cycleByFuel: Record<FuelType, { km: number; liters: number; cost: number }> = {
    gasolina: { km: 0, liters: 0, cost: 0 },
    etanol: { km: 0, liters: 0, cost: 0 },
    gnv: { km: 0, liters: 0, cost: 0 },
    diesel: { km: 0, liters: 0, cost: 0 },
  };

  let lastFullIndex = -1;
  for (let i = 0; i < sortedAsc.length; i++) {
    const current = sortedAsc[i];
    if (!current.full_tank) continue;

    if (lastFullIndex !== -1) {
      const prevFull = sortedAsc[lastFullIndex];
      const cycleKm = current.odometer - prevFull.odometer;
      let cycleLiters = 0;
      let cycleCost = 0;

      for (let j = lastFullIndex + 1; j <= i; j++) {
        cycleLiters += Number(sortedAsc[j].liters) || 0;
        cycleCost += Number(sortedAsc[j].total_amount) || 0;
      }

      if (cycleKm > 0 && cycleLiters > 0) {
        const kmPerLiter = cycleKm / cycleLiters;
        if (kmPerLiter > 1 && kmPerLiter < 60) {
          const costPerKm = cycleCost / cycleKm;
          cycleById.set(current.id, { kmPerLiter, cycleKm, cycleLiters, costPerKm });
          totalCycleKm += cycleKm;
          totalCycleLiters += cycleLiters;
          cycleByFuel[current.fuel_type].km += cycleKm;
          cycleByFuel[current.fuel_type].liters += cycleLiters;
          cycleByFuel[current.fuel_type].cost += cycleCost;
        }
      }
    }

    lastFullIndex = i;
  }

  const byDateDesc = [...refuels].sort(
    (a, b) => new Date(b.refueled_at).getTime() - new Date(a.refueled_at).getTime()
  );

  const entries: RefuelEntryMetrics[] = byDateDesc.map((refuel) => {
    const cycle = cycleById.get(refuel.id);
    return {
      refuel,
      kmPerLiter: cycle?.kmPerLiter ?? null,
      cycleKm: cycle?.cycleKm ?? null,
      cycleLiters: cycle?.cycleLiters ?? null,
      costPerKm: cycle?.costPerKm ?? null,
    };
  });

  const byFuelType = (['gasolina', 'etanol', 'gnv', 'diesel'] as FuelType[]).reduce(
    (acc, ft) => {
      const list = refuels.filter((r) => r.fuel_type === ft);
      const totalSpent = list.reduce((s, r) => s + Number(r.total_amount || 0), 0);
      const totalLiters = list.reduce((s, r) => s + Number(r.liters || 0), 0);
      const c = cycleByFuel[ft];
      acc[ft] = {
        count: list.length,
        totalSpent,
        totalLiters,
        avgPrice: totalLiters > 0 ? totalSpent / totalLiters : 0,
        avgKmPerLiter: c.liters > 0 ? c.km / c.liters : null,
        avgCostPerKm: c.km > 0 ? c.cost / c.km : null,
      };
      return acc;
    },
    {} as Record<FuelType, FuelTypeStats>
  );

  const totalSpent = refuels.reduce((s, r) => s + Number(r.total_amount || 0), 0);
  const totalLiters = refuels.reduce((s, r) => s + Number(r.liters || 0), 0);

  return {
    entries,
    overallAvgKmPerLiter: totalCycleLiters > 0 ? totalCycleKm / totalCycleLiters : null,
    latestFuelPrice: byDateDesc[0] ? Number(byDateDesc[0].price_per_liter) : null,
    totalSpent,
    totalLiters,
    byFuelType,
  };
}

export function computeShiftMetrics(
  shift: Shift,
  settings: UserSettings,
  fallbackKmPerLiter: number,
  fallbackFuelPrice: number
): ShiftMetrics {
  const distanceKm =
    shift.odometer_end !== null
      ? Math.max(0, Number(shift.odometer_end) - Number(shift.odometer_start))
      : 0;

  const startMs = new Date(shift.started_at).getTime();
  const endMs = shift.ended_at ? new Date(shift.ended_at).getTime() : Date.now();
  const durationHours = Math.max(0.02, (endMs - startMs) / 3_600_000);

  const kmPerLiterUsed = Number(shift.fuel_km_per_liter_used ?? fallbackKmPerLiter ?? 10);
  const fuelPriceUsed = Number(shift.fuel_price_used ?? fallbackFuelPrice ?? 6);
  const maintenanceRateUsed = Number(
    shift.maintenance_rate_used ?? settings.maintenance_cost_per_km ?? 0
  );

  const estimatedLiters = kmPerLiterUsed > 0 ? distanceKm / kmPerLiterUsed : 0;
  const estimatedFuelCost = estimatedLiters * fuelPriceUsed;
  const extraExpenses =
    Number(shift.tolls_expense || 0) +
    Number(shift.parking_expense || 0) +
    Number(shift.food_expense || 0) +
    Number(shift.other_expense || 0);
  const maintenanceCost = distanceKm * maintenanceRateUsed;

  const gross = Number(shift.gross_earnings || 0);
  const cashProfit = gross - estimatedFuelCost - extraExpenses;
  const realProfit = cashProfit - maintenanceCost;
  const effectiveProfit = settings.include_maintenance_in_profit ? realProfit : cashProfit;
  const netHourlyRate = effectiveProfit / durationHours;

  const totalCostConsidered =
    estimatedFuelCost +
    extraExpenses +
    (settings.include_maintenance_in_profit ? maintenanceCost : 0);

  const revenuePerKm = distanceKm > 0 ? gross / distanceKm : 0;
  const costPerKm = distanceKm > 0 ? totalCostConsidered / distanceKm : 0;
  const earningsPerPackage =
    shift.packages_count && shift.packages_count > 0 ? gross / shift.packages_count : null;

  let verdict: ShiftMetrics['verdict'] = 'bad';
  if (effectiveProfit > 0 && netHourlyRate >= settings.hourly_goal) {
    verdict = 'great';
  } else if (effectiveProfit > 0 && netHourlyRate >= settings.hourly_goal * 0.75) {
    verdict = 'warning';
  }

  return {
    shift,
    distanceKm,
    durationHours,
    kmPerLiterUsed,
    fuelPriceUsed,
    maintenanceRateUsed,
    estimatedLiters,
    estimatedFuelCost,
    extraExpenses,
    maintenanceCost,
    cashProfit,
    realProfit,
    effectiveProfit,
    netHourlyRate,
    revenuePerKm,
    costPerKm,
    earningsPerPackage,
    verdict,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value: number, decimals = 1): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDuration(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function formatDateBR(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  }).format(new Date(iso));
}

export function formatTimeBR(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
