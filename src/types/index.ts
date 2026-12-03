export type FuelType = 'gasolina' | 'etanol' | 'gnv' | 'diesel';

export type ShiftStatus = 'active' | 'completed';

export type ActiveTab = 'home' | 'refuels' | 'dashboard' | 'settings';

export type PeriodFilter = '7d' | '30d' | 'month' | 'all';

export interface UserSettings {
  vehicle_name: string;
  default_km_per_liter: number;
  default_fuel_price: number;
  default_fuel_type: FuelType;
  maintenance_cost_per_km: number;
  include_maintenance_in_profit: boolean;
  hourly_goal: number;
}

export interface Shift {
  id: string;
  status: ShiftStatus;
  started_at: string;
  ended_at: string | null;
  odometer_start: number;
  odometer_end: number | null;
  gross_earnings: number;
  packages_count: number | null;
  returned_packages: number;
  region: string | null;
  tolls_expense: number;
  parking_expense: number;
  food_expense: number;
  other_expense: number;
  start_lat: number | null;
  start_lng: number | null;
  start_address: string | null;
  region_lat: number | null;
  region_lng: number | null;
  end_lat: number | null;
  end_lng: number | null;
  end_address: string | null;
  fuel_km_per_liter_used: number | null;
  fuel_price_used: number | null;
  maintenance_rate_used: number | null;
  notes: string | null;
  created_at?: string;
}

export interface Refuel {
  id: string;
  refueled_at: string;
  odometer: number;
  fuel_type: FuelType;
  total_amount: number;
  price_per_liter: number;
  liters: number;
  full_tank: boolean;
  station_name: string | null;
  notes: string | null;
  created_at?: string;
}

export interface ShiftMetrics {
  shift: Shift;
  distanceKm: number;
  durationHours: number;
  kmPerLiterUsed: number;
  fuelPriceUsed: number;
  maintenanceRateUsed: number;
  estimatedLiters: number;
  estimatedFuelCost: number;
  extraExpenses: number;
  maintenanceCost: number;
  cashProfit: number;
  realProfit: number;
  effectiveProfit: number;
  netHourlyRate: number;
  revenuePerKm: number;
  costPerKm: number;
  earningsPerPackage: number | null;
  verdict: 'great' | 'warning' | 'bad';
}

export interface RefuelEntryMetrics {
  refuel: Refuel;
  kmPerLiter: number | null;
  cycleKm: number | null;
  cycleLiters: number | null;
  costPerKm: number | null;
}

export interface FuelTypeStats {
  count: number;
  totalSpent: number;
  totalLiters: number;
  avgPrice: number;
  avgKmPerLiter: number | null;
  avgCostPerKm: number | null;
}

export interface RefuelSummary {
  entries: RefuelEntryMetrics[];
  overallAvgKmPerLiter: number | null;
  latestFuelPrice: number | null;
  totalSpent: number;
  totalLiters: number;
  byFuelType: Record<FuelType, FuelTypeStats>;
}

export interface GeoLocationResult {
  lat: number;
  lng: number;
  region: string | null;
  address: string | null;
}
