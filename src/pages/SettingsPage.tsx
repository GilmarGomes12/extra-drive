import { useEffect, useState, type FormEvent } from 'react';
import {
  Save,
  Check,
  Car,
  Wrench,
  Target,
  Fuel,
  Database,
  Loader2,
} from 'lucide-react';
import { FUEL_LABELS } from '../lib/calculations';
import type { FuelType, UserSettings } from '../types';

interface SettingsPageProps {
  settings: UserSettings;
  isCloudMode: boolean;
  userEmail: string | null;
  onSave: (patch: Partial<UserSettings>) => Promise<void>;
}

const FUEL_TYPES: FuelType[] = ['gasolina', 'etanol', 'gnv', 'diesel'];

export function SettingsPage({
  settings,
  isCloudMode,
  userEmail,
  onSave,
}: SettingsPageProps) {
  const [vehicleName, setVehicleName] = useState(settings.vehicle_name);
  const [defaultKmPerLiter, setDefaultKmPerLiter] = useState(
    String(settings.default_km_per_liter)
  );
  const [defaultFuelPrice, setDefaultFuelPrice] = useState(
    String(settings.default_fuel_price)
  );
  const [defaultFuelType, setDefaultFuelType] = useState<FuelType>(
    settings.default_fuel_type
  );
  const [maintenanceCost, setMaintenanceCost] = useState(
    String(settings.maintenance_cost_per_km)
  );
  const [includeMaintenance, setIncludeMaintenance] = useState(
    settings.include_maintenance_in_profit
  );
  const [hourlyGoal, setHourlyGoal] = useState(String(settings.hourly_goal));
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setVehicleName(settings.vehicle_name);
    setDefaultKmPerLiter(String(settings.default_km_per_liter));
    setDefaultFuelPrice(String(settings.default_fuel_price));
    setDefaultFuelType(settings.default_fuel_type);
    setMaintenanceCost(String(settings.maintenance_cost_per_km));
    setIncludeMaintenance(settings.include_maintenance_in_profit);
    setHourlyGoal(String(settings.hourly_goal));
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedToast(false);
    try {
      await onSave({
        vehicle_name: vehicleName.trim() || 'Meu Carro',
        default_km_per_liter: Math.max(
          1,
          Number(defaultKmPerLiter.replace(',', '.')) || 10
        ),
        default_fuel_price: Math.max(
          0.1,
          Number(defaultFuelPrice.replace(',', '.')) || 6
        ),
        default_fuel_type: defaultFuelType,
        maintenance_cost_per_km: Math.max(
          0,
          Number(maintenanceCost.replace(',', '.')) || 0
        ),
        include_maintenance_in_profit: includeMaintenance,
        hourly_goal: Math.max(1, Number(hourlyGoal.replace(',', '.')) || 30),
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Configurações</h1>
        <p className="text-xs text-slate-400">
          Parâmetros do carro, provisão de manutenção e meta de ganho
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Veículo */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-amber-400" />
            Veículo e Consumo Inicial
          </h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Nome do veículo
            </label>
            <input
              type="text"
              value={vehicleName}
              onChange={(e) => setVehicleName(e.target.value)}
              placeholder="Ex: Onix 1.0, HB20, Argo..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Combustível padrão
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {FUEL_TYPES.map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setDefaultFuelType(ft)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    defaultFuelType === ft
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  {FUEL_LABELS[ft]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                <Fuel className="w-3 h-3" />
                Consumo inicial (km/L)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={defaultKmPerLiter}
                onChange={(e) => setDefaultKmPerLiter(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Preço inicial (R$/L)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={defaultFuelPrice}
                onChange={(e) => setDefaultFuelPrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Estes valores só são usados antes de você registrar abastecimentos com tanque cheio. Depois o app usa o consumo real automaticamente.
          </p>
        </section>

        {/* Desgaste / Manutenção */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            Provisão de Desgaste do Carro
          </h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Reserva de manutenção por km rodado (R$/km)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={maintenanceCost}
              onChange={(e) => setMaintenanceCost(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Referência comum para carro popular em entregas: R$ 0,20 a R$ 0,35 por km (pneu, óleo, freio, revisão).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIncludeMaintenance((v) => !v)}
            className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition ${
              includeMaintenance
                ? 'bg-emerald-500/10 border-emerald-500/35'
                : 'bg-slate-950 border-slate-800'
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-slate-100">
                Descontar desgaste no indicador "Vale a Pena?"
              </p>
              <p className="text-[11px] text-slate-400">
                {includeMaintenance
                  ? 'Mostrando Lucro Real (recomendado para não se iludir).'
                  : 'Mostrando apenas Caixa Imediato (Receita − Combustível − Extras).'}
              </p>
            </div>
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ml-3 ${
                includeMaintenance
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-transparent'
              }`}
            >
              <Check className="w-4 h-4" strokeWidth={3} />
            </div>
          </button>
        </section>

        {/* Meta de ganho por hora */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-emerald-400" />
            Meta de Rentabilidade
          </h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Ganho líquido mínimo desejado por hora (R$/h)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="1"
              value={hourlyGoal}
              onChange={(e) => setHourlyGoal(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Usada para colorir seus turnos em verde (compensou), amarelo (no limite) ou vermelho (abaixo da meta).
            </p>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedToast ? (
            <>
              <Check className="w-4 h-4" />
              Configurações salvas!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Salvar Configurações
            </>
          )}
        </button>
      </form>

      {/* Status do Banco */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex items-start gap-3 text-xs">
        <Database className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-200">
            Armazenamento:{' '}
            {isCloudMode ? 'Supabase (Nuvem)' : 'Navegador (Modo Local)'}
          </p>
          {isCloudMode ? (
            <p className="text-slate-400">
              Conectado como <span className="text-slate-200">{userEmail}</span>. Seus dados
              sincronizam automaticamente entre iPhone, Android e PC.
            </p>
          ) : (
            <p className="text-slate-400">
              Para sincronizar entre iPhone, Android e PC, crie seu projeto gratuito no
              Supabase, rode o SQL em{' '}
              <code className="text-amber-300">supabase/migrations/001_initial_schema.sql</code>{' '}
              e preencha o <code className="text-amber-300">.env</code>.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
