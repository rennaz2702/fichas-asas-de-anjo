# AGENTS.md — Fichas Asas de Anjo v2.0

> Este documento define as regras obrigatórias de engenharia, arquitetura, qualidade, motion design e governança para **qualquer agente de IA (Gemini, Claude, GPT, Codex, etc.) ou desenvolvedor** trabalhando no repositório **Fichas Asas de Anjo**.

---

## 1. Fluxo Obrigatório de Git, Issues e Pull Requests

1. **Toda tarefa** (correção, melhoria, refatoração ou nova funcionalidade) **DEVE possuir uma Issue aberta no GitHub** antes do início da implementação.
2. Trabalhe sempre em uma branch dedicada a partir da `main`:
   - `feat/<numero-da-issue>-descricao-curta`
   - `fix/<numero-da-issue>-descricao-curta`
   - `chore/<numero-da-issue>-descricao-curta`
3. **Conventional Commits obrigatórios** (validados pelo `commitlint`):
   - `feat: ...`, `fix: ...`, `chore: ...`, `refactor: ...`, `test: ...`, `docs: ...`, `perf: ...`
4. **Pull Requests e Deploy:**
   - Toda entrega deve ser feita via **Pull Request** apontando para `main`.
   - A descrição do PR **DEVE referenciar a Issue** explicitamente (ex.: `Closes #12` ou `Fixes #15`).
   - Nenhum PR deve ser mesclado com falha nos Quality Gates de CI.

---

## 2. Arquitetura e Fronteiras (`arch-contract`)

O projeto segue uma arquitetura em camadas com fronteiras estritas validadas pelo `arch-contract`:

- `src/types/**` e `src/data/**`: tipos de domínio puros e catálogos oficiais do RPG *Asas de Anjo v.1.4*. **Proibido** importar React, DOM, serviços de rede ou Tauri.
- `src/utils/**`: motor de regras puro (cálculos de atributos, defesas, deslocamento, perícias, inventário, progressão HP/MN) e bridge WASM/Tauri para o crate Rust `crates/asas-core`. **Proibido** importar UI ou SDKs externos.
- `src/services/**`: única camada autorizada a falar com `@supabase/supabase-js`, armazenamento local ou comandos Tauri (`@tauri-apps/api`).
- `src/observability/**`: fachada unificada para Sentry, Datadog RUM, New Relic Browser e OpenTelemetry. Deve inicializar com segurança mesmo quando variáveis de ambiente estiverem vazias.
- `src/components/**`: interface React/TS. **Proibido** importar diretamente `@supabase/supabase-js` ou chamar `fetch` para o banco; use sempre `src/services/**` e `src/context/**`.
- `crates/asas-core/**`: núcleo em Rust puro (regras v.1.4 + parser nativo `.pdf` e `.docx`), compartilhado entre o app Desktop/Android (`src-tauri`) e o Site Web (WASM).

---

## 3. Padrão de UI, Motion Principles e Desempenho

Baseado em **`github.com/kylezantos/design-motion-principles`**:

1. **Contenção e Velocidade (Emil Kowalski):** animações de entrada/saída curtas (`150ms–240ms`), curvas naturais (`cubic-bezier(0.22, 1, 0.36, 1)`), feedback tátil imediato ao clicar. Proibido *stagger-spam* ou loops fatigantes.
2. **Polimento de Produção (Jakub Krehel):** transições suaves com `AnimatePresence` / `layoutId`, interpolação fluida em barras de HP/MN/inventário e modais/drawers coreografados.
3. **Micro-interações e Progresso (Jhey Tompkins):** indicadores explícitos de carregamento e progresso em **todos** os fluxos assíncronos (login, salvar ficha, importação PDF/DOCX, convites do Mestre, mapa vetorial).
4. **Acessibilidade (`prefers-reduced-motion`):** todo componente animado deve respeitar `MotionConfig reducedMotion="user"`.
5. **Skeletons e Lazy Loading Obrigatórios:**
   - Todas as abas principais, modais pesados e o Mapa Vetorial de Evermere devem usar `React.lazy` + `<Suspense fallback={<Skeleton />}>`.
   - Otimização de RAM: evitar carregar catálogos ou camadas SVG pesadas antes de serem necessários; no Rust (`Cargo.toml`), manter `[profile.release]` com `opt-level = "z"`, `lto = true` e `strip = true`.

---

## 4. Quality Gates Obrigatórios (Antes de Qualquer PR)

Execute e garanta aprovação em todos os comandos abaixo antes de abrir/atualizar um PR:

```powershell
# Lint e Formatação (Biome)
npm.cmd run lint:biome

# Código e dependências mortas (Knip)
npm.cmd run lint:knip

# Contratos Arquiteturais (arch-contract)
npm.cmd run lint:arch

# Testes unitários + Cobertura (Vitest / Codecov)
npm.cmd run test:coverage

# Testes de Mutação (Stryker)
npm.cmd run test:mutation

# Testes Rust + Clippy
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings

# Testes End-to-End (Playwright)
npx.cmd playwright test
```

---

## 5. Auditoria Final Obrigatória Antes de Releases (`.exe`, Site, `.apk`)

Antes de publicar qualquer build final:
1. Rodar caça a bugs e corrigir todas as falhas encontradas.
2. Submeter código, segurança (RLS, Electron/Tauri CSP, Android) e UX à revisão **Elephant-Goldfish Model (EGM)** com subagentes isolados.
3. Executar simulação/validação **MiroFish** para detectar atritos de fluxo entre jogadores iniciantes, veteranos, Mestres e exploradores.
