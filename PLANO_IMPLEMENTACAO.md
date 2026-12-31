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

## Fase 2 — Profundidade de conteúdo (médio risco) — 🟡 incremento entregue (v10.18)
- ✔ 3 cartas de Altar + 1 relíquia (Pena de Guará), testadas (17/17).
- Pendente: novo Guardião/capítulo+chefe (exige arte nova → Fase 4), novos modos/eventos.

## Fase 3 — Performance / render WebGL (alto esforço) — 🟡 incremento entregue (v10.19)
- ✔ `performanceMode` (DPR 1 nos dois canvas) para máquinas fracas; toggle em Configurações.
- Pendente: profiling de FPS + migração completa do render para PixiJS v8 (atlas já pronto).

## Fase 4 — Arte & áudio (médio/alto risco) — 🟡 incremento entregue (v10.19)
- ✔ SFX procedurais novos (pino de Divisão, conquista).
- Pendente: arte AI validada para Guardião/chefe novo; howler.js + música adaptativa.

## Fase 5 — Meta & live-ops (baixo/médio risco) — 🟡 incremento entregue (v10.19)
- ✔ +2 conquistas; backup/transferência de save (copiar/baixar/importar) em Configurações.
- Pendente: variedade no Ritual do Dia, profundidade de Ascensão, save na nuvem, telemetria.

Ordem recomendada: 1 → 2 → 3 → 4 → 5.
