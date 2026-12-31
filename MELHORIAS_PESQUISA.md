# Cálice de Brasa — Plano de Melhorias (pesquisa de repositórios, ferramentas e skills)

Data: 2026-12-31. Stack atual: Vite 6 + React 19 + TS + Tailwind 4, render **Canvas 2D próprio** (`BattleCanvas.tsx` ~3.9k linhas, `CupDropCanvas.tsx`), física de pinball **própria** (`physics.ts` ~1.3k linhas), áudio **Web Audio procedural próprio** (`sound.ts`), saves em `localStorage`, **sem testes versionados**, sem PWA/offline, sem atlas de textura.

Legenda de esforço: 🟢 baixo (horas) · 🟡 médio (dias) · 🔴 alto (semanas).
Legenda de impacto: ★★★ alto · ★★ médio · ★ baixo.

---

## Tier 1 — Ganhos grandes, risco baixo (fazer primeiro)

### 1. `vite-plugin-pwa` + Workbox — jogo instalável e 100% offline
- Repo: https://github.com/vite-pwa/vite-plugin-pwa (v2.0, out/2026, mantido).
- O jogo já tem `manifest.webmanifest`; falta service worker. Com `registerType: 'autoUpdate'` + `globPatterns: ['**/*.{js,css,html,png,webmanifest,woff2}']` o jogo inteiro (~150 MB de arte) fica em cache e roda offline, instalável como app.
- Esforço 🟢 · Impacto ★★★. Casa perfeitamente com Vite. Único cuidado: arte grande → cache sob demanda (runtimeCaching `CacheFirst` para `/art/`).

### 2. `vitest` (+ browser mode/Playwright) — versionar o laboratório de balanceamento
- Repo: https://github.com/vitest-dev/vitest (v4, browser mode estável, **seeded/simulation tests** nativos).
- Hoje a medição de balanceamento vive num laboratório externo (`%LOCALAPPDATA%\CaliceBalanceLab`). O motor já é headless-safe. Migrar `sim.cjs`/`diag.cjs` para `vitest` com seeds fixas vira **regressão de balanceamento no CI**: cada PR roda N expedições e falha se a média de ondas cair ou surgir impasse.
- Esforço 🟢 · Impacto ★★★. Protege todo o trabalho de balanceamento da v10.3.

### 3. `free-tex-packer` (ou `reybits/texture-packer` CLI) — atlas de textura
- Repos: https://github.com/odrick/free-tex-packer (MIT, **sem manutenção ativa** mas estável; versão online + CLI) · https://github.com/reybits/texture-packer (CLI ativo).
- Hoje são ~253 PNGs soltos em `public/art/sprites/` = ~253 requisições + trocas de textura. Empacotar em 1–3 atlas (export JSON/Pixi) reduz draw calls e requisições drasticamente. **Pré-requisito para o PixiJS (item 6).**
- Esforço 🟡 · Impacto ★★★ (perf de render e carregamento).

### 4. `howler.js` — camada de SFX robusta (mantém a música procedural)
- Repo: https://github.com/goldfire/howler.js (~7 KB gz, MIT, padrão de mercado).
- O `sound.ts` procedural é ótimo para música adaptativa, mas frágil para SFX (unlock de AudioContext em iOS, pooling, sprites de áudio). Howler resolve fallback de formato, audio sprites e pool de vozes. Manter `Tone.js`/Web Audio puro para a música generativa.
- Esforço 🟡 · Impacto ★★. Alternativa: deixar como está (já funciona) — só vale se mirar mobile/iOS.

---

## Tier 2 — Ganhos médios, risco controlado

### 5. `zustand` (+ `immer`) — estado do meta-jogo fora do React
- Repo: https://github.com/pmndrs/zustand (mais baixado que Redux em 2026, ~1 KB).
- `App.tsx` (2.4k linhas) concentra ~40 `useState` + snapshots. Um store zustand para `MetaSave`/`heroStats`/`phase` com middleware `persist` (localStorage) e `immer` reduz re-renders e o calhamaço de `useCallback`. O loop de batalha (canvas) já é imperativo e não precisa de React.
- Esforço 🟡 · Impacto ★★ (manutenibilidade, não FPS).

### 6. `PixiJS v8` — render WebGL/WebGPU com fallback Canvas
- Repo: https://github.com/pixijs/pixijs (v8, WebGPU+WebGL, MIT, muito ativo).
- Maior ganho de FPS para a chuva de esferas do Cálice (160–215 bolas + partículas) e VFX aditivos. **Mas** é reescrever os dois canvas (~5k linhas) → 🔴. Fazer **depois** do atlas (item 3) e só se o profiler mostrar gargalo real de render. Não trocar por Phaser/Excalibur (frameworks completos): o jogo já tem loop/física/áudio próprios; um renderer puro (Pixi) é o encaixe certo, não um engine.
- Esforço 🔴 · Impacto ★★★ (condicional ao profiling).

### 7. `matter.js` — física real para o Cálice (opcional, avaliar)
- Repo: https://github.com/liabru/matter-js (MIT). Alternativa mais precisa: `planck.js` (Box2D) ou `rapier2d` (WASM, mais rápido).
- A física própria já é determinística e afinada (restituição, bumpers, portais). Trocar por matter.js daria colisões/contatos mais ricos (rotação, atrito, constraints) **mas** quebraria a determinística do seed diário e o balanceamento medido. **Recomendação: NÃO trocar agora.** Só considerar se quiser mecânicas novas de pinball (flippers, constraints). Benchmark: https://napejs.org/benchmark.html.
- Esforço 🔴 · Impacto ★★ (alto risco de regressão).

### 8. `tsparticles` / `canvas-confetti` — VFX de celebração na UI
- Repos: https://github.com/tsparticles/tsparticles · https://github.com/catdad/canvas-confetti.
- Para vitória de capítulo, level-up de Maestria, resgate de conquista — fora do canvas de batalha (que já tem partículas próprias). `canvas-confetti` é 🟢 e dá "juice" imediato nas telas de resultado.
- Esforço 🟢 · Impacto ★★.

---

## Tier 3 — Arte & assets (o pedido "skills para melhorar assets online")

### 9. `alanfrigo/pixel-studio` — estúdio AI de pixel art local-first
- Repo: https://github.com/alanfrigo/pixel-studio (MIT, 99★, ativo). Gera pixel art **alinhada à grade** (não só "estilo pixel"), animação, spritesheets 4/8 direções, tilesets, nine-slice UI, export Tiled/Godot/Unity/Aseprite/GIF.
- Requer Node 24+ e backend Python (`uv`); roda em WSL no Windows. Modelos AI via OpenRouter/OpenAI (pago) **ou** via Codex CLI usando plano ChatGPT existente. Tem provider "Simulated" offline grátis para testar o pipeline.
- Encaixe: gerar/animar novos guardiões, chefes e VFX no padrão HD 32-bit do jogo. Esforço 🟡 (setup) · Impacto ★★★ (conteúdo).

### 10. `Ludo-AI/ludo-mcp` — geração de assets via MCP
- Repo: https://github.com/Ludo-AI/ludo-mcp. Gera sprites, spritesheets, SFX, música e voz por MCP. Encaixa no fluxo de agentes (como este). Serviço pago/freemium.
- Esforço 🟢 (plug) · Impacto ★★ (depende de créditos).

### 11. Skill `game-feel-juice` + `image_gen` nativo
- Skill pública: https://skills.rest/skill/game-feel-juice-tranvietanh0 — checklist de screen shake, hit-stop, partículas, curvas de animação. O jogo **já implementa** a maioria (trauma quadrático, hit-stop, cut-ins); usar a skill como auditoria de gaps.
- Ferramenta nativa `image_gen` (deferred) + skills `stitch::generate-design` / `taste-design` / `design-system` para concept art, ícones e UI. `particlefx.studio/effects` tem 2316 VFX grátis em spritesheet para importar.
- Esforço 🟢 · Impacto ★★.

### 12. Upscaling fiel de sprites existentes
- Tópico https://github.com/topics/upscaler-2026 (pipeline local até 4×, sem nuvem). Para limpar/elevar os 253 sprites sem redesenhar. Cuidado: pixel art pede upscale **nearest-neighbor + quantização de paleta**, não upscale fotográfico.
- Esforço 🟡 · Impacto ★★.

---

## O que NÃO fazer (anti-recomendações)
- **Phaser / Excalibur / Kaplay**: engines completos que duplicariam loop, física, áudio e input que o jogo já tem. Migração = reescrever o jogo. Só faria sentido num projeto novo.
- **Trocar a física própria por matter.js agora**: perda de determinística + regressão de balanceamento.
- **ECS (bitECS/miniplex)**: o número de entidades (≤6 inimigos + projéteis) não justifica; o overhead de migração supera o ganho.
- **Redux**: zustand resolve com menos boilerplate.

---

## Roadmap sugerido (ordem de execução)
1. 🟢 **PWA/offline** (vite-plugin-pwa) — jogo instalável, joga sem internet.
2. 🟢 **Testes de balanceamento** (vitest + seeds) — trava a v10.3 no CI.
3. 🟢 **canvas-confetti** nas telas de vitória/level-up — juice imediato.
4. 🟡 **Atlas de textura** (free-tex-packer) — perf de carregamento/render.
5. 🟡 **zustand** no meta-jogo — manutenibilidade.
6. 🟡 **pixel-studio / image_gen** — pipeline de arte para novos guardiões/VFX.
7. 🔴 **PixiJS v8** — só após profiling confirmar gargalo de Canvas 2D (depende do atlas).
8. ⏸️ **matter.js / howler** — reavaliar conforme necessidade (mobile/iOS, novas mecânicas).
