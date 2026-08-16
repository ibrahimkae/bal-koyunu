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
  getComboMultiplier,
  getPulReward,
} from '../utils/constants';
import { soundManager } from '../utils/audio';
import { triggerHaptic } from '../utils/storage';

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
}

export interface GameEngineEvents {
  onHUDUpdate: (data: {
    score: number;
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
  }) => void;
  onTierUpModal: (tier: FishTier) => void;
  onConsumableUsed?: (consumableId: string) => void;
  onLevelComplete: (result: {
    score: number;
    stars: number;
    pulEarned: number;
    pearlEarned: number;
    trashCount: number;
    fishEaten: number;
    timeRemaining: number;
    isDamageless: boolean;
    maxCombo: number;
    maxTierReached: FishTier;
    elapsedTimeSec: number;
  }) => void;
  onGameOver: (result: {
    reason: string;
    score: number;
    pulEarned: number;
    pearlEarned: number;
    fishEaten: number;
    trashCount: number;
    maxCombo: number;
    maxTierReached: FishTier;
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
  };

  // Skor & İlerleme & Dinamik Zorluk
  private score = 0;
  private currentTargetScore = 500;
  private comboChain = 0;
  private comboTimer = 0;
  private isFrenzy = false;
  private frenzyTimer = 0;
  private timeLeft = 90;
  private trashCollected = 0;
  private fishEatenCount = 0;
  private pearlsCollected = 0;
  private maxComboChain = 0;
  private maxTierReached: FishTier = 1;
  private superMagnetTimer = 0;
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

  private initGame() {
    this.canvas.width = GAME_CONSTANTS.CANVAS_WIDTH;
    this.canvas.height = GAME_CONSTANTS.CANVAS_HEIGHT;

    // Karakter ve bölüm başlangıç özellikleri. Eski formül her iki bölümde
    // bir Tier vererek 15. bölümde maksimum boya ulaştırıyordu; artık büyüme
    // döngüsü her dalışta oynanabilir kalıyor.
    const char = this.playerStats.selectedCharacterId;
    const levelBaseTier = this.levelConfig.isEndlessMode
      ? 1
      : Math.min(3, 1 + Math.floor((this.levelConfig.zoneId - 1) / 2));
    let startTier = levelBaseTier as FishTier;

    if (char === 'orhan') {
      startTier = Math.min(GAME_CONSTANTS.MAX_TIER, startTier + 1) as FishTier;
    }
    if (this.consumeConsumable('start_boost')) {
      startTier = Math.min(GAME_CONSTANTS.MAX_TIER, startTier + 1) as FishTier;
    }

    const startsWithShield = this.consumeConsumable('extra_shield');
    if (this.consumeConsumable('super_magnet')) {
      this.superMagnetTimer = 20;
    }

    // Dünyanın ortasında başlat
    this.player.x = this.WORLD_WIDTH / 2;
    this.player.y = this.WORLD_HEIGHT / 2;
    this.player.targetX = this.player.x;
    this.player.targetY = this.player.y;
    this.cameraX = this.player.x - this.canvas.width / 2;
    this.cameraY = this.player.y - this.canvas.height / 2;

    this.player.tier = startTier;
    this.player.xp = 0;
    this.player.targetXP = getXPForTier(startTier);
    this.player.size = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, startTier - 1);
    this.player.hasShield = startsWithShield;
    this.timeLeft = this.levelConfig.timeLimitSec;
    this.trashCollected = 0;
    this.fishEatenCount = 0;
    this.pearlsCollected = 0;
    this.maxComboChain = 0;
    this.maxTierReached = startTier;
    this.wasDamaged = false;
    this.hasFinished = false;
    this.score = 0;
    this.currentTargetScore = this.levelConfig.targetScore;
    this.comboChain = 0;
    this.comboTimer = 0;
    this.isFrenzy = false;
    this.frenzyTimer = 0;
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
    const totalNPCs = 22 + Math.min(12, Math.floor(this.levelConfig.levelNumber / 3));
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
        x: this.WORLD_WIDTH / 2,
        y: this.WORLD_HEIGHT / 2 - 140,
        vx: 2.0,
        vy: 0,
        size: 75,
        phase: 1,
        isEnraged: false,
        attackTimer: 0,
        facing: 1,
        state: 'swim',
      };

      this.spawnFloatingText(this.WORLD_WIDTH / 2, this.WORLD_HEIGHT / 2 - 200, `👑 ${bossName} SAHADA!`, '#ef4444');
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

    // Oyuncunun yiyebileceği türlerden sürü seç
    const preySpeciesList = SPECIES_LIST.filter((s) => s.isPrey && s.tier <= this.player.tier);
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
        color: chosenSpecies.color,
        accentColor: chosenSpecies.accentColor,
        facing,
        bodyType: chosenSpecies.bodyType,
        swimPhase: Math.random() * Math.PI * 2,
        state: 'wander',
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
      // Oyuncu kademesi yükseldikçe deniz oyuncunun boyutuna uygun büyük avlar ve daha üst yırtıcılarla dolar!
      const minPreyTier = Math.max(1, this.player.tier - 2) as FishTier;
      const preyChance = Math.max(0.72, 0.9 - (this.levelConfig.zoneId - 1) * 0.03);
      const spawnPrey = Math.random() < preyChance;
      let candidates: typeof SPECIES_LIST = [];

      if (spawnPrey) {
        // Avlar: Oyuncunun yiyebileceği, boyutuna yakın kademedeki balıklar
        candidates = SPECIES_LIST.filter((s) => s.isPrey && s.tier <= this.player.tier && s.tier >= minPreyTier);
      } else {
        // Yırtıcılar: Oyuncudan 1 kademe büyük tehdit oluşturan balıklar
        const predatorTier = Math.min(8, this.player.tier + 1) as FishTier;
        candidates = SPECIES_LIST.filter((s) => s.tier === predatorTier);
      }

      if (candidates.length === 0) {
        candidates = SPECIES_LIST.filter((s) => s.isPrey && s.tier <= this.player.tier);
      }

      species = candidates[Math.floor(Math.random() * candidates.length)];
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
  public setTargetPosition(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    const canvasX = (clientX - rect.left) * scaleX;
    const canvasY = (clientY - rect.top) * scaleY;

    // Ekran koordinatlarını dünya koordinatlarına dönüştür
    const targetWorldX = Math.max(30, Math.min(this.WORLD_WIDTH - 30, canvasX + this.cameraX));
    const targetWorldY = Math.max(50, Math.min(this.WORLD_HEIGHT - 50, canvasY + this.cameraY));

    this.player.targetX = targetWorldX;
    this.player.targetY = targetWorldY;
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

  public addAbility(ability: AbilityType) {
    this.activeAbilities.add(ability);
    if (ability === 'shield') {
      this.player.hasShield = true;
    }
    if (ability === 'double_dash') {
      this.player.dashMaxCharges = 2;
      this.player.dashCharges = 2;
    }
    this.resume();
  }

  // Ana Oyun Döngüsü
  public start() {
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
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
    const timeFactor = Math.min(0.5, this.elapsedTime / 120); // 2 dakikada %50 kademeli artış
    const tierFactor = (this.player.tier - 1) * 0.12; // Her Tier için %12 zorluk çarpanı
    this.currentDifficultyFactor = 1.0 + timeFactor + tierFactor;

    // Dinamik Popülasyon Dengeleyici (Denizdeki av miktarını bol tutma)
    const targetNPCCount = Math.min(45, 22 + this.player.tier * 3);
    if (this.npcs.length < targetNPCCount && Math.random() < 0.14) {
      this.spawnNPC(false);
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

    // Süre Sayacı (Sonsuz Dalış tek can ve süresizdir)
    if (!this.levelConfig.isEndlessMode) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.handleTimeOut();
        return;
      }
    }

    if (this.superMagnetTimer > 0) {
      this.superMagnetTimer = Math.max(0, this.superMagnetTimer - dt);
    }

    // Combo & Frenzy Sayacı
    if (this.comboTimer > 0) {
      const upgradeBonus = (this.playerStats.upgrades['combo_window'] || 0) * 0.2;
      const charBonus = this.playerStats.selectedCharacterId === 'cetin' ? 0.5 : 0;
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboChain = 0;
        this.isFrenzy = false;
      }
    }

    if (this.isFrenzy) {
      this.frenzyTimer -= dt;
      if (this.frenzyTimer <= 0) {
        this.isFrenzy = false;
      }
    }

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
      targetScore: this.currentTargetScore,
      levelNumber: this.levelConfig.levelNumber,
      tier: this.player.tier,
      xp: this.player.xp,
      targetXP: this.player.targetXP,
      combo: this.comboChain,
      multiplier: getComboMultiplier(this.comboChain) * (this.isFrenzy ? 2 : 1),
      isFrenzy: this.isFrenzy,
      frenzyTimer: this.frenzyTimer,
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
    let speed = GAME_CONSTANTS.BASE_SPEED * (this.player.tier === 1 ? 1.05 : 1.0);
    if (this.player.isDashing) speed *= GAME_CONSTANTS.DASH_SPEED_MULTIPLIER;
    else if (this.player.dashFatigueTimer > 0 && this.player.tier > 2) speed *= GAME_CONSTANTS.DASH_FATIGUE_SLOW_FACTOR;
    if (this.isFrenzy) speed *= 1.22;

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
      const accelFactor = Math.min(1, dt * (this.player.isDashing ? 18 : 7.0));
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
    const isMagnetActive = this.activeAbilities.has('magnet') || this.superMagnetTimer > 0 || this.isFrenzy;
    const baseMagnetRange = (50 + this.player.tier * 25) + (isMagnetActive ? 90 : 0) + (this.playerStats.upgrades['magnet_range'] || 0) * 20;

    this.npcs.forEach((npc) => {
      if (npc.tier <= this.player.tier || npc.isTrash || npc.isGold || npc.isPearl || this.isFrenzy) {
        const ndx = this.player.x - npc.x;
        const ndy = this.player.y - npc.y;
        const ndist = Math.hypot(ndx, ndy);
        if (ndist < baseMagnetRange && ndist > 5) {
          const pullSpeed = (isMagnetActive ? 180 : 70) + (this.player.tier * 15);
          npc.x += (ndx / ndist) * pullSpeed * dt;
          npc.y += (ndy / ndist) * pullSpeed * dt;
        }
      }
    });

    // Emiş Yeteneği (Basılı tutunca önündeki avları çeker)
    if (this.player.isSuctionActive) {
      this.npcs.forEach((npc) => {
        if (npc.tier < this.player.tier) {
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

  private updateNPCs(dt: number) {
    const currentSpeedOffset = this.levelConfig.hasCurrent ? (this.levelConfig.currentVector?.x || 0) * dt : 0;

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      npc.swimPhase += dt * 8;

      if ((npc.fatigueTimer || 0) > 0) {
        npc.fatigueTimer = (npc.fatigueTimer || 0) - dt;
      }

      // AI Davranışları
      const distToPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
      const isGhostActive = this.activeAbilities.has('ghost') && this.player.ghostTimer > 0;

      if (!npc.isTrash && !npc.isPearl) {
        if (npc.tier > this.player.tier && !isGhostActive) {
          // 10 Saniyelik Süper Avcılık Modunda Büyük Balıklar Saldıramaz ve Kaçar!
          if (this.isFrenzy) {
            npc.state = 'flee';
            npc.isOpeningMouth = false;
            const dirX = npc.x - this.player.x;
            const dirY = npc.y - this.player.y;
            const d = Math.max(1, Math.hypot(dirX, dirY));
            npc.vx = (dirX / d) * ((npc.speed * 1.1) / 60);
            npc.vy = (dirY / d) * ((npc.speed * 1.1) / 60);
            npc.facing = npc.vx > 0 ? 1 : -1;
          } else {
            const isFatigued = (npc.fatigueTimer || 0) > 0;
            // İlk levellerde (Tier 1-2) oyuncuyu yormamak için kovalama mesafesi çok küçüktür (60px)
            const chaseDetectionRadius = this.player.tier === 1 ? 60 : (npc.tier - this.player.tier === 1 ? 95 : 85);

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
          }
        } else if (npc.tier <= this.player.tier && distToPlayer < 50) {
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
      if (npc.tier > this.player.tier && !npc.isTrash && !npc.isPearl) {
        const mouthX = npc.x + npc.facing * (npc.size * 0.45);
        const mouthY = npc.y;
        const distToMouth = Math.hypot(this.player.x - mouthX, this.player.y - mouthY);
        const distToBody = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);

        // Süper Avcılık Modunda büyük balık ağzını açamaz
        npc.isOpeningMouth = !this.isFrenzy && distToMouth < 85;

        const mouthHitRadius = (this.player.size + npc.size * 0.3) * 0.45 * GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;
        const bodyHitRadius = (this.player.size + npc.size) * 0.45 * GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;

        if (distToMouth < mouthHitRadius || distToBody < bodyHitRadius) {
          this.handleCollision(npc, i);
        }
      } else {
        // Normal Avlanma ve Çöp/Ödül Toplama
        const hitRadius = (this.player.size + npc.size) * 0.45 * GAME_CONSTANTS.COLLISION_TOLERANCE_RATIO;
        if (distToPlayer < hitRadius) {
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
      return;
    }

    // 3. AV / YIRTICI TIER KONTROLÜ
    if (npc.tier <= this.player.tier) {
      // OYUNCU YER (Ye & Büyü)
      this.npcs.splice(index, 1);
      this.fishEatenCount++;

      // Combo & 10 Saniyelik Süper Avcılık
      this.comboChain++;
      this.maxComboChain = Math.max(this.maxComboChain, this.comboChain);
      const comboBonusWindow = (this.playerStats.upgrades['combo_window'] || 0) * 0.2;
      this.comboTimer = GAME_CONSTANTS.COMBO_WINDOW_DEFAULT_SEC + comboBonusWindow;

      const mult = getComboMultiplier(this.comboChain);
      
      // Her 8 balık yendiğinde veya Combo maksimuma ulaştığında 10 SANİYELİK SÜPER AVCILIK MODU tetiklenir!
      if (this.fishEatenCount % 8 === 0 || (mult >= GAME_CONSTANTS.MAX_COMBO_MULTIPLIER && !this.isFrenzy)) {
        this.isFrenzy = true;
        this.frenzyTimer = 10.0; // Tam 10 Saniyelik Güçlü Avcılık Süresi
        soundManager.playFrenzyStart();
        triggerHaptic('heavy', this.playerStats.hapticsEnabled);
        this.spawnFloatingText(this.player.x, this.player.y - 35, '10sn SÜPER AVCILIK! 🛡️⚡', '#f59e0b');
      }

      const totalMult = mult * (this.isFrenzy ? 2 : 1);
      const earnedScore = npc.tier * 10 * totalMult;
      this.score += earnedScore;

      // XP & Kademeli Büyüme: Kademe farkına göre doyuruculuk hesabı
      const tierDiff = this.player.tier - npc.tier;
      let baseXP = npc.tier * 24;
      let isSmallPrey = false;

      if (tierDiff > 0) {
        if (tierDiff === 1) {
          baseXP = Math.round(baseXP * 0.40); // 1 Kademe küçük: %40 Doyuruculuk
        } else if (tierDiff === 2) {
          baseXP = Math.round(baseXP * 0.15); // 2 Kademe küçük: %15 Doyuruculuk
          isSmallPrey = true;
        } else {
          baseXP = 2; // 3+ Kademe küçük: Neredeyse hiç doyurmaz! (2 XP)
          isSmallPrey = true;
        }
      }

      this.player.xp += baseXP;

      // Her yenilen balıkla kademeli olarak görsel ve fiziksel olarak büyü
      const currentTierBaseSize = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, this.player.tier - 1);
      const nextTierBaseSize = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, Math.min(GAME_CONSTANTS.MAX_TIER - 1, this.player.tier));
      const xpProgress = Math.min(1, this.player.xp / Math.max(1, this.player.targetXP));
      this.player.size = currentTierBaseSize + (nextTierBaseSize - currentTierBaseSize) * xpProgress * 0.75;

      if (this.player.xp >= this.player.targetXP && this.player.tier < GAME_CONSTANTS.MAX_TIER) {
        this.handleTierUp();
      }

      soundManager.playEat(npc.tier);
      soundManager.playCombo(mult);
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
      // 10 Saniyelik Süper Avcılık Modunda Büyük Balıklar Oyuncuya Asla Hasar Veremez!
      if (this.isFrenzy) {
        this.score += 150;
        this.spawnFloatingText(npc.x, npc.y, 'Büyük Balık Kaçtı! 🛡️', '#38bdf8');
        this.addBiteParticles(npc.x, npc.y, '#f59e0b');
        npc.vx *= -1.5;
        npc.vy *= -1.5;
        return;
      }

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

  private handleTierUp() {
    this.player.tier = Math.min(GAME_CONSTANTS.MAX_TIER, (this.player.tier + 1) as FishTier) as FishTier;
    this.maxTierReached = Math.max(this.maxTierReached, this.player.tier) as FishTier;
    this.player.xp = 0;
    this.player.targetXP = getXPForTier(this.player.tier);
    this.player.size = 22 * Math.pow(GAME_CONSTANTS.TIER_SCALE_FACTOR, this.player.tier - 1);
    this.score += GAME_CONSTANTS.TIER_UP_BONUS;

    soundManager.playTierUp();
    triggerHaptic('heavy', this.playerStats.hapticsEnabled);
    this.spawnFloatingText(this.player.x, this.player.y - 40, `TIER ${this.player.tier}! 🌟`, '#ec4899');

    // Roguelite 3'ten 1 yetenek seçimi modalını aç
    this.pause();
    this.events.onTierUpModal(this.player.tier);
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
          // Sersemletme & Bağışıklık Penceresi
          if (this.player.stunTimer <= 0 && this.player.invincibleTimer <= 0) {
            const resist = this.activeAbilities.has('poison_resist') ? 0.25 : 0.45;
            this.player.stunTimer = resist;
            this.player.invincibleTimer = 1.8; // 1.8 saniye tekrar şok olmama bağışıklığı

            // Denizanasından geriye doğru fırlatma (Knockback)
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

    // Boss ve Oyuncu Çarpışması
    const distToPlayer = Math.hypot(this.player.x - b.x, this.player.y - b.y);
    const bossHitRadius = (this.player.size + b.size) * 0.45;

    if (distToPlayer < bossHitRadius && this.player.invincibleTimer <= 0) {
      if (this.player.isDashing) {
        // Dash Hamlesi Boss'a Hasar Verir!
        b.hp = Math.max(0, b.hp - 18);
        this.player.invincibleTimer = 1.0;
        soundManager.playVictory();
        triggerHaptic('heavy', this.playerStats.hapticsEnabled);
        this.spawnFloatingText(b.x, b.y - 30, '💥 -18 HP BOSS DARBESİ!', '#f59e0b');
        this.addBiteParticles(b.x, b.y, '#f59e0b');

        b.x += (b.x - this.player.x) * 0.4;
        b.y += (b.y - this.player.y) * 0.4;
      } else {
        if (this.player.hasShield) {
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
    }

    // Boss Ölüm Kontrolü
    if (b.hp <= 0) {
      this.score += 2500;
      soundManager.playVictory();
      triggerHaptic('heavy', this.playerStats.hapticsEnabled);
      this.spawnFloatingText(this.player.x, this.player.y - 60, '👑 BOSS YENİLDİ! (+500 Pul, +3 İnci)', '#f59e0b');
      this.addBiteParticles(b.x, b.y, '#facc15');
      this.boss = null;
      this.handleVictory();
    }
  }

  private checkLevelObjective() {
    if (this.levelConfig.isEndlessMode || this.levelConfig.isBossLevel || this.hasFinished) return;

    if (this.score >= this.currentTargetScore && this.trashCollected >= this.levelConfig.trashCount) {
      this.handleVictory();
    }
  }

  private calculateStars(): number {
    let stars = 1;
    const timeRatio = this.timeLeft / Math.max(1, this.levelConfig.timeLimitSec);
    if (timeRatio >= 0.25) stars += 1;
    if (!this.wasDamaged) stars += 1;
    return Math.min(3, stars);
  }

  private handleVictory() {
    if (this.hasFinished) return;
    this.hasFinished = true;
    this.stop();
    soundManager.playVictory();

    const stars = this.calculateStars();

    let pulReward = getPulReward(this.score, stars);
    if (this.levelConfig.isBossLevel) pulReward += 500;
    if (this.activeAbilities.has('lucky_scale')) pulReward = Math.round(pulReward * 1.25);
    const pulUpgrade = this.playerStats.upgrades['pul_gain'] || 0;
    pulReward = Math.round(pulReward * (1 + pulUpgrade * 0.05));
    if (this.playerStats.selectedCharacterId === 'iso') {
      pulReward = Math.round(pulReward * 1.1);
    }

    this.events.onLevelComplete({
      score: this.score,
      stars,
      pulEarned: pulReward,
      pearlEarned: this.pearlsCollected + (this.levelConfig.isBossLevel ? 3 : 0),
      trashCount: this.trashCollected,
      fishEaten: this.fishEatenCount,
      timeRemaining: Math.ceil(this.timeLeft),
      isDamageless: !this.wasDamaged,
      maxCombo: this.maxComboChain,
      maxTierReached: this.maxTierReached,
      elapsedTimeSec: Math.round(this.elapsedTime),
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
    if (!this.levelConfig.isEndlessMode && this.consumeConsumable('second_chance')) {
      this.player.invincibleTimer = 3.0;
      this.spawnFloatingText(this.player.x, this.player.y, '2. Şans Kullanıldı! ❤️', '#ef4444');
      return;
    }

    this.finishWithGameOver(reason);
  }

  private finishWithGameOver(reason: string) {
    if (this.hasFinished) return;
    this.hasFinished = true;
    this.stop();
    soundManager.playHurt();
    this.events.onGameOver({
      reason,
      score: this.score,
      pulEarned: this.calculateDeathPulReward(),
      pearlEarned: this.pearlsCollected,
      fishEaten: this.fishEatenCount,
      trashCount: this.trashCollected,
      maxCombo: this.maxComboChain,
      maxTierReached: this.maxTierReached,
      elapsedTimeSec: Math.round(this.elapsedTime),
    });
  }

  private handleTimeOut() {
    this.finishWithGameOver('Süre Doldu! Hedefe zamanında ulaşamadın.');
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
    // Arka Plan Su Baloncuk Üretimi
    if (Math.random() < 0.25) {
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

    // 2. Dünya Nesneleri için Kamera Dönüşümü
    ctx.save();
    ctx.translate(-this.cameraX, -this.cameraY);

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

    // Dünya Haritası Derinlik Radar Göstergesi
    this.renderWorldRadar(ctx, w, h);

    // Frenzy Tam Ekran Işıltısı
    if (this.isFrenzy) {
      ctx.fillStyle = `rgba(249, 115, 22, ${0.12 + Math.sin(performance.now() * 0.01) * 0.06})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private renderBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Derinliğe göre renk tonlaması (Yüzey açık turkuaz, derinlere indikçe koyu lacivert ve siyah)
    const depthRatio = Math.max(0, Math.min(1, (this.cameraY + h / 2) / this.WORLD_HEIGHT));
    const grad = ctx.createLinearGradient(0, 0, 0, h);

    if (depthRatio < 0.35) {
      // Yüzey Suları (Aydınlık Turkuaz)
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.5, '#0369a1');
      grad.addColorStop(1, '#075985');
    } else if (depthRatio < 0.7) {
      // Orta Derinlik (Derin Mavi & Lacivert)
      grad.addColorStop(0, '#0369a1');
      grad.addColorStop(0.5, '#0f172a');
      grad.addColorStop(1, '#020617');
    } else {
      // Derin Çukur / Karartı Suları (Gizemli & Koyu)
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.5, '#040711');
      grad.addColorStop(1, '#010309');
    }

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
    ctx.save();
    ctx.translate(p.x, p.y);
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

    // Karakter gövdesi (Özgün el çizimi balık stili)
    const tailWiggle = Math.sin(p.swimPhase) * 6;
    const bodyLength = p.size * 1.3;
    const bodyHeight = p.size * 0.75;

    // Kuyruk
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(-bodyLength * 0.4, 0);
    ctx.lineTo(-bodyLength * 0.9, -bodyHeight * 0.6 + tailWiggle);
    ctx.lineTo(-bodyLength * 0.7, 0);
    ctx.lineTo(-bodyLength * 0.9, bodyHeight * 0.6 + tailWiggle);
    ctx.closePath();
    ctx.fill();

    // Üst ve Alt Yüzgeçler
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -bodyHeight * 0.4);
    ctx.lineTo(-bodyLength * 0.3, -bodyHeight * 0.9);
    ctx.lineTo(-bodyLength * 0.1, -bodyHeight * 0.4);
    ctx.fill();

    // Ana Gövde
    ctx.fillStyle = p.isDashing ? '#f59e0b' : '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyLength * 0.5, bodyHeight * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kontur & Vurgu
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Göz & İfade
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bodyLength * 0.25, -bodyHeight * 0.15, p.size * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(bodyLength * 0.28, -bodyHeight * 0.15, p.size * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderNPCs(ctx: CanvasRenderingContext2D) {
    this.npcs.forEach((npc) => {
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
        // Balık Gövdesi
        const wiggle = Math.sin(npc.swimPhase) * 4;
        ctx.fillStyle = npc.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, npc.size * 0.6, npc.size * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Kuyruk
        ctx.fillStyle = npc.accentColor;
        ctx.beginPath();
        ctx.moveTo(-npc.size * 0.5, 0);
        ctx.lineTo(-npc.size * 0.9, -npc.size * 0.4 + wiggle);
        ctx.lineTo(-npc.size * 0.9, npc.size * 0.4 + wiggle);
        ctx.closePath();
        ctx.fill();

        // Göz
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(npc.size * 0.3, -npc.size * 0.1, npc.size * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(npc.size * 0.33, -npc.size * 0.1, npc.size * 0.05, 0, Math.PI * 2);
        ctx.fill();

        // Açık Ağız Çizimi (Büyük Avcının Oyuncuyu Yemek İçin Ağzını Açması)
        if (npc.isOpeningMouth) {
          ctx.fillStyle = '#dc2626'; // Kırmızı ağız içi
          ctx.beginPath();
          ctx.moveTo(npc.size * 0.35, -npc.size * 0.12);
          ctx.lineTo(npc.size * 0.65, -npc.size * 0.28);
          ctx.lineTo(npc.size * 0.65, npc.size * 0.28);
          ctx.lineTo(npc.size * 0.35, npc.size * 0.12);
          ctx.closePath();
          ctx.fill();

          // Keskin Dişler
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(npc.size * 0.45, -npc.size * 0.2);
          ctx.lineTo(npc.size * 0.52, -npc.size * 0.06);
          ctx.lineTo(npc.size * 0.58, -npc.size * 0.2);
          ctx.moveTo(npc.size * 0.45, npc.size * 0.2);
          ctx.lineTo(npc.size * 0.52, npc.size * 0.06);
          ctx.lineTo(npc.size * 0.58, npc.size * 0.2);
          ctx.fill();
        }

        // Tier Rozeti (Tehlikeliler için kırmızı uyarı halkası)
        if (npc.tier > this.player.tier) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, npc.size * 0.7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    });
  }

  private renderHazards(ctx: CanvasRenderingContext2D) {
    this.hazards.forEach((h) => {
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
    ctx.save();
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const mctx = maskCanvas.getContext('2d')!;

    mctx.fillStyle = 'rgba(5, 5, 15, 0.94)';
    mctx.fillRect(0, 0, w, h);

    mctx.globalCompositeOperation = 'destination-out';
    const playerScreenX = this.player.x - this.cameraX;
    const playerScreenY = this.player.y - this.cameraY;

    const grad = mctx.createRadialGradient(
      playerScreenX,
      playerScreenY,
      20,
      playerScreenX,
      playerScreenY,
      this.lightRadius
    );
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = grad;
    mctx.beginPath();
    mctx.arc(playerScreenX, playerScreenY, this.lightRadius, 0, Math.PI * 2);
    mctx.fill();

    ctx.drawImage(maskCanvas, 0, 0);
    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    this.particles.forEach((p) => {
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
