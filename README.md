# ExtraDrive

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=fff)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=fff)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=fff)
![PWA](https://img.shields.io/badge/PWA-iOS_%2B_Android_%2B_PC-F59E0B?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

**ExtraDrive** é um aplicativo **PWA (Progressive Web App)** mobile-first desenvolvido para motoristas e entregadores autônomos (como **Mercado Livre Envios Extra**, Flex e rotas avulsas) controlarem **consumo real de combustível (`km/L`), quilometragem por turno e rentabilidade líquida real** — respondendo com números claros se as entregas realmente compensam.

Funciona de forma idêntica no **iPhone (Safari)**, **Android (incluindo aparelhos mais antigos)** e **Computador**, com sincronização opcional em nuvem via **Supabase**.

---

## Principais Funcionalidades

- **Controle Rápido de Turnos (Iniciar / Encerrar):**
  - Cronômetro ao vivo desde a saída até o retorno.
  - Cálculo exato da distância pelo **hodômetro** (incluindo deslocamento até o hub/galpão e volta para casa).
  - Registro de valor bruto recebido, pacotes entregues/devolvidos, região/bairro, gastos avulsos (pedágio, estacionamento, lanche, outros) e observações.
  - **Preview financeiro em tempo real** antes de salvar o turno.
- **GPS Híbrido (otimizado para iOS e Android):**
  - Captura localização sob demanda na saída, encerramento e botão de 1 toque **"Marcar Bairro das Entregas (GPS)"** com preenchimento automático do bairro/cidade via OpenStreetMap Nominatim — sem drenar bateria nem travar celulares antigos.
- **Abastecimentos Inteligentes (`km/L` Real):**
  - Cálculo automático entre valor pago, preço por litro e litros abastecidos.
  - Suporte completo a **tanque cheio e abastecimentos parciais** (acumula litros parciais sem distorcer a média e fecha o consumo exato no ciclo tanque cheio → tanque cheio).
  - Comparativo de custo por quilômetro (`R$/km`) entre **Gasolina, Etanol, GNV e Diesel**.
- **Dashboard "Vale a Pena?":**
  - Separação clara entre **Lucro no Bolso (Caixa)** e **Lucro Líquido Real** (descontando provisão configurável de desgaste/manutenção por km).
  - **Semáforo de Rentabilidade** baseado na sua meta mínima de ganho líquido por hora (`R$/h`).
  - Gráficos de lucro vs. combustível por turno, divisão do faturamento bruto e **ranking das regiões/bairros mais rentáveis**.
  - Filtros por período (*7 dias*, *30 dias*, *Mês atual*, *Tudo*).
- **Exportação para Excel (`.xlsx`):**
  - Gera planilha pronta com 3 abas organizadas: **Resumo**, **Turnos** e **Abastecimentos**.
- **Modo Local + Nuvem Supabase:**
  - Funciona imediatamente no navegador (`localStorage`) sem precisar configurar servidor.
  - Ao preencher as variáveis do Supabase no `.env`, ativa login privado e sincronização em nuvem protegida por **Row Level Security (RLS)**.

---

## Como o Cálculo Funciona

| Indicador | Fórmula |
| :--- | :--- |
| **Consumo Real (`km/L`)** | `Δkm entre tanques cheios ÷ ∑ litros no ciclo` |
| **Combustível do Turno** | `(km do turno ÷ km/L vigente) × preço/L vigente` |
| **Lucro no Bolso (Caixa)** | `Receita Bruta − Combustível − Gastos Avulsos` |
| **Lucro Real** | `Lucro Caixa − (km do turno × provisão manutenção/km)` |
| **Ganho Líquido / Hora (`R$/h`)** | `Lucro Considerado ÷ horas trabalhadas` |

> **Preservação histórica:** ao encerrar um turno, o app grava o snapshot do `km/L`, preço do litro e taxa de manutenção vigentes naquele dia, garantindo que variações futuras no preço do combustível não distorçam o histórico passado.

---

## Stack Tecnológica

- **Frontend:** React 19, TypeScript, Vite 6
- **Estilização:** Tailwind CSS v3 + PostCSS (cores clássicas `rgb()`/`hex` com ampla compatibilidade, incluindo Android Chrome legado)
- **PWA:** `vite-plugin-pwa` (Workbox, manifest, ícones dedicados para iOS e Android)
- **Gráficos & Exportação:** Recharts + SheetJS (`xlsx`)
- **Backend / Banco / Auth (opcional):** Supabase (PostgreSQL + Auth + RLS)
- **Geocodificação reversa:** OpenStreetMap Nominatim

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js `>= 20`
- npm `>= 10`

### 1. Clonar e instalar dependências
```bash
git clone https://github.com/GilmarGomes12/extra-drive.git
cd extra-drive
npm install
```

### 2. Iniciar o servidor de desenvolvimento
```bash
npm run dev
```
Acesse `http://localhost:5173`. Sem o arquivo `.env`, o app inicia automaticamente em **Modo Local** (dados salvos no navegador) para uso ou testes imediatos.

### 3. Gerar build de produção
```bash
npm run build
npm run preview
```

---

## Configurar Sincronização na Nuvem (Supabase)

Para sincronizar seus registros entre **iPhone, Android e PC**:

1. Crie um projeto gratuito no [Supabase](https://supabase.com) (recomendado região *South America — São Paulo*).
2. Abra o **SQL Editor** no painel do Supabase e execute integralmente o script:
   - [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql)
3. Copie `.env.example` para `.env`:
   ```bash
   cp .env.example .env
   ```
4. Em **Project Settings → API**, copie a **Project URL** e a chave **`anon` / `public`** para o `.env`:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
   ```
5. Reinicie o servidor (`npm run dev`). O aplicativo passará automaticamente para o **Modo Nuvem** com tela de login/cadastro e isolamento por usuário via RLS.

> **Nunca** coloque a chave `service_role` no frontend e **nunca** faça commit do arquivo `.env`.

---

## Deploy na Vercel e Instalação no Celular (PWA)

O uso de **GPS** e a instalação como **PWA** em celulares exigem conexão **HTTPS**. A forma mais simples e gratuita é publicar na [Vercel](https://vercel.com):

1. Importe o repositório na Vercel (preset **Vite**).
2. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Environment Variables**.
3. Faça o deploy e adicione a URL gerada em **Supabase → Authentication → URL Configuration → Site URL**.

### Instalar no iPhone (iOS)
1. Abra a URL HTTPS no **Safari**.
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**.

### Instalar no Android
1. Abra a URL HTTPS no **Google Chrome**.
2. Toque no menu **⋮** → **Instalar aplicativo** (ou **Adicionar à tela inicial**).

---

## Estrutura do Projeto

```text
extra-drive/
├── .github/workflows/ci.yml           # Pipeline de build e checagem TypeScript
├── public/                            # Ícones SVG/PNG para PWA, iOS e Android
├── supabase/migrations/
│   └── 001_initial_schema.sql         # Tabelas, índices, triggers e políticas RLS
├── src/
│   ├── components/                    # Auth, Layout e Modais (Turno, Abastecimento, Detalhes)
│   ├── hooks/useAppData.ts            # Estado global e persistência (Supabase ou Local)
│   ├── lib/                           # Cálculos financeiros, Supabase, GPS e Export Excel
│   ├── pages/                         # Início, Abastecer, Análise ("Vale a Pena?") e Ajustes
│   └── types/                         # Tipagens TypeScript
├── .env.example                       # Modelo de variáveis de ambiente
├── vercel.json                        # Rewrites SPA e cabeçalhos de segurança
├── LICENSE                            # Licença MIT
└── README.md
```

---

## Contribuindo & Segurança

- Contribuições são bem-vindas! Veja o guia em [`CONTRIBUTING.md`](./CONTRIBUTING.md).
- Para orientações de segurança e relato responsável de vulnerabilidades, consulte [`SECURITY.md`](./SECURITY.md).

## Licença

Este projeto está licenciado sob a **Licença MIT** — consulte o arquivo [`LICENSE`](./LICENSE) para detalhes.
