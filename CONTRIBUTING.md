# Contribuindo com o ExtraDrive

Obrigado pelo interesse em melhorar o **ExtraDrive**!

## Fluxo sugerido

1. Faça um **fork** do repositório e crie uma branch descritiva a partir da `main`:
   ```bash
   git checkout -b feat/minha-melhoria
   ```
2. Instale as dependências e rode localmente:
   ```bash
   npm install
   npm run dev
   ```
   > Não é necessário configurar o Supabase para contribuir em telas ou cálculos — sem `.env`, o app roda automaticamente em Modo Local.
3. Antes de abrir seu Pull Request, valide a compilação TypeScript e o build PWA:
   ```bash
   npm run build
   ```
4. Certifique-se de **não incluir dados sensíveis**, chaves `.env` ou planilhas exportadas no commit.
5. Abra o Pull Request descrevendo o problema resolvido e, quando envolver interface, inclua capturas de tela (mobile e desktop).

## Convenções

- Commits claros no padrão Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).
- Manter compatibilidade visual com navegadores móveis (iOS Safari e Android Chrome, incluindo versões mais antigas via Tailwind CSS v3).
