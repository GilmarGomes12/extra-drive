# Política de Segurança

## Boas Práticas ao Hospedar o ExtraDrive

1. **Nunca versione arquivos `.env`** nem chaves privadas no Git. Use sempre `.env.example` como referência.
2. **Use apenas a chave pública (`anon`) no frontend:** a chave `service_role` do Supabase jamais deve ser exposta no código cliente ou em variáveis `VITE_*`.
3. **Mantenha o Row Level Security (RLS) ativo:** a migration `supabase/migrations/001_initial_schema.sql` habilita RLS em todas as tabelas (`user_settings`, `shifts` e `refuels`) restringindo cada operação a `auth.uid() = user_id`.
4. **Uso pessoal exclusivo (opcional):** se estiver hospedando uma instância privada no Supabase, você pode desativar novos cadastros em *Authentication → Settings → Allow new users to sign up* após criar sua própria conta.
5. **HTTPS obrigatório em produção:** tanto a instalação de PWA quanto a API de Geolocalização (GPS) exigem HTTPS em dispositivos móveis.

## Reportando Vulnerabilidades

Caso encontre alguma falha de segurança neste repositório, por favor evite abrir uma Issue pública com detalhes exploráveis. Utilize a aba **Security → Advisories** do GitHub (Private Vulnerability Reporting) ou entre em contato diretamente com o mantenedor do repositório.
