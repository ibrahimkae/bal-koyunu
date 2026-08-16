import {
  CharacterData,
  ZoneData,
  AbilityDefinition,
  PermanentUpgrade,
  FishSpecies,
  ConsumableItem,
  FishTier,
  LevelConfig,
} from '../types/game';

export const GAME_CONSTANTS = {
  CANVAS_WIDTH: 420,
  CANVAS_HEIGHT: 750,
  SAFE_PADDING: 16,
  LERP_FACTOR: 0.12,
  TIER_SCALE_FACTOR: 1.28,
  BASE_SPEED: 265,
  DASH_SPEED_MULTIPLIER: 3.2,
  DASH_DURATION_SEC: 0.35,
  DASH_FATIGUE_DURATION_SEC: 0.2,
  DASH_FATIGUE_SLOW_FACTOR: 0.85,
  COMBO_WINDOW_DEFAULT_SEC: 2.0,
  FRENZY_DURATION_SEC: 4.0,
  MAX_COMBO_MULTIPLIER: 5,
  COLLISION_TOLERANCE_RATIO: 0.92, // %8 tolerance for fair feeling
  TRASH_POINTS: 50,
  DAMAGELESS_BONUS: 200,
  TIME_BONUS_PER_SEC: 5,
  TIER_UP_BONUS: 100,
  MAX_TIER: 8 as FishTier,
};

// GDD Formülleri
export function getXPForTier(targetTier: number): number {
  // Kesintisiz koşuda büyüme birkaç dakikaya yayılır; her yeni boy sınıfı
  // daha değerli avları güvenle yiyebilecek kadar emek ister.
  return Math.round(180 * Math.pow(targetTier, 1.45));
}

export function getComboMultiplier(chain: number): number {
  return 1 + Math.min(4, Math.floor(chain / 4));
}

export function getPulReward(score: number, stars: number): number {
  const starMultiplier = stars === 3 ? 1.5 : stars === 2 ? 1.25 : 1.0;
  // İlk yükseltmenin birkaç başarılı dalışta alınabildiği, fakat ileri
  // yükseltmelerin hâlâ anlamlı olduğu daha okunaklı bir ekonomi eğrisi.
  return Math.round((35 + score / 18) * starMultiplier);
}

export function getPredatorCount(levelNumber: number): number {
  return 2 + Math.floor(levelNumber / 3);
}

// 8 Orijinal Türk Karakteri (GDD 6.1)
export const CHARACTERS: CharacterData[] = [
  {
    id: 'halil',
    name: 'Hamsi Hızlı Halil',
    title: 'Karadeniz Fırtınası',
    speciesName: 'Hamsi',
    speed: 4,
    dash: 3,
    combo: 2,
    perk: 'Başlangıç karakteri, çevik ve dengeli',
    price: 0,
    unlockCondition: 'Varsayılan',
    isUnlocked: true,
    primaryColor: '#38bdf8',
    secondaryColor: '#0284c7',
  },
  {
    id: 'iso',
    name: 'İstavrit İso',
    title: 'Boğazın Efendisi',
    speciesName: 'İstavrit',
    speed: 3,
    dash: 3,
    combo: 3,
    perk: '+%10 Fazladan Pul kazancı',
    price: 500,
    unlockCondition: 'Bölge 1 tamamlanınca',
    isUnlocked: false,
    primaryColor: '#94a3b8',
    secondaryColor: '#475569',
  },
  {
    id: 'cetin',
    name: 'Çinekop Çetin',
    title: 'Hızlı Diş',
    speciesName: 'Çinekop',
    speed: 3,
    dash: 4,
    combo: 4,
    perk: 'Combo penceresi +0.5 sn uzar',
    price: 1500,
    unlockCondition: 'Seviye 5',
    isUnlocked: false,
    primaryColor: '#2dd4bf',
    secondaryColor: '#0f766e',
  },
  {
    id: 'capkin',
    name: 'Çipura Çapkın',
    title: 'Ege Prensi',
    speciesName: 'Çipura',
    speed: 2,
    dash: 3,
    combo: 3,
    perk: 'Her koşuya Mercan Kalkanı ile başlar',
    price: 4000,
    unlockCondition: 'Bölge 2',
    isUnlocked: false,
    primaryColor: '#fbbf24',
    secondaryColor: '#d97706',
  },
  {
    id: 'levo',
    name: 'Levrek Levo',
    title: 'Gölge Avcısı',
    speciesName: 'Levrek',
    speed: 3,
    dash: 5,
    combo: 3,
    perk: 'Dash bekleme süresi -%25 azalır',
    price: 8000,
    unlockCondition: 'Seviye 12',
    isUnlocked: false,
    primaryColor: '#a3e635',
    secondaryColor: '#4d7c0f',
  },
  {
    id: 'lufer',
    name: 'Deli Lüfer',
    title: 'Boğaz Canavarı',
    speciesName: 'Lüfer',
    speed: 4,
    dash: 4,
    combo: 5,
    perk: 'Frenzy modu süresi +%40 uzar',
    price: 15000,
    unlockCondition: 'Bölge 3',
    isUnlocked: false,
    primaryColor: '#60a5fa',
    secondaryColor: '#1d4ed8',
  },
  {
    id: 'asli',
    name: 'Akya Aslı',
    title: 'Akdeniz Torpidosu',
    speciesName: 'Akya',
    speed: 5,
    dash: 4,
    combo: 3,
    perk: 'İlk hasara karşı 3 sn dokunulmazlık',
    price: 25000,
    unlockCondition: 'Seviye 20',
    isUnlocked: false,
    primaryColor: '#f472b6',
    secondaryColor: '#be185d',
  },
  {
    id: 'orhan',
    name: 'Orkinos Orhan',
    title: 'Derinlerin Kralı',
    speciesName: 'Orkinos',
    speed: 3,
    dash: 5,
    combo: 4,
    perk: 'Bölümlere Tier 2 olarak başlar',
    price: 40000,
    unlockCondition: 'Bölge 4',
    isUnlocked: false,
    primaryColor: '#818cf8',
    secondaryColor: '#4338ca',
  },
];

// 6 Bölge (GDD Bölüm 10)
export const ZONES: ZoneData[] = [
  {
    id: 1,
    name: '1. Sakin Koy',
    subtitle: 'Aydınlık Sular & Öğretici',
    themeColor: '#06b6d4',
    bgGradient: ['#083344', '#0e7490', '#22d3ee'],
    waterTint: 'rgba(6, 182, 212, 0.15)',
    mechanic: 'Temel hareket, küçük denizanası tehlikesi',
    musicMood: 'Neşeli, hafif, aydınlık',
    levelsCount: 20,
    requiredStars: 0,
  },
  {
    id: 2,
    name: '2. Mercan Resifi',
    subtitle: 'Canlı Renkler & Müren Yuvaları',
    themeColor: '#f97316',
    bgGradient: ['#431407', '#9a3412', '#ea580c'],
    waterTint: 'rgba(249, 115, 22, 0.12)',
    mechanic: 'Müren yuvaları ve alan savunması',
    musicMood: 'Meraklı, tropikal, canlı',
    levelsCount: 20,
    requiredStars: 25,
  },
  {
    id: 3,
    name: '3. Açık Deniz',
    subtitle: 'Derin Mavi & Güçlü Akıntılar',
    themeColor: '#3b82f6',
    bgGradient: ['#172554', '#1e3a8a', '#2563eb'],
    waterTint: 'rgba(59, 130, 246, 0.15)',
    mechanic: 'Yönlendiren güçlü deniz akıntıları',
    musicMood: 'Epik, geniş, akıcı',
    levelsCount: 20,
    requiredStars: 65,
  },
  {
    id: 4,
    name: '4. Batık Gemi',
    subtitle: 'Terk Edilmiş Kalıntılar & Hayalet Ağlar',
    themeColor: '#eab308',
    bgGradient: ['#422006', '#713f12', '#a16207'],
    waterTint: 'rgba(234, 179, 8, 0.12)',
    mechanic: 'Hayalet ağlar ve olta misinaları',
    musicMood: 'Gizemli, hafif gerilimli',
    levelsCount: 20,
    requiredStars: 110,
  },
  {
    id: 5,
    name: '5. Karanlık Kuşak',
    subtitle: 'Işığın Bittiği Yer & Fener Görüşü',
    themeColor: '#a855f7',
    bgGradient: ['#2e1065', '#3b0764', '#581c87'],
    waterTint: 'rgba(168, 85, 247, 0.12)',
    mechanic: 'Dairesel fener görüşü & kirlilik bulutu',
    musicMood: 'Karanlık, yankılı, gizemli',
    levelsCount: 20,
    requiredStars: 160,
  },
  {
    id: 6,
    name: '6. Derin Çukur',
    subtitle: 'Biyolüminesans & Dev Boss Arena',
    themeColor: '#10b981',
    bgGradient: ['#022c22', '#064e3b', '#047857'],
    waterTint: 'rgba(16, 185, 129, 0.15)',
    mechanic: 'Işıldayan derin deniz canavarları & Anglerfish',
    musicMood: 'Dramatik, tekinsiz, final',
    levelsCount: 20,
    requiredStars: 210,
  },
];

// Roguelite Yetenek Havuzu (GDD 6.4)
export const ABILITIES: AbilityDefinition[] = [
  {
    id: 'magnet',
    name: 'Manyetik Çekim',
    description: 'Küçük avları ve pulları belirli mesafeden kendine çeker.',
    icon: '🧲',
    color: '#ef4444',
  },
  {
    id: 'suction',
    name: 'Güçlü Emiş',
    description: 'Basılı tutunca önündeki avları hızla ağzına çeker.',
    icon: '🌀',
    color: '#06b6d4',
  },
  {
    id: 'shield',
    name: 'Mercan Kalkanı',
    description: '1 büyük balık çarpmasına karşı hasar almanı engeller.',
    icon: '🛡️',
    color: '#3b82f6',
    synergyWith: 'double_dash',
    synergyName: 'Yıldırım Dalışı',
  },
  {
    id: 'double_dash',
    name: 'Çift Dash',
    description: 'Dash hakkı 2 adet olur ve arka arkaya hızlanabilirsin.',
    icon: '⚡',
    color: '#eab308',
    synergyWith: 'shield',
    synergyName: 'Yıldırım Dalışı',
  },
  {
    id: 'poison_resist',
    name: 'Zehir Direnci',
    description: 'Denizanası sersemletme süresi %70 azalır.',
    icon: '🧪',
    color: '#10b981',
  },
  {
    id: 'gold_nose',
    name: 'Altın Koku',
    description: 'Nadir Altın Balıkların ve İnci İstiridyelerinin yönünü gösterir.',
    icon: '🧭',
    color: '#f59e0b',
  },
  {
    id: 'ghost',
    name: 'Hayalet Yüzgeç',
    description: 'Büyük avcılar 3 saniye boyunca seni fark etmez.',
    icon: '👻',
    color: '#a855f7',
  },
  {
    id: 'combo_master',
    name: 'Combo Ustası',
    description: 'Combo sayacı 2x daha hızlı dolar ve çarpan daha yavaş düşer.',
    icon: '🔥',
    color: '#f97316',
  },
  {
    id: 'echo_sonar',
    name: 'Yankı Sonarı',
    description: 'Ekran dışındaki tehlikeleri ve sürüleri radarda gösterir.',
    icon: '📡',
    color: '#14b8a6',
  },
  {
    id: 'lucky_scale',
    name: 'Şanslı Pul',
    description: 'Bölüm sonu kazanılan tüm Pul ödülüne +%25 ekler.',
    icon: '✨',
    color: '#ec4899',
  },
];

// Kalıcı Yükseltme Ağacı (GDD 6.3)
export const PERMANENT_UPGRADES: PermanentUpgrade[] = [
  {
    id: 'dash_cooldown',
    name: 'Dash Soğuma',
    description: 'Dash bekleme süresini kademeli azaltır.',
    currentLevel: 0,
    maxLevel: 5,
    effectPerLevel: '-%4 CD (Maks -%20)',
    costCurve: [200, 450, 800, 1300, 2000],
  },
  {
    id: 'combo_window',
    name: 'Combo Penceresi',
    description: 'Zincirleme yeme süresini uzatır.',
    currentLevel: 0,
    maxLevel: 5,
    effectPerLevel: '+0.2 sn (Maks +1.0 sn)',
    costCurve: [200, 450, 800, 1300, 2000],
  },
  {
    id: 'pul_gain',
    name: 'Pul Kazancı',
    description: 'Bölümlerden kazanılan Pul miktarını artırır.',
    currentLevel: 0,
    maxLevel: 5,
    effectPerLevel: '+%5 Pul (Maks +%25)',
    costCurve: [200, 450, 800, 1300, 2000],
  },
  {
    id: 'magnet_range',
    name: 'Mıknatıs Menzili',
    description: 'Yakındaki yenilebilir avlara uygulanan çekim alanını kontrollü büyütür.',
    currentLevel: 0,
    maxLevel: 5,
    effectPerLevel: '+5 px menzil (Maks +25 px)',
    costCurve: [200, 450, 800, 1300, 2000],
  },
  {
    id: 'damage_resist',
    name: 'Can Dayanıklılığı',
    description: 'Tehlikelerden alınan hasarı ve sersemletmeyi düşürür.',
    currentLevel: 0,
    maxLevel: 5,
    effectPerLevel: '+%5 Hasar Direnci (Maks +%25)',
    costCurve: [300, 600, 1100, 1700, 2500],
  },
];

// Tüketilebilir Market Eşyaları (GDD 9.1)
export const CONSUMABLES: ConsumableItem[] = [
  {
    id: 'start_boost',
    name: 'Başlangıç Boost',
    description: 'Bölüme doğrudan +1 Tier büyük başla.',
    price: 150,
    icon: '🚀',
    count: 0,
  },
  {
    id: 'extra_shield',
    name: 'Hazır Kalkan',
    description: 'Bölüme aktif 1 can koruma kalkanı ile başla.',
    price: 250,
    icon: '🛡️',
    count: 0,
  },
  {
    id: 'super_magnet',
    name: 'Süper Mıknatıs',
    description: 'Koşunun ilk 20 saniyesinde yakındaki yenilebilir avları daha güçlü çeker.',
    price: 200,
    icon: '🧲',
    count: 0,
  },
  {
    id: 'second_chance',
    name: 'Frenzy Yemi',
    description: 'Koşuya Frenzy göstergesini %20 dolu başlat.',
    price: 350,
    icon: '🔥',
    count: 0,
  },
];

// Av Zinciri Türleri (GDD 7.1)
export const SPECIES_LIST: FishSpecies[] = [
  {
    id: 'plankton',
    name: 'Plankton',
    tier: 1,
    baseSpeed: 45,
    color: '#86efac',
    accentColor: '#22c55e',
    points: 10,
    sizeMultiplier: 0.5,
    bodyType: 'round',
    isPrey: true,
  },
  {
    id: 'shrimp',
    name: 'Karides',
    tier: 1,
    baseSpeed: 70,
    color: '#fda4af',
    accentColor: '#f43f5e',
    points: 15,
    sizeMultiplier: 0.7,
    bodyType: 'slender',
    isPrey: true,
  },
  {
    id: 'hamsi',
    name: 'Hamsi',
    tier: 1,
    baseSpeed: 95,
    color: '#38bdf8',
    accentColor: '#0284c7',
    points: 20,
    sizeMultiplier: 1.0,
    bodyType: 'slender',
    isPrey: true,
  },
  {
    id: 'istavrit',
    name: 'İstavrit',
    tier: 2,
    baseSpeed: 105,
    color: '#94a3b8',
    accentColor: '#475569',
    points: 35,
    sizeMultiplier: 1.3,
    bodyType: 'slender',
    isPrey: true,
  },
  {
    id: 'sardalya',
    name: 'Sardalya',
    tier: 2,
    baseSpeed: 110,
    color: '#67e8f9',
    accentColor: '#0891b2',
    points: 40,
    sizeMultiplier: 1.4,
    bodyType: 'slender',
    isPrey: true,
  },
  {
    id: 'uskumru',
    name: 'Uskumru',
    tier: 3,
    baseSpeed: 120,
    color: '#34d399',
    accentColor: '#059669',
    points: 60,
    sizeMultiplier: 1.8,
    bodyType: 'long',
    isPrey: true,
  },
  {
    id: 'cipura',
    name: 'Çipura',
    tier: 3,
    baseSpeed: 115,
    color: '#facc15',
    accentColor: '#ca8a04',
    points: 75,
    sizeMultiplier: 2.1,
    bodyType: 'flat',
    isPrey: true,
  },
  {
    id: 'levrek',
    name: 'Levrek',
    tier: 4,
    baseSpeed: 130,
    color: '#a3e635',
    accentColor: '#65a30d',
    points: 110,
    sizeMultiplier: 2.6,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'lufer',
    name: 'Lüfer',
    tier: 4,
    baseSpeed: 145,
    color: '#60a5fa',
    accentColor: '#1d4ed8',
    points: 140,
    sizeMultiplier: 2.9,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'akya',
    name: 'Akya',
    tier: 5,
    baseSpeed: 160,
    color: '#f472b6',
    accentColor: '#db2777',
    points: 200,
    sizeMultiplier: 3.5,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'orkinos',
    name: 'Orkinos',
    tier: 5,
    baseSpeed: 150,
    color: '#818cf8',
    accentColor: '#4f46e5',
    points: 280,
    sizeMultiplier: 4.2,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'swordfish',
    name: 'Kılıç Balığı',
    tier: 6,
    baseSpeed: 180,
    color: '#c084fc',
    accentColor: '#7e22ce',
    points: 450,
    sizeMultiplier: 5.2,
    bodyType: 'long',
    isPrey: true,
  },
  {
    id: 'giant_squid',
    name: 'Dev Kalamar',
    tier: 6,
    baseSpeed: 165,
    color: '#f43f5e',
    accentColor: '#9f1239',
    points: 520,
    sizeMultiplier: 5.8,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'hammerhead',
    name: 'Çekiç Başlı Köpekbalığı',
    tier: 7,
    baseSpeed: 195,
    color: '#38bdf8',
    accentColor: '#0369a1',
    points: 750,
    sizeMultiplier: 6.8,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'whale_shark',
    name: 'Balina Köpekbalığı',
    tier: 7,
    baseSpeed: 140,
    color: '#6366f1',
    accentColor: '#312e81',
    points: 900,
    sizeMultiplier: 7.5,
    bodyType: 'round',
    isPrey: true,
  },
  {
    id: 'megalodon',
    name: 'Dev Megalodon',
    tier: 8,
    baseSpeed: 210,
    color: '#fbbf24',
    accentColor: '#b45309',
    points: 1500,
    sizeMultiplier: 9.0,
    bodyType: 'predator',
    isPrey: true,
  },
  {
    id: 'blue_whale',
    name: 'Efsanevi Mavi Balina',
    tier: 8,
    baseSpeed: 160,
    color: '#0284c7',
    accentColor: '#0f172a',
    points: 2000,
    sizeMultiplier: 10.5,
    bodyType: 'round',
    isPrey: true,
  },
  {
    id: 'gold_fish',
    name: 'Altın Balık',
    tier: 1,
    baseSpeed: 130,
    color: '#fbbf24',
    accentColor: '#f59e0b',
    points: 500,
    sizeMultiplier: 1.1,
    bodyType: 'round',
    isSpecial: true,
  },
  {
    id: 'pearl_oyster',
    name: 'İnci İstiridyesi',
    tier: 1,
    baseSpeed: 0,
    color: '#e0e7ff',
    accentColor: '#6366f1',
    points: 100,
    sizeMultiplier: 1.2,
    bodyType: 'shell',
    isSpecial: true,
  },
  {
    id: 'sea_trash',
    name: 'Deniz Çöpü (Plastik)',
    tier: 1,
    baseSpeed: 15,
    color: '#ef4444',
    accentColor: '#991b1b',
    points: 50,
    sizeMultiplier: 1.0,
    bodyType: 'trash',
    isSpecial: true,
  },
];

// Bölüm Seviyeleri Üretici (120 Bölüm + ayrı Sonsuz Dalış modu)
export function generateLevelConfig(levelNumber: number): LevelConfig {
  if (levelNumber === 999) {
    return {
      levelNumber,
      zoneId: 6,
      isEndlessMode: true,
      targetScore: 1000,
      timeLimitSec: 0,
      targetTier: 8,
      trashCount: 0,
      predatorCount: 8,
      hazards: ['jellyfish', 'puffer', 'stingray', 'eel', 'hook', 'ghost_net', 'pollution', 'anglerfish'],
      hasCurrent: true,
      currentVector: { x: 22, y: 0 },
      isDarkZone: true,
      isBossLevel: false,
    };
  }

  const safeLevel = Math.min(120, Math.max(1, levelNumber));
  const zoneId = Math.min(6, Math.floor((safeLevel - 1) / 20) + 1);
  const levelInZone = ((safeLevel - 1) % 20) + 1;
  const zoneIndex = zoneId - 1;
  const isBossLevel = levelInZone === 20;

  // Her yeni bölgede zorluk artar; bölge başlangıçları bir önceki boss'tan
  // daha kolay nefes alma bölümü olarak tasarlanır.
  const targetTier = Math.min(
    8,
    2 + zoneIndex + Math.floor((levelInZone - 1) / 7)
  ) as FishTier;
  const baseTargetScore = 550 + zoneIndex * 900 + levelInZone * 125;
  const timeLimitSec = Math.max(90, 112 - zoneIndex * 4);
  const trashCount = Math.min(7, 2 + Math.floor((levelInZone - 1) / 7) + Math.floor(zoneIndex / 2));
  const predatorCount = 2 + zoneIndex + Math.floor(levelInZone / 5);

  const hazards: LevelConfig['hazards'] = ['jellyfish'];
  if (zoneId >= 2) hazards.push('puffer', 'eel');
  if (zoneId >= 3) hazards.push('stingray');
  if (zoneId >= 4) hazards.push('hook', 'ghost_net');
  if (zoneId >= 5) hazards.push('pollution');
  if (zoneId >= 6) hazards.push('anglerfish');

  return {
    levelNumber: safeLevel,
    zoneId,
    targetScore: baseTargetScore,
    timeLimitSec,
    targetTier,
    trashCount,
    predatorCount,
    hazards,
    hasCurrent: zoneId >= 3,
    currentVector: zoneId >= 3 ? { x: Math.sin(safeLevel) * (18 + zoneIndex * 4), y: 0 } : undefined,
    isDarkZone: zoneId >= 5,
    isBossLevel,
    bossType: isBossLevel
      ? zoneId === 6
        ? 'deep_angler'
        : zoneId === 4
        ? 'fishing_boat'
        : 'giant_predator'
      : undefined,
  };
}
