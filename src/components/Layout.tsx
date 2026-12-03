import type { ReactNode } from 'react';
import {
  Home,
  Fuel,
  BarChart3,
  Settings,
  Cloud,
  HardDrive,
  RefreshCw,
  LogOut,
  Car,
} from 'lucide-react';
import type { ActiveTab } from '../types';

interface LayoutProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  vehicleName: string;
  isCloudMode: boolean;
  userEmail: string | null;
  hasActiveShift: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'refuels', label: 'Abastecer', icon: Fuel },
  { id: 'dashboard', label: 'Análise', icon: BarChart3 },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export function Layout({
  activeTab,
  onChangeTab,
  vehicleName,
  isCloudMode,
  userEmail,
  hasActiveShift,
  onRefresh,
  onSignOut,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 flex flex-col">
      {/* Header fixo */}
      <header className="sticky top-0 z-30 bg-[#090d16]/90 backdrop-blur-md border-b border-slate-800/80 safe-top">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0">
              <Car className="w-4 h-4 text-slate-950" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight">ExtraDrive</span>
                {hasActiveShift && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Em rota
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">{vehicleName}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              title={
                isCloudMode
                  ? `Conectado ao Supabase (${userEmail ?? ''})`
                  : 'Modo Local (configure o .env para sincronizar com Supabase)'
              }
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                isCloudMode
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
              }`}
            >
              {isCloudMode ? (
                <>
                  <Cloud className="w-3 h-3" />
                  Nuvem
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3" />
                  Local
                </>
              )}
            </span>

            {isCloudMode && (
              <>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Sincronizar"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Sair"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800/70 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Aviso discreto quando em Modo Local */}
      {!isCloudMode && (
        <div className="bg-amber-500/10 border-b border-amber-500/20">
          <div className="max-w-lg mx-auto px-4 py-1.5 text-[11px] text-amber-200/90 flex items-center justify-between gap-2">
            <span>
              <strong>Modo Local ativo:</strong> dados salvos neste navegador. Preencha o{' '}
              <code className="text-amber-300">.env</code> para sincronizar com o Supabase.
            </span>
          </div>
        </div>
      )}

      {/* Conteúdo principal */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-24">
        {children}
      </main>

      {/* Navegação inferior (polegar-friendly) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[#0d1322]/95 backdrop-blur-lg border-t border-slate-800/90 safe-bottom">
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 pt-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition ${
                  active ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? 'bg-amber-500/15' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                </div>
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
