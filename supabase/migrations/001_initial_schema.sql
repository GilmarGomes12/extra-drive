-- ============================================================================
-- ExtraDrive — Schema Inicial do Banco de Dados (Supabase / PostgreSQL)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. Função utilitária para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 2. Tabela: user_settings (Configurações do veículo, desgaste e meta)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_name TEXT NOT NULL DEFAULT 'Meu Carro',
  default_km_per_liter NUMERIC(6, 2) NOT NULL DEFAULT 10.00 CHECK (default_km_per_liter > 0),
  default_fuel_price NUMERIC(6, 2) NOT NULL DEFAULT 6.00 CHECK (default_fuel_price >= 0),
  default_fuel_type TEXT NOT NULL DEFAULT 'gasolina' CHECK (default_fuel_type IN ('gasolina', 'etanol', 'gnv', 'diesel')),
  maintenance_cost_per_km NUMERIC(6, 2) NOT NULL DEFAULT 0.25 CHECK (maintenance_cost_per_km >= 0),
  include_maintenance_in_profit BOOLEAN NOT NULL DEFAULT TRUE,
  hourly_goal NUMERIC(8, 2) NOT NULL DEFAULT 30.00 CHECK (hourly_goal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER set_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 3. Tabela: shifts (Turnos / Dias de Entrega)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  odometer_start NUMERIC(10, 1) NOT NULL CHECK (odometer_start >= 0),
  odometer_end NUMERIC(10, 1) CHECK (odometer_end IS NULL OR odometer_end >= odometer_start),
  gross_earnings NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (gross_earnings >= 0),
  packages_count INTEGER CHECK (packages_count IS NULL OR packages_count >= 0),
  returned_packages INTEGER NOT NULL DEFAULT 0 CHECK (returned_packages >= 0),
  region TEXT,
  tolls_expense NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tolls_expense >= 0),
  parking_expense NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (parking_expense >= 0),
  food_expense NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (food_expense >= 0),
  other_expense NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (other_expense >= 0),
  start_lat DOUBLE PRECISION,
  start_lng DOUBLE PRECISION,
  start_address TEXT,
  region_lat DOUBLE PRECISION,
  region_lng DOUBLE PRECISION,
  end_lat DOUBLE PRECISION,
  end_lng DOUBLE PRECISION,
  end_address TEXT,
  fuel_km_per_liter_used NUMERIC(6, 2) CHECK (fuel_km_per_liter_used IS NULL OR fuel_km_per_liter_used > 0),
  fuel_price_used NUMERIC(6, 2) CHECK (fuel_price_used IS NULL OR fuel_price_used >= 0),
  maintenance_rate_used NUMERIC(6, 2) CHECK (maintenance_rate_used IS NULL OR maintenance_rate_used >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shifts_user_started ON public.shifts (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_shifts_user_status ON public.shifts (user_id, status);

DROP TRIGGER IF EXISTS set_shifts_updated_at ON public.shifts;
CREATE TRIGGER set_shifts_updated_at
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. Tabela: refuels (Abastecimentos)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.refuels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  refueled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  odometer NUMERIC(10, 1) NOT NULL CHECK (odometer >= 0),
  fuel_type TEXT NOT NULL DEFAULT 'gasolina' CHECK (fuel_type IN ('gasolina', 'etanol', 'gnv', 'diesel')),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount > 0),
  price_per_liter NUMERIC(6, 3) NOT NULL CHECK (price_per_liter > 0),
  liters NUMERIC(8, 3) NOT NULL CHECK (liters > 0),
  full_tank BOOLEAN NOT NULL DEFAULT TRUE,
  station_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refuels_user_date ON public.refuels (user_id, refueled_at DESC);
CREATE INDEX IF NOT EXISTS idx_refuels_user_odometer ON public.refuels (user_id, odometer DESC);

DROP TRIGGER IF EXISTS set_refuels_updated_at ON public.refuels;
CREATE TRIGGER set_refuels_updated_at
  BEFORE UPDATE ON public.refuels
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 5. Segurança: Row Level Security (RLS)
-- Garante que cada usuário acesse exclusivamente seus próprios dados.
-- ============================================================================
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refuels ENABLE ROW LEVEL SECURITY;

-- Policies: user_settings
DROP POLICY IF EXISTS "user_settings_select_own" ON public.user_settings;
CREATE POLICY "user_settings_select_own" ON public.user_settings
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_insert_own" ON public.user_settings;
CREATE POLICY "user_settings_insert_own" ON public.user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_update_own" ON public.user_settings;
CREATE POLICY "user_settings_update_own" ON public.user_settings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_delete_own" ON public.user_settings;
CREATE POLICY "user_settings_delete_own" ON public.user_settings
  FOR DELETE USING (auth.uid() = user_id);

-- Policies: shifts
DROP POLICY IF EXISTS "shifts_select_own" ON public.shifts;
CREATE POLICY "shifts_select_own" ON public.shifts
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "shifts_insert_own" ON public.shifts;
CREATE POLICY "shifts_insert_own" ON public.shifts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "shifts_update_own" ON public.shifts;
CREATE POLICY "shifts_update_own" ON public.shifts
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "shifts_delete_own" ON public.shifts;
CREATE POLICY "shifts_delete_own" ON public.shifts
  FOR DELETE USING (auth.uid() = user_id);

-- Policies: refuels
DROP POLICY IF EXISTS "refuels_select_own" ON public.refuels;
CREATE POLICY "refuels_select_own" ON public.refuels
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "refuels_insert_own" ON public.refuels;
CREATE POLICY "refuels_insert_own" ON public.refuels
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "refuels_update_own" ON public.refuels;
CREATE POLICY "refuels_update_own" ON public.refuels
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "refuels_delete_own" ON public.refuels;
CREATE POLICY "refuels_delete_own" ON public.refuels
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- 6. Permissões de tabela para usuários autenticados (RLS continua filtrando por user_id)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shifts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.refuels TO authenticated;
