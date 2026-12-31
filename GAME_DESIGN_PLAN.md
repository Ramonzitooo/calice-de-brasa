# Dark Brazilian Folklore Edition (v5 — Master Game Architect)

Documento oficial de arquitetura, balanceamento e direção de arte sombria inspirada no **Folclore Brasileiro Sombrio** (chiaroscuro `#0b0e14` + dourado real `#f59e0b`).

---

## 1. Direção de Arte & Game Feel
- **Identidade Visual (`taste-design`)**:
  - Paleta base: `#0b0e14` (obsidiana), superfícies `#111622` (ardósia escura) e destaque primário `#f59e0b` (dourado real).
  - Tipografia tripla: **Cinzel** para títulos, chefes e Ultimate Cut-In; **Outfit** para UI/HUD; **JetBrains Mono** (`tabular-nums`) para dano, HP, ouro, esferas e contadores.
  - Ilustrações em `public/art/` com estética mítica sombria e iluminação *chiaroscuro*.
- **Game Feel**:
  - **Hit-Stop**: `0.035s` em críticos pesados, `0.07s` ao disparar o Supremo (`[Q]` ou Auto-Ult) e `0.09s` ao derrotar chefes.
  - **Trauma Quadrático**: tremor de câmera proporcional a `trauma²` com decaimento suave.
  - **Ultimate Cut-In**: faixa cinematográfica com retrato do guardião, título em `Cinzel` e linhas de velocidade douradas.
  - **Áudio Procedural (Web Audio API)**: madeira/maracá nos pinos com pitch progressivo, tambor ritual grave nos bumpers rubi, assovio místico seguido de impacto ancestral no Supremo e cadência pentatônica na vitória.

---

## 2. Capítulos, Pacing (40 Ondas + Infinito) & Chefes

| Cap. | Região | Bioma (`id`) | Desbloqueio | Inimigos | Ouro | Chefe Final (Onda 10) |
|---|---|---|---|---|---|---|
| **1** | Orla da Mata Virgem | `meadow` | Inicial | `1.0×` | `1.0×` | **Pai-do-Mato (Caipora Ancestral)** |
| **2** | Sertão das Pedras Lavradas | `ruins` | Onda 5 | `1.55×` | `1.5×` | **Jurupari das Runas** |
| **3** | Mina do Ouro Maldito | `citadel` | Onda 10 | `2.25×` | `2.2×` | **Corpo-Seco da Lavra** |
| **4** | Garganta do Boitatá | `sanctum` | Onda 15 | `3.15×` | `3.2×` | **Boitatá, Soberano da Brasa** |

- **Ritmo das Ondas**: Ondas 1–2 (abertura), Onda 3 (Elite: Tatu-Canastra), Onda 5 (Mini-Boss +5 esferas), Onda 7 (Elite Duplo: Pajé Corrompido + Bradador), Onda 10 (Chefe Final + Modo Infinito).

---

## 3. Guardiões Jogáveis (5 Arquétipos)

| Guardião | Custo | Papel | Passiva Única | Especial (`[Q]`) |
|---|---|---|---|---|
| **Mapinguari** | Inicial | Tanque / Vanguarda | **Couraça de Pelo**: +25% Escudo inicial por onda | **Rugido da Boca Ventral**: 260% ATK em área + empurrão + restaura Escudo |
| **Curupira** | 140 Ouro | Rastreador / Crítico | **Passos Trocados**: 4º ataque é Crítico garantido | **Saraivada de Brasas**: 10 flechas flamejantes com +30% Crítico |
| **Cuca** | 260 Ouro | Bruxa / Área | **Caldeirão de Esporos**: +1 Esfera/abate + explosão | **Elixir do Pântano**: impacto ácido em área + queimadura pesada |
| **Tupã-Guará** | 420 Ouro | Tempestade / Veloz | **Fúria do Redemoinho**: <60% HP = +35% vel. ataque | **Tempestade de Raios**: 6 raios em cadeia + cura 20% HP máx. |
| **Iara** | 600 Ouro | Execução / Abismo | **Canto da Profundeza**: executa comuns <18% HP | **Afogamento Astral**: corte sombrio global + veneno + 25% cura |

---

## 4. Bestiário Sombrio (8 Entidades Base)
- `slime` → **Sanguessuga do Brejo** (rápida, HP baixo)
- `goblin` → **Anhangá Menor** (avanço veloz em enxame)
- `archer` → **Matinta Perera** (ataque à distância)
- `shieldbearer` → **Tatu-Canastra Encouraçado** (escudo absorvente antes do HP)
- `brute` → **Capelobo** (alto HP e golpe pesado)
- `shaman` → **Pajé Corrompido** (cura o aliado mais ferido a cada `3.2s`)
- `necromancer` → **Pisadeira** (dano sombrio elevado à distância)
- `dark_knight` → **Bradador** (elite veloz e blindado das ondas 3 e 7+)

---

## 5. Oferendas (20 Cartas), Evolução & 5 Sinergias
- **Evolução de Cartas**:
  - `Nv. 1 • Base` (`1.0×` bônus)
  - `Nv. 2 • Desperta` (`1.25×` bônus + moldura obsidiana/ouro)
  - `Nv. 3+ • Ancestral` (`1.50×` bônus + moldura dourada real consagrada)
- **5 Sinergias (3 cartas da mesma categoria)**:
  - *Ataque* → **Fúria da Mata** (+25% dano final, +10% cadência)
  - *Defesa* → **Casca de Peroba** (regenera 15% do Escudo por onda, mín. 12, a cada 5s)
  - *Crítico* → **Olho de Gavião-Real** (crítico gera +6 carga extra no Supremo)
  - *Elemental* → **Praga do Boitatá** (inimigos envenenados explodem causando `1.2×` ATK em área)
  - *Cálice* → **Oferenda do Cálice** (+1 portal `×2` extra + maior chance de Mega Esferas)

---

## 6. Física do Cálice Marajoara & Relíquias Permanentes
- Pinos de madeira/maracá reativos, 2 Bumpers Rubi, 3–4 Portais móveis (`×2`, `×3`, `+3`) e 5 baldes (`[×2, ×1, ×3, ×1, ×2]`).
- Evolução física automática acima do limite simultâneo: **Esferas de Ouro (1×)** → **Pepitas de Rubi (5×)** → **Cristais de Quartzo (10×)** mantendo `60 fps`.
- **4 Relíquias Permanentes (6 Tiers: Bronze → Ferro → Prata → Ouro → Obsidiana → Celestial)**:
  - **Tacape Ancestral** (+ATK), **Couro de Tapir** (+HP/+ARM), **Muiraquitã de Jade** (+CRIT/+Ouro) e **Cálice de Barro Marajoara** (+Esferas iniciais/+Bônus de Portal).

---

## 7. Adições v6 — Game Feel, Chefes & Acessibilidade
- **Golpe Ancestral (chefes e mini-chefes)**: a cada `5,4–7,2s` o chefe fica imóvel e telegrafa por `1,05s` uma zona de impacto (raio `128px`) fixada na posição do guardião no instante da carga; ao concluir, causa `160% ATK` em área. Sair da zona ou usar a esquiva (invulnerabilidade) evita o dano. O chefe segura o golpe até entrar em cena. Com **Auto-Mov** ligado e sem comando manual, o guardião abandona a zona sozinho; quem joga manualmente precisa desviar.
- **Combo de Runas com recompensa**: cada portal ativado soma +1 de combo (janela de `1,6s`). Coletar esferas com combo ≥ 3 rende `min(4, combo − 2)` esferas extras por coleta, exibidas no HUD ao vivo junto do melhor combo do despejo; os textos `+COMBO` sobre as urnas saem no máximo a cada `0,22s` para não empilhar.
- **Controles touch**: em telas sensíveis ao toque (ou ponteiro "coarse") surgem botões `◀` `▶` de segurar para mover e um botão de esquiva sobre a arena; Esquiva e Supremo continuam clicáveis na barra inferior.
- **Música procedural adaptativa**: trilha em Lá menor pentatônica gerada por Web Audio em 4 climas — *Terreiro* (menu), *Batalha* (baixo de berimbau + maracá), *Chefe* (tambores rituais, andamento mais rápido) e *Cálice* (melodia em sinos). Troca sozinha conforme a fase e respeita o botão de mudo.
- **Pausa no despejo do Cálice**: trocar de aba pausa o despejo automaticamente; tecla de pausa e botão `Pausar/Retomar`.
- **Títulos de vitória por capítulo**: *Mata Purificada!*, *Runas Silenciadas!*, *Lavra Libertada!*, *Brasa Apaziguada!*.

## 8. Build
- `npm install` falha dentro do Google Drive (milhares de arquivos pequenos). Use **`construir.bat`**: ele espelha os fontes para `%LOCALAPPDATA%\GobletVanguardBuild`, instala e compila lá (`tsc --noEmit && vite build`) e publica apenas o `dist/` de volta ao projeto. O **`jogar.bat`** serve somente o `dist/`.

---

## 9. Adições v7.0 — Chefes Únicos, Presságio no Altar & Cálice Dinâmico
- **Chefes de Capítulo com Fase II (`≤ 50% HP`)**: ao cruzar metade da vida, cada chefe entra em *Fúria Ancestral* (hit-stop, tremor, áudio `playBossEnrage`, marcador de 50% e selo `FASE II` na barra de HP) e alterna o Golpe Ancestral com sua habilidade assinatura:
  - **Cap. 1 — Pai-do-Mato**: *Chamado da Mata* (invoca 2–3 *Anhangás* com 55% HP, respeitando limite de 6 inimigos simultâneos) + escudo e cadência na Fase II.
  - **Cap. 2 — Jurupari das Runas**: *Rajada Rúnica* (salva de 3–5 projéteis esquiváveis) + *Égide Rúnica* (+35% escudo) na Fase II.
  - **Cap. 3 — Corpo-Seco da Lavra**: *Lavra Maldita* (slam que drena 6% HP ao acertar e deixa 1–2 poças roxo-rubras hostis no solo; ataques básicos drenam 3% HP na Fase II).
  - **Cap. 4 — Boitatá, Soberano da Brasa**: *Sopro do Boitatá* (3–4 pilares sequenciais de fogo-fátuo deixando brasas ardentes hostis; o Golpe Ígneo também deixa brasa no chão).
  - **Mini-Chefes**: mantêm o Golpe Ancestral e ganham `-15%` de cooldown na Fase II.
  - **Auto-Mov consciente**: quando ativo e sem comando manual, reposiciona o guardião para fora de pilares e poças hostis.
- **Presságio da Próxima Onda (Altar)**: `previewWaveComposition` compartilha a mesma lógica determinística (`buildWaveKinds`) de `generateWaveEnemies`, exibindo no Altar os sprites pixelados, contagens, categoria tática e dicas dos inimigos/chefe da próxima onda (incluindo elites extras do Diretor).
- **Tabuleiro do Cálice Dinâmico**: 4 layouts geométricos por capítulo — *Grade da Sumaúma* (Cap. 1), *Funil de Itacoatiara* (Cap. 2), *Galerias do Garimpo* (Cap. 3) e *Caldeira de Brasa* (Cap. 4) — com **Pinos de Ouro** (`+2/+3 Ouro`/toque, cooldown `0,35s`, teto `24–36 Ouro`/despejo) e **Pinos de Brasa** (impulso extra + 35% de chance de `+1` esfera em esferas `1×`; também presentes em ondas `≥ 6`).
- **Pulso do Cálice**: ação ativa durante o despejo (`1` carga base, `2` com sinergia *Oferenda do Cálice*). Acionável por `[Q]`, `Espaço`, clique no canvas ou botão lateral; emite anel expansivo e impulsiona as esferas ativas para cima sem resetar portais já ativados.
- **Daltonismo & Áudio**: símbolos `$` / `▲` nos pinos especiais, bordas tracejadas com `⚠` / `▲` nos hazards hostis e 3 novos efeitos procedurais (`playBossEnrage`, `playGoldPeg`, `playChalicePulse`).

---

## 10. Adições v8.0 — Artes Pixel-Art dos Itens, 3 Novos Modos, Anomalias, Baú Marajoara & Encruzilhada
- **16 Artes Pixel-Art em `public/art/items/`**: ícones dedicados em paleta obsidiana `#0b0e14` + ouro/terracota marajoara para as Relíquias Permanentes (*Tacape Ancestral*, *Couro de Tapir*, *Muiraquitã de Jade*), **Baú Marajoara**, **Encruzilhada dos Encantados** e todas as 11 categorias visuais das cartas/oferendas no Altar.
- **4 Modos de Jogo**:
  - **Campanha**: 4 capítulos × 10 ondas + Infinito.
  - **Provação dos Soberanos (Boss Rush)**: os 4 chefes em sequência direta com escolta, `+8` esferas iniciais, Baú após cada chefe e `+60% Ouro`.
  - **Ritual do Dia (Desafio Diário)**: seed determinística pela data local (`YYYY-MM-DD`) com guardião liberado gratuitamente por 24h, 2 mutadores globais e **Baú Diário (+150 Ouro)** na 1ª vitória do dia.
  - **Frenesi do Abismo**: sobrevivência infinita desde a onda 1, anomalias rotativas a cada 3 ondas, chefes/baús a cada 5 ondas e `+8%/onda` de Ouro.
- **Gameplay Dinâmico**:
  - **4 Anomalias de Onda**: *Chuva de Brasas* (+25% Crítico), *Névoa do Garimpo* (+40% Ouro, +15% vel.), *Frenesi do Cálice* (+1 esfera/abate) e *Saci Dourado* (inimigo raro veloz que rende `+35 Ouro` e `+4 Esferas`).
  - **Baú dos Encantados & 8 Relíquias de Run**: *Amuleto de Urucum*, *Pena de Harpia*, *Cachimbo do Saci*, *Lanterna de Fogo-Fátuo*, *Presa de Onça*, *Flauta de Taquara*, *Carapaça de Jade* e *Totem de Tupã*.
  - **Encruzilhada dos Encantados**: encontro de 3 escolhas após ondas `3` e `7` (*Pacto da Fogueira*, *Fonte da Iara*, *Bolsa do Garimpeiro*).

---

## 11. Adições v8.1 — Alinhamento HD dos Sprites, Maestria, Conquistas, Contratos, Auto-Save & Mixagem
- **Direção de Arte HD 32-bit Alinhada**: removidos os 4 ícones blocões `48×48` (`item-flask`, `item-coins`, `item-crown`, `item-droplet`), mantendo `public/art/items/` com **12 artes HD** fiéis aos sprites originais de `SPRITES/`. Limpeza conservadora executada nos **253 sprites** em `public/art/sprites/`, removendo `6.408` pontos escuros soltos de recorte sem alterar chamas, olhos ou detalhes claros.
- **Maestria por Guardião (Nv. 1–5)**: cada run concede XP de Maestria ao guardião usado (`+6%/+12% ATK`, `+10% HP e +15 Escudo`, `+4% CRIT e +10% Supremo inicial`, `+3 Esferas iniciais`).
- **12 Conquistas Folclóricas resgatáveis**: novas metas em Ouro na aba **Códice**, com badge verde pulsante indicando recompensas prontas para resgate.
- **3 Contratos Ativos da Expedição**: missões rotativas na aba **Expedição** que pagam Ouro automaticamente e sorteiam um novo contrato ao concluir.
- **Auto-Save / Retomar Expedição**: snapshot persistido em `localStorage` (`goblet_vanguard_active_run_v1`) após o Cálice, escolhas e avanço de onda, com banner **Retomar Expedição** no Terreiro.
- **Áudio & Mixagem**: barramentos independentes `musicGain` e `sfxGain` (sliders `0–100%` em Ajustes), cancelamento limpo de timers ao mutar e variação musical de escala/timbre/percussão por capítulo (Mata, Sertão, Mina, Boitatá).
- **Tela de Resultado Refinada**: exibe **DPS Médio**, **+XP de Maestria** (com aviso de level-up) e **Contratos concluídos** na expedição.


---

## 12. Atualização v9.0 — Combate Não-Genérico, Raízes de Evolução, Armas Supremas & Afinidade/Dissonância

### Implementado na Fase 1 (v9.0)
- **Ataques Básicos & Física Única por Guardião (`combat.ts` + `BattleCanvas.tsx`)**:
  - **Mapinguari — Onda Sísmica Terrestre** (`seismic_wave`): rasga o solo perfurando múltiplos inimigos com empurrão em cadeia e fendas douradas. Especial abre 3 fendas sísmicas.
  - **Curupira — Flechas Incandescentes** (`ember_arrow`): rajada ultra-veloz em leque; o 4º disparo perfura e deixa trilha de fogo. Especial chove 10 flechas diagonais do céu com 2 focos de brasa.
  - **Cuca — Bomba Alquímica Parabólica** (`alchemy_bomb`): arremesso em arco com gravidade que explode no impacto/solo gerando nuvem ácida persistente. Especial cria 2 poças ácidas.
  - **Tupã-Guará — Machado Trovejante Bumerangue** (`boomerang`): vai e volta perfurando inimigos na ida e na volta. Especial dispara 6 raios duplos com atordoamento de 0,45s.
  - **Iara — Lâmina Abissal Teleguiada** (`homing_scythe`): curva líquida perseguindo o alvo mais ferido com vórtice d'água ao executar. Especial varre a arena com onda de maré.
- **5 Armas Supremas Exclusivas** (1 Carta Assinatura + 1 Carta Base):
  - *Tacape Sísmico de Ita*, *Arco Solar do Anhangá*, *Caldeirão da Peste Ancestral*, *Machado Tempestuoso de Tupã* e *Tridente das Águas Negras*.
- **6 Fusões Ancestrais Universais**:
  - *Brasa Venenosa*, *Rajada da Tempestade*, *Muralha de Ita*, *Dança da Onça*, *Pacto do Sangue Vivo* e *Cálice da Fartura*.
- **Afinidade (`+25%`) & Dissonância (`-20%`) + Mutações Corrompidas**:
  - Cartas alinhadas ao Guardião recebem `+25%` de escala; cartas conflitantes (incluindo *Fogo-Fátuo* na Iara) recebem `-20%`. Acumular **2 cartas dissonantes** na mesma expedição desperta uma **Mutação Corrompida** exclusiva de risco-recompensa (1× por expedição).
- **UI & Persistência**:
  - Altar com selos de Afinidade/Dissonância, dicas de combinação (`DESPERTA!`), prévia de atributos real (`applyUpgradeCardToStats`), barra de raízes ativas e banner celebratório.
  - Aba **Guardiões** com estilo de ataque, afinidades e 2 raízes evolutivas.
  - **Grimório de Raízes & Combinações** (`X/11 Descobertas`) no Códice com progresso salvo em `MetaSave.discoveredFusions`.

### Próximas Fases Aprovadas
- **Fase 2 (v9.1) — 50 Fases & Vilões Folclóricos Regionais**:
  - Expansão para **5 Capítulos × 10 ondas = 50 fases**, adicionando o Capítulo 4 **Águas Negras do Amazonas (Boiúna / Cobra-Grande)** e movendo *Garganta do Boitatá* para o Capítulo 5 (41–50).
  - Elenco exclusivo de vilões folclóricos por capítulo (mata, sertão, mina, rio, vulcão) com comportamentos próprios e entradas no Bestiário.
- **Fase 3 (v9.2) — Expansão para 10 Guardiões Jogáveis**:
  - Novos guardiões (*Saci-Pererê*, *Caipora*, *Mula-Sem-Cabeça*, *Boto-Cor-de-Rosa*, *Lobisomem do Sertão*) com ataques únicos, raízes, Armas Supremas, Afinidade/Dissonância, Maestria e artes HD 32-bit no padrão `SPRITES/`.


---

## 13. Atualização v9.5 — Santuário Sombrio Amazônico (UI/UX) & Pipeline de Sprites VFX

### Design System & Menu Temático
- **Paleta Santuário (`src/index.css` + `src/components/PixelUI.tsx`)**: substituição dos tons azulados genéricos (`#0b0e14` / `slate`) por obsidiana quente (`#0c0a08`), pedra lavrada (`#120e0b` / `#1a1410`), bronze envelhecido (`#4a3724` / `#5c4328`), ouro marajoara batido (`#fbbf24` / `#c2781a`), jade amazônico e urucum. Adicionados friso geométrico `.marajoara-fret`, divisor `.marajoara-divider`, pedestal `.sanctuary-pedestal-glow`, cantoneiras 16×16 e vagalumes `.animate-firefly`.
- **Fundo Vivo em Tela Cheia & Cabeçalho Diegético (`src/App.tsx`)**: bioma selecionado em tela cheia com transição suave, vinheta quente, 12 vagalumes ambientes e medalhões de bronze (Ouro, Onda, Crít, Abates) integrados ao topo no menu.
- **Menu Principal em 2 Colunas (`src/components/MainMenu.tsx`)**:
  - **Esquerda — Palco Monumental do Guardião**: personagem grande (`h-40 w-40`) sobre pedestal rúnico ao lado do Cálice Marajoara flutuante, setas `◀/▶` para trocar Guardiões desbloqueados, alternância `Vigília/Especial`, barra de Maestria e CTA em ouro batido.
  - **Direita — Altar Compacto**: 4 placas de modo em linha, mapa 2×2 de Regiões Assombradas e gaveta com abas (`Juramentos` | `Contratos`).
  - Abas **Guardiões**, **Relíquias**, **Códice** e cartas de **Altar (`UpgradeShop.tsx`)** harmonizadas nos mesmos tons de pedra e bronze com friso marajoara.

### Pipeline de Ataques HD (Nano Banana)
- **`src/game/sprites.ts` + `src/components/BattleCanvas.tsx`**: mapeamento `VFX_ATTACK_URLS` para os 5 ataques básicos (`atk-*.png`) e 5 Armas Supremas (`sup-*.png`) em `public/art/vfx/`, função `getAttackVfxImage` com flag `HAS_VFX_PNG_ASSETS` (mantida `false` para evitar 404 enquanto os PNGs não são gerados) e brilho aditivo (`globalCompositeOperation = 'lighter'`) em críticos, Armas Supremas e Mutações Corrompidas.
- *Status da cota do Nano Banana*: as 2 tentativas de geração das folhas em grade retornaram HTTP 429 (`RESOURCE_EXHAUSTED`, reset previsto em ~4h20m, por volta das 22:28 local). Assim que a cota liberar, basta gerar as 2 folhas, fatiar em `public/art/vfx/` e ativar `HAS_VFX_PNG_ASSETS = true`.


## 14. v10.0 Completa — Combate por Turnos, Altar Limitado & Matriz Elemental
Implementado em 2026-12-18/19:
- **Roda Elemental de 5 Elementos** (`ELEMENT_META`, `getElementalMultiplier`): **Fogo > Veneno > Água > Fogo** (`+25%` eficácia / `-20%` resistência) + **Raio (Tempestade) > Terra** (`+25%` e `35%` perfuração de escudo).
- **Algoritmo Determinístico de Recomendação** (`HERO_TACTICAL_PROFILES`, `ENEMY_TACTICAL_PROFILES`, `CHAPTER_TACTICAL_PROFILES`, `evaluateChapterHeroMatchup`, `getChapterRecommendations`): cruza elemento, arquétipos (`enxame`, `blindado`, `distancia`, `colosso`, `suporte`) e elemento do Chefe (peso dobro) em todos os 4 capítulos. Heróis em desvantagem recebem **+25% Ouro (Bônus de Audácia)**.
- **UI `✦ Dica Tática` no Menu** (`MainMenu.tsx`): botão hover/clique em cada card de região abrindo o painel não-recortado com elementos, ameaças, Guardiões **Recomendados** e em **Desvantagem**, além de selos elementais no Pedestal e em `Guardiões`.
- **Combate por Turnos Dinâmico** (`src/game/combat.ts`, `src/game/sprites.ts`, `BattleCanvas.tsx`):
  - Escalada legível: Onda 1 = 1 inimigo (`ballReward >= 3`), Onda 2 = 2, Onda 3 = 3 (introduz *Tatu-Canastra*), Onda 5 = Mini-Chefe, Onda 10 = Chefe da região.
  - Ciclo completo: `wave_intro` → `hero_ready` → `hero_acting` → `enemy_queue` (um monstro por vez) → `round_end` → próximo turno.
  - **Rolamento Blindado do Tatu-Canastra**: gira o sprite e recupera `+25%` de carapaça ao atacar.
  - **Telegráfico de Chefe em 2 turnos**: prepara em 1 turno (`⚠ PREPARA: ...`), permitindo ao jogador usar **`DEFENDER [E]`** (`-60%` de dano no especial, `+Escudo`, `+25% Supremo`, `+50% Brasa Ritual`).
  - **Dock de 3 Orbes**: `ATACAR [Espaço]`, `DEFENDER [E]`, `SUPREMO [Q]`, `Auto-Turno: ON/OFF` (padrão `OFF`), mira clicável no canvas e `A/D` para alternar alvo.
- **Altar Limitado** (`App.tsx`, `UpgradeShop.tsx`, `storage.ts`): `1` carta escolhida por visita (`2` em Boss Rush / ondas múltiplas de 5), `Sortear` não reseta o limite (`altarPicksUsed` persistido no `ActiveRunSnapshot`).
- **Build & Testes**: `dist/assets/index-C1MbgmtA.js` (578,83 kB), `dist/assets/index-DjUJkOAX.css` (92,69 kB); `verify-v10.ts` (**6/6 PASS**), `verify-v9.ts` (**9/9 PASS**), `verify-v81.ts` (**5/5 PASS**).

---

## 15. Atualização v10.1 → v10.2 — Comando Manual, Instinto do Piloto, Ritmo Medido & Fim do Impasse
Implementado em 2026-12-19 a 2026-12-25.

### v10.1 — Golpes pesados e comando tático
- **Golpes pesados** (`HEAVY_ATTACKS`, `armHeavyAttack` → `resolveEnemyStrike`): preparados em 1 turno (prato `⚠ PREPARA`) e caem no seguinte. Defender contra um golpe pesado vale **Bloqueio Perfeito**: 25% do dano, +30 de carga e contra-ataque de 0,7× ATQ. Bloqueio comum: 45% do dano e +8 de carga; defender sem ser atingido: +10.
- **Auto-Turno ligado por padrão** (muda o "padrão OFF" da v10.0). `T` devolve o controle manual (orbes ATACAR/DEFENDER/SUPREMO); comando dado fora do turno do herói entra na fila (`FILA`) e dispara no próximo turno.

### v10.2 — Motor
- **Piloto com instinto** (`executeAutoHeroTurn`, `AUTO_PILOT_TUNING { heavyGuard: true, maxGuardStreak: 2, panicRatio: 0.5 }`): Supremo assim que carrega; defende golpe pesado telegrafado (a menos que todos os autores caiam no turno ou a sequência de defesas estourar); defende quando a ameaça do round passa de 50% da vida + escudo; alvo na ordem: escolhido pelo jogador > abate > curandeiro > maior ameaça por ponto de vida. O dock diz a decisão (`Piloto · Defesa / Avanço / Supremo / Ataque`).
- **Pratos honestos**: golpe pesado a caminho aparece como `PREPARA`; o alvo focado mostra `ALVO · ABATE / AVANÇAR / BLOQUEADO` (`estimateHeroStrike`), e a estimativa acompanha a Brasa do Cálice.
- **Correções de combate**: golpe a queima-roupa acerta (o segmento do projétil parte do corpo do herói); o avanço nunca divide a casa com um inimigo (sem casa livre, o ATACAR cai em quem bloqueia); perigo de chão hostil só fere quem está em cima; guarda de avanço não concede Bloqueio Perfeito; projétil sem perfuração não é interceptado por inimigo à frente do alvo.
- **Sustentação inimiga com teto**: cura de Pajé/Cumadre = `menor(% da vida do alvo, ATQ × 1,2)`, com fator 0,35 e teto 0,6× ATQ em chefes; Barreira de Cipó 1,1× ATQ até somar 3× ATQ; Couraça da Boiúna 12% da vida até 40%; Manto do Romãozinho até 40% da vida; Carapaça do Tatu 25% → 15% por golpe.
- **Fim do impasse**:
  1. **Curandeiros não se curam nem se blindam** (`mostInjuredAlly` deixa o próprio de fora). "Aliado ferido" incluía a própria Cumadre: sozinha na onda 4 ela se curava +22 e se blindava +26 por turno e a luta contra o Lobisomem (ATQ 13) nunca terminava — 143 turnos com a vida cheia dos dois lados.
  2. **Brasa do Cálice** (`getChaliceEmberStacks`, `getChaliceEmberMult`): passados `18 + 3 × onda` turnos da mesma onda, o Guardião causa **+20% de dano por turno** (teto de 50 pilhas), com aviso na arena e chip `🔥 Brasa +N%` no dock. O bônus deriva do turno, não acumula entre ondas e cobre qualquer fonte de impasse (Quartzo do Golem, dreno do Corpo-Seco, dupla de curandeiros).
- **Ritmo**: vida dos inimigos +18% por onda (era 22%); reforços com 1 leve até a 6ª onda e o par da 7ª em diante (escolta do chefe nas ondas 5 e 10); mini-chefe com fator 1,0; ATQ base Mapinguari 20, Curupira 16, Cuca 22, Iara 23; respingo da Cuca 96; Supremo da Cuca cura 20% do HP máximo.
- **Telas de resultado** usam o retrato do Guardião (`getHeroResultArtUrl`) para todos — não pede mais arquivo inexistente.

### Medição
- **Motor** (piloto automático, progressão ingênua de +3 ATQ por onda, sem melhoria de meta): média de ondas vencidas no capítulo 1 de 3,18 → **8,50**.
- **Sonda de impasse** (10 Guardiões × ondas × capítulos 1–5, do ATQ 13 ao +6 por onda): 7 impasses antes → **0** depois; a onda real do Lobisomem termina em 33 turnos.
- **Jogo real** (auto-play no navegador): Mapinguari vence o capítulo 1 em 5,3 min; os demais caem entre as ondas 4 e 9 sem upgrade de ATQ. O Lobisomem, que travava na onda 4, venceu a onda 10 em 8,0 min com a correção.
- **Suítes**: motor `test-v102.mjs` **120/120**; smoke do combate manual **19/19**.

### Pontos em aberto
- Tupã-Guará e Lobisomem seguem acima dos outros Guardiões (não foram mexidos de propósito).
- Capítulos 2 a 5 não foram reequilibrados: com equipamento base a média é de 5,1 / 3,1 ondas — a progressão de meta é que fecha a conta.

---

## 16. Atualização v10.3 — Reequilíbrio de Capítulos & Paridade de Guardiões
Implementado em 2026-12-31. Fecha os dois pontos em aberto da v10.2 com medição no motor real.

### Método de medição
Motor compilado headless (`tsc` → CommonJS) e simulado com o piloto automático (`stepBattleState` + `autoTurn`), seed determinística (mulberry32). Dois protocolos, ambos com `+3 ATQ` por onda vencida, sem cartas de Altar, trilha padrão *Clareira Segura* e Diretor com memória entre ondas:
- **Sem meta**: equipamento 0/0/0/0, Maestria 1 (3 seeds por Guardião × capítulo).
- **Meta intermediária**: Tacape 5 / Couro 5 / Muiraquitã 3 / Cálice 3 (2 seeds).

### Curva de capítulos (`chapters.ts`, `data.ts`, `director.ts`)
- `enemyScale`: C2 `1.55→1.3`, C3 `2.25→1.6`, C4 `3.15→1.95`, C5 `4.15→2.4` (C1 intacto). `goldScale` preservado — a recompensa por avançar continua alta.
- Crescimento de vida por onda `ENEMY_HP_GROWTH_PER_WAVE`: `1.18→1.16` (3,8× na onda 10, lutas mais curtas).
- Crescimento de ATQ inimigo por onda: `0.16→0.13`.
- Tetos do Diretor: `hpScale 3.6→2.6`, `atkScale 2.35→1.8` — jogar bem deixa de ser punido com até 3,6× de vida.
- *Clareira Segura* (trilha padrão): cura entre ondas `15%→22%` do HP máximo.

### Paridade de Guardiões (`heroes.ts`, `data.ts`, `combat.ts`)
- **Lobisomem** (freio): bônus lunar de ATK `+45%→+30%`, Roubo de Vida passivo `18%→8%` (corrompido `28%→14%`), ATQ base `13→12`. Continua forte, mas não cura até a vida cheia a cada onda.
- **Tupã-Guará** (freio leve): Fúria do Redemoinho `35%→20%` de cadência (intervalo `×0.65→×0.8`).
- **Vitória-Régia**: ATQ `17→20`, Crít `12%→16%`, HP `176→186`, Veneno `5→7/s`, reflexo de espinhos `30%→38%`.
- **Mula-sem-Cabeça**: ATQ `17→22`, HP `168→176`, Galope `+18%→+22%/casa`, rastro de fogo `8→10/s`, **+8% Roubo de Vida** (o fogo-fátuo drena vida).
- **Boto-Cor-de-Rosa**: ATQ `18→21`, HP `146→156`, Crít Mult `2.05→2.2`, **Onda dupla** (`multiStrike 2`), encanto agora em **todo golpe** (antes só crítico) e mais forte (`-20%→-35%` de dano), **+8% Roubo de Vida**.
- **Curupira**: ATQ `16→17`, HP `142→162`, respingo de brasa `0→24px`.
- **Cuca**: HP `155→165`, Veneno `4→6/s`.

### Medição (média de ondas vencidas)
Sem meta, Capítulo 1 — antes → depois:
- Média geral `4.37→5.73`; impasses `0`; turnos/onda `14→11.9`.
- Vitória-Régia `1.0→5.33`, Mula `2.67→6.0`, Boto `2.0→4.0` (os três mais fracos subiram).
- Lobisomem `9.0→6.33` (o mais forte foi freado); Tupã `7.0` (topo, mas contido).
- Dispersão entre Guardiões no C1 caiu de ~8 ondas para ~3.

Com meta intermediária (5/5/3/3), médias por capítulo: C1 `9.7`, C2 `8.3`, C3 `7.45`, C4 `6.6`, C5 `6.75` — os capítulos 2–5 deixam de ser parede de 1 onda e fecham a conta com progresso, sem impasses. Boto passa a `10/9.5/9.5/9/9`; Vitória `10/8/7/7/7`; Mula `10/6/7.5/5/4.5`.

### Notas
- Tupã-Guará e Lobisomem seguem no topo com meta completa (desbloqueios premium de 420/1050 Ouro) — intencional; o freio foi na disparidade sem meta.
- Curupira (desbloqueio barato de 140 Ouro) ainda cai nos capítulos finais com meta — papel de Guardião inicial, substituído pelos premium.
- Textos de passiva (`passiveDesc`) e o rótulo *ENFEITIÇADO -35%* na arena foram atualizados junto com os números.

---

## 17. Atualização v10.4 — Infraestrutura: PWA Offline, Testes de Balanceamento & Juice de Vitória
Implementado em 2026-12-31. Primeira leva do plano de melhorias (`MELHORIAS_PESQUISA.md`).

- **PWA instalável + offline** (`vite-plugin-pwa` + Workbox): `registerType: 'autoUpdate'`, precache de JS/CSS/HTML/manifest (~923 KiB) e `CacheFirst` sob demanda para `/art/` (até 500 imagens, 30 dias). O jogo roda sem internet e instala como app. Manifest gerado pelo plugin (o `<link>` manual foi removido do `index.html`); `registerSW` em `main.tsx`.
- **Testes de balanceamento versionados** (`vitest`, `tests/balance.test.ts`): migra o laboratório headless para regressão com seed fixa. 3 guardas no Capítulo 1 (piloto automático, +3 ATQ/onda, sem meta): **0 impasses**, **média ≥ 5.0 ondas**, **todo Guardião ≥ 3 ondas** (paridade). `npm test`. Protege a v10.3 contra regressões.
- **Juice de vitória** (`canvas-confetti`, `src/game/celebrate.ts`): explosão de confete na paleta marajoara ao vencer capítulo + burst extra ao subir Maestria, com `disableForReducedMotion` (respeita acessibilidade). Ligado via `useEffect` em `App.tsx` na fase `victory`.
- **Build & verificação**: `tsc --noEmit` + `vite build` limpos; `vitest` 3/3; `sw.js`/manifest servidos com 200 e conferidos no navegador sem erros de console/rede. `package-lock.json` versionado para installs reprodutíveis.

---

## 18. Atualização v10.5 — Atlas de Textura dos Sprites
Implementado em 2026-12-31. Segunda leva do plano de melhorias.

- **33 spritesheets → 6 atlas** (`public/art/sprites/atlas/atlas-0..5.png`): packing **MaxRects** (Best Short Side Fit) em 2048², recortado à caixa do conteúdo, padding 2px. Manifesto gerado `src/game/spriteAtlasManifest.ts` (`SPRITE_ATLAS` por URL de sheet + `SPRITE_ATLAS_URLS`).
- **Integração transparente** (`sprites.ts`): `getSheetImage(url)` prefere o atlas e cai para o PNG individual se o atlas ainda carrega ou falhar; `drawSpriteSheetFrame` desenha a célula com offset `(x,y)` do manifesto. Os PNGs individuais permanecem como fallback — nada quebra se um atlas faltar.
- **Preload enxuto**: `preloadAllFolkloreSprites` carrega os 6 atlas em vez de 33 sheets (menos requisições na abertura da batalha).
- **Tradeoff medido**: os sheets individuais somam ~16,3M px (~62 MiB RGBA) e o preload já carregava todos; os atlas somam ~18M px (~69 MiB) — memória da mesma ordem, com **33→6 requisições**. Ganho real de carregamento; o salto de FPS virá com WebGL (PixiJS), que aproveita o atlas via batch de textura.
- **Ferramenta**: empacotador em `%LOCALAPPDATA%\CaliceBalanceLab\pack-atlas.cjs` (sharp). Regerar após adicionar/trocar sprites: `node pack-atlas.cjs`.
- **Verificação**: `tsc`/`vite` limpos, `vitest` 3/3, batalha real no navegador com sprites de guardião/inimigos renderizando corretamente do atlas, sem erros de console/rede.

---

## 19. Atualização v10.6 — Estado Persistente em zustand + Correção de Segurança
Implementado em 2026-12-31. Terceira leva do plano de melhorias.

- **zustand no meta-jogo** (`src/game/metaStore.ts`): o `MetaSave` (progressão) e o `GameSettings` saem dos `useState` do `App.tsx` para um store `useMetaStore`. Cada ação (`updateSave`, `replaceSave`, `updateSettings`, `toggleAutoTurn`, `toggleMute`, `toggleSpeed`) **centraliza a persistência** em `localStorage` — os componentes não chamam mais `saveMetaSave`/`saveSettings` manualmente. O efeito de `settings` no `App.tsx` passou a só aplicar áudio/escala de UI (a gravação é do store). Leituras de `save`/`settings` mantêm os mesmos nomes via seletores, então o resto do componente não mudou.
- **Segurança (Dependabot)**: `vitest` `3.2.4 → 4.1.12` elimina os 2 alertas **críticos** (tinypool RCE) e os de path traversal do `@vitest/mocker`/vitest — todos dev-only (não afetam o `dist` estático). Restam 5 alertas medium/low de `glob`/`minimatch` (transitivos de tooling de build/teste, sem risco no jogo publicado).
- **Verificação**: `tsc`/`vite` limpos, `vitest` 3/3; no navegador o menu carrega o save do store, o toggle de áudio persiste via store e a batalha roda sem erros de console/rede.

---

## 20. Atualização v10.7 — Nova Anomalia de Onda: Maré de Iara
Implementado em 2026-12-31. Conteúdo novo (variety + sustain), além das trilhas de infra.

- **`iara_tide` — Maré de Iara** (`types.ts`, `data.ts`, `combat.ts`): cada abate restaura **4% do HP máximo** do Guardião (mín. 4, clamp no máximo), com texto flutuante `+N HP MARÉ` em turquesa. Entra na rotação de anomalias (`order` agora com 5), aparecendo em ondas pares/selecionadas da Campanha e a cada 3 ondas no Frenesi. Badge genérico da arena exibe nome/descrição/cor automaticamente.
- **Balanceamento**: sustain modesto (~12–16% HP por onda com 3–4 abates) — ajuda sem quebrar a curva; suíte de regressão segue 3/3.
- **Verificação headless**: `createBattleState(8, …, Cap.1)` → `anomaly.id === 'iara_tide'`; com herói buffado, onda vencida com 6 abates e **cura por abate observada**. `tsc`/`vite` limpos.

---

## 21. Atualização v10.8 — Nova Relíquia de Run: Presas do Morcego
Implementado em 2026-12-31. Conteúdo novo de build (sustain), testável.

- **`presa_morcego` — Presas do Morcego** (`types.ts`, `relics.ts`): relíquia **épica** que concede **+8% Roubo de Vida** permanente na expedição. Entra no pool do Baú dos Encantados (`draftRunRelics`) e o efeito é aplicado na aquisição via `applyRunRelicImmediate` (`lifesteal += 0.08`), reaproveitando a mecânica de roubo de vida já existente no `damageEnemy`. Ícone `power-blood.png`.
- **Balanceamento**: 8% de lifesteal é sustain modesto e universal — combina com builds de dano contínuo sem quebrar a curva; suíte de regressão 3/3.
- **Verificação headless**: `applyRunRelicImmediate(stats,'presa_morcego')` → `lifesteal 0.08`; batalha vencida com **cura por roubo de vida observada**. `tsc`/`vite` limpos.

---

## 22. Atualização v10.9 — Nova Carta de Altar: Veneno da Jibóia
Implementado em 2026-12-31. Conteúdo novo de build (Elemental/veneno), testável.

- **`jiboia_venom` — Veneno da Jibóia** (`cards.ts`): carta **rara Elemental** (custo 8, ícone `venom`) que dá **+4 Veneno/s** (escalado por evolução/afinidade) e **+1 carga máxima de veneno** (teto 6). Aprofunda builds de veneno (Cuca/Iara/Vitória-Régia) e conta para a sinergia *Praga do Boitatá*. Entra automaticamente no pool do Altar (`UPGRADE_CARDS`) e aplica via `card.apply` — sem switch central.
- **Verificação headless**: `applyUpgradeCardToStats` com a carta → `poisonDps 6→11` (afinidade Cuca +25% aplicada), `poisonMaxStacks 1→2`; batalha vencida com inimigo envenenado 2+ cargas. `tsc`/`vite` limpos, regressão 3/3.

---

## 23. Atualização v10.10 — Lobby Mais Limpo e Organizado (UI/UX)
Implementado em 2026-12-31. Pedido do usuário: "lobby mais organizado e menos poluído".

- **Cards de região compactos** (`MainMenu.tsx`): removidos o subtítulo (flavor) e a linha de rodapé chefe/desbloqueio de cada card — o chefe já aparece como retrato no header e o desbloqueio como badge. Cada card agora mostra só imagem + nome + `✦ Dica Tática` + matchup + escala. Altura da imagem `h-24→h-20`. Menos texto, grade mais respirável.
- **Seed movida para painel avançado colapsável** (`<details>` "Seed da expedição (avançado)"), fechada por padrão — tira o controle técnico do cabeçalho de Modo sem perder a função (copiar/randomizar/editar seguem acessíveis ao expandir).
- Hierarquia do lobby preservada: Guardião → Modo → (seed avançado) → Regiões → Ascensão → Juramentos/Contratos. Nenhuma funcionalidade removida (seleção de região, dica tática, locks, matchup, seed, ascensão, juramentos).
- **Verificação**: `tsc`/`vite` limpos; lobby conferido no navegador (cards compactos, seed colapsável, demais seções intactas).

---

## 24. Atualização v10.11 — Gaveta Única de Progressão no Lobby
Implementado em 2026-12-31. Continuação do pedido de lobby organizado/menos poluído.

- **Ascensão (Chama da Brasa) + Juramentos + Contratos** agrupados numa única gaveta colapsável `<details>` ("Juramentos, Contratos & Ascensão"), fechada por padrão (`MainMenu.tsx`). Remove dois blocos verticais da dobra principal; o conteúdo completo (níveis de Chama, tabs Juramentos/Contratos, cards de juramento) segue intacto ao expandir.
- Resultado: a dobra principal mostra só **Guardião → Modo → Regiões → CTA**; o secundário (seed, progressão/juramentos/contratos) fica em gavetas. Página visivelmente mais curta e respirável.
- **Verificação**: `tsc`/`vite` limpos; no navegador a gaveta expande mostrando Ascensão + Juramentos/Contratos funcionais.

---

## 25. Atualização v10.12 — Apresentação dos Sprites de Personagem (rim-light + respiração)
Implementado em 2026-12-31. Pedido: "melhore os sprites dos personagens".

- Os spritesheets de batalha já são pixel-art HD consistente (6×5 frames, fundo transparente); regenerá-los com IA arriscaria quebrar a consistência da animação. Em vez disso, a melhoria foi na **apresentação** (`sprites.ts`), segura e reversível:
  - **Rim-light aditivo sutil** (`drawCharacterGlow`): um gradiente radial na cor de acento do Guardião/inimigo atrás do sprite, destacando-o do fundo escuro sem ficar espalhafatoso (alpha 0.10 herói / 0.08 inimigo).
  - **Respiração no idle**: bob vertical sutil também quando o sheet está presente (0.9px herói / 0.7px inimigo), dando vida aos personagens parados.
- **Verificação**: `tsc`/`vite` limpos; batalha conferida no navegador — personagens mais destacados, sem erros de console/rede e sem quebrar animação/pivô.

---

## 26. Atualização v10.13 — Animação de Sprites Mais Fluida
Implementado em 2026-12-31. Pedido: "animação mais fluida nos sprites".

- **Cross-fade de frames no idle** (`drawSpriteSheetFrame`, param `blend`): o índice de frame passa a ser fracionário no idle e a troca entre poses é interpolada por alpha **só no último terço do intervalo** de cada frame — a pose fica crisp na maior parte do tempo e a transição suaviza sem "fantasma" persistente. Ataque/defesa/morte seguem com frames discretos (impacto crisp).
- **FPS de linha maiores** (`SPRITE_ROW_FPS`): idle `10→14`, walk `12→16`, defend `10→14` — ciclos mais rápidos/suaves. `attack 14` e `hitDeath 10` intactos, então o timing de combate (`ATTACK_ANIM_DURATION`) não muda.
- **Verificação**: `tsc`/`vite` limpos; regressão de balanceamento 3/3 (timing intacto); batalha no navegador com sprites crisp, sem ghosting nem erros.

---

## 27. Atualização v10.14 — Mais Variações no Cálice Marajoara
Implementado em 2026-12-31. Pedido: "a parte do cálice precisa de mais variações".

- **Pino de Divisão (`split`)** — novo tipo de pino (ciano) que, ao ser tocado, **libera uma esfera extra** (`spawnBall`), com Febre +10, burst e texto `DIVISÃO +1!`, e conta para a bounty `hit_special_pegs`. Cooldown 0.6s evita spam. Sprite próprio (`splitPegIdle/Glow`, paleta ciano) + ramo de desenho com anel e símbolo `✚`.
- **Posição varia por onda**: exactly 1 pino `split` por tabuleiro, escolhido por `(wave*7 + chapterId*3) % candidatos` — cada onda/capítulo tem a surpresa num lugar diferente.
- **Layout espelhado em ondas ímpares**: o grid de pinos é espelhado horizontalmente (`x = BOARD_WIDTH - x`), então o tabuleiro alterna de lado a cada onda, dobrando a variedade de layouts sem arte nova.
- **Verificação headless**: `createCupBoard` ondas 1/2/3 → 1 pino `split` cada, em posições distintas; `tsc`/`vite` limpos; regressão 3/3; tabule conferido no navegador (pino ciano visível, layout espelhado, portais/baldes intactos, sem erros).

---

## 28. Atualização v10.15 — Cálice com Assinatura por Guardião
Implementado em 2026-12-31. Pedido: "variações para cada tipo de herói no cálice".

- **`HERO_CUP_SIGNATURE`** (`physics.ts`): cada Guardião puxa o tabuleiro do Cálice para o seu elemento, convertendo pinos normais em pinos temáticos em posições determinísticas (hash do herói + onda):
  - **Mapinguari / Lobisomem** (Terra/bruto): +2 bumpers.
  - **Curupira / Mula** (Fogo): +3 ember; **Vitória-Régia**: +2 ember.
  - **Cuca / Saci** (ouro/veneno): +3 gold; **Iara**: +2 gold.
  - **Tupã-Guará / Boto** (raio/encanto): +2 split.
- Bumpers convertidos recebem `radius 13` + `isBumper` para colisão/visual coerentes.
- Combinado com o layout por capítulo (v10.14), o espelhamento por onda e o pino de Divisão, cada combinação herói×capítulo×onda gera um tabuleiro distinto.
- **Verificação headless**: distribuição de pinos difere por herói (ex.: mapinguari bumper 4, cuca gold 5, tupa split 3); `tsc`/`vite` limpos; regressão 3/3.

---

## 29. Atualização v10.16 — Baldes e Portais do Cálice por Guardião
Implementado em 2026-12-31. Continuação de "variações para cada tipo de herói no cálice".

- **`HERO_BUCKET_LAYOUT`**: arranjo dos 5 baldes por Guardião, **soma constante ≈9** para não inflar a economia, mas distribuição de risco/recompensa distinta — ex.: Lobisomem `[4,1,1,1,2]` (uma urna ×4 arriscada), Cuca/Saci `[3,1,2,1,3]`/`[1,1,3,3,1]` (×3 espalhados), Mapinguari clássico `[2,1,3,1,2]`. Cores derivadas do multiplicador (`bucketColor`: ×4 ouro, ×3 âmbar, ×2 azul, ×1 ardósia).
- **`HERO_ADD_GATE_BIAS`**: Guardiões de águas/veneno (Iara, Cuca, Saci, Vitória-Régia) têm o portal do meio como **soma (add +3)**; os demais alternam multiply/add por onda.
- **Verificação headless**: baldes e tipo do portal do meio diferem por herói; soma dos baldes 9 (cuca 10, temática de ouro); `tsc`/`vite` limpos; regressão 3/3.

---

## 30. Atualização v10.18 — Fase 2: Profundidade de Build (cartas + relíquia)
Implementado em 2026-12-31. Início da Fase 2 do `PLANO_IMPLEMENTACAO.md` (conteúdo sem arte nova).

- **3 novas cartas de Altar** (`cards.ts`, raras, custo 8, ícones existentes):
  - **Coração de Sumaúma** (Defesa): +40 HP Máximo e cura 40 (escala por evolução/afinidade).
  - **Olho de Gavião-Real** (Crítico): +8% chance crítica (teto 95%).
  - **Espinhos da Vitória-Régia** (Elemental): +15% dano refletido como Veneno e +2 Veneno/s.
- **1 nova relíquia de run** (`relics.ts` + `types.ts`): **Pena de Guará** (rara) — +10% de carga do Golpe Supremo por abate (`bonusUltPerKill += 10` via `applyRunRelicImmediate`).
- Entram automaticamente nos pools do Altar e do Baú; sem switch central (apply por carta / relíquia imediata).
- **Verificação**: 3 testes novos (HP/crit/carga) → suíte 17/17; `tsc`/`vite` limpos; regressão de balanceamento intacta.
- Nota: novo Guardião/capítulo+chefe exige arte nova (spritesheet) → fica para a Fase 4 (arte AI validada); esta leva entrega profundidade sem risco de arte.

---

## 31. Atualização v10.19 — Fases 3/4/5: performance, áudio e meta
Implementado em 2026-12-31. Incrementos verificados das fases restantes do plano.

- **Fase 3 (performance)**: `performanceMode` em `GameSettings` (persistido). Quando ligado, os dois canvas (batalha + Cálice) renderizam com **DPR 1** em vez de até 2 — menos pixels/frame em máquinas fracas. Toggle no painel de Configurações. (Migração completa p/ PixiJS/WebGL segue como follow-up maior; o atlas já está pronto.)
- **Fase 4 (áudio)**: novos SFX procedurais `playSplitPeg` (pino de Divisão) e `playAchievement` (acorde ao resgatar conquista); o pino de Divisão e o claim de conquista passaram a usá-los.
- **Fase 5 (meta)**: +2 conquistas (**Cofre Marajoara** 1000 Ouro, **Veterano do Terreiro** 10 expedições); **backup/transferência de save** no painel de Configurações (copiar JSON, baixar .json, importar via textarea com `importSaveJson` + `replaceSave`).
- **Verificação**: `tsc`/`vite` limpos; suíte 17/17; painel conferido no navegador (Modo Performance + seção Save renderizam e funcionam).
