# Cálice de Brasa — Plano de Implementação (pós v10.16)

Roadmap em fases, ordenado por valor/risco. Estado atual: balanceamento medido (v10.3),
PWA offline + suíte de testes + confetti (v10.4), atlas de textura (v10.5), zustand +
segurança (v10.6), conteúdo novo (v10.7–10.9), lobby limpo (v10.10–11), apresentação de
sprites (v10.12), animação fluida (v10.13), Cálice variado por onda/herói (v10.14–16).

Legenda: esforço em sessões; risco baixo/médio/alto; validação obrigatória antes de commitar.

## Fase 1 — Fundação & entrega rápida (baixo risco) — ✅ CONCLUÍDA (v10.17)
- Testes além do balanceamento: física do Cálice (board por herói/onda, pino split, soma
  dos baldes), cartas e relíquias (efeitos aplicados), store zustand (persistência). ✔ 14/14
- Deploy web público: repo tornado público + GitHub Pages via CI (`.github/workflows/deploy.yml`:
  testes+build+deploy a cada push na main). ✔ https://ramonzitooo.github.io/calice-de-brasa/
- UX de entrada: onboarding curto (1×) + painel de Configurações centralizado (engrenagem). ✔
- Validação: vitest verde + link público abre + onboarding aparece 1×. ✔

## Fase 2 — Profundidade de conteúdo (médio risco)
- Novo Guardião (11º) ou novo capítulo + chefe (dados + spritesheet + balanceamento).
- Mais cartas/relíquias/eventos de Encruzilhada; novo modo ou variedade no Ritual do Dia.
- Validação: laboratório headless + regressão + playtest no navegador.

## Fase 3 — Performance / render WebGL (alto esforço)
- Profiling de FPS (batalha + Cálice) antes de qualquer migração.
- Migrar render para PixiJS v8 (WebGL/WebGPU) reaproveitando o atlas (v10.5); motor de jogo intacto.
- Validação: FPS antes/depois + regressão visual.

## Fase 4 — Arte & áudio (médio/alto risco)
- Arte AI validada frame a frame só para conteúdo novo (não regenerar sheets bons).
- Áudio: howler.js para SFX robustos + música adaptativa por capítulo/Febre.
- Validação: conferência visual/auditiva + playtest.

## Fase 5 — Meta & live-ops (baixo/médio risco)
- Conquistas, variedade no Ritual do Dia, profundidade de Ascensão.
- Save na nuvem (export/import já existe) + telemetria de balanceamento anonimizada.
- Validação: fluxos de save/conquista + regressão.

Ordem recomendada: 1 → 2 → 3 → 4 → 5.
