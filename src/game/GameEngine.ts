import {
  FishTier,
  AbilityType,
  LevelConfig,
  PlayerStats,
} from '../types/game';
import {
  GAME_CONSTANTS,
  SPECIES_LIST,
  getXPForTier,
  getPulReward,
  generateLevelConfig,
  CHARACTERS,
  ZONES,
} from '../utils/constants';
import { soundManager } from '../utils/audio';
import { triggerHaptic } from '../utils/storage';
import { getBossTailBite } from './bossMechanics';
import {
  getResponsiveCanvasSize,
  mapPointerToWorld,
  PointerInputType,
} from './controls';
import {
  DANGEROUS_SIZE_RATIO,
  EDIBLE_SIZE_RATIO,
  getFoodRelationship,
  getFrenzyLevel,
  getFrenzyMultiplier,
  preserveLargestSize,
} from './foodChain';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'bubble' | 'bite' | 'sparkle' | 'dash' | 'trash_ring' | 'scale';
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
}

export interface NPCFish {
  id: string;
  speciesId: string;
  name: string;
  tier: FishTier;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX?: number;
  targetY?: number;
  speed: number;
  size: number;
  points: number;
  color: string;
  accentColor: string;
  facing: 1 | -1; // 1: sağ, -1: sol
  isSpecial?: boolean;
  bodyType: string;
  isTrash?: boolean;
  isPearl?: boolean;
  isGold?: boolean;
  swimPhase: number;
  state: 'wander' | 'chase' | 'flee';
  isPuffed?: boolean;
  puffTimer?: number;
  chaseTimer?: number;
  fatigueTimer?: number;
  isOpeningMouth?: boolean;
  schoolId?: string;
}

export interface HazardItem {
  id: string;
  type: 'jellyfish' | 'puffer' | 'stingray' | 'eel' | 'hook' | 'ghost_net';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  stateTimer: number;
  isPuffed?: boolean;
}

export interface EelNest {
  id: string;
  x: number;
  y: number;
  state: 'hidden' | 'warning' | 'strike' | 'retract';
  timer: number;
  strikeProgress: number;
  cooldownTimer: number;
  angle: number;
}

export interface BossEntity {
  id: string;
  name: string;
  maxHp: number;
  hp: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: 1 | 2;
  isEnraged: boolean;
  attackTimer: number;
  facing: 1 | -1;
  state: 'swim' | 'prepare_charge' | 'charge' | 'recover';
  chargeTargetX?: number;
  chargeTargetY?: number;
  tailHitCooldown: number;
}

export interface GameEngineEvents {
  onHUDUpdate: (data: {
    score: number;
    stageScore: number;
    targetScore: number;
    levelNumber: number;
    tier: FishTier;
    xp: number;
    targetXP: number;
    combo: number;
    multiplier: number;
    isFrenzy: boolean;
    frenzyTimer: number;
    timeLeft: number;
    trashCount: number;
    targetTrash: number;
    hasShield: boolean;
    activeAbilities: AbilityType[];
    canDash: boolean;
    dashCharges: number;
    dashMaxCharges: number;
    dashCooldownTimer?: number;
    dashCooldownMax?: number;
    bossHP?: number;
    bossMaxHP?: number;
    bossName?: string;
    livesRemaining: number;
    respawnTimer: number;
    frenzyMeter: number;
    frenzyLevel: 0 | 1 | 2;
    edibleSpecies: string[];
    characterName: string;
    evolutionFeastTimer: number;
  }) => void;
  onConsumableUsed?: (consumableId: string) => void;
  onStageAdvance?: (result: {
    completedStage: number;
    nextStage: number;
    score: number;
    pulEarned: number;
    zoneChanged: boolean;
  }) => void;
  onRunOver: (result: {
    reason: string;
    score: number;
    pulEarned: number;
    pearlEarned: number;
    fishEaten: number;
    trashCount: number;
    maxCombo: number;
    maxTierReached: FishTier;
    stageReached: number;
    elapsedTimeSec: number;
  }) => void;
}

interface ParallaxElement {
  id: string;
  worldX: number;
  worldY: number;
  type: 'seaweed' | 'bubble' | 'trench_ridge';
  parallaxFactor: number;
  size: number;
  speedY?: number;
  swayPhase: number;
  color?: string;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private levelConfig: LevelConfig;
  private playerStats: PlayerStats;
  private events: GameEngineEvents;

  // Parallax Katmanı Elemanları (Yosunlar, Baloncuklar, Derinlik Siluetleri)
  private parallaxElements: ParallaxElement[] = [];

  // Oyun Durumu
  private isRunning = false;
  private isPaused = false;
  private animFrameId: number | null = null;
  private lastTime = 0;
  private schoolTimer = 10;
  private hasFinished = false;
  private resizeObserver: ResizeObserver | null = null;
  private largestPlayerSize = 22;
  private cameraShake = 0;
  private cameraShakeIntensity = 0;
  private touchControlActive = false;
  private smoothedFrameTime = 1 / 60;
  private adaptiveQuality = 1;
  private frameCounter = 0;

  // Oyuncu Durumu
  public player = {
    x: 210,
    y: 400,
    targetX: 210,
    targetY: 400,
    vx: 0,
    vy: 0,
    tier: 1 as FishTier,
    xp: 0,
    targetXP: 100,
    size: 26,
    facing: 1 as 1 | -1,
    swimPhase: 0,
    isDashing: false,
    dashTimer: 0,
    dashFatigueTimer: 0,
    dashCooldownTimer: 0,
    dashCharges: 1,
    dashMaxCharges: 1,
    hasShield: false,
    ghostTimer: 0,
    stunTimer: 0,
    isSuctionActive: false,
    invincibleTimer: 0,
    biteTimer: 0,
    biteStrength: 0,
  };

  // Skor & İlerleme & Dinamik Zorluk
  private score = 0;
  private stageStartScore = 0;
  private currentTargetScore = 500;
  private comboChain = 0;
  private comboTimer = 0;
  private isFrenzy = false;
  private frenzyMeter = 0;
  private frenzyLevel: 0 | 1 | 2 = 0;
  private timeLeft = 0;
  private livesRemaining = 3;
  private isRespawning = false;
  private respawnTimer = 0;
  private trashCollected = 0;
  private trashCollectedRun = 0;
  private fishEatenCount = 0;
  private pearlsCollected = 0;
  private maxComboChain = 0;
  private maxTierReached: FishTier = 1;
  private superMagnetTimer = 0;
  private evolutionFeastTimer = 0;
  private wasDamaged = false;
  private elapsedTime = 0;
  public currentDifficultyFactor = 1.0;

  // Aktif Roguelite Yetenekler
  private activeAbilities: Set<AbilityType> = new Set();

  // NPC ve Varlıklar
  private npcs: NPCFish[] = [];
  private hazards: HazardItem[] = [];
  private eelNests: EelNest[] = [];
  private boss: BossEntity | null = null;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  // Çevre, Dünya Boyutları & Kamera
  public WORLD_WIDTH = 1400;
  public WORLD_HEIGHT = 2000;
  public cameraX = 0;
  public cameraY = 0;
  private lightRadius = 220;

  constructor(
    canvas: HTMLCanvasElement,
    levelConfig: LevelConfig,
    playerStats: PlayerStats,
    events: GameEngineEvents
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.levelConfig = levelConfig;
    // React state'ini motor içinden doğrudan değiştirmemek için oturuma özel kopya.
    this.playerStats = {
      ...playerStats,
      upgrades: { ...playerStats.upgrades },
      consumables: { ...playerStats.consumables },
    };
    this.events = events;

    this.initGame();
  }

  private consumeConsumable(id: string): boolean {
    const count = this.playerStats.consumables[id] || 0;
    if (count <= 0) return false;

    this.playerStats.consumables[id] = count - 1;
    this.events.onConsumableUsed?.(id);
    return true;
  }

  private resizeCanvas(initial = false) {
    const rect = this.canvas.getBoundingClientRect();
    const metrics = getResponsiveCanvasSize(
      rect.width || window.innerWidth || GAME_CONSTANTS.CANVAS_WIDTH,
      rect.height || window.innerHeight || GAME_CONSTANTS.CANVAS_HEIGHT
    );
    const width = metrics.canvasWidth;
    const height = metrics.canvasHeight;

    if (this.canvas.width === width && this.canvas.height === height && !initial) return;

    this.canvas.width = width;
    this.canvas.height = height;

    const targetWorldWidth = metrics.worldWidth;
    const targetWorldHeight = metrics.worldHeight;
    this.WORLD_WIDTH = initial ? targetWorldWidth : Math.max(this.WORLD_WIDTH, targetWorldWidth);
    this.WORLD_HEIGHT = initial ? targetWorldHeight : Math.max(this.WORLD_HEIGHT, targetWorldHeight);

    if (!initial) {
      this.player.x = Math.max(30, Math.min(this.WORLD_WIDTH - 30, this.player.x));
      this.player.y = Math.max(50, Math.min(this.WORLD_HEIGHT - 50, this.player.y));
      this.cameraX = Math.max(
        0,
        Math.min(this.WORLD_WIDTH - this.canvas.width, this.player.x - this.canvas.width / 2)
      );
      this.cameraY = Math.max(
        0,
        Math.min(this.WORLD_HEIGHT - this.canvas.height, this.player.y - this.canvas.height / 2)
      );
    }
  }

  private initGame() {
    this.resizeCanvas(true);

    // Karakter ve bölüm başlangıç özellikleri. Eski formül her iki bölümde
    // bir Tier vererek 15. bölümde maksimum boya ulaştırıyordu; artık büyüme
    // döngüsü her dalışta oynanabilir kalıyor.
    const char = this.playerStats.selectedCharacterId;
    const levelBaseTier = this.levelConfig.isEndlessMode
      ? 8
      : Math.min(3, 1 + Math.floor((this.levelConfig.zoneId - 1) / 2));
    let startTier = levelBaseTier as FishTier;

    if (char === 'orhan') {
      startTier = Math.min(GAME_CONSTANTS.MAX_TIER, startTier + 1) as FishTier;
    }
    if (this.consumeConsumable('start_boost')) {
      startTier = Math.min(GAME_CONSTANTS.MAX_TIER, startTier + 1) as FishTier;
    }

    const startsWithShield =
      char === 'capkin' || this.consumeConsumable('extra_shield');
    if (this.consumeConsumable('super_magnet')) {
      this.superMagnetTimer = 20;
    }
    const startsWithFrenzyBait = this.consumeConsumable('second_chance');

    // Dünyanın ortasında başlat
    this.player.x = this.WORLD_WIDTH / 2;
    this.player.y = this.WORLD_HEIGHT / 2;
    this.player.targetX = this.player.x;
    this.player.targetY = this.player.y;
    this.cameraX = this.player.x - this.canvas.width / 2;
    this.cameraY = this.player.y - this.canvas.height / 2;

    this.player.tier = startTier;
    this.player.xp = 0;
    this.player.targetXP =
      startTier === GAME_CONSTANTS.MAX_TIER ? getXPForTier(startTier) * 3 : getXPForTier(startTier);
    this.player.size = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, startTier - 1);
    this.largestPlayerSize = this.player.size;
    this.player.biteTimer = 0;
    this.player.biteStrength = 0;
    this.player.hasShield = startsWithShield;
    this.timeLeft = 0;
    this.livesRemaining = 3;
    this.isRespawning = false;
    this.respawnTimer = 0;
    this.trashCollected = 0;
    this.trashCollectedRun = 0;
    this.fishEatenCount = 0;
    this.pearlsCollected = 0;
    this.maxComboChain = 0;
    this.maxTierReached = startTier;
    this.wasDamaged = false;
    this.hasFinished = false;
    this.score = 0;
    this.stageStartScore = 0;
    this.currentTargetScore = this.levelConfig.targetScore;
    this.comboChain = 0;
    this.comboTimer = 0;
    this.isFrenzy = false;
    this.frenzyMeter = startsWithFrenzyBait ? 40 : 0;
    this.frenzyLevel = 0;
    this.evolutionFeastTimer = 0;
    this.elapsedTime = 0;
    this.currentDifficultyFactor = 1.0;

    // Çift dash yeteneği / perk kontrolleri
    this.player.dashMaxCharges = 1;
    this.player.dashCharges = 1;

    // Başlangıç NPC popülasyonu
    this.npcs = [];
    this.hazards = [];
    this.eelNests = [];
    this.boss = null;
    this.particles = [];
    this.floatingTexts = [];

    this.initParallaxElements();
    this.populateInitialNPCs();
  }

  private initParallaxElements() {
    this.parallaxElements = [];

    // 1. Derinlik Sırtları & Batık Siluetleri (Parallax 0.25 - Yavaş hareket)
    for (let i = 0; i < 9; i++) {
      this.parallaxElements.push({
        id: `ridge_${i}`,
        worldX: (i * (this.WORLD_WIDTH + 400)) / 9 - 200,
        worldY: 250 + Math.random() * (this.WORLD_HEIGHT - 450),
        type: 'trench_ridge',
        parallaxFactor: 0.25,
        size: 130 + Math.random() * 110,
        swayPhase: Math.random() * Math.PI * 2,
        color: 'rgba(2, 44, 34, 0.22)',
      });
    }

    // 2. Arka Plan Yavaş Yosunlar (Parallax 0.5 - Yosun Dalgalanması)
    for (let i = 0; i < 24; i++) {
      this.parallaxElements.push({
        id: `seaweed_${i}`,
        worldX: Math.random() * this.WORLD_WIDTH,
        worldY: 120 + Math.random() * (this.WORLD_HEIGHT - 250),
        type: 'seaweed',
        parallaxFactor: 0.5,
        size: 85 + Math.random() * 85,
        swayPhase: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? 'rgba(5, 150, 105, 0.35)' : 'rgba(16, 185, 129, 0.28)',
      });
    }

    // 3. Yavaş Süzülen Arka Plan Su Baloncukları (Parallax 0.38)
    for (let i = 0; i < 32; i++) {
      this.parallaxElements.push({
        id: `bg_bubble_${i}`,
        worldX: Math.random() * this.WORLD_WIDTH,
        worldY: Math.random() * this.WORLD_HEIGHT,
        type: 'bubble',
        parallaxFactor: 0.38,
        size: 3 + Math.random() * 6.5,
        speedY: -(0.3 + Math.random() * 0.7),
        swayPhase: Math.random() * Math.PI * 2,
        color: 'rgba(224, 242, 254, 0.32)',
      });
    }
  }

  private populateInitialNPCs() {
    const viewportScale =
      (this.canvas.width * this.canvas.height) /
      (GAME_CONSTANTS.CANVAS_WIDTH * GAME_CONSTANTS.CANVAS_HEIGHT);
    const responsivePopulation = Math.min(30, Math.floor(Math.max(0, viewportScale - 1) * 6));
    const totalNPCs =
      22 +
      responsivePopulation +
      Math.min(12, Math.floor(this.levelConfig.levelNumber / 3));
    for (let i = 0; i < totalNPCs; i++) {
      this.spawnNPC(true);
    }

    // Başlangıç balık sürüsü
    this.spawnSchoolOfFish();

    // Başlangıç tehlikeleri
    const hazardCount = Math.min(8, 3 + Math.floor(this.levelConfig.zoneId * 0.8));
    for (let i = 0; i < hazardCount; i++) {
      this.spawnHazard();
    }

    // Bölge 2+: Mercan Resifi Müren Yuvaları (Pusu Kurma Mekaniği)
    if (this.levelConfig.zoneId >= 2) {
      const nestCount = 4 + Math.floor(this.levelConfig.zoneId * 0.8);
      for (let i = 0; i < nestCount; i++) {
        const x = 160 + (i * (this.WORLD_WIDTH - 320)) / Math.max(1, nestCount - 1) + (Math.random() - 0.5) * 40;
        const y = this.WORLD_HEIGHT - 90 - (i % 2) * 60;
        this.eelNests.push({
          id: `eel_nest_${i}`,
          x,
          y,
          state: 'hidden',
          timer: 0,
          strikeProgress: 0,
          cooldownTimer: 1 + Math.random() * 2.5,
          angle: -Math.PI / 2 + (Math.random() - 0.5) * 0.6,
        });
      }
    }

    // Boss Seviyesi: Dev Bölge Boss'u
    if (this.levelConfig.isBossLevel) {
      let bossName = 'Dev Müren Boss 👑';
      if (this.levelConfig.bossType === 'giant_predator') bossName = 'Dev Lüfer Boss 👑';
      if (this.levelConfig.bossType === 'fishing_boat') bossName = 'Balıkçı Filosu Boss 👑';
      if (this.levelConfig.bossType === 'deep_angler') bossName = 'Derin Deniz Angler 👑';

      const maxHp = 100 + this.levelConfig.zoneId * 25;
      this.boss = {
        id: 'zone_boss_active',
        name: bossName,
        maxHp,
        hp: maxHp,
        x: Math.max(
          140,
          Math.min(
            this.WORLD_WIDTH - 140,
            this.player.x + (Math.random() < 0.5 ? -1 : 1) * this.canvas.width * 0.48
          )
        ),
        y: Math.max(
          140,
          Math.min(this.WORLD_HEIGHT - 140, this.player.y - this.canvas.height * 0.18)
        ),
        vx: 2.0,
        vy: 0,
        size: 75 + this.levelConfig.zoneId * 18,
        phase: 1,
        isEnraged: false,
        attackTimer: 0,
        facing: 1,
        state: 'swim',
        tailHitCooldown: 0,
      };

      this.spawnFloatingText(
        this.boss.x,
        this.boss.y - this.boss.size,
        `👑 ${bossName} SAHADA!`,
        '#ef4444'
      );
    }
  }

  private spawnSchoolOfFish() {
    // 12-18 adet minik av balığı yan yana sürü halinde yüzer
    const schoolSize = 12 + Math.floor(Math.random() * 7);
    const side = Math.random() < 0.5 ? -1 : 1;
    const startX = side === -1 ? this.cameraX - 80 : this.cameraX + this.canvas.width + 80;
    const startY = this.cameraY + 80 + Math.random() * (this.canvas.height - 160);

    const baseSpeed = 70 + Math.random() * 20;
    const facing: 1 | -1 = side === -1 ? 1 : -1;
    const schoolId = `school_${Math.random().toString(36).slice(2, 8)}`;

    // Oyuncunun yiyebileceği türlerden sürü seç
    const preySpeciesList = SPECIES_LIST.filter(
      (species) =>
        species.isPrey &&
        16 * species.sizeMultiplier <= this.player.size * EDIBLE_SIZE_RATIO
    );
    const chosenSpecies = preySpeciesList.length > 0
      ? preySpeciesList[Math.floor(Math.random() * preySpeciesList.length)]
      : SPECIES_LIST.find((s) => s.id === 'hamsi')!;

    for (let i = 0; i < schoolSize; i++) {
      const offsetX = (Math.random() - 0.5) * 70;
      const offsetY = (i - schoolSize / 2) * 12 + (Math.random() - 0.5) * 14;

      this.npcs.push({
        id: Math.random().toString(36).substring(2, 9),
        speciesId: chosenSpecies.id,
        name: chosenSpecies.name,
        tier: chosenSpecies.tier,
        x: Math.max(20, Math.min(this.WORLD_WIDTH - 20, startX + offsetX)),
        y: Math.max(50, Math.min(this.WORLD_HEIGHT - 50, startY + offsetY)),
        vx: facing * (baseSpeed / 60),
        vy: (Math.random() - 0.5) * 0.15,
        speed: baseSpeed,
        size: 16 * chosenSpecies.sizeMultiplier * 0.88,
        points: chosenSpecies.points,
        color: chosenSpecies.color,
        accentColor: chosenSpecies.accentColor,
        facing,
        bodyType: chosenSpecies.bodyType,
        swimPhase: Math.random() * Math.PI * 2,
        state: 'wander',
        schoolId,
      });
    }

    this.spawnFloatingText(
      Math.max(60, Math.min(this.WORLD_WIDTH - 60, startX)),
      Math.max(60, Math.min(this.WORLD_HEIGHT - 60, startY)),
      `Sürü Yaklaşıyor! 🐟 (${chosenSpecies.name})`,
      '#38bdf8'
    );
  }

  private spawnNPC(initial = false) {
    const isTrash = Math.random() < 0.14 && this.trashCollected < this.levelConfig.trashCount;
    const isGold = !isTrash && Math.random() < 0.035;
    const isPearl = !isTrash && !isGold && Math.random() < 0.025;

    let species = SPECIES_LIST.find((s) => s.id === 'hamsi')!;

    if (isTrash) {
      species = SPECIES_LIST.find((s) => s.id === 'sea_trash')!;
    } else if (isGold) {
      species = SPECIES_LIST.find((s) => s.id === 'gold_fish')!;
    } else if (isPearl) {
      species = SPECIES_LIST.find((s) => s.id === 'pearl_oyster')!;
    } else {
      // Besin zinciri doğrudan görünen boya göre kurulur. Böylece aynı Tier
      // etiketine güvenmek yerine oyuncu ekranda neyin av, neyin tehdit
      // olduğunu sezgisel olarak okuyabilir.
      const playerSize = this.player.size;
      const roll = Math.random();
      let candidates: typeof SPECIES_LIST = [];

      if (roll < 0.68) {
        candidates = SPECIES_LIST.filter((candidate) => {
          const size = 16 * candidate.sizeMultiplier;
          return candidate.isPrey && size <= playerSize * EDIBLE_SIZE_RATIO && size >= playerSize * 0.3;
        });
      } else if (roll < 0.82) {
        candidates = SPECIES_LIST.filter((candidate) => {
          const size = 16 * candidate.sizeMultiplier;
          return candidate.isPrey && size > playerSize * EDIBLE_SIZE_RATIO && size <= playerSize * DANGEROUS_SIZE_RATIO;
        });
      } else {
        candidates = SPECIES_LIST.filter((candidate) => {
          const size = 16 * candidate.sizeMultiplier;
          return candidate.isPrey && size > playerSize * DANGEROUS_SIZE_RATIO && size <= playerSize * 1.85;
        });
      }

      if (candidates.length === 0) {
        candidates = SPECIES_LIST.filter((candidate) => {
          const size = 16 * candidate.sizeMultiplier;
          return candidate.isPrey && size <= Math.max(16, playerSize * EDIBLE_SIZE_RATIO);
        });
      }

      species = candidates[Math.floor(Math.random() * candidates.length)] || SPECIES_LIST[0];
    }

    // Kamera etrafında veya dünya içinde doğma
    let x = 0;
    let y = 0;
    if (initial) {
      x = 50 + Math.random() * (this.WORLD_WIDTH - 100);
      y = 100 + Math.random() * (this.WORLD_HEIGHT - 200);
    } else {
      const side = Math.random() < 0.5 ? -1 : 1;
      x = side === -1 ? this.cameraX - 60 : this.cameraX + this.canvas.width + 60;
      y = this.cameraY + Math.random() * this.canvas.height;
    }

    x = Math.max(30, Math.min(this.WORLD_WIDTH - 30, x));
    y = Math.max(60, Math.min(this.WORLD_HEIGHT - 60, y));

    // Dinamik zorlukla dengelenmiş yüzme hızı
    const speedMult = Math.min(1.3, 0.95 + (this.currentDifficultyFactor - 1) * 0.2);
    const baseSpeed = species.baseSpeed * (0.8 + Math.random() * 0.4) * speedMult;
    const facing: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const vx = facing * (baseSpeed / 60);

    this.npcs.push({
      id: Math.random().toString(36).substring(2, 9),
      speciesId: species.id,
      name: species.name,
      tier: species.tier,
      x,
      y,
      vx,
      vy: (Math.random() - 0.5) * 0.4,
      speed: baseSpeed,
      size: 16 * species.sizeMultiplier,
      points: species.points,
      color: species.color,
      accentColor: species.accentColor,
      facing,
      bodyType: species.bodyType,
      isSpecial: species.isSpecial,
      isTrash: species.id === 'sea_trash',
      isPearl: species.id === 'pearl_oyster',
      isGold: species.id === 'gold_fish',
      swimPhase: Math.random() * Math.PI * 2,
      state: 'wander',
      chaseTimer: 0,
      fatigueTimer: 0,
    });
  }

  private spawnHazard() {
    const types: HazardItem['type'][] = ['jellyfish'];
    if (this.levelConfig.zoneId >= 2) types.push('puffer');
    if (this.levelConfig.zoneId >= 4) types.push('hook');

    const type = types[Math.floor(Math.random() * types.length)];
    const x = 60 + Math.random() * (this.WORLD_WIDTH - 120);
    const y = type === 'hook' ? 20 : 120 + Math.random() * (this.WORLD_HEIGHT - 240);

    this.hazards.push({
      id: Math.random().toString(36).substring(2, 9),
      type,
      x,
      y,
      vx: (Math.random() - 0.5) * 0.8,
      vy: type === 'hook' ? 0.6 : (Math.random() - 0.5) * 0.5,
      size: type === 'hook' ? 24 : 30,
      stateTimer: 0,
      isPuffed: false,
    });
  }

  // Kullanıcı Girdi Metotları (Touch / Drag / Tap)
  public setTargetPosition(
    clientX: number,
    clientY: number,
    inputType: PointerInputType = 'mouse'
  ) {
    const rect = this.canvas.getBoundingClientRect();
    const target = mapPointerToWorld({
      clientX,
      clientY,
      inputType,
      rectLeft: rect.left,
      rectTop: rect.top,
      rectWidth: rect.width,
      rectHeight: rect.height,
      canvasWidth: this.canvas.width,
      canvasHeight: this.canvas.height,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      worldWidth: this.WORLD_WIDTH,
      worldHeight: this.WORLD_HEIGHT,
      playerSize: this.player.size,
    });
    this.touchControlActive = target.isDirectTouch;
    this.player.targetX = target.x;
    this.player.targetY = target.y;
  }

  private getDashCooldown(): number {
    const upgradeLevel = this.playerStats.upgrades['dash_cooldown'] || 0;
    let cooldown = 2.2 - upgradeLevel * 0.2;
    if (this.playerStats.selectedCharacterId === 'levo') cooldown *= 0.75;
    return Math.max(1, cooldown);
  }

  public triggerDash() {
    if (this.player.stunTimer > 0) return;
    if (this.player.isDashing || this.player.dashCharges <= 0) return;

    this.player.isDashing = true;
    this.player.dashTimer = GAME_CONSTANTS.DASH_DURATION_SEC;
    this.player.dashFatigueTimer = 0;
    this.player.dashCharges -= 1;

    // Her dolum bir dash hakkını geri getirir. Çift Dash yeteneği artık
    // gerçekten iki hamlenin arka arkaya kullanılmasına izin verir.
    if (this.player.dashCooldownTimer <= 0) {
      this.player.dashCooldownTimer = this.getDashCooldown();
    }

    soundManager.playDash();
    triggerHaptic('medium', this.playerStats.hapticsEnabled);

    // Dash parçacıkları
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: this.player.x,
        y: this.player.y,
        vx: -this.player.facing * (2 + Math.random() * 4),
        vy: (Math.random() - 0.5) * 2,
        size: 3 + Math.random() * 4,
        color: '#38bdf8',
        alpha: 0.8,
        life: 0,
        maxLife: 0.3,
        type: 'dash',
      });
    }
  }

  public setSuction(active: boolean) {
    this.player.isSuctionActive = active && this.activeAbilities.has('suction');
  }

  public addAbility(ability: AbilityType, shouldResume = true) {
    this.activeAbilities.add(ability);
    if (ability === 'shield') {
      this.player.hasShield = true;
    }
    if (ability === 'double_dash') {
      this.player.dashMaxCharges = 2;
      this.player.dashCharges = 2;
    }
    if (shouldResume) this.resume();
  }

  // Ana Oyun Döngüsü
  public start() {
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.resizeCanvas();
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.canvas);
    soundManager.startAmbientMusic(this.levelConfig.zoneId);

    const loop = (currentTime: number) => {
      if (!this.isRunning) return;

      const dt = Math.min(0.033, (currentTime - this.lastTime) / 1000);
      this.lastTime = currentTime;

      if (!this.isPaused) {
        this.update(dt);
        this.render();
      }

      this.animFrameId = requestAnimationFrame(loop);
    };

    this.animFrameId = requestAnimationFrame(loop);
  }

  public pause() {
    this.isPaused = true;
    soundManager.stopAmbientMusic();
  }

  public resume() {
    this.isPaused = false;
    this.lastTime = performance.now();
    soundManager.startAmbientMusic(this.levelConfig.zoneId);
  }

  public stop() {
    this.isRunning = false;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    soundManager.stopAmbientMusic();
  }

  // Fizik ve Mantık Güncellemesi
  private update(dt: number) {
    // Dinamik Zorluk Ölçekleyici Güncellemesi
    this.elapsedTime += dt;
    this.frameCounter += 1;
    this.smoothedFrameTime =
      this.smoothedFrameTime * 0.94 + dt * 0.06;
    this.adaptiveQuality =
      this.smoothedFrameTime > 0.027
        ? 0.58
        : this.smoothedFrameTime > 0.021
          ? 0.76
          : 1;

    if (this.player.biteTimer > 0) {
      this.player.biteTimer = Math.max(0, this.player.biteTimer - dt);
      this.player.biteStrength = Math.sin((this.player.biteTimer / 0.24) * Math.PI);
    } else {
      this.player.biteStrength = 0;
    }
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt);
    }

    const timeFactor = Math.min(0.5, this.elapsedTime / 120); // 2 dakikada %50 kademeli artış
    const tierFactor = (this.player.tier - 1) * 0.12; // Her Tier için %12 zorluk çarpanı
    this.currentDifficultyFactor = 1.0 + timeFactor + tierFactor;

    // Görüş alanı büyüdükçe balık yoğunluğu da artar; masaüstü tam ekranda
    // mobil için tasarlanmış 22 balıkla boş bir okyanus görünmez.
    const viewportScale =
      (this.canvas.width * this.canvas.height) /
      (GAME_CONSTANTS.CANVAS_WIDTH * GAME_CONSTANTS.CANVAS_HEIGHT);
    const idealNPCCount =
      22 +
      this.player.tier * 3 +
      Math.floor(Math.max(0, viewportScale - 1) * 7);
    const targetNPCCount = Math.min(
      76,
      Math.max(22, Math.round(idealNPCCount * this.adaptiveQuality))
    );
    if (this.npcs.length < targetNPCCount && Math.random() < Math.min(1, dt * 9)) {
      this.spawnNPC(false);
    }
    const npcBudget = targetNPCCount + 22;
    if (this.npcs.length > npcBudget) {
      this.npcs.sort(
        (a, b) =>
          Math.hypot(a.x - this.player.x, a.y - this.player.y) -
          Math.hypot(b.x - this.player.x, b.y - this.player.y)
      );
      this.npcs.length = npcBudget;
    }

    // Parallax Baloncuk Hareketi
    for (const p of this.parallaxElements) {
      if (p.type === 'bubble' && p.speedY) {
        p.worldY += p.speedY * 60 * dt;
        if (p.worldY < -20) {
          p.worldY = this.WORLD_HEIGHT + 20;
          p.worldX = Math.random() * this.WORLD_WIDTH;
        }
      }
    }

    // Balık Sürüsü Doğma Sayacı (Sıklaşmış ve bol sürü doğumu)
    this.schoolTimer -= dt;
    if (this.schoolTimer <= 0) {
      this.schoolTimer = 4.5 + Math.random() * 3.5;
      this.spawnSchoolOfFish();
    }

    // Ana koşu zamana karşı değildir; sayaç yalnız hayatta kalma süresini gösterir.
    this.timeLeft = this.elapsedTime;

    if (this.isRespawning) {
      this.respawnTimer = Math.max(0, this.respawnTimer - dt);
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      if (this.respawnTimer <= 0) {
        this.isRespawning = false;
        this.player.invincibleTimer = 3;
      }
    }

    if (this.superMagnetTimer > 0) {
      this.superMagnetTimer = Math.max(0, this.superMagnetTimer - dt);
    }
    if (this.evolutionFeastTimer > 0) {
      this.evolutionFeastTimer = Math.max(0, this.evolutionFeastTimer - dt);
    }

    // Hızlı ve aralıksız beslenme Frenzy göstergesini doldurur; duraksayınca
    // hızla boşalır. Frenzy yalnız skor/tempo ödülüdür, dokunulmazlık vermez.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboChain = 0;
    }

    const frenzyDecay = this.playerStats.selectedCharacterId === 'lufer' ? 10 : 14;
    this.frenzyMeter = Math.max(0, this.frenzyMeter - dt * frenzyDecay);
    this.frenzyLevel = getFrenzyLevel(this.frenzyMeter);
    this.isFrenzy = this.frenzyLevel > 0;

    // Oyuncu Hareket Güncellemesi
    this.updatePlayer(dt);

    // NPC Balıklar Güncellemesi & Çarpışma
    this.updateNPCs(dt);

    // Tehlikeler Güncellemesi
    this.updateHazards(dt);

    // Müren Yuvaları (Bölge 2+ Pusu Mekaniği)
    this.updateEelNests(dt);

    // Dev Boss Güncellemesi
    this.updateBoss(dt);

    // Parçacıklar & Kayan Yazılar
    this.updateParticles(dt);

    // HUD Bildirimi
    this.events.onHUDUpdate({
      score: this.score,
      stageScore: Math.max(0, this.score - this.stageStartScore),
      targetScore: this.levelConfig.targetScore,
      levelNumber: this.levelConfig.levelNumber,
      tier: this.player.tier,
      xp: this.player.xp,
      targetXP: this.player.targetXP,
      combo: this.comboChain,
      multiplier: getFrenzyMultiplier(this.frenzyLevel),
      isFrenzy: this.isFrenzy,
      frenzyTimer: this.frenzyMeter,
      timeLeft: Math.ceil(this.timeLeft),
      trashCount: this.trashCollected,
      targetTrash: this.levelConfig.trashCount,
      hasShield: this.player.hasShield,
      activeAbilities: Array.from(this.activeAbilities),
      canDash: this.player.dashCharges > 0 && !this.player.isDashing,
      dashCharges: this.player.dashCharges,
      dashMaxCharges: this.player.dashMaxCharges,
      dashCooldownTimer: Math.max(0, this.player.dashCooldownTimer),
      dashCooldownMax: this.getDashCooldown(),
      bossHP: this.boss?.hp,
      bossMaxHP: this.boss?.maxHp,
      bossName: this.boss?.name,
      livesRemaining: this.livesRemaining,
      respawnTimer: this.respawnTimer,
      frenzyMeter: this.frenzyMeter,
      frenzyLevel: this.frenzyLevel,
      edibleSpecies: this.getEdibleSpeciesNames(),
      characterName:
        CHARACTERS.find((item) => item.id === this.playerStats.selectedCharacterId)?.name ||
        CHARACTERS[0].name,
      evolutionFeastTimer: this.evolutionFeastTimer,
    });
  }

  private updatePlayer(dt: number) {
    if (this.player.stunTimer > 0) {
      this.player.stunTimer -= dt;
      // Şok durumunda geriye doğru savrulma fiziği
      this.player.vx *= 0.92;
      this.player.vy *= 0.92;
      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;
      this.player.x = Math.max(30, Math.min(this.WORLD_WIDTH - 30, this.player.x));
      this.player.y = Math.max(50, Math.min(this.WORLD_HEIGHT - 50, this.player.y));
      return;
    }
    if (this.player.invincibleTimer > 0) {
      this.player.invincibleTimer -= dt;
    }

    // Dash süreleri
    if (this.player.isDashing) {
      this.player.dashTimer -= dt;
      if (this.player.dashTimer <= 0) {
        this.player.isDashing = false;
        this.player.dashFatigueTimer = GAME_CONSTANTS.DASH_FATIGUE_DURATION_SEC;
      }
    } else if (this.player.dashFatigueTimer > 0) {
      this.player.dashFatigueTimer -= dt;
    }

    if (this.player.dashCooldownTimer > 0) {
      this.player.dashCooldownTimer -= dt;
      if (this.player.dashCooldownTimer <= 0) {
        this.player.dashCharges = Math.min(
          this.player.dashMaxCharges,
          this.player.dashCharges + 1
        );
        this.player.dashCooldownTimer =
          this.player.dashCharges < this.player.dashMaxCharges ? this.getDashCooldown() : 0;
      }
    }

    // Hız hesaplama (İlk levellerde ve Tier 1-2'de yormayan yumuşak sürüş)
    const character =
      CHARACTERS.find((item) => item.id === this.playerStats.selectedCharacterId) || CHARACTERS[0];
    let speed =
      GAME_CONSTANTS.BASE_SPEED *
      (this.player.tier === 1 ? 1.05 : 1.0) *
      (0.9 + character.speed * 0.03);
    if (this.player.isDashing) speed *= GAME_CONSTANTS.DASH_SPEED_MULTIPLIER;
    else if (this.player.dashFatigueTimer > 0 && this.player.tier > 2) speed *= GAME_CONSTANTS.DASH_FATIGUE_SLOW_FACTOR;

    // Akıntı etkisi (Bölge 3+)
    let currentX = 0;
    if (this.levelConfig.hasCurrent && this.levelConfig.currentVector) {
      currentX = this.levelConfig.currentVector.x * dt;
    }

    // Soft Su Altı İvme ve Atalet (Inertia) Fiziği
    const dx = this.player.targetX - this.player.x;
    const dy = this.player.targetY - this.player.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 4) {
      // Hedef doğrultuda yumuşak ivmelenme
      const targetVx = (dx / dist) * speed;
      const targetVy = (dy / dist) * speed;

      // Yumuşak su ivmelenmesi (soft acceleration)
      const steeringResponsiveness = this.touchControlActive ? 14 : 11;
      const accelFactor = Math.min(
        1,
        dt * (this.player.isDashing ? 22 : steeringResponsiveness)
      );
      this.player.vx += (targetVx - this.player.vx) * accelFactor;
      this.player.vy += (targetVy - this.player.vy) * accelFactor;
    } else {
      // Hedefe ulaşıldığında yumuşakça süzülerek yavaşlama (soft fluid friction)
      const friction = Math.min(1, dt * 7.5);
      this.player.vx *= (1 - friction);
      this.player.vy *= (1 - friction);
    }

    this.player.x += this.player.vx * dt + currentX;
    this.player.y += this.player.vy * dt;

    if (Math.abs(this.player.vx) > 8) {
      this.player.facing = this.player.vx > 0 ? 1 : -1;
    }

    // Oyuncu Dünya Sınır Kontrolü
    this.player.x = Math.max(30, Math.min(this.WORLD_WIDTH - 30, this.player.x));
    this.player.y = Math.max(50, Math.min(this.WORLD_HEIGHT - 50, this.player.y));

    // Kamera Yumuşak Takibi & İleriye İvme Odaklanması (Look-ahead Kamera Sistemi)
    const lookAheadX = this.player.facing * (this.player.isDashing ? 70 : 30);
    const targetCamX = Math.max(0, Math.min(this.WORLD_WIDTH - this.canvas.width, (this.player.x + lookAheadX) - this.canvas.width / 2));
    const targetCamY = Math.max(0, Math.min(this.WORLD_HEIGHT - this.canvas.height, this.player.y - this.canvas.height / 2));
    
    const camSpeed = Math.min(1, 10 * dt);
    this.cameraX += (targetCamX - this.cameraX) * camSpeed;
    this.cameraY += (targetCamY - this.cameraY) * camSpeed;

    // Yüzme kuyruk dalgası
    this.player.swimPhase += dt * (this.player.isDashing ? 24 : 12);

    // Otomatik Büyüme Mıknatısı (Büyüdükçe çevre etki alanı ve emiş gücü genişler!)
    const isMagnetActive =
      this.activeAbilities.has('magnet') || this.superMagnetTimer > 0;
    const magnetUpgrade = this.playerStats.upgrades['magnet_range'] || 0;
    const baseMagnetRange =
      18 +
      this.player.size * 0.18 +
      (isMagnetActive ? 36 : 0) +
      magnetUpgrade * 5;

    for (const npc of this.npcs) {
      if (!this.canEat(npc) && !npc.isTrash && !npc.isGold && !npc.isPearl) continue;
      const ndx = this.player.x - npc.x;
      const ndy = this.player.y - npc.y;
      const distanceSquared = ndx * ndx + ndy * ndy;
      if (
        distanceSquared >= baseMagnetRange * baseMagnetRange ||
        distanceSquared <= 25
      ) {
        continue;
      }
      const distance = Math.sqrt(distanceSquared);
      const pullSpeed =
        (isMagnetActive ? 105 : 34) + Math.min(30, this.player.size * 0.16);
      npc.x += (ndx / distance) * pullSpeed * dt;
      npc.y += (ndy / distance) * pullSpeed * dt;
    }

    // Emiş Yeteneği (Basılı tutunca önündeki avları çeker)
    if (this.player.isSuctionActive) {
      this.npcs.forEach((npc) => {
        if (this.canEat(npc)) {
          const ndx = this.player.x - npc.x;
          const ndy = this.player.y - npc.y;
          const ndist = Math.hypot(ndx, ndy);
          if (ndist < 160) {
            npc.x += (ndx / ndist) * 160 * dt;
            npc.y += (ndy / ndist) * 160 * dt;
          }
        }
      });
    }
  }

  private canEat(npc: NPCFish): boolean {
    return getFoodRelationship(this.player.size, npc.size) === 'prey';
  }

  private isDangerous(npc: NPCFish): boolean {
    return getFoodRelationship(this.player.size, npc.size) === 'predator';
  }

  private getEdibleSpeciesNames(): string[] {
    return SPECIES_LIST
      .filter(
        (species) =>
          species.isPrey &&
          getFoodRelationship(this.player.size, 16 * species.sizeMultiplier) === 'prey'
      )
      .slice(-3)
      .map((species) => species.name);
  }

  private updateNPCs(dt: number) {
    const currentSpeedOffset = this.levelConfig.hasCurrent
      ? (this.levelConfig.currentVector?.x || 0) * dt
      : 0;
    const schoolGroups = new Map<string, NPCFish[]>();
    for (const fish of this.npcs) {
      if (!fish.schoolId) continue;
      const group = schoolGroups.get(fish.schoolId);
      if (group) group.push(fish);
      else schoolGroups.set(fish.schoolId, [fish]);
    }

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      npc.swimPhase += dt * 8;

      if ((npc.fatigueTimer || 0) > 0) {
        npc.fatigueTimer = (npc.fatigueTimer || 0) - dt;
      }

      // Sürü balıkları komşularıyla hizalanır, merkeze yaklaşır ve üst üste
      // binmemek için ayrışır. Oyuncu yaklaşınca aşağıdaki flee davranışı
      // bu kuvvetlerin önüne geçerek sürüyü doğal biçimde dağıtır.
      if (
        npc.schoolId &&
        npc.state === 'wander' &&
        (this.adaptiveQuality > 0.7 || this.frameCounter % 2 === 0)
      ) {
        const group = schoolGroups.get(npc.schoolId) || [];
        const neighbors = group.filter((other) => {
          if (other === npc) return false;
          const dx = other.x - npc.x;
          const dy = other.y - npc.y;
          return dx * dx + dy * dy < 95 * 95;
        });

        if (neighbors.length > 0) {
          let averageX = 0;
          let averageY = 0;
          let averageVx = 0;
          let averageVy = 0;
          let separationX = 0;
          let separationY = 0;

          for (const neighbor of neighbors) {
            averageX += neighbor.x;
            averageY += neighbor.y;
            averageVx += neighbor.vx;
            averageVy += neighbor.vy;
            const dx = npc.x - neighbor.x;
            const dy = npc.y - neighbor.y;
            const distance = Math.max(1, Math.hypot(dx, dy));
            if (distance < 28) {
              separationX += dx / distance;
              separationY += dy / distance;
            }
          }

          const count = neighbors.length;
          averageX /= count;
          averageY /= count;
          averageVx /= count;
          averageVy /= count;
          npc.vx +=
            (averageX - npc.x) * 0.0007 +
            (averageVx - npc.vx) * 0.045 +
            separationX * 0.025;
          npc.vy +=
            (averageY - npc.y) * 0.0007 +
            (averageVy - npc.vy) * 0.045 +
            separationY * 0.025;

          const maxVelocity = npc.speed / 60;
          const velocity = Math.hypot(npc.vx, npc.vy);
          if (velocity > maxVelocity) {
            npc.vx = (npc.vx / velocity) * maxVelocity;
            npc.vy = (npc.vy / velocity) * maxVelocity;
          }
        }
      }

      // AI Davranışları
      const distToPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
      const isGhostActive = this.activeAbilities.has('ghost') && this.player.ghostTimer > 0;

      if (!npc.isTrash && !npc.isPearl) {
        if (this.isDangerous(npc) && !isGhostActive) {
          const isFatigued = (npc.fatigueTimer || 0) > 0;
          // İlk levellerde (Tier 1-2) oyuncuyu yormamak için kovalama mesafesi çok küçüktür (60px)
          const chaseDetectionRadius = this.player.tier === 1 ? 60 : (npc.size < this.player.size * 1.4 ? 95 : 85);

          if (distToPlayer < chaseDetectionRadius && !isFatigued) {
            // Büyük avcı oyuncuyu kovalar (makul ve yavaş hızla)
            npc.state = 'chase';
            npc.chaseTimer = (npc.chaseTimer || 0) + dt;

            const dirX = this.player.x - npc.x;
            const dirY = this.player.y - npc.y;
            const d = Math.max(1, Math.hypot(dirX, dirY));
            const speedFactor = this.player.tier === 1 ? 0.6 : 0.85;
            npc.vx = (dirX / d) * ((npc.speed * speedFactor) / 60);
            npc.vy = (dirY / d) * ((npc.speed * speedFactor) / 60);
            npc.facing = npc.vx > 0 ? 1 : -1;

            // Kovalamaca Limiti: 1.4 saniyede kovalayamazsa hemen yorulur!
            if (npc.chaseTimer > 1.4) {
              npc.state = 'wander';
              npc.chaseTimer = 0;
              npc.fatigueTimer = 5.0; // 5.0 saniye boyunca tamamen yorulur
              npc.facing = -npc.facing as 1 | -1;
              npc.vx = npc.facing * ((npc.speed * 0.5) / 60);
              npc.vy = (Math.random() - 0.5) * 0.2;
              this.spawnFloatingText(npc.x, npc.y - 15, 'Yuruldu! 💦', '#94a3b8');
            }
          } else {
            if (npc.state === 'chase' && (distToPlayer > 110 || isFatigued)) {
              npc.state = 'wander';
              npc.chaseTimer = 0;
              npc.vx = npc.facing * (npc.speed / 60);
              npc.vy = (Math.random() - 0.5) * 0.4;
            }
          }
        } else if (this.canEat(npc) && distToPlayer < 50) {
          // Küçük av oyuncudan hafifçe kaçar (Sürüler dağılmaz, rahatça avlanabilir)
          npc.state = 'flee';
          const dirX = npc.x - this.player.x;
          const dirY = npc.y - this.player.y;
          const d = Math.max(1, Math.hypot(dirX, dirY));
          npc.vx = (dirX / d) * ((npc.speed * 0.6) / 60);
          npc.vy = (dirY / d) * ((npc.speed * 0.6) / 60);
          npc.facing = npc.vx > 0 ? 1 : -1;
        } else {
          if (npc.state !== 'wander') {
            npc.state = 'wander';
            npc.vx = npc.facing * (npc.speed / 60);
            npc.vy = (Math.random() - 0.5) * 0.4;
          }
        }
      }

      npc.x += npc.vx * 60 * dt + currentSpeedOffset;
      npc.y += npc.vy * 60 * dt;

      // Kamera görüş alanının çok dışına çıkanları silip yenisini üret
      if (
        npc.x < this.cameraX - 250 ||
        npc.x > this.cameraX + this.canvas.width + 250 ||
        npc.y < this.cameraY - 250 ||
        npc.y > this.cameraY + this.canvas.height + 250 ||
        npc.x < -60 ||
        npc.x > this.WORLD_WIDTH + 60 ||
        npc.y < -60 ||
        npc.y > this.WORLD_HEIGHT + 60
      ) {
        this.npcs.splice(i, 1);
        this.spawnNPC();
        continue;
      }

      // Çarpışma ve Ağız Kontrolü
      if (this.isDangerous(npc) && !npc.isTrash && !npc.isPearl) {
        const mouthX = npc.x + npc.facing * (npc.size * 0.45);
        const mouthY = npc.y;
        const distToMouth = Math.hypot(this.player.x - mouthX, this.player.y - mouthY);
        const distToBody = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);

        // Avcı yaklaşırken çenesini önceden açarak tehlikeyi görsel olarak haber verir.
        npc.isOpeningMouth = distToMouth < Math.max(85, npc.size * 1.8);

        const mouthHitRadius = (this.player.size + npc.size * 0.3) * 0.45 * GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;
        const bodyHitRadius = (this.player.size + npc.size) * 0.45 * GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;

        if (distToMouth < mouthHitRadius || distToBody < bodyHitRadius) {
          this.handleCollision(npc, i);
        }
      } else {
        const bodyHitRadius =
          (this.player.size + npc.size) *
          0.45 *
          GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;

        if (npc.isTrash || npc.isPearl || npc.isGold) {
          if (distToPlayer < bodyHitRadius) this.handleCollision(npc, i);
        } else if (this.canEat(npc)) {
          // Yeme yalnız oyuncunun önündeki ağız bölgesinde gerçekleşir; balığın
          // kuyruğuyla temas etmek artık geriye doğru "otomatik yeme" üretmez.
          const playerMouthX =
            this.player.x + this.player.facing * this.player.size * 0.58;
          const playerMouthY = this.player.y;
          const distanceToPlayerMouth = Math.hypot(
            npc.x - playerMouthX,
            npc.y - playerMouthY
          );
          const mouthRadius =
            (this.player.size * 0.34 + npc.size * 0.38) *
            GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;

          if (distanceToPlayerMouth < mouthRadius) {
            this.handleCollision(npc, i);
          }
        } else if (distToPlayer < bodyHitRadius) {
          this.handleCollision(npc, i);
        }
      }
    }

    // Balık sayısı azaldıysa takviye et
    if (this.npcs.length < 22) {
      this.spawnNPC();
    }
  }

  private handleCollision(npc: NPCFish, index: number) {
    if (this.player.invincibleTimer > 0) return;

    // 1. ÇÖP TOPLAMA ("Temiz Deniz" Mekaniği)
    if (npc.isTrash) {
      this.npcs.splice(index, 1);
      this.trashCollected++;
      this.trashCollectedRun++;
      this.score += GAME_CONSTANTS.TRASH_POINTS;
      soundManager.playTrashCollect();
      triggerHaptic('light', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(npc.x, npc.y, `+${GAME_CONSTANTS.TRASH_POINTS} Çöp`, '#22c55e');
      this.addBiteParticles(npc.x, npc.y, '#10b981');
      this.checkLevelObjective();
      return;
    }

    // 2. İNCİ VE ALTIN BALIK
    if (npc.isPearl) {
      this.npcs.splice(index, 1);
      this.score += 200;
      this.pearlsCollected += 1;
      soundManager.playPearlCollect();
      triggerHaptic('medium', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(npc.x, npc.y, '+1 İnci! ✨', '#c084fc');
      this.addBiteParticles(npc.x, npc.y, '#e0e7ff');
      this.checkLevelObjective();
      return;
    }

    if (npc.isGold) {
      this.npcs.splice(index, 1);
      const goldPts = 500;
      this.score += goldPts;
      soundManager.playPearlCollect();
      triggerHaptic('heavy', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(npc.x, npc.y, `+${goldPts} ALTIN!`, '#fbbf24');
      this.addBiteParticles(npc.x, npc.y, '#fbbf24');
      this.checkLevelObjective();
      return;
    }

    // Boyu oyuncuya çok yakın balıklar ne avdır ne de ölümcüldür; çarpışma
    // iki balığı ayırır ve hangi yöne büyünmesi gerektiğini öğretir.
    if (!this.canEat(npc) && !this.isDangerous(npc)) {
      const dx = this.player.x - npc.x;
      const dy = this.player.y - npc.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      this.player.x += (dx / distance) * 10;
      this.player.y += (dy / distance) * 10;
      npc.x -= (dx / distance) * 10;
      npc.y -= (dy / distance) * 10;
      this.player.invincibleTimer = 0.35;
      this.spawnFloatingText(npc.x, npc.y - 12, 'Biraz daha büyü!', '#fbbf24');
      return;
    }

    // 3. BOYA DAYALI AV / YIRTICI KONTROLÜ
    if (this.canEat(npc)) {
      // OYUNCU YER (Ye & Büyü)
      this.npcs.splice(index, 1);
      this.fishEatenCount++;
      this.player.biteTimer = 0.24;
      this.player.biteStrength = 0.15;
      this.player.vx += this.player.facing * Math.min(55, 18 + npc.size * 0.45);
      this.cameraShake = 0.1;
      this.cameraShakeIntensity = Math.min(5, 1.2 + npc.size * 0.035);

      // Hızlı beslenme zinciri Frenzy barını doldurur. İlk eşik x2,
      // ikinci eşik x3 skor verir; büyük balıklara karşı koruma sağlamaz.
      this.comboChain++;
      this.maxComboChain = Math.max(this.maxComboChain, this.comboChain);
      const comboBonusWindow = (this.playerStats.upgrades['combo_window'] || 0) * 0.2;
      const characterComboBonus = this.playerStats.selectedCharacterId === 'cetin' ? 0.5 : 0;
      this.comboTimer =
        GAME_CONSTANTS.COMBO_WINDOW_DEFAULT_SEC + comboBonusWindow + characterComboBonus;

      const previousFrenzyLevel = this.frenzyLevel;
      this.frenzyMeter = Math.min(
        200,
        this.frenzyMeter + (this.activeAbilities.has('combo_master') ? 26 : 20)
      );
      this.frenzyLevel = getFrenzyLevel(this.frenzyMeter);
      this.isFrenzy = this.frenzyLevel > 0;

      if (this.frenzyLevel > previousFrenzyLevel) {
        soundManager.playFrenzyStart();
        triggerHaptic('heavy', this.playerStats.hapticsEnabled);
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 35,
          this.frenzyLevel === 2 ? 'DOUBLE FRENZY! x3 🔥' : 'FEEDING FRENZY! x2',
          '#f59e0b'
        );
      }

      const totalMult = getFrenzyMultiplier(this.frenzyLevel);
      const earnedScore = npc.points * totalMult;
      this.score += earnedScore;

      // Boyuna yakın av daha doyurucudur; çok küçük balık skor zincirini
      // korur ama büyüme barını yavaş doldurur.
      const preyRatio = npc.size / Math.max(1, this.player.size);
      const normalizedNutrition = Math.max(
        0.05,
        Math.min(1, preyRatio / EDIBLE_SIZE_RATIO)
      );
      const nutritionFactor = Math.pow(normalizedNutrition, 3);
      const fullNutritionXP = 18 + npc.tier * 15;
      const baseXP = Math.max(1, Math.round(fullNutritionXP * nutritionFactor));
      const isSmallPrey = preyRatio < 0.52;

      this.player.xp += baseXP;
      this.updatePlayerGrowth();

      if (this.player.xp >= this.player.targetXP && this.player.tier < GAME_CONSTANTS.MAX_TIER) {
        this.handleTierUp();
      }

      soundManager.playEat(npc.tier);
      soundManager.playCombo(totalMult);
      triggerHaptic('light', this.playerStats.hapticsEnabled);

      if (isSmallPrey) {
        this.spawnFloatingText(npc.x, npc.y, `Çok Küçük! (+${baseXP} XP)`, '#94a3b8');
      } else {
        this.spawnFloatingText(
          npc.x,
          npc.y,
          `+${earnedScore}${totalMult > 1 ? ` (x${totalMult})` : ''}`,
          totalMult >= 4 ? '#f59e0b' : '#38bdf8'
        );
      }
      this.addBiteParticles(npc.x, npc.y, npc.color);

      this.checkLevelObjective();
    } else {
      // BÜYÜK YIRTICI
      if (this.player.hasShield) {
        this.player.hasShield = false;
        this.player.invincibleTimer = 1.5;
        soundManager.playShieldBreak();
        triggerHaptic('heavy', this.playerStats.hapticsEnabled);
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Kalkan Kırıldı!', '#3b82f6');
        return;
      }

      // Perk koruması (Akya Aslı perk)
      if (this.playerStats.selectedCharacterId === 'asli' && !this.wasDamaged) {
        this.wasDamaged = true;
        this.player.invincibleTimer = 3.0;
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Akya Bağışıklığı!', '#f472b6');
        return;
      }

      // Can Dayanıklılığı / İkinci Şans
      this.wasDamaged = true;
      this.handlePlayerDeath(`Büyük ${npc.name} seni yakaladı!`);
    }
  }

  private commitGrowthSize(candidateSize: number) {
    this.largestPlayerSize = preserveLargestSize(
      this.largestPlayerSize,
      candidateSize
    );
    this.player.size = this.largestPlayerSize;
  }

  private updatePlayerGrowth() {
    const baseSize = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, this.player.tier - 1);
    const progress = Math.min(1, this.player.xp / Math.max(1, this.player.targetXP));

    if (this.player.tier === GAME_CONSTANTS.MAX_TIER) {
      // Son besin sınıfında büyüme bitmez; oyuncu mavi balinaya kadar uzanan
      // son av zincirini açabilmek için %55 daha büyüyebilir.
      this.commitGrowthSize(baseSize * (1 + progress * 0.55));
      return;
    }

    const nextSize = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, this.player.tier);
    this.commitGrowthSize(baseSize + (nextSize - baseSize) * progress);
  }

  private handleTierUp() {
    this.player.tier = Math.min(
      GAME_CONSTANTS.MAX_TIER,
      (this.player.tier + 1) as FishTier
    ) as FishTier;
    this.maxTierReached = Math.max(this.maxTierReached, this.player.tier) as FishTier;
    this.player.xp = 0;
    this.player.targetXP =
      this.player.tier === GAME_CONSTANTS.MAX_TIER
        ? getXPForTier(this.player.tier) * 3
        : getXPForTier(this.player.tier);
    this.commitGrowthSize(
      22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, this.player.tier - 1)
    );
    this.evolutionFeastTimer = Math.min(10, 6 + this.player.tier * 0.45);
    this.score += GAME_CONSTANTS.TIER_UP_BONUS;

    const automaticRewards: Partial<Record<FishTier, AbilityType>> = {
      2: 'magnet',
      3: 'double_dash',
      4: 'shield',
      5: 'combo_master',
      6: 'poison_resist',
      7: 'lucky_scale',
      8: 'shield',
    };
    const reward = automaticRewards[this.player.tier];
    if (reward) this.addAbility(reward, false);

    soundManager.playTierUp();
    triggerHaptic('heavy', this.playerStats.hapticsEnabled);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 48,
      `BOY ${this.player.tier}! ${reward ? 'YENİ YETENEK' : ''} 🌟`,
      '#ec4899'
    );
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 20,
      `${Math.ceil(this.evolutionFeastTimer)}sn DENİZANASI AVI!`,
      '#a78bfa'
    );
  }

  private updateHazards(dt: number) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.stateTimer += dt;

      if (h.type === 'puffer') {
        h.isPuffed = Math.sin(h.stateTimer * 2) > 0.3;
      }

      h.x += h.vx * 60 * dt;
      h.y += h.vy * 60 * dt;

      if (h.x < 30 || h.x > this.WORLD_WIDTH - 30) h.vx *= -1;
      if (h.y < 50 || h.y > this.WORLD_HEIGHT - 50) h.vy *= -1;

      // Çarpışma
      const dist = Math.hypot(this.player.x - h.x, this.player.y - h.y);
      if (dist < (this.player.size + h.size) * 0.45) {
        if (h.type === 'jellyfish') {
          if (this.evolutionFeastTimer > 0) {
            this.hazards.splice(i, 1);
            const jellyXP = Math.max(12, Math.round(this.player.targetXP * 0.055));
            this.player.xp += jellyXP;
            this.updatePlayerGrowth();
            this.score += 180 * (this.frenzyLevel + 1);
            this.player.biteTimer = 0.24;
            this.cameraShake = 0.12;
            this.cameraShakeIntensity = 4;
            this.addBiteParticles(h.x, h.y, '#c084fc', '#f0abfc');
            this.spawnFloatingText(h.x, h.y, `Denizanası +${jellyXP} XP`, '#d8b4fe');
            soundManager.playEat(Math.min(8, this.player.tier));
            triggerHaptic('medium', this.playerStats.hapticsEnabled);
            if (
              this.player.xp >= this.player.targetXP &&
              this.player.tier < GAME_CONSTANTS.MAX_TIER
            ) {
              this.handleTierUp();
            }
            this.checkLevelObjective();
            continue;
          }

          // Normal durumda denizanası yenmez; temas kısa şok ve geri tepme verir.
          if (this.player.stunTimer <= 0 && this.player.invincibleTimer <= 0) {
            const resist = this.activeAbilities.has('poison_resist') ? 0.25 : 0.45;
            this.player.stunTimer = resist;
            this.player.invincibleTimer = 1.8;

            const pushAngle = Math.atan2(this.player.y - h.y, this.player.x - h.x);
            const pushSpeed = 320;
            this.player.vx = Math.cos(pushAngle) * pushSpeed;
            this.player.vy = Math.sin(pushAngle) * pushSpeed;
            this.player.x += Math.cos(pushAngle) * 20;
            this.player.y += Math.sin(pushAngle) * 20;

            soundManager.playHurt();
            triggerHaptic('medium', this.playerStats.hapticsEnabled);
            this.spawnFloatingText(this.player.x, this.player.y, 'Şok! ⚡', '#eab308');
          }
        } else if (h.type === 'puffer' && h.isPuffed) {
          this.wasDamaged = true;
          this.handlePlayerDeath('Balon balığı dikenine çarptın!');
        } else if (h.type === 'hook') {
          this.wasDamaged = true;
          this.handlePlayerDeath('Oltaya yakalandın!');
        }
      }
    }
  }

  private updateEelNests(dt: number) {
    for (const nest of this.eelNests) {
      if (nest.cooldownTimer > 0) {
        nest.cooldownTimer -= dt;
      }

      const dx = this.player.x - nest.x;
      const dy = this.player.y - nest.y;
      const dist = Math.hypot(dx, dy);

      if (nest.state === 'hidden') {
        if (dist < 150 && nest.cooldownTimer <= 0) {
          nest.state = 'warning';
          nest.timer = 0.6;
          soundManager.playHurt();
          triggerHaptic('light', this.playerStats.hapticsEnabled);
        }
      } else if (nest.state === 'warning') {
        nest.timer -= dt;
        if (nest.timer <= 0) {
          nest.state = 'strike';
          nest.strikeProgress = 0;
          soundManager.playEat(2);
          triggerHaptic('medium', this.playerStats.hapticsEnabled);
        }
      } else if (nest.state === 'strike') {
        nest.strikeProgress = Math.min(1, nest.strikeProgress + dt * 3.5);

        const maxStrikeLen = 120;
        const currentLen = maxStrikeLen * nest.strikeProgress;
        const headX = nest.x + Math.cos(nest.angle) * currentLen;
        const headY = nest.y + Math.sin(nest.angle) * currentLen;

        const headDist = Math.hypot(this.player.x - headX, this.player.y - headY);
        if (headDist < (this.player.size + 24) * 0.45 && this.player.invincibleTimer <= 0) {
          if (this.player.isDashing) {
            this.spawnFloatingText(this.player.x, this.player.y - 20, 'Pusudan Kaçtın! ⚡', '#38bdf8');
            this.score += 100;
          } else {
            if (this.player.hasShield) {
              this.player.hasShield = false;
              this.player.invincibleTimer = 1.5;
              soundManager.playShieldBreak();
              this.spawnFloatingText(this.player.x, this.player.y - 20, 'Kalkan Kırıldı!', '#3b82f6');
            } else {
              this.wasDamaged = true;
              this.handlePlayerDeath('Müren Yuvasından Pusu Kurup Seni Isırdı!');
              return;
            }
          }
        }

        if (nest.strikeProgress >= 1) {
          nest.state = 'retract';
        }
      } else if (nest.state === 'retract') {
        nest.strikeProgress = Math.max(0, nest.strikeProgress - dt * 2.2);
        if (nest.strikeProgress <= 0) {
          nest.state = 'hidden';
          nest.cooldownTimer = 3.5 + Math.random() * 2.5;
        }
      }
    }
  }

  private updateBoss(dt: number) {
    if (!this.boss) return;

    const b = this.boss;
    b.attackTimer += dt;
    b.tailHitCooldown = Math.max(0, b.tailHitCooldown - dt);

    // Enraged Faz Kontrolü (%50 HP Altı)
    if (b.hp <= b.maxHp * 0.5 && !b.isEnraged) {
      b.isEnraged = true;
      b.phase = 2;
      b.vx *= 1.4;
      soundManager.playFrenzyStart();
      triggerHaptic('heavy', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(b.x, b.y - 50, '🔥 BOSS ÖFKELENDİ!', '#ef4444');
    }

    // Boss Hareket Durumu
    if (b.state === 'swim') {
      b.x += b.vx * 50 * dt;
      if (b.x < 120 || b.x > this.WORLD_WIDTH - 120) {
        b.vx *= -1;
        b.facing = b.vx > 0 ? 1 : -1;
      }

      const attackInterval = b.isEnraged ? 2.5 : 3.8;
      if (b.attackTimer >= attackInterval) {
        b.attackTimer = 0;
        b.state = 'prepare_charge';
        b.chargeTargetX = this.player.x;
        b.chargeTargetY = this.player.y;
        this.spawnFloatingText(b.x, b.y - 40, '⚠️ HEDEF ALIYOR!', '#facc15');
      }
    } else if (b.state === 'prepare_charge') {
      if (b.attackTimer >= 0.7) {
        b.state = 'charge';
        b.attackTimer = 0;
        soundManager.playDash();
      }
    } else if (b.state === 'charge') {
      const targetX = b.chargeTargetX || this.WORLD_WIDTH / 2;
      const targetY = b.chargeTargetY || this.WORLD_HEIGHT / 2;
      const dx = targetX - b.x;
      const dy = targetY - b.y;
      const dist = Math.hypot(dx, dy);

      const chargeSpeed = b.isEnraged ? 380 : 280;
      if (dist > 15) {
        b.x += (dx / dist) * chargeSpeed * dt;
        b.y += (dy / dist) * chargeSpeed * dt;
        b.facing = dx > 0 ? 1 : -1;
      } else {
        b.state = 'recover';
        b.attackTimer = 0;
      }

      if (b.attackTimer >= 1.2) {
        b.state = 'recover';
        b.attackTimer = 0;
      }
    } else if (b.state === 'recover') {
      if (b.attackTimer >= 1.0) {
        b.state = 'swim';
        b.attackTimer = 0;
      }
    }

    // Boss yalnız arkasındaki parlayan kuyruk zayıf noktasından ısırılabilir.
    const distToPlayer = Math.hypot(this.player.x - b.x, this.player.y - b.y);
    const bossHitRadius = (this.player.size + b.size) * 0.43;
    const tailBite = getBossTailBite({
      bossX: b.x,
      bossY: b.y,
      bossSize: b.size,
      bossFacing: b.facing,
      playerX: this.player.x,
      playerY: this.player.y,
      playerSize: this.player.size,
      playerFacing: this.player.facing,
    });
    const { tailX, tailY } = tailBite;

    if (tailBite.canDamage && b.tailHitCooldown <= 0) {
      const biteDamage = 10 + this.player.tier * 2;
      b.hp = Math.max(0, b.hp - biteDamage);
      b.tailHitCooldown = 0.58;
      this.player.biteTimer = 0.24;
      this.player.biteStrength = 0.2;
      this.player.invincibleTimer = 0.5;
      this.cameraShake = 0.18;
      this.cameraShakeIntensity = 7;
      this.score += biteDamage * 12;
      this.addBiteParticles(tailX, tailY, '#f59e0b', '#fff7ed');
      this.spawnFloatingText(tailX, tailY - 24, `KUYRUK ISIRIĞI -${biteDamage}`, '#fbbf24');
      soundManager.playEat(Math.min(8, this.player.tier));
      triggerHaptic('heavy', this.playerStats.hapticsEnabled);
      b.vx += b.facing * 0.7;
    }

    if (distToPlayer < bossHitRadius && this.player.invincibleTimer <= 0) {
      if (this.player.isDashing) {
        this.player.invincibleTimer = 0.45;
        this.player.vx = -b.facing * 240;
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 20,
          'ÖNDEN HASAR VEREMEZSİN!',
          '#fca5a5'
        );
      } else if (this.player.hasShield) {
        this.player.hasShield = false;
        this.player.invincibleTimer = 1.5;
        soundManager.playShieldBreak();
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Kalkan Kırıldı!', '#3b82f6');
      } else {
        this.wasDamaged = true;
        this.handlePlayerDeath(`${b.name} Seni Ezdi!`);
        return;
      }
    }

    // Boss Ölüm Kontrolü
    if (b.hp <= 0) {
      this.score += 2500;
      soundManager.playVictory();
      triggerHaptic('heavy', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(this.player.x, this.player.y - 60, '👑 BOSS YENİLDİ! (+500 Pul, +3 İnci)', '#f59e0b');
      this.addBiteParticles(b.x, b.y, '#facc15');
      this.boss = null;
      this.advanceToNextStage();
    }
  }

  private checkLevelObjective() {
    if (this.levelConfig.isEndlessMode || this.levelConfig.isBossLevel || this.hasFinished) return;

    if (this.score >= this.currentTargetScore) {
      this.advanceToNextStage();
    }
  }

  private advanceToNextStage() {
    if (this.hasFinished) return;

    const completedStage = this.levelConfig.levelNumber;
    const preservedGrowth = {
      tier: this.player.tier,
      xp: this.player.xp,
      targetXP: this.player.targetXP,
      size: this.player.size,
      largestSize: this.largestPlayerSize,
    };
    const nextStage = completedStage >= 120 ? 999 : completedStage + 1;
    const nextConfig = generateLevelConfig(nextStage);
    const zoneChanged = nextConfig.zoneId !== this.levelConfig.zoneId;
    let pulReward = 20 + completedStage * 3 + (this.levelConfig.isBossLevel ? 500 : 0);

    if (this.activeAbilities.has('lucky_scale')) pulReward = Math.round(pulReward * 1.25);
    const pulUpgrade = this.playerStats.upgrades['pul_gain'] || 0;
    pulReward = Math.round(pulReward * (1 + pulUpgrade * 0.05));
    if (this.playerStats.selectedCharacterId === 'iso') pulReward = Math.round(pulReward * 1.1);

    soundManager.playTierUp();
    triggerHaptic('medium', this.playerStats.hapticsEnabled);

    this.levelConfig = nextConfig;
    this.stageStartScore = this.score;
    this.currentTargetScore = this.score + nextConfig.targetScore;
    this.trashCollected = 0;
    this.schoolTimer = 3;

    // Yeni etap yüklenirken oyuncunun boyu, skoru, canları, konumu ve tüm
    // koşu yetenekleri korunur; yalnız ekosistem yeni zorluk bandına geçer.
    this.npcs = [];
    this.hazards = [];
    this.eelNests = [];
    this.boss = null;
    this.populateInitialNPCs();

    // Etap yükleme kodu oyuncu büyümesine hiçbir koşulda dokunamaz.
    this.player.tier = preservedGrowth.tier;
    this.player.xp = preservedGrowth.xp;
    this.player.targetXP = preservedGrowth.targetXP;
    this.largestPlayerSize = preserveLargestSize(
      preservedGrowth.largestSize,
      preservedGrowth.size
    );
    this.player.size = this.largestPlayerSize;

    if (zoneChanged) {
      soundManager.stopAmbientMusic();
      soundManager.startAmbientMusic(nextConfig.zoneId);
    }

    const zone = ZONES.find((item) => item.id === nextConfig.zoneId);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 65,
      nextStage === 999
        ? '🌊 APEKS OKYANUSU — ARTIK SINIR YOK!'
        : `ETAP ${nextStage} • ${zone?.name || 'Açık Deniz'}`,
      '#22d3ee'
    );

    this.events.onStageAdvance?.({
      completedStage,
      nextStage,
      score: this.score,
      pulEarned: pulReward,
      zoneChanged,
    });
  }

  private calculateDeathPulReward(): number {
    let pulReward = getPulReward(this.score, 1);
    pulReward += Math.floor(this.fishEatenCount * 2) + this.trashCollected * 4;
    if (this.activeAbilities.has('lucky_scale')) pulReward = Math.round(pulReward * 1.25);
    const pulUpgrade = this.playerStats.upgrades['pul_gain'] || 0;
    pulReward = Math.round(pulReward * (1 + pulUpgrade * 0.05));
    if (this.playerStats.selectedCharacterId === 'iso') {
      pulReward = Math.round(pulReward * 1.1);
    }
    return Math.max(10, pulReward);
  }

  private handlePlayerDeath(reason: string) {
    if (this.hasFinished || this.isRespawning || this.player.invincibleTimer > 0) return;

    this.wasDamaged = true;
    this.livesRemaining = Math.max(0, this.livesRemaining - 1);
    this.cameraShake = 0.55;
    this.cameraShakeIntensity = 13;
    soundManager.playHurt();
    triggerHaptic('heavy', this.playerStats.hapticsEnabled);

    if (this.livesRemaining > 0) {
      // İlk iki ölümde konum, boy, etap, skor ve yetenekler aynen korunur.
      // Yalnız doğma noktasının çevresi adil bir güvenli alan için temizlenir.
      this.isRespawning = true;
      this.respawnTimer = 2.2;
      this.player.invincibleTimer = 5.2;
      this.player.vx = 0;
      this.player.vy = 0;
      this.comboChain = 0;
      this.frenzyMeter = Math.max(0, this.frenzyMeter - 45);

      this.npcs = this.npcs.filter(
        (npc) =>
          !this.isDangerous(npc) ||
          Math.hypot(this.player.x - npc.x, this.player.y - npc.y) > 300
      );
      this.hazards = this.hazards.filter(
        (hazard) => Math.hypot(this.player.x - hazard.x, this.player.y - hazard.y) > 240
      );
      for (const nest of this.eelNests) {
        nest.state = 'hidden';
        nest.cooldownTimer = 4;
        nest.strikeProgress = 0;
      }
      if (this.boss) {
        this.boss.x = Math.max(120, Math.min(this.WORLD_WIDTH - 120, this.player.x + 380));
        this.boss.y = Math.max(120, Math.min(this.WORLD_HEIGHT - 120, this.player.y - 300));
        this.boss.state = 'recover';
        this.boss.attackTimer = 0;
      }

      this.spawnFloatingText(
        this.player.x,
        this.player.y - 45,
        `${this.livesRemaining} CAN KALDI • AYNI YERDEN DEVAM`,
        '#fb7185'
      );
      return;
    }

    this.finishRun(reason);
  }

  private finishRun(reason: string) {
    if (this.hasFinished) return;
    this.hasFinished = true;
    this.stop();
    this.events.onRunOver({
      reason,
      score: this.score,
      pulEarned: this.calculateDeathPulReward(),
      pearlEarned: this.pearlsCollected,
      fishEaten: this.fishEatenCount,
      trashCount: this.trashCollectedRun,
      maxCombo: this.maxComboChain,
      maxTierReached: this.maxTierReached,
      stageReached: this.levelConfig.levelNumber,
      elapsedTimeSec: Math.round(this.elapsedTime),
    });
  }

  // Parçacıklar ve Efektler
  private addBiteParticles(x: number, y: number, color: string, accentColor = '#38bdf8') {
    // 1. Canlı Et / Isırık Kıvılcımları ('bite')
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3,
        color,
        alpha: 1.0,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.15,
        type: 'bite',
      });
    }

    // 2. Dönerek Saçılan Balık Pulları ('scale')
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 3.5 + Math.random() * 3,
        color: Math.random() < 0.5 ? color : accentColor,
        alpha: 1.0,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        type: 'scale',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
      });
    }

    // 3. Su Altı Isırık Baloncuk Patlaması ('bubble')
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 2.0,
        vy: -(1.5 + Math.random() * 2.5),
        size: 2.5 + Math.random() * 3.5,
        color: 'rgba(224, 242, 254, 0.85)',
        alpha: 0.85,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.4,
        type: 'bubble',
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      id: Math.random().toString(36).substring(2, 9),
      x,
      y,
      text,
      color,
      alpha: 1.0,
      vy: -1.2,
    });
  }

  private updateParticles(dt: number) {
    const viewportScale =
      (this.canvas.width * this.canvas.height) /
      (GAME_CONSTANTS.CANVAS_WIDTH * GAME_CONSTANTS.CANVAS_HEIGHT);
    const particleBudget = Math.round(
      Math.min(420, 180 + Math.floor(viewportScale * 45)) *
        this.adaptiveQuality
    );
    if (this.particles.length > particleBudget) {
      this.particles.splice(0, this.particles.length - particleBudget);
    }
    if (this.floatingTexts.length > 36) {
      this.floatingTexts.splice(0, this.floatingTexts.length - 36);
    }

    // Üretim kare hızından bağımsızdır; 120 Hz telefonda iki kat parçacık oluşmaz.
    if (Math.random() < dt * 4.5 * this.adaptiveQuality) {
      this.particles.push({
        x: this.cameraX + Math.random() * this.canvas.width,
        y: this.cameraY + this.canvas.height + 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -(1 + Math.random() * 2),
        size: 2 + Math.random() * 4,
        color: 'rgba(255, 255, 255, 0.4)',
        alpha: 0.6,
        life: 0,
        maxLife: 4.0,
        type: 'bubble',
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;

      if (p.type === 'scale') {
        p.vx *= 0.91;
        p.vy *= 0.91;
        p.vy += 1.5 * dt; // yerçekimi etkisiyle hafifçe dibe çökme
        if (p.rotation !== undefined && p.vRot !== undefined) {
          p.rotation += p.vRot * dt;
        }
      } else if (p.type === 'bubble') {
        p.vy -= 0.6 * dt; // baloncuk yükselme ivmesi
        p.vx += Math.sin(p.life * 8) * 0.08; // dalgalı yükselme
      } else if (p.type === 'bite' || p.type === 'dash') {
        p.vx *= 0.90;
        p.vy *= 0.90;
      }

      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * 60 * dt;
      ft.alpha -= dt * 1.1;
      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  // 2D CANVAS RENDERING
  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Ekran Ölçeğinde Su Altı Arka Planı
    this.renderBackground(ctx, w, h);

    // 2. Dünya Nesneleri için Kamera Dönüşümü ve kısa fiziksel geri bildirim
    ctx.save();
    const shakeX =
      this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShakeIntensity * 2 : 0;
    const shakeY =
      this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShakeIntensity * 2 : 0;
    ctx.translate(-this.cameraX + shakeX, -this.cameraY + shakeY);

    // Dünya zemin kum tepeleri ve resifler
    this.renderWorldTerrain(ctx);

    // Parçacıklar (Baloncuklar)
    this.renderParticles(ctx);

    // Tehlikeler
    this.renderHazards(ctx);

    // Müren Yuvaları (Pusu Alanları)
    this.renderEelNests(ctx);

    // NPC Balıklar & Çöpler
    this.renderNPCs(ctx);

    // Dev Boss
    this.renderBoss(ctx);

    // Oyuncu Balık
    this.renderPlayer(ctx);

    // Kayan Metinler
    this.renderFloatingTexts(ctx);

    ctx.restore();

    // 3. Ekran Üstü Katmanlar (Screen-space)
    if (this.levelConfig.isDarkZone) {
      this.renderDarkZoneMask(ctx, w, h);
    }

    this.renderAtmosphericOverlay(ctx, w, h);

    // Ekran dışından yaklaşan büyük avcılar sürpriz ölüm yaratmasın.
    this.renderDangerWarnings(ctx, w, h);

    // Dünya Haritası Derinlik Radar Göstergesi
    this.renderWorldRadar(ctx, w, h);

    // Frenzy Tam Ekran Işıltısı
    if (this.isFrenzy) {
      ctx.fillStyle = `rgba(249, 115, 22, ${0.12 + Math.sin(performance.now() * 0.01) * 0.06})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private renderBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const depthRatio = Math.max(0, Math.min(1, (this.cameraY + h / 2) / this.WORLD_HEIGHT));
    const zone = ZONES.find((item) => item.id === this.levelConfig.zoneId) || ZONES[0];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, zone.bgGradient[2]);
    grad.addColorStop(0.5, zone.bgGradient[1]);
    grad.addColorStop(1, zone.bgGradient[0]);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Güneş ışığı demetleri (Caustics - Derine indikçe yumuşakça kaybolur)
    if (depthRatio < 0.75) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.01, 0.14 * (1 - depthRatio * 1.3));
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const offset = Math.sin(performance.now() * 0.001 + i) * 35;
        ctx.beginPath();
        ctx.moveTo(i * 100 + offset, 0);
        ctx.lineTo(i * 100 + 50 + offset, 0);
        ctx.lineTo(i * 100 + 110 + offset, h);
        ctx.lineTo(i * 100 + offset, h);
        ctx.fill();
      }
      ctx.restore();
    }

    // PARALLAX KATMANLARI (Uzaktaki Kayalıklar, Yosunlar ve Süzülen Baloncuklar)
    const now = performance.now();
    for (const p of this.parallaxElements) {
      // Kamera hareketine göre parallax uzaklık hesabı
      const renderX = p.worldX - this.cameraX * p.parallaxFactor;
      const renderY = p.worldY - this.cameraY * p.parallaxFactor;

      // Sadece ekran sınırlarında kalanları çiz (Optimizasyon)
      if (renderX < -180 || renderX > w + 180 || renderY < -180 || renderY > h + 180) {
        continue;
      }

      if (p.type === 'trench_ridge') {
        // Uzak Siper / Batık Derinlik Siluetleri (Parallax 0.25)
        ctx.save();
        ctx.fillStyle = p.color || 'rgba(2, 44, 34, 0.22)';
        ctx.beginPath();
        ctx.arc(renderX, renderY, p.size, Math.PI, 0, false);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'seaweed') {
        // Parallax Yavaş Dalgalanan Yosunlar (Kelp - Parallax 0.5)
        const wave = Math.sin(now * 0.0015 + p.swayPhase + p.worldX) * 16;
        ctx.save();
        ctx.strokeStyle = p.color || 'rgba(16, 185, 129, 0.3)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(renderX, renderY + p.size);
        ctx.quadraticCurveTo(renderX + wave, renderY + p.size * 0.5, renderX + wave * 0.5, renderY);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'bubble') {
        // Parallax Süzülen Su Baloncukları (Parallax 0.38)
        const wobble = Math.sin(now * 0.002 + p.swayPhase) * 6;
        ctx.save();
        ctx.fillStyle = p.color || 'rgba(224, 242, 254, 0.32)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(renderX + wobble, renderY, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Derinlik Işık Kararması (Lighting Dimming Overlay)
    if (depthRatio > 0.25) {
      const dimAlpha = Math.min(0.58, (depthRatio - 0.25) * 0.75);
      ctx.save();
      ctx.fillStyle = `rgba(1, 4, 15, ${dimAlpha})`;
      ctx.fillRect(0, 0, w, h);

      // Derinlik Kenar Vignette (Atmosferik Koyu Işık Çerçevesi)
      const vigGrad = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
      vigGrad.addColorStop(0, 'transparent');
      vigGrad.addColorStop(1, `rgba(2, 6, 23, ${Math.min(0.8, dimAlpha + 0.25)})`);
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  private renderWorldTerrain(ctx: CanvasRenderingContext2D) {
    // Dünya tabanındaki kum ve mercanlar
    const groundY = this.WORLD_HEIGHT - 60;
    ctx.fillStyle = '#022c22';
    ctx.beginPath();
    ctx.ellipse(this.WORLD_WIDTH / 2, groundY + 40, this.WORLD_WIDTH * 0.6, 120, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bölge 2+: Canlı Renkli Mercan Resifleri
    if (this.levelConfig.zoneId >= 2) {
      const colors = ['#f97316', '#ec4899', '#10b981', '#06b6d4', '#eab308'];
      for (let x = 60; x < this.WORLD_WIDTH; x += 130) {
        const coralColor = colors[(Math.floor(x / 130)) % colors.length];
        ctx.fillStyle = coralColor;
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x - 14, groundY - 45);
        ctx.lineTo(x, groundY - 65);
        ctx.lineTo(x + 14, groundY - 45);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Deniz yosunları
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 4;
    for (let x = 100; x < this.WORLD_WIDTH; x += 180) {
      const wave = Math.sin(performance.now() * 0.002 + x) * 12;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.quadraticCurveTo(x + wave, groundY - 60, x, groundY - 120);
      ctx.stroke();
    }
  }

  private renderAtmosphericOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    const now = performance.now() * 0.00045;
    ctx.save();

    // Yüzey kırınımlarının yavaş hareket eden, keskin olmayan ışık izleri.
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = this.levelConfig.isDarkZone ? 0.025 : 0.075;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = Math.max(1, w / 520);
    const causticRows = this.adaptiveQuality < 0.7 ? 2 : 5;
    for (let row = 0; row < causticRows; row += 1) {
      const baseY = h * (0.08 + row * 0.08);
      ctx.beginPath();
      for (let x = -30; x <= w + 30; x += 22) {
        const y =
          baseY +
          Math.sin(x * 0.025 + now * 5 + row) * 8 +
          Math.sin(x * 0.011 - now * 3) * 5;
        if (x === -30) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const vignette = ctx.createRadialGradient(
      w / 2,
      h * 0.46,
      Math.min(w, h) * 0.18,
      w / 2,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vignette.addColorStop(0, 'rgba(2, 6, 23, 0)');
    vignette.addColorStop(0.68, 'rgba(2, 6, 23, 0.06)');
    vignette.addColorStop(1, 'rgba(2, 6, 23, 0.44)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Derinlik hissi için alt bölgede çok hafif soğuk sis.
    const depthHaze = ctx.createLinearGradient(0, h * 0.58, 0, h);
    depthHaze.addColorStop(0, 'rgba(15, 23, 42, 0)');
    depthHaze.addColorStop(1, 'rgba(2, 6, 23, 0.24)');
    ctx.fillStyle = depthHaze;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
    ctx.restore();
  }

  private renderDangerWarnings(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const warnings = this.npcs
      .filter((npc) => {
        if (!this.isDangerous(npc) || npc.isTrash || npc.isPearl) return false;
        const screenX = npc.x - this.cameraX;
        const screenY = npc.y - this.cameraY;
        const isOutside = screenX < 0 || screenX > w || screenY < 0 || screenY > h;
        const distance = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        return isOutside && distance < 520;
      })
      .sort(
        (a, b) =>
          Math.hypot(this.player.x - a.x, this.player.y - a.y) -
          Math.hypot(this.player.x - b.x, this.player.y - b.y)
      )
      .slice(0, 3);

    for (const npc of warnings) {
      const screenX = npc.x - this.cameraX;
      const screenY = npc.y - this.cameraY;
      const markerX = Math.max(22, Math.min(w - 22, screenX));
      const markerY = Math.max(105, Math.min(h - 90, screenY));

      ctx.save();
      ctx.translate(markerX, markerY);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  }

  private renderWorldRadar(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Ekranın alt tarafında küçük şeffaf derinlik radarı
    const radarW = 50;
    const radarH = 70;
    const radarX = w - radarW - 12;
    const radarY = h - radarH - 70;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(radarX, radarY, radarW, radarH, 8);
    ctx.fill();
    ctx.stroke();

    // Oyuncunun dünyadaki konumunu kırmızı/mavi nokta olarak göster
    const playerPx = radarX + (this.player.x / this.WORLD_WIDTH) * radarW;
    const playerPy = radarY + (this.player.y / this.WORLD_HEIGHT) * radarH;

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(playerPx, playerPy, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const character =
      CHARACTERS.find((item) => item.id === this.playerStats.selectedCharacterId) || CHARACTERS[0];
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.invincibleTimer > 0 && Math.floor(performance.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.scale(p.facing, 1);

    // Süper Avcılık Altın Halesi
    if (this.isFrenzy) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Kalkan çemberi
    if (p.hasShield) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#0284c7';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Sersemletme yıldızları
    if (p.stunTimer > 0) {
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 3; i++) {
        const ang = performance.now() * 0.01 + (i * Math.PI * 2) / 3;
        ctx.fillRect(Math.cos(ang) * 20, Math.sin(ang) * 12, 5, 5);
      }
    }

    // Her açılabilir karakter kendine özgü gövde oranı, yüzgeç ve desenle
    // çizilir; yalnız renk değiştiren tek bir model kullanılmaz.
    const modelByCharacter: Record<
      string,
      { length: number; height: number; tail: number; dorsal: number; predator?: boolean }
    > = {
      halil: { length: 1.45, height: 0.58, tail: 0.72, dorsal: 0.42 },
      iso: { length: 1.38, height: 0.7, tail: 0.68, dorsal: 0.36 },
      cetin: { length: 1.68, height: 0.62, tail: 0.82, dorsal: 0.54, predator: true },
      capkin: { length: 1.14, height: 0.98, tail: 0.6, dorsal: 0.48 },
      levo: { length: 1.55, height: 0.72, tail: 0.76, dorsal: 0.52, predator: true },
      lufer: { length: 1.62, height: 0.66, tail: 0.82, dorsal: 0.58, predator: true },
      asli: { length: 1.78, height: 0.56, tail: 0.86, dorsal: 0.4, predator: true },
      orhan: { length: 1.7, height: 0.84, tail: 0.9, dorsal: 0.55, predator: true },
    };
    const model = modelByCharacter[character.id] || modelByCharacter.halil;
    const tailWiggle = Math.sin(p.swimPhase) * Math.max(4, p.size * 0.16);
    const bodyLength = p.size * model.length;
    const bodyHeight = p.size * model.height;
    const bodyFront = bodyLength * 0.5;
    const bodyBack = -bodyLength * 0.48;

    // Kuyruk ve kuyruk sapı
    const tailGradient = ctx.createLinearGradient(bodyBack, 0, bodyBack - p.size, 0);
    tailGradient.addColorStop(0, character.primaryColor);
    tailGradient.addColorStop(1, character.secondaryColor);
    ctx.fillStyle = tailGradient;
    ctx.beginPath();
    ctx.moveTo(bodyBack * 0.88, 0);
    ctx.lineTo(bodyBack - p.size * model.tail, -bodyHeight * 0.62 + tailWiggle);
    ctx.lineTo(bodyBack - p.size * model.tail * 0.72, 0);
    ctx.lineTo(bodyBack - p.size * model.tail, bodyHeight * 0.62 + tailWiggle);
    ctx.closePath();
    ctx.fill();

    // Sırt ve karın yüzgeçleri
    ctx.fillStyle = character.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-bodyLength * 0.18, -bodyHeight * 0.42);
    ctx.quadraticCurveTo(
      -bodyLength * 0.03,
      -bodyHeight * (0.72 + model.dorsal),
      bodyLength * 0.18,
      -bodyHeight * 0.38
    );
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-bodyLength * 0.08, bodyHeight * 0.36);
    ctx.quadraticCurveTo(bodyLength * 0.02, bodyHeight * 0.75, bodyLength * 0.2, bodyHeight * 0.3);
    ctx.closePath();
    ctx.fill();

    // Katmanlı gövde gradyanı
    const bodyGradient = ctx.createLinearGradient(0, -bodyHeight * 0.5, 0, bodyHeight * 0.5);
    bodyGradient.addColorStop(0, p.isDashing ? '#fbbf24' : character.secondaryColor);
    bodyGradient.addColorStop(0.42, p.isDashing ? '#f59e0b' : character.primaryColor);
    bodyGradient.addColorStop(1, character.secondaryColor);
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    if (model.predator) {
      ctx.moveTo(bodyFront * 1.06, 0);
      ctx.bezierCurveTo(
        bodyLength * 0.25,
        -bodyHeight * 0.62,
        -bodyLength * 0.28,
        -bodyHeight * 0.56,
        bodyBack,
        0
      );
      ctx.bezierCurveTo(
        -bodyLength * 0.28,
        bodyHeight * 0.56,
        bodyLength * 0.25,
        bodyHeight * 0.62,
        bodyFront * 1.06,
        0
      );
    } else {
      ctx.ellipse(0, 0, bodyLength * 0.5, bodyHeight * 0.5, 0, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = character.secondaryColor;
    ctx.lineWidth = Math.max(1.5, p.size * 0.055);
    ctx.stroke();

    // Tür desenleri
    ctx.save();
    ctx.globalAlpha = 0.38;
    if (character.id === 'iso' || character.id === 'lufer') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(1, p.size * 0.07);
      for (let stripe = -1; stripe <= 1; stripe++) {
        const stripeX = stripe * bodyLength * 0.14;
        ctx.beginPath();
        ctx.moveTo(stripeX, -bodyHeight * 0.4);
        ctx.lineTo(stripeX - bodyLength * 0.06, bodyHeight * 0.4);
        ctx.stroke();
      }
    } else if (character.id === 'capkin') {
      ctx.fillStyle = '#fef3c7';
      for (let spot = 0; spot < 6; spot++) {
        const spotX = -bodyLength * 0.23 + (spot % 3) * bodyLength * 0.22;
        const spotY = spot < 3 ? -bodyHeight * 0.18 : bodyHeight * 0.2;
        ctx.beginPath();
        ctx.arc(spotX, spotY, p.size * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (character.id === 'orhan') {
      ctx.strokeStyle = '#c7d2fe';
      ctx.lineWidth = Math.max(1, p.size * 0.055);
      ctx.beginPath();
      ctx.moveTo(bodyBack * 0.6, 0);
      ctx.lineTo(bodyFront * 0.72, 0);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, p.size * 0.035);
      ctx.beginPath();
      ctx.moveTo(bodyBack * 0.65, -bodyHeight * 0.12);
      ctx.quadraticCurveTo(0, -bodyHeight * 0.3, bodyFront * 0.78, -bodyHeight * 0.08);
      ctx.stroke();
    }
    ctx.restore();

    // Solungaç ve göğüs yüzgeci
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.lineWidth = Math.max(1, p.size * 0.04);
    ctx.beginPath();
    ctx.arc(bodyLength * 0.2, 0, bodyHeight * 0.23, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = character.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(bodyLength * 0.05, bodyHeight * 0.1);
    ctx.lineTo(-bodyLength * 0.12, bodyHeight * 0.5);
    ctx.lineTo(bodyLength * 0.22, bodyHeight * 0.24);
    ctx.closePath();
    ctx.fill();

    // Isırma sırasında çene gerçekten açılır ve kapanır.
    const jawOpen = p.biteStrength * bodyHeight * 0.52;
    if (jawOpen > 0.5) {
      ctx.fillStyle = '#3f0d16';
      ctx.beginPath();
      ctx.moveTo(bodyFront * 0.76, -jawOpen);
      ctx.lineTo(bodyFront * 1.22, 0);
      ctx.lineTo(bodyFront * 0.76, jawOpen);
      ctx.quadraticCurveTo(bodyFront * 0.9, 0, bodyFront * 0.76, -jawOpen);
      ctx.fill();

      if (model.predator || character.id === 'cetin') {
        ctx.fillStyle = '#fff7ed';
        for (let tooth = -1; tooth <= 1; tooth++) {
          const toothY = tooth * jawOpen * 0.55;
          ctx.beginPath();
          ctx.moveTo(bodyFront * 0.82, toothY - p.size * 0.055);
          ctx.lineTo(bodyFront * 0.98, toothY);
          ctx.lineTo(bodyFront * 0.82, toothY + p.size * 0.055);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = Math.max(1, p.size * 0.035);
      ctx.beginPath();
      ctx.moveTo(bodyFront * 0.78, bodyHeight * 0.04);
      ctx.quadraticCurveTo(
        bodyFront * 0.95,
        bodyHeight * 0.1,
        bodyFront * 1.05,
        0
      );
      ctx.stroke();
      if (model.predator) {
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.moveTo(bodyFront * 0.88, bodyHeight * 0.04);
        ctx.lineTo(bodyFront * 0.94, bodyHeight * 0.15);
        ctx.lineTo(bodyFront, bodyHeight * 0.03);
        ctx.fill();
      }
    }

    // Göz, ışık yansıması ve karakter ifadesi
    const eyeX = bodyLength * 0.29;
    const eyeY = -bodyHeight * 0.17;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, p.size * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(eyeX + p.size * 0.045, eyeY, p.size * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + p.size * 0.07, eyeY - p.size * 0.035, p.size * 0.025, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderNPCs(ctx: CanvasRenderingContext2D) {
    this.npcs.forEach((npc) => {
      const margin = npc.size * 1.6 + 30;
      if (
        npc.x < this.cameraX - margin ||
        npc.x > this.cameraX + this.canvas.width + margin ||
        npc.y < this.cameraY - margin ||
        npc.y > this.cameraY + this.canvas.height + margin
      ) {
        return;
      }
      ctx.save();
      ctx.translate(npc.x, npc.y);
      ctx.scale(npc.facing, 1);

      if (npc.isTrash) {
        // Plastik Şişe / Çöp Görseli
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-npc.size * 0.4, -npc.size * 0.25, npc.size * 0.8, npc.size * 0.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(npc.size * 0.4, -npc.size * 0.12, npc.size * 0.2, npc.size * 0.24);
      } else if (npc.isPearl) {
        // İstiridye Görseli
        ctx.fillStyle = '#818cf8';
        ctx.beginPath();
        ctx.arc(0, 0, npc.size * 0.5, 0, Math.PI, true);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -2, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Türlere göre farklı siluet: uzun balıklar çevik, yassılar yüksek,
        // avcılar sivri burunlu, yuvarlak türler daha hacimlidir.
        const wiggle = Math.sin(npc.swimPhase) * Math.max(2, npc.size * 0.08);
        const lengthFactor =
          npc.bodyType === 'long' || npc.bodyType === 'slender'
            ? 0.78
            : npc.bodyType === 'predator'
              ? 0.7
              : 0.58;
        const heightFactor =
          npc.bodyType === 'flat'
            ? 0.5
            : npc.bodyType === 'round'
              ? 0.46
              : npc.bodyType === 'long' || npc.bodyType === 'slender'
                ? 0.28
                : 0.36;

        // Yüzlerce balıkta her kare gradient üretmek mobil GPU'yu zorluyordu.
        // Düz ana renk + yarı saydam sırt ışığı aynı hacim hissini çok daha
        // düşük maliyetle verir.
        ctx.fillStyle = npc.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, npc.size * lengthFactor, npc.size * heightFactor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(
          -npc.size * 0.05,
          -npc.size * heightFactor * 0.28,
          npc.size * lengthFactor * 0.72,
          npc.size * heightFactor * 0.22,
          0,
          Math.PI,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = npc.accentColor;
        ctx.lineWidth = Math.max(1, npc.size * 0.035);
        ctx.stroke();

        // Sırt yüzgeci
        if (npc.bodyType !== 'round') {
          ctx.fillStyle = npc.accentColor;
          ctx.beginPath();
          ctx.moveTo(-npc.size * 0.15, -npc.size * heightFactor * 0.8);
          ctx.lineTo(npc.size * 0.08, -npc.size * (heightFactor + 0.28));
          ctx.lineTo(npc.size * 0.25, -npc.size * heightFactor * 0.75);
          ctx.closePath();
          ctx.fill();
        }

        // Solungaç, yan çizgi ve göğüs yüzgeci balığın hacmini okunur kılar.
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.lineWidth = Math.max(1, npc.size * 0.028);
        ctx.beginPath();
        ctx.arc(
          npc.size * lengthFactor * 0.36,
          0,
          npc.size * heightFactor * 0.52,
          -Math.PI / 2,
          Math.PI / 2
        );
        ctx.stroke();
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(-npc.size * lengthFactor * 0.55, 0);
        ctx.quadraticCurveTo(0, npc.size * 0.07, npc.size * lengthFactor * 0.52, 0);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = npc.accentColor;
        ctx.beginPath();
        ctx.moveTo(npc.size * 0.05, npc.size * 0.08);
        ctx.lineTo(-npc.size * 0.16, npc.size * (heightFactor + 0.18));
        ctx.lineTo(npc.size * 0.24, npc.size * 0.18);
        ctx.closePath();
        ctx.fill();

        // Kuyruk
        ctx.fillStyle = npc.accentColor;
        ctx.beginPath();
        ctx.moveTo(-npc.size * lengthFactor * 0.8, 0);
        ctx.lineTo(-npc.size * (lengthFactor + 0.35), -npc.size * 0.4 + wiggle);
        ctx.lineTo(-npc.size * (lengthFactor + 0.35), npc.size * 0.4 + wiggle);
        ctx.closePath();
        ctx.fill();

        // Göz
        const eyeX = npc.size * lengthFactor * 0.55;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(eyeX, -npc.size * heightFactor * 0.35, npc.size * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(eyeX + npc.size * 0.03, -npc.size * heightFactor * 0.35, npc.size * 0.05, 0, Math.PI * 2);
        ctx.fill();

        // Açık Ağız Çizimi (Büyük Avcının Oyuncuyu Yemek İçin Ağzını Açması)
        if (npc.isOpeningMouth) {
          const mouthBase = npc.size * lengthFactor * 0.68;
          const mouthTip = npc.size * (lengthFactor + 0.22);
          const mouthOpen = npc.size * Math.max(0.16, heightFactor * 0.65);
          ctx.fillStyle = '#7f1d1d';
          ctx.beginPath();
          ctx.moveTo(mouthBase, -mouthOpen * 0.58);
          ctx.lineTo(mouthTip, -mouthOpen);
          ctx.lineTo(mouthTip, mouthOpen);
          ctx.lineTo(mouthBase, mouthOpen * 0.58);
          ctx.closePath();
          ctx.fill();

          // Keskin Dişler
          ctx.fillStyle = '#fff7ed';
          for (let tooth = -1; tooth <= 1; tooth++) {
            const toothX = mouthBase + (tooth + 1) * ((mouthTip - mouthBase) / 3.2);
            ctx.beginPath();
            ctx.moveTo(toothX, -mouthOpen * 0.74);
            ctx.lineTo(toothX + npc.size * 0.08, -mouthOpen * 0.28);
            ctx.lineTo(toothX + npc.size * 0.14, -mouthOpen * 0.74);
            ctx.moveTo(toothX, mouthOpen * 0.74);
            ctx.lineTo(toothX + npc.size * 0.08, mouthOpen * 0.28);
            ctx.lineTo(toothX + npc.size * 0.14, mouthOpen * 0.74);
            ctx.fill();
          }
        }

        // Okunabilir besin zinciri: tehditte kırmızı, yenilebilir avda çok
        // hafif yeşil parıltı. Nötr boy bandında halka gösterilmez.
        if (this.isDangerous(npc) || this.canEat(npc)) {
          ctx.strokeStyle = this.isDangerous(npc)
            ? 'rgba(239, 68, 68, 0.8)'
            : 'rgba(52, 211, 153, 0.28)';
          ctx.lineWidth = this.isDangerous(npc) ? 2 : 1;
          ctx.beginPath();
          ctx.arc(0, 0, npc.size * (lengthFactor + 0.12), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    });
  }

  private renderHazards(ctx: CanvasRenderingContext2D) {
    this.hazards.forEach((h) => {
      const margin = h.size + 40;
      if (
        h.x < this.cameraX - margin ||
        h.x > this.cameraX + this.canvas.width + margin ||
        h.y < this.cameraY - margin ||
        h.y > this.cameraY + this.canvas.height + margin
      ) {
        return;
      }
      ctx.save();
      ctx.translate(h.x, h.y);

      if (h.type === 'jellyfish') {
        // Denizanası kubbesi
        ctx.fillStyle = 'rgba(236, 72, 153, 0.75)';
        ctx.beginPath();
        ctx.arc(0, 0, h.size * 0.5, Math.PI, 0);
        ctx.fill();

        // Dokunaçlar
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          const ox = i * 4;
          const tentacleWave = Math.sin(h.stateTimer * 4 + i) * 5;
          ctx.beginPath();
          ctx.moveTo(ox, 0);
          ctx.quadraticCurveTo(ox + tentacleWave, h.size * 0.4, ox, h.size * 0.8);
          ctx.stroke();
        }
      } else if (h.type === 'hook') {
        // Olta İğnesi & Misina
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -400);
        ctx.lineTo(0, 0);
        ctx.stroke();

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 6, 8, 0, Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    });
  }

  private renderDarkZoneMask(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const playerScreenX = this.player.x - this.cameraX;
    const playerScreenY = this.player.y - this.cameraY;
    ctx.save();
    const darkness = ctx.createRadialGradient(
      playerScreenX,
      playerScreenY,
      Math.max(20, this.lightRadius * 0.18),
      playerScreenX,
      playerScreenY,
      this.lightRadius
    );
    darkness.addColorStop(0, 'rgba(5, 5, 15, 0)');
    darkness.addColorStop(0.58, 'rgba(5, 5, 15, 0.04)');
    darkness.addColorStop(1, 'rgba(5, 5, 15, 0.94)');
    ctx.fillStyle = darkness;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    this.particles.forEach((p) => {
      if (
        p.x < this.cameraX - 30 ||
        p.x > this.cameraX + this.canvas.width + 30 ||
        p.y < this.cameraY - 30 ||
        p.y > this.cameraY + this.canvas.height + 30
      ) {
        return;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;

      if (p.type === 'scale') {
        // Saçılan Parıltılı Balık Pulları
        ctx.translate(p.x, p.y);
        if (p.rotation !== undefined) {
          ctx.rotate(p.rotation);
        }
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;

        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'bubble') {
        // Detaylı Parıltılı Su Baloncuğu
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Baloncuk Üst Parıltı Noktası
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, Math.max(1, p.size * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Standart Kıvılcım / Bite Parçacığı
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D) {
    this.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  private renderEelNests(ctx: CanvasRenderingContext2D) {
    for (const nest of this.eelNests) {
      ctx.save();
      ctx.translate(nest.x, nest.y);

      // Kayalık Pusu Yuvası
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Pusu Hazırlık / Uyarı Göstergesi (!)
      if (nest.state === 'warning') {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', 0, -32);

        // Koyu kırmızı parlayan gözler yuvanın içinde
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-6, -4, 4, 4);
        ctx.fillRect(2, -4, 4, 4);
      }

      // Müren Gövdesi ve Saldırısı
      if (nest.state === 'strike' || nest.state === 'retract') {
        const len = 120 * nest.strikeProgress;
        ctx.rotate(nest.angle);

        // Uzayan Müren Gövdesi
        ctx.fillStyle = '#15803d';
        ctx.fillRect(-8, 0, 16, len);

        // Müren Başı & Keskin Dişler
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(0, len, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        // Parıldayan Sarı Gözler
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-5, len + 4, 3, 0, Math.PI * 2);
        ctx.arc(5, len + 4, 3, 0, Math.PI * 2);
        ctx.fill();

        // Dişler
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-6, len + 12);
        ctx.lineTo(-4, len + 18);
        ctx.lineTo(-2, len + 12);
        ctx.moveTo(2, len + 12);
        ctx.lineTo(4, len + 18);
        ctx.lineTo(6, len + 12);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderBoss(ctx: CanvasRenderingContext2D) {
    if (!this.boss) return;
    const b = this.boss;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.facing, 1);

    // Öfke Halesi (Enraged Aura)
    if (b.isEnraged) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(0, 0, b.size * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Boss Gövdesi
    ctx.fillStyle = b.isEnraged ? '#dc2626' : '#9333ea';
    ctx.beginPath();
    ctx.ellipse(0, 0, b.size * 0.85, b.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dikenli Yüzgeçler & Kuyruk
    ctx.fillStyle = b.isEnraged ? '#f97316' : '#a855f7';
    ctx.beginPath();
    ctx.moveTo(-b.size * 0.7, 0);
    ctx.lineTo(-b.size * 1.3, -b.size * 0.6);
    ctx.lineTo(-b.size * 1.1, 0);
    ctx.lineTo(-b.size * 1.3, b.size * 0.6);
    ctx.closePath();
    ctx.fill();

    // Kuyruk zayıf noktası: hasar alınabilen tek alan açıkça parıldar.
    const weakPointPulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
    ctx.save();
    ctx.translate(-b.size * 1.08, 0);
    ctx.scale(weakPointPulse, weakPointPulse);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
    ctx.strokeStyle = b.tailHitCooldown > 0 ? '#fb923c' : '#fde047';
    ctx.lineWidth = Math.max(3, b.size * 0.045);
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = b.tailHitCooldown > 0 ? 5 : 18;
    ctx.beginPath();
    ctx.arc(0, 0, b.size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7ed';
    ctx.font = `900 ${Math.max(9, b.size * 0.1)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ISIR', 0, 1);
    ctx.restore();

    // Boss Gözü & İfadesi
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.size * 0.4, -b.size * 0.15, b.size * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(b.size * 0.42, -b.size * 0.15, b.size * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
