export type ElementId = 'fogo' | 'agua' | 'veneno' | 'terra' | 'tempestade';

export type EnemyArchetype = 'enxame' | 'blindado' | 'distancia' | 'colosso' | 'suporte';

export type MatchupTier = 'recommended' | 'neutral' | 'disadvantage';

export type HeroCombatStyle =
  | 'melee_aoe'
  | 'ranged_crit'
  | 'magic_dot'
  | 'hybrid_pierce'
  | 'magic_homing';

export type ElementalReactionId =
  | 'fogo_veneno'
  | 'agua_raio'
  | 'terra_fogo'
  | 'veneno_abismo';

export interface ElementalReactionDef {
  id: ElementalReactionId;
  name: string;
  comboLabel: string;
  effectDesc: string;
  color: string;
  callout: string;
}

export interface RunHistoryEntry {
  id: string;
  timestamp: number;
  heroId: HeroId;
  chapterId: ChapterId;
  mode: GameModeId;
  waveReached: number;
  victory: boolean;
  ascensionLevel: AscensionLevel;
  oathCount: number;
  goldEarned: number;
  highestCrit: number;
  kills: number;
  relicCount: number;
  reactionsTriggered: number;
  seedCode: string;
}

export interface HeroMatchupResult {
  heroId: HeroId;
  score: number;
  tier: MatchupTier;
  reason: string;
  audacityGoldBonus: number;
}

export type TurnPhase = 'wave_intro' | 'hero_ready' | 'hero_acting' | 'enemy_queue' | 'round_end';

export type HeroTurnAction = 'attack' | 'guard' | 'ultimate';

export type EnemyIntentKind =
  | 'attack'
  | 'ranged'
  | 'shield_attack'
  | 'heal'
  | 'special_prep'
  | 'special_ready'
  | 'stunned'
  | 'advance';

export type EnemyCombatState = 'IDLE' | 'MOVE' | 'TELEGRAPH' | 'ATTACK' | 'HIT' | 'DEAD';

export interface BattleHudMeta {
  defeatedCount: number;
  totalEnemiesInWave: number;
  directorTierLabel: string;
  anomalyName?: string | null;
  anomalyColor?: string | null;
}

export type HeroId =
  | 'mapinguari'
  | 'curupira'
  | 'cuca'
  | 'tupa_guara'
  | 'iara'
  | 'saci_perere'
  | 'lobisomem'
  | 'mula_sem_cabeca'
  | 'boto_cor_de_rosa'
  | 'vitoria_regia';

export type LegacyHeroId = 'cedric' | 'lyra' | 'pyra' | 'kael' | 'vesper';

export type ChapterId = 1 | 2 | 3 | 4 | 5;

export type BiomeKind = 'meadow' | 'ruins' | 'citadel' | 'sanctum' | 'igapo';

export type EnemyKind =
  | 'slime'
  | 'goblin'
  | 'archer'
  | 'shieldbearer'
  | 'brute'
  | 'shaman'
  | 'necromancer'
  | 'dark_knight'
  | 'caboclo_dagua'
  | 'piranha_fantasma'
  | 'mao_de_cabelo'
  | 'besta_fera'
  | 'salamandra_brasa'
  | 'cumadre_fulozinha'
  | 'golem_quartzo'
  | 'romaozinho'
  | 'saci_dourado'
  | 'boss';

export type BossVariant = 'chapter' | 'boiuna';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CardCategory = 'Ataque' | 'Defesa' | 'Crítico' | 'Elemental' | 'Cálice';

export type ProjectileBehavior =
  | 'linear'
  | 'seismic_wave'
  | 'ember_arrow'
  | 'alchemy_bomb'
  | 'boomerang'
  | 'homing_scythe'
  | 'whirlwind_bolt'
  | 'lunar_claw'
  | 'flame_charge'
  | 'charm_wave'
  | 'thorn_whip';

export type ItemAffinityRelation = 'affinity' | 'neutral' | 'dissonance';

export type FusionId =
  | 'supreme_mapinguari'
  | 'supreme_curupira'
  | 'supreme_cuca'
  | 'supreme_tupa_guara'
  | 'supreme_iara'
  | 'supreme_saci_perere'
  | 'supreme_lobisomem'
  | 'supreme_mula_sem_cabeca'
  | 'supreme_boto_cor_de_rosa'
  | 'supreme_vitoria_regia'
  | 'fusion_brasa_venenosa'
  | 'fusion_rajada_tempestade'
  | 'fusion_muralha_ita'
  | 'fusion_danca_onca'
  | 'fusion_sangue_vivo'
  | 'fusion_calice_fartura';

export interface FusionRecipeDef {
  id: FusionId;
  name: string;
  kind: 'supreme' | 'universal';
  heroId?: HeroId;
  ingredients: [string, string];
  summary: string;
  combatEffect: string;
  icon: string;
  accentColor: string;
}

export interface EvolutionRootDef {
  id: string;
  name: string;
  focus: string;
  keyCards: string[];
  payoff: string;
}

export interface CorruptedMutationDef {
  heroId: HeroId;
  name: string;
  tradeOff: string;
  bonus: string;
}

export interface HeroAffinityProfile {
  affinityCategories: CardCategory[];
  dissonanceCategories: CardCategory[];
  dissonanceCardIds?: string[];
  affinityNote: string;
  dissonanceNote: string;
}

export type CardEvolutionTier = 1 | 2 | 3;

export type GamePhase =
  | 'menu'
  | 'battle'
  | 'cup_drop'
  | 'chest'
  | 'event'
  | 'upgrade'
  | 'victory'
  | 'defeat';

export type GameModeId = 'campaign' | 'boss_rush' | 'daily' | 'abyss_frenzy';

export type DailyMutatorId =
  | 'crit_festival'
  | 'golden_rain'
  | 'fragile_power'
  | 'abundant_chalice'
  | 'swift_ult';

export interface DailyChallengeDef {
  dateKey: string;
  seed: number;
  chapterId: ChapterId;
  heroId: HeroId;
  mutators: DailyMutatorId[];
  title: string;
}

export type WaveAnomalyId =
  | 'ember_rain'
  | 'gold_fog'
  | 'chalice_frenzy'
  | 'golden_spirit'
  | 'iara_tide'
  | 'pedra_afiar'
  | 'neblina_protetora';

export interface WaveAnomalyDef {
  id: WaveAnomalyId;
  name: string;
  description: string;
  badgeColor: string;
}

export type AscensionLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface AscensionDef {
  level: AscensionLevel;
  roman: string;
  name: string;
  summary: string;
  enemyHpScale: number;
  enemyAtkScale: number;
  bossShieldBonus: number;
  bossPhase2Threshold: number;
  extraEliteWaves: number[];
  rerollCostBonus: number;
  goldBonus: number;
  masteryBonus: number;
}

export type RunRelicId =
  | 'urucum_amulet'
  | 'harpia_feather'
  | 'saci_pipe'
  | 'boitata_lantern'
  | 'onca_fang'
  | 'taquara_flute'
  | 'jade_carapace'
  | 'tupa_totem'
  | 'brasa_marajoara'
  | 'colar_quartzo'
  | 'espora_curupira'
  | 'escama_boiuna'
  | 'tambor_trovao'
  | 'amuleto_paje'
  | 'presa_morcego'
  | 'pena_guara'
  | 'olho_tucano';

export interface RunRelicDef {
  id: RunRelicId;
  name: string;
  description: string;
  imageUrl: string;
  rarity: 'rare' | 'epic' | 'legendary';
}

export type EnemyProjectileVfx =
  | 'harpoon'
  | 'fireball'
  | 'shadow_claw'
  | 'cursed_stone'
  | 'coin_gust'
  | 'vine_whip'
  | 'hydro_jet'
  | 'rune_bolt'
  | 'spectral_feather';

export type TrailModifierId =
  | 'safe_clearing'
  | 'gold_ambush'
  | 'chalice_nest'
  | 'ancient_shrine';

export interface TrailModifierDef {
  id: TrailModifierId;
  name: string;
  subtitle: string;
  riskDesc: string;
  rewardDesc: string;
  isRisk: boolean;
  badgeColor: string;
}

export type FolkloreEventId =
  | 'encruzilhada'
  | 'fogueira_saci'
  | 'fonte_vitoria_regia'
  | 'forja_fantasma'
  | 'mascate_sertao'
  | 'toca_boiuna';

export interface FolkloreEventDef {
  id: FolkloreEventId;
  title: string;
  subtitle: string;
  lore: string;
  artUrl: string;
  choices: EventChoiceDef[];
}

export interface BossBeam {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  coreColor: string;
  width: number;
  timer: number;
  maxTimer: number;
}

export type VfxStripKey =
  | 'curupiraArrow'
  | 'curupiraSup'
  | 'fireBurst'
  | 'fireRing'
  | 'iaraSlash'
  | 'iaraWave'
  | 'iaraVortex'
  | 'iaraDroplets'
  | 'tupaBolt'
  | 'tupaRing'
  | 'tupaThunder'
  | 'tupaOrb'
  | 'cucaSplash'
  | 'cucaOrb'
  | 'cucaCloud'
  | 'mapinguariFissure'
  | 'bossRoots'
  | 'mapinguariSpikes'
  | 'targetReticle'
  | 'critSpark'
  | 'saciWhirlwind'
  | 'lobisomemClaw'
  | 'mulaFlame'
  | 'botoCharm'
  | 'vitoriaThorns';

export interface ImpactVfx {
  id: number;
  stripKey: VfxStripKey;
  x: number;
  y: number;
  width: number;
  height: number;
  timer: number;
  maxTimer: number;
  additive?: boolean;
  anchorBottom?: boolean;
  flipX?: boolean;
}

export interface Shockwave {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  timer: number;
  maxTimer: number;
}

export interface EventChoiceDef {
  id: string;
  title: string;
  subtitle: string;
  effectDesc: string;
  costDesc?: string;
  imageUrl: string;
}

export type OathId = 'blood_moon' | 'swift_horde' | 'glass_pact';

export interface OathDef {
  id: OathId;
  name: string;
  subtitle: string;
  penaltyDesc: string;
  rewardDesc: string;
  goldBonus: number;
}

export interface KeybindConfig {
  moveLeft: string;
  moveRight: string;
  dodge: string;
  ultimate: string;
  pause: string;
  attack: string;
  guard: string;
  autoTurn: string;
}

export interface WaveWindowEntry {
  wave: number;
  hpLostRatio: number;
  waveClearSeconds: number;
  endHpRatio: number;
  dodges: number;
}

export interface RunDirectorMemory {
  recentWaves: WaveWindowEntry[];
  emaPerformance: number;
  lastOfferedIds: string[];
  ignoredCounts: Record<string, number>;
  rollsWithoutSignature: number;
  rollsWithoutHighRarity: number;
  rollsWithoutSynergyClose: number;
}

export interface RunTelemetry {
  totalDamageDealt: number;
  highestCrit: number;
  totalKills: number;
  ultimatesUsed: number;
  bestCupDrop: number;
  dodgesPerformed: number;
  durationSeconds?: number;
  bossesDefeated?: number;
  pulsesUsed?: number;
  perfectBlocks?: number;
  maxSynergies?: number;
  goldenSpiritsSlain?: number;
  reactionsTriggered?: number;
}

export type AchievementId =
  | 'first_blood'
  | 'hunter_300'
  | 'mata_purified'
  | 'all_chapters'
  | 'crit_master'
  | 'dodge_dancer'
  | 'pulse_adept'
  | 'saci_hunter'
  | 'synergy_weaver'
  | 'boss_rush_victor'
  | 'daily_ritualist'
  | 'abyss_walker'
  | 'ouro_hoarder'
  | 'veteran';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  rewardGold: number;
  iconUrl: string;
  isUnlocked: (save: MetaSave) => boolean;
}

export type ContractId =
  | 'slay_20'
  | 'dodge_6'
  | 'waves_4'
  | 'pulses_3'
  | 'crit_150'
  | 'bosses_2'
  | 'gold_180'
  | 'synergy_1';

export interface ContractDef {
  id: ContractId;
  title: string;
  description: string;
  target: number;
  rewardGold: number;
  iconUrl: string;
}

export interface ActiveContractProgress {
  id: ContractId;
  progress: number;
}

export interface ActiveRunSnapshot {
  version: 1;
  savedAt: number;
  gameMode: GameModeId;
  wave: number;
  phase: 'battle' | 'chest' | 'event' | 'upgrade';
  selectedChapter: ChapterId;
  heroStats: RunHeroStats;
  ballsBank: number;
  runGoldEarned: number;
  runTelemetry: RunTelemetry;
  directorMemory: RunDirectorMemory;
  shopCardIds: string[];
  purchasedCardIds: string[];
  rerollCost: number;
  chestOptionIds: RunRelicId[];
  dailyDateKey?: string;
  altarPicksUsed?: number;
  activeTrail?: TrailModifierId;
  currentEventId?: FolkloreEventId;
  seenEventIds?: FolkloreEventId[];
  guaranteedChestAfterWave?: boolean;
  ascensionLevel?: AscensionLevel;
}

export interface ChapterDef {
  id: ChapterId;
  name: string;
  biome: BiomeKind;
  subtitle: string;
  bgUrl: string;
  bossName: string;
  wavesPerChapter: number;
  enemyScale: number;
  goldScale: number;
  unlockBestWave: number;
}

export interface EquipmentSlots {
  weapon: number;
  armor: number;
  ring: number;
  chalice: number;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  description: string;
  portraitUrl: string;
  passiveName: string;
  passiveDesc: string;
  ultimateName: string;
  ultimateDesc: string;
  attackStyleName: string;
  attackStyleDesc: string;
  unlockCost: number;
  unlockFeatDesc?: string;
  accentColor: string;
  secondaryColor: string;
  projectileStyle: 'blade' | 'arrow' | 'orb' | 'axe' | 'scythe';
  baseHp: number;
  baseAtk: number;
  baseAttackInterval: number;
  baseCritChance: number;
  baseCritMult: number;
  baseMultiStrike: number;
  baseSplashRadius: number;
  baseBonusBallsPerKill: number;
  baseRangeTiles: number;
  baseMoveTiles: number;
  baseHitsPerTurn: number;
  combatRoleShort: string;
}

export interface RunHeroStats {
  heroId: HeroId;
  hp: number;
  maxHp: number;
  shield: number;
  waveShield: number;
  armor: number;
  atk: number;
  attackInterval: number;
  critChance: number;
  critMult: number;
  multiStrike: number;
  moveTiles: number;
  attackRangeTiles: number;
  hitsPerTurn: number;
  lifesteal: number;
  chainLightning: number;
  poisonDps: number;
  splashRadius: number;
  bonusBallsPerKill: number;
  bonusUltPerKill: number;
  gateBonusValue: number;
  goldBonusMult: number;
  ultimateCharge: number;
  acquiredSkills: Record<string, number>;
  oaths: OathId[];
  dodgeCooldown: number;
  thornsRatio: number;
  shieldToAtkRatio: number;
  critPierce: boolean;
  fireTrailDps: number;
  autoEvadeCooldown: number;
  poisonSlow: number;
  poisonMaxStacks: number;
  chainCritChance: number;
  furyLifesteal: number;
  executeThreshold: number;
  executeHealPct: number;
  abyssMarkBonus: number;
  runRelics: RunRelicId[];
  mode: GameModeId;
  dailyMutators: DailyMutatorId[];
  nextWaveBonusUlt: number;
  activeFusions?: FusionId[];
  dissonantCount?: number;
  corruptedMutationActive?: boolean;
  audacityBonusActive?: boolean;
  ascensionLevel?: AscensionLevel;
  bannedCardIds?: string[];
  banishesRemaining?: number;
  lockedCardId?: string | null;
  focusedRootId?: string | null;
}

export interface SynergyDef {
  category: CardCategory;
  name: string;
  description: string;
  threshold: number;
}

export type BossSpecialKind =
  | 'slam'
  | 'summon'
  | 'rune_volley'
  | 'cursed_pool'
  | 'fire_pillars'
  | 'hydro_beam'
  | 'tidal_coil'
  | 'spectral_hunt';

export type PegKind = 'normal' | 'bumper' | 'gold' | 'ember' | 'split';

export interface WavePreviewEntry {
  kind: EnemyKind;
  name: string;
  count: number;
  roleTag: string;
  isBoss: boolean;
  bossVariant?: BossVariant;
}

export interface WavePreview {
  wave: number;
  totalEnemies: number;
  isBossWave: boolean;
  isMiniBossWave: boolean;
  bossName: string | null;
  bossHint: string | null;
  tacticalTip: string;
  anomaly: WaveAnomalyDef | null;
  entries: WavePreviewEntry[];
  reinforcementsCount?: number;
  reinforcementKinds?: Exclude<EnemyKind, 'boss'>[];
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  atk: number;
  attackInterval: number;
  attackTimer: number;
  healCooldown?: number;
  range: number;
  goldReward: number;
  ballReward: number;
  poisonDps: number;
  poisonTimer: number;
  hitFlashTimer: number;
  attackLungeTimer: number;
  knockbackX: number;
  color: string;
  accentColor: string;
  isBoss: boolean;
  bossVariant?: BossVariant;
  poisonStacks: number;
  slowTimer: number;
  stunTimer: number;
  charmedTurns?: number;
  abyssMark: number;
  /** Boss-only: seconds until the next Ancestral Slam can be telegraphed */
  specialCooldown: number;
  /** Boss-only: remaining telegraph seconds before the Ancestral Slam lands (0 = idle) */
  specialTelegraph: number;
  /** Boss-only: arena X where the Ancestral Slam will impact */
  specialTargetX: number;
  bossPhase: 1 | 2;
  bossCycleIndex: number;
  specialKind: BossSpecialKind;
  specialDuration: number;
  pendingVolleyShots: number;
  pendingVolleyTimer: number;
  isGoldenSpirit?: boolean;
  firstHitTaken?: boolean;
  reactionCooldown?: number;
  element?: ElementId;
  archetype?: EnemyArchetype;
  homeX?: number;
  turnAnimPhase?: 'idle' | 'approach' | 'strike' | 'return' | 'windup';
  turnAnimTimer?: number;
  isRolling?: boolean;
  rollAngle?: number;
  telegraphedSpecialReady?: boolean;
  /** v10.1: golpe pesado armado — cai no próximo turno de ataque deste inimigo */
  heavyReady?: boolean;
  /** v10.1: ataques normais desferidos desde o último golpe pesado */
  heavyTurnCount?: number;
  /** v10.2: escudo já recebido da Barreira de Cipó (zera quando o escudo quebra) — limita o total por curandeira */
  vineShield?: number;
  intentLabel?: string;
  intentKind?: EnemyIntentKind;
  intentValue?: number;
  intentSubLabel?: string;
  combatState?: EnemyCombatState;
  tile?: number;
  moveTiles?: number;
  rangeTiles?: number;
}

export interface DyingEnemy {
  id: number;
  kind: EnemyKind;
  isBoss: boolean;
  bossVariant?: BossVariant;
  chapterId: ChapterId;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
}

export interface Projectile {
  id: number;
  fromHero: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isCrit: boolean;
  color: string;
  style: 'blade' | 'arrow' | 'orb' | 'axe' | 'scythe' | 'enemy_bolt';
  splashRadius: number;
  targetId?: number;
  trail: Array<{ x: number; y: number }>;
  behavior?: ProjectileBehavior;
  gravity?: number;
  pierceLeft?: number;
  knockbackForce?: number;
  returning?: boolean;
  elapsed?: number;
  maxOutTime?: number;
  homingStrength?: number;
  isSupreme?: boolean;
  spawnAcidPool?: boolean;
  splitCount?: number;
  leaveFireTrail?: boolean;
  solarBurst?: boolean;
  stunDuration?: number;
  vortexOnKill?: boolean;
  isCorrupted?: boolean;
  /** v10.1: golpe pesado telegrafado por inimigo comum — passível de Bloqueio Perfeito */
  isHeavy?: boolean;
  enemyVfx?: EnemyProjectileVfx;
}

export interface FlyingLootBall {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  value: number;
}

export interface LightningArc {
  id: number;
  points: Array<{ x: number; y: number }>;
  timer: number;
  maxTimer: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface HealBeam {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  timer: number;
  maxTimer: number;
}

export interface GroundHazard {
  id: number;
  kind: 'fire' | 'acid' | 'quake' | 'lavra_maldita' | 'brasa_boitata';
  x: number;
  radius: number;
  dps: number;
  timer: number;
  maxTimer: number;
  hostile?: boolean;
  tickTimer?: number;
}

export interface HeroAfterimage {
  x: number;
  y: number;
  heroId: HeroId;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface CardEvolutionState {
  tier: CardEvolutionTier;
  nextLevel: number;
  tierLabel: 'Base' | 'Desperta' | 'Ancestral';
  scaleMultiplier: number;
  isEvolved: boolean;
}

export interface UpgradeCard {
  id: string;
  name: string;
  description: string;
  getDescription?: (nextLevel: number, evo: CardEvolutionState) => string;
  rarity: CardRarity;
  category: CardCategory;
  cost: number;
  icon: string;
  heroId?: HeroId;
  isSignature?: boolean;
  apply: (stats: RunHeroStats, nextLevel: number, evo: CardEvolutionState) => RunHeroStats;
}

export interface DropBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  value: 1 | 5 | 10;
  triggeredGateIds: Set<number>;
  hue: number;
  trail: Array<{ x: number; y: number }>;
  guardianOrb?: HeroId;
  guardianTriggered?: boolean;
}

export interface Peg {
  id: number;
  x: number;
  y: number;
  radius: number;
  glowTimer: number;
  isBumper?: boolean;
  kind: PegKind;
  specialCooldown: number;
}

export interface MultiplierGate {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'multiply' | 'add';
  value: number;
  moving: boolean;
  speed: number;
  minX: number;
  maxX: number;
  flashTimer: number;
}

export interface Bucket {
  id: number;
  x: number;
  width: number;
  multiplier: number;
  flashTimer: number;
  color: string;
  label: string;
}

export interface MetaUpgrades {
  atkLevel: number;
  hpLevel: number;
  ballLevel: number;
  goldLevel: number;
}

export interface MetaSave {
  gold: number;
  unlockedHeroes: HeroId[];
  selectedHero: HeroId;
  selectedChapter: ChapterId;
  equipment: EquipmentSlots;
  upgrades: MetaUpgrades;
  bestWave: number;
  runsCompleted: number;
  clearedChapters: ChapterId[];
  highestCrit: number;
  totalKills: number;
  lastDailyCompletedDate?: string;
  bossRushClears?: number;
  bestAbyssWave?: number;
  claimedAchievements?: AchievementId[];
  heroMastery?: Partial<Record<HeroId, number>>;
  activeContracts?: ActiveContractProgress[];
  contractsCompleted?: number;
  totalPulsesUsed?: number;
  totalGoldenSpirits?: number;
  totalDodges?: number;
  maxSynergiesInRun?: number;
  discoveredFusions?: FusionId[];
  maxUnlockedAscension?: AscensionLevel;
  selectedAscension?: AscensionLevel;
  discoveredRelics?: RunRelicId[];
  runHistory?: RunHistoryEntry[];
  totalReactions?: number;
  bloodMoonClears?: number;
}
