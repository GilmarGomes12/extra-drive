import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS } from '../lib/calculations';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { FuelType, Refuel, Shift, UserSettings } from '../types';

const LS_KEYS = {
  settings: 'extradrive_settings_v1',
  shifts: 'extradrive_shifts_v1',
  refuels: 'extradrive_refuels_v1',
};

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeShift(row: Record<string, unknown>): Shift {
  return {
    id: String(row.id),
    status: (row.status as Shift['status']) || 'completed',
    started_at: String(row.started_at),
    ended_at: row.ended_at ? String(row.ended_at) : null,
    odometer_start: Number(row.odometer_start || 0),
    odometer_end: row.odometer_end != null ? Number(row.odometer_end) : null,
    gross_earnings: Number(row.gross_earnings || 0),
    packages_count: row.packages_count != null ? Number(row.packages_count) : null,
    returned_packages: Number(row.returned_packages || 0),
    region: row.region ? String(row.region) : null,
    tolls_expense: Number(row.tolls_expense || 0),
    parking_expense: Number(row.parking_expense || 0),
    food_expense: Number(row.food_expense || 0),
    other_expense: Number(row.other_expense || 0),
    start_lat: row.start_lat != null ? Number(row.start_lat) : null,
    start_lng: row.start_lng != null ? Number(row.start_lng) : null,
    start_address: row.start_address ? String(row.start_address) : null,
    region_lat: row.region_lat != null ? Number(row.region_lat) : null,
    region_lng: row.region_lng != null ? Number(row.region_lng) : null,
    end_lat: row.end_lat != null ? Number(row.end_lat) : null,
    end_lng: row.end_lng != null ? Number(row.end_lng) : null,
    end_address: row.end_address ? String(row.end_address) : null,
    fuel_km_per_liter_used:
      row.fuel_km_per_liter_used != null ? Number(row.fuel_km_per_liter_used) : null,
    fuel_price_used: row.fuel_price_used != null ? Number(row.fuel_price_used) : null,
    maintenance_rate_used:
      row.maintenance_rate_used != null ? Number(row.maintenance_rate_used) : null,
    notes: row.notes ? String(row.notes) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function normalizeRefuel(row: Record<string, unknown>): Refuel {
  return {
    id: String(row.id),
    refueled_at: String(row.refueled_at),
    odometer: Number(row.odometer || 0),
    fuel_type: (row.fuel_type as FuelType) || 'gasolina',
    total_amount: Number(row.total_amount || 0),
    price_per_liter: Number(row.price_per_liter || 0),
    liters: Number(row.liters || 0),
    full_tank: Boolean(row.full_tank),
    station_name: row.station_name ? String(row.station_name) : null,
    notes: row.notes ? String(row.notes) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; code?: unknown; details?: unknown };
    const msg = typeof obj.message === 'string' ? obj.message : '';
    const code = typeof obj.code === 'string' ? `[${obj.code}] ` : '';
    if (msg) return `${code}${msg}`;
  }
  return fallback;
}

export function useAppData() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isSupabaseConfigured);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(() =>
    isSupabaseConfigured ? DEFAULT_SETTINGS : loadLocal(LS_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [shifts, setShifts] = useState<Shift[]>(() =>
    isSupabaseConfigured ? [] : loadLocal(LS_KEYS.shifts, [])
  );
  const [refuels, setRefuels] = useState<Refuel[]>(() =>
    isSupabaseConfigured ? [] : loadLocal(LS_KEYS.refuels, [])
  );

  const isCloudMode = isSupabaseConfigured;
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!isCloudMode || !supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setAuthReady(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setAuthReady(true);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [isCloudMode]);

  const refreshData = useCallback(async () => {
    if (!isCloudMode || !supabase || !userId) return;
    setLoading(true);
    setError(null);
    try {
      const [settingsRes, shiftsRes, refuelsRes] = await Promise.all([
        supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
        supabase
          .from('shifts')
          .select('*')
          .eq('user_id', userId)
          .order('started_at', { ascending: false }),
        supabase
          .from('refuels')
          .select('*')
          .eq('user_id', userId)
          .order('refueled_at', { ascending: false }),
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (shiftsRes.error) throw shiftsRes.error;
      if (refuelsRes.error) throw refuelsRes.error;

      if (settingsRes.data) {
        setSettings({
          vehicle_name: settingsRes.data.vehicle_name,
          default_km_per_liter: Number(settingsRes.data.default_km_per_liter),
          default_fuel_price: Number(settingsRes.data.default_fuel_price),
          default_fuel_type: settingsRes.data.default_fuel_type,
          maintenance_cost_per_km: Number(settingsRes.data.maintenance_cost_per_km),
          include_maintenance_in_profit: Boolean(
            settingsRes.data.include_maintenance_in_profit
          ),
          hourly_goal: Number(settingsRes.data.hourly_goal),
        });
      } else {
        const { error: insertSettingsErr } = await supabase
          .from('user_settings')
          .upsert({ user_id: userId, ...DEFAULT_SETTINGS }, { onConflict: 'user_id' });
        if (insertSettingsErr) throw insertSettingsErr;
        setSettings(DEFAULT_SETTINGS);
      }

      setShifts((shiftsRes.data ?? []).map((r) => normalizeShift(r)));
      setRefuels((refuelsRes.data ?? []).map((r) => normalizeRefuel(r)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar dados do Supabase.'));
    } finally {
      setLoading(false);
    }
  }, [isCloudMode, userId]);

  useEffect(() => {
    if (isCloudMode && userId) {
      void refreshData();
    }
  }, [isCloudMode, userId, refreshData]);

  useEffect(() => {
    if (!isCloudMode) saveLocal(LS_KEYS.settings, settings);
  }, [isCloudMode, settings]);

  useEffect(() => {
    if (!isCloudMode) saveLocal(LS_KEYS.shifts, shifts);
  }, [isCloudMode, shifts]);

  useEffect(() => {
    if (!isCloudMode) saveLocal(LS_KEYS.refuels, refuels);
  }, [isCloudMode, refuels]);

  const updateSettings = async (patch: Partial<UserSettings>) => {
    const next: UserSettings = { ...settings, ...patch };
    setSettings(next);
    if (isCloudMode && supabase && userId) {
      const { error: err } = await supabase
        .from('user_settings')
        .upsert({ user_id: userId, ...next });
      if (err) throw err;
    }
  };

  const startShift = async (payload: {
    odometer_start: number;
    started_at: string;
    start_lat: number | null;
    start_lng: number | null;
    start_address: string | null;
    region: string | null;
  }) => {
    const base: Omit<Shift, 'id'> = {
      status: 'active',
      started_at: payload.started_at,
      ended_at: null,
      odometer_start: payload.odometer_start,
      odometer_end: null,
      gross_earnings: 0,
      packages_count: null,
      returned_packages: 0,
      region: payload.region,
      tolls_expense: 0,
      parking_expense: 0,
      food_expense: 0,
      other_expense: 0,
      start_lat: payload.start_lat,
      start_lng: payload.start_lng,
      start_address: payload.start_address,
      region_lat: null,
      region_lng: null,
      end_lat: null,
      end_lng: null,
      end_address: null,
      fuel_km_per_liter_used: null,
      fuel_price_used: null,
      maintenance_rate_used: null,
      notes: null,
    };

    if (isCloudMode && supabase && userId) {
      const { data, error: err } = await supabase
        .from('shifts')
        .insert({ user_id: userId, ...base })
        .select('*')
        .single();
      if (err) throw err;
      setShifts((prev) => [normalizeShift(data), ...prev]);
      return;
    }

    const local: Shift = {
      ...base,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    setShifts((prev) => [local, ...prev]);
  };

  const updateActiveShiftRegion = async (
    shiftId: string,
    payload: { region: string; region_lat: number | null; region_lng: number | null }
  ) => {
    if (isCloudMode && supabase && userId) {
      const { data, error: err } = await supabase
        .from('shifts')
        .update(payload)
        .eq('id', shiftId)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (err) throw err;
      const updated = normalizeShift(data);
      setShifts((prev) => prev.map((s) => (s.id === shiftId ? updated : s)));
      return;
    }

    setShifts((prev) =>
      prev.map((s) => (s.id === shiftId ? { ...s, ...payload } : s))
    );
  };

  const endShift = async (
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
  ) => {
    const patch = { ...payload, status: 'completed' as const };
    if (isCloudMode && supabase && userId) {
      const { data, error: err } = await supabase
        .from('shifts')
        .update(patch)
        .eq('id', shiftId)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (err) throw err;
      const updated = normalizeShift(data);
      setShifts((prev) => prev.map((s) => (s.id === shiftId ? updated : s)));
      return;
    }

    setShifts((prev) =>
      prev.map((s) => (s.id === shiftId ? { ...s, ...patch } : s))
    );
  };

  const deleteShift = async (shiftId: string) => {
    if (isCloudMode && supabase && userId) {
      const { error: err } = await supabase
        .from('shifts')
        .delete()
        .eq('id', shiftId)
        .eq('user_id', userId);
      if (err) throw err;
    }
    setShifts((prev) => prev.filter((s) => s.id !== shiftId));
  };

  const addRefuel = async (payload: {
    refueled_at: string;
    odometer: number;
    fuel_type: FuelType;
    total_amount: number;
    price_per_liter: number;
    liters: number;
    full_tank: boolean;
    station_name: string | null;
    notes: string | null;
  }) => {
    if (isCloudMode && supabase && userId) {
      const { data, error: err } = await supabase
        .from('refuels')
        .insert({ user_id: userId, ...payload })
        .select('*')
        .single();
      if (err) throw err;
      const inserted = normalizeRefuel(data);
      setRefuels((prev) =>
        [inserted, ...prev].sort(
          (a, b) =>
            new Date(b.refueled_at).getTime() - new Date(a.refueled_at).getTime()
        )
      );
      return;
    }

    const local: Refuel = {
      ...payload,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    setRefuels((prev) =>
      [local, ...prev].sort(
        (a, b) =>
          new Date(b.refueled_at).getTime() - new Date(a.refueled_at).getTime()
      )
    );
  };

  const deleteRefuel = async (refuelId: string) => {
    if (isCloudMode && supabase && userId) {
      const { error: err } = await supabase
        .from('refuels')
        .delete()
        .eq('id', refuelId)
        .eq('user_id', userId);
      if (err) throw err;
    }
    setRefuels((prev) => prev.filter((r) => r.id !== refuelId));
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setShifts([]);
      setRefuels([]);
      setSettings(DEFAULT_SETTINGS);
    }
  };

  return {
    isCloudMode,
    session,
    authReady,
    loading,
    error,
    settings,
    shifts,
    refuels,
    refreshData,
    updateSettings,
    startShift,
    updateActiveShiftRegion,
    endShift,
    deleteShift,
    addRefuel,
    deleteRefuel,
    signOut,
  };
}
