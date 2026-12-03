import { useMemo, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useAppData } from './hooks/useAppData';
import { computeRefuelSummary, computeShiftMetrics } from './lib/calculations';
import { supabaseConfigError } from './lib/supabase';
import { AuthScreen } from './components/AuthScreen';
import { Layout } from './components/Layout';
import { StartShiftModal } from './components/StartShiftModal';
import { EndShiftModal } from './components/EndShiftModal';
import { RefuelModal } from './components/RefuelModal';
import { ShiftDetailModal } from './components/ShiftDetailModal';
import { HomePage } from './pages/HomePage';
import { RefuelsPage } from './pages/RefuelsPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import type { ActiveTab, ShiftMetrics } from './types';

export function App() {
  const {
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
  } = useAppData();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [showStartModal, setShowStartModal] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [showRefuelModal, setShowRefuelModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState<ShiftMetrics | null>(null);

  const refuelSummary = useMemo(
    () => computeRefuelSummary(refuels),
    [refuels]
  );

  const effectiveKmPerLiter =
    refuelSummary.overallAvgKmPerLiter ?? settings.default_km_per_liter;
  const effectiveFuelPrice =
    refuelSummary.latestFuelPrice ?? settings.default_fuel_price;

  const activeShift = useMemo(
    () => shifts.find((s) => s.status === 'active') ?? null,
    [shifts]
  );

  const completedShiftMetrics = useMemo(
    () =>
      shifts
        .filter((s) => s.status === 'completed')
        .map((s) =>
          computeShiftMetrics(
            s,
            settings,
            effectiveKmPerLiter,
            effectiveFuelPrice
          )
        ),
    [shifts, settings, effectiveKmPerLiter, effectiveFuelPrice]
  );

  // Último hodômetro conhecido (entre turnos e abastecimentos) para agilizar digitação
  const suggestedOdometer = useMemo(() => {
    const candidates: number[] = [];
    for (const s of shifts) {
      if (s.odometer_end) candidates.push(s.odometer_end);
      candidates.push(s.odometer_start);
    }
    for (const r of refuels) {
      candidates.push(r.odometer);
    }
    return candidates.length > 0 ? Math.max(...candidates) : null;
  }, [shifts, refuels]);

  // Resumo dos últimos 30 dias para a Home
  const monthSummary = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
    const recent = completedShiftMetrics.filter(
      (m) => new Date(m.shift.started_at).getTime() >= cutoff
    );
    const realProfit = recent.reduce((acc, m) => acc + m.realProfit, 0);
    const cashProfit = recent.reduce((acc, m) => acc + m.cashProfit, 0);
    const totalHours = recent.reduce((acc, m) => acc + m.durationHours, 0);
    const totalKm = recent.reduce((acc, m) => acc + m.distanceKm, 0);
    const eff = settings.include_maintenance_in_profit ? realProfit : cashProfit;
    return {
      realProfit,
      cashProfit,
      avgHourlyRate: totalHours > 0 ? eff / totalHours : 0,
      totalKm,
      shiftsCount: recent.length,
    };
  }, [completedShiftMetrics, settings.include_maintenance_in_profit]);

  if (supabaseConfigError) {
    return (
      <div className="min-h-dvh bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-rose-400 font-bold">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>Configuração do Supabase inválida</span>
          </div>
          <p className="text-sm text-slate-300">{supabaseConfigError}</p>
          <p className="text-xs text-slate-400">
            Verifique em <strong>Vercel → Environment Variables</strong> se os valores de{' '}
            <code className="text-amber-300">VITE_SUPABASE_URL</code> e{' '}
            <code className="text-amber-300">VITE_SUPABASE_ANON_KEY</code> contêm apenas o valor
            (sem o nome da variável antes do sinal <code>=</code>).
          </p>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#090d16] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
      </div>
    );
  }

  if (isCloudMode && !session) {
    return <AuthScreen />;
  }

  return (
    <Layout
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      vehicleName={settings.vehicle_name}
      isCloudMode={isCloudMode}
      userEmail={session?.user?.email ?? null}
      hasActiveShift={Boolean(activeShift)}
      onRefresh={() => void refreshData()}
      onSignOut={() => void signOut()}
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {loading && shifts.length === 0 && refuels.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
          <span className="text-xs">Carregando seus dados...</span>
        </div>
      ) : (
        <>
          {activeTab === 'home' && (
            <HomePage
              activeShift={activeShift}
              recentShifts={completedShiftMetrics.slice(0, 15)}
              monthSummary={monthSummary}
              effectiveKmPerLiter={effectiveKmPerLiter}
              hasMeasuredKmPerLiter={refuelSummary.overallAvgKmPerLiter !== null}
              settings={settings}
              onOpenStartShift={() => setShowStartModal(true)}
              onOpenEndShift={() => setShowEndModal(true)}
              onOpenRefuel={() => setShowRefuelModal(true)}
              onSelectShift={(m) => setSelectedShift(m)}
              onCaptureActiveRegion={updateActiveShiftRegion}
              onCancelActiveShift={deleteShift}
            />
          )}

          {activeTab === 'refuels' && (
            <RefuelsPage
              refuelSummary={refuelSummary}
              defaultKmPerLiter={settings.default_km_per_liter}
              onOpenRefuel={() => setShowRefuelModal(true)}
              onDeleteRefuel={deleteRefuel}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              shiftMetrics={completedShiftMetrics}
              refuelSummary={refuelSummary}
              settings={settings}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              settings={settings}
              isCloudMode={isCloudMode}
              userEmail={session?.user?.email ?? null}
              onSave={updateSettings}
            />
          )}
        </>
      )}

      {/* Modais */}
      {showStartModal && (
        <StartShiftModal
          suggestedOdometer={suggestedOdometer}
          onClose={() => setShowStartModal(false)}
          onConfirm={startShift}
        />
      )}

      {showEndModal && activeShift && (
        <EndShiftModal
          shift={activeShift}
          settings={settings}
          effectiveKmPerLiter={effectiveKmPerLiter}
          effectiveFuelPrice={effectiveFuelPrice}
          onClose={() => setShowEndModal(false)}
          onConfirm={endShift}
        />
      )}

      {showRefuelModal && (
        <RefuelModal
          suggestedOdometer={suggestedOdometer}
          defaultFuelType={settings.default_fuel_type}
          defaultFuelPrice={effectiveFuelPrice}
          onClose={() => setShowRefuelModal(false)}
          onConfirm={addRefuel}
        />
      )}

      {selectedShift && (
        <ShiftDetailModal
          metrics={selectedShift}
          onClose={() => setSelectedShift(null)}
          onDelete={deleteShift}
        />
      )}
    </Layout>
  );
}

export default App;
