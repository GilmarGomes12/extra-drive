import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function sanitizeEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw.trim();
  // Remove aspas acidentais ao redor do valor
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  // Se o usuário colou a linha inteira do .env (ex: NEXT_PUBLIC_SUPABASE_URL=https://...)
  if (/^[A-Z0-9_]+=/i.test(val)) {
    val = val.slice(val.indexOf('=') + 1).trim();
  }
  return val;
}

const supabaseUrl = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

let client: SupabaseClient | null = null;
let configError: string | null = null;

if (supabaseUrl || supabaseAnonKey) {
  if (!supabaseUrl || !supabaseAnonKey) {
    configError =
      'Configure tanto VITE_SUPABASE_URL quanto VITE_SUPABASE_ANON_KEY nas variáveis de ambiente.';
  } else if (!/^https?:\/\/.+/i.test(supabaseUrl)) {
    configError =
      'VITE_SUPABASE_URL inválida: o valor deve começar com https:// (ex: https://seu-projeto.supabase.co).';
  } else {
    try {
      client = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
    } catch (err) {
      configError =
        err instanceof Error
          ? err.message
          : 'Erro ao inicializar cliente do Supabase.';
    }
  }
}

export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigError = configError;
export const supabase: SupabaseClient | null = client;
