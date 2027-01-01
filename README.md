# 🔥 Cálice de Brasa

**Dark Brazilian Folklore Roguelite** — jogo roguelite autoral inspirado no folclore brasileiro sombrio, com estética *chiaroscuro* (`#0b0e14` + dourado `#f59e0b`).

[![Jogar Online](https://img.shields.io/badge/Jogar_Online-GitHub_Pages-f59e0b?style=for-the-badge&logo=githubpages&logoColor=black)](https://ramonzitooo.github.io/calice-de-brasa/)
![React 19](https://img.shields.io/badge/React_19-TypeScript_%2B_Vite_6-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Offline_First-15803D?style=for-the-badge)

---

## 🎮 Jogar agora

Acesse direto no navegador: **[ramonzitooo.github.io/calice-de-brasa](https://ramonzitooo.github.io/calice-de-brasa/)**

---

## ✨ Destaques

- **5 Guardiões Jogáveis**: **Mapinguari**, **Curupira**, **Cuca**, **Tupã-Guará** e **Iara** — cada um com passiva única e ataque Supremo cinematográfico (`[Q]`).
- **4 Capítulos, 40 Ondas & Modo Infinito**: Orla da Mata Virgem (*Pai-do-Mato*), Sertão das Pedras Lavradas (*Jurupari das Runas*), Mina do Ouro Maldito (*Corpo-Seco da Lavra*) e Garganta do Boitatá (*Boitatá, Soberano da Brasa*).
- **Bestiário do Folclore Sombrio**: Sanguessuga do Brejo, Anhangá Menor, Matinta Perera, Tatu-Canastra Encouraçado, Capelobo e mais.
- **Builds & Progressão**: cartas de Altar, relíquias, anomalias, conquistas e backup/importação de save local.
- **Game Feel & Áudio Procedural**: hit-stop, tremor de câmera com trauma quadrático, corte cinematográfico no Supremo, modo performance e efeitos sonoros gerados em tempo real via **Web Audio API**.

---

## 🛠️ Stack

- **React 19** + **TypeScript 5**
- **Vite 6** + **Tailwind CSS v4**
- **Zustand** (estado)
- **Vitest** (testes automatizados)
- **vite-plugin-pwa** (suporte offline)
- Deploy automático via **GitHub Actions → GitHub Pages**

---

## 🚀 Rodando localmente

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm test         # executa a suíte de testes (Vitest)
npm run build    # type-check + build de produção
```

No Windows, você também pode usar os atalhos `jogar.bat` e `construir.bat` na raiz do projeto.

---

## 📄 Documentação interna

- [`GAME_DESIGN_PLAN.md`](./GAME_DESIGN_PLAN.md) — direção de arte, capítulos, guardiões e bestiário
- [`PLANO_IMPLEMENTACAO.md`](./PLANO_IMPLEMENTACAO.md) — status das fases de implementação
- [`MELHORIAS_PESQUISA.md`](./MELHORIAS_PESQUISA.md) — notas e pesquisas de melhorias
