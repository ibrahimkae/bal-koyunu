import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MobileFrame } from './components/MobileFrame';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { GarageModal } from './components/GarageModal';
import { UpgradesModal } from './components/UpgradesModal';
import { MarketModal } from './components/MarketModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
import { SettingsModal } from './components/SettingsModal';
import { GameEngine } from './game/GameEngine';
import { FishTier, AbilityType, LevelConfig, PlayerStats } from './types/game';
import { generateLevelConfig } from './utils/constants';
import {
  getCompletedLevelCount,
  getTotalStars,
  getZoneForLevel,
} from './utils/progression';
import { loadPlayerStats, savePlayerStats } from './utils/storage';
import { soundManager } from './utils/audio';

type ScreenState = 'menu' | 'playing';
type ActiveModal =
  | null
  | 'garage'
  | 'upgrades'
  | 'market'
  | 'level_select'
  | 'quests'
  | 'settings'
  | 'run_over'
  | 'pause';

interface SessionProgress {
  trashCount: number;
  fishEaten: number;
  maxCombo: number;
  maxTierReached: FishTier;
}

function progressQuests(
  quests: PlayerStats['quests'],
  progress: SessionProgress,
  completedLevel: boolean
): PlayerStats['quests'] {
  return quests.map((quest) => {
    let gain = 0;
    if (quest.type === 'collect_trash') gain = progress.trashCount;
    if (quest.type === 'eat_fish') gain = progress.fishEaten;
    if (quest.type === 'complete_level' && completedLevel) gain = 1;
    if (quest.type === 'reach_combo' && progress.maxCombo >= 4) gain = 1;
    if (quest.type === 'reach_tier' && progress.maxTierReached >= quest.target) gain = 1;

    return gain > 0
      ? { ...quest, current: Math.min(quest.target, quest.current + gain) }
      : quest;
  });
}

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(loadPlayerStats);
  const [screen, setScreen] = useState<ScreenState>('menu');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Oyun Durumu
  const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
  const [gameSessionId, setGameSessionId] = useState(0);
  const [runOver, setRunOver] = useState<{
    reason: string;
    score: number;
    stageReached: number;
    maxTierReached: FishTier;
    fishEaten: number;
    elapsedTimeSec: number;
  } | null>(null);

  // HUD Canlı Verileri
  const [hudData, setHudData] = useState<{
    score: number;
    stageScore: number;
    targetScore?: number;
    levelNumber?: number;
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
  }>({
    score: 0,
    stageScore: 0,
    tier: 1,
    xp: 0,
    targetXP: 100,
    combo: 0,
    multiplier: 1,
    isFrenzy: false,
    frenzyTimer: 0,
    timeLeft: 90,
    trashCount: 0,
    targetTrash: 3,
    hasShield: false,
    activeAbilities: [],
    canDash: true,
    dashCharges: 1,
    dashMaxCharges: 1,
    livesRemaining: 3,
    respawnTimer: 0,
    frenzyMeter: 0,
    frenzyLevel: 0,
    edibleSpecies: [],
    characterName: 'Hamsi Hızlı Halil',
    evolutionFeastTimer: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const lastTapRef = useRef<number>(0);
  const activePointerRef = useRef<number | null>(null);

  // Kayıt senkronizasyonu. Fonksiyonel güncelleme desteği, oyun motorunun
  // oturum başındaki eski state kopyasıyla ödülleri ezmesini engeller.
  const updateStats = useCallback(
    (
      update:
        | Partial<PlayerStats>
        | ((previous: PlayerStats) => Partial<PlayerStats>)
    ) => {
      setStats((previous) => {
        const partial = typeof update === 'function' ? update(previous) : update;
        const next = { ...previous, ...partial };
        savePlayerStats(next);
        return next;
      });
    },
    []
  );

  // Ses ayarlarını SoundManager ile senkronize et
  useEffect(() => {
    soundManager.setConfig(
      stats.soundEnabled,
      stats.musicEnabled,
      stats.soundVolume,
      stats.musicVolume
    );
  }, [stats.soundEnabled, stats.musicEnabled, stats.soundVolume, stats.musicVolume]);

  const totalStars = getTotalStars(stats.levelStars);
  const recommendedLevel = Math.min(120, Math.max(1, stats.bestStageReached));
  const completedLevelCount = getCompletedLevelCount(stats.levelStars);
  const recommendedZone = getZoneForLevel(recommendedLevel);
  const claimableQuestCount = stats.quests.filter(
    (quest) => quest.current >= quest.target && !quest.isClaimed
  ).length;

  // Oyunu Başlat
  const startGame = useCallback((levelNum: number) => {
    setCurrentLevelNumber(levelNum);
    setGameSessionId((previous) => previous + 1);
    setScreen('playing');
    setActiveModal(null);
    setRunOver(null);
  }, []);

  // Üçüncü ölümden sonra kısa bir özet gösterip koşuyu Etap 1'den
  // otomatik başlatır; kullanıcı ayrıca beklemeden başlayabilir.
  useEffect(() => {
    if (activeModal !== 'run_over') return;
    const restartTimer = window.setTimeout(() => startGame(1), 3500);
    return () => window.clearTimeout(restartTimer);
  }, [activeModal, startGame]);

  // Canvas Mount & GameEngine Başlatma
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;

    const levelConfig: LevelConfig = generateLevelConfig(currentLevelNumber);

    const engine = new GameEngine(canvasRef.current, levelConfig, stats, {
      onHUDUpdate: (data) => {
        setHudData(data);
      },
      onConsumableUsed: (consumableId) => {
        updateStats((previous) => ({
          consumables: {
            ...previous.consumables,
            [consumableId]: Math.max(0, (previous.consumables[consumableId] || 0) - 1),
          },
        }));
      },
      onStageAdvance: (result) => {
        updateStats((previous) => ({
          pul: previous.pul + result.pulEarned,
          bestStageReached: Math.max(previous.bestStageReached, result.nextStage === 999 ? 120 : result.nextStage),
          levelStars: {
            ...previous.levelStars,
            [result.completedStage]: 3,
          },
          highScores: {
            ...previous.highScores,
            [result.completedStage]: Math.max(
              previous.highScores[result.completedStage] || 0,
              result.score
            ),
          },
          quests: previous.quests.map((quest) =>
            quest.type === 'complete_level'
              ? { ...quest, current: Math.min(quest.target, quest.current + 1) }
              : quest
          ),
        }));
      },
      onRunOver: (result) => {
        updateStats((previous) => ({
          pul: previous.pul + result.pulEarned,
          pearl: previous.pearl + result.pearlEarned,
          bestRunScore: Math.max(previous.bestRunScore, result.score),
          bestStageReached: Math.max(
            previous.bestStageReached,
            result.stageReached === 999 ? 120 : result.stageReached
          ),
          bestTierReached: Math.max(previous.bestTierReached, result.maxTierReached) as FishTier,
          totalRuns: previous.totalRuns + 1,
          endlessHighScore: Math.max(previous.endlessHighScore, result.score),
          trashCollectedTotal: previous.trashCollectedTotal + result.trashCount,
          fishEatenTotal: previous.fishEatenTotal + result.fishEaten,
          totalTimePlayedSec: previous.totalTimePlayedSec + result.elapsedTimeSec,
          quests: progressQuests(previous.quests, result, false),
        }));

        setRunOver(result);
        setActiveModal('run_over');
      },
    });

    gameEngineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      gameEngineRef.current = null;
    };
  }, [screen, currentLevelNumber, gameSessionId]);

  // Dokunma ve Fare Olayları
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activeModal) return;
    activePointerRef.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);

    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      gameEngineRef.current?.triggerDash();
    }
    lastTapRef.current = now;

    gameEngineRef.current?.setTargetPosition(
      event.clientX,
      event.clientY,
      event.pointerType as 'touch' | 'mouse' | 'pen'
    );
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activeModal) return;
    if (
      event.pointerType !== 'mouse' &&
      activePointerRef.current !== event.pointerId
    ) {
      return;
    }
    gameEngineRef.current?.setTargetPosition(
      event.clientX,
      event.clientY,
      event.pointerType as 'touch' | 'mouse' | 'pen'
    );
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current === event.pointerId) {
      activePointerRef.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
  };

  // Karakter Seçimi & Kilit Açma
  const handleSelectCharacter = (id: string) => {
    updateStats({ selectedCharacterId: id });
  };

  const handleUnlockCharacter = (id: string, price: number) => {
    updateStats((previous) => {
      if (previous.pul < price || previous.unlockedCharacters.includes(id)) return {};
      return {
        pul: previous.pul - price,
        unlockedCharacters: [...previous.unlockedCharacters, id],
        selectedCharacterId: id,
      };
    });
  };

  // Kalıcı Yükseltme
  const handleUpgrade = (upgradeId: string, cost: number) => {
    updateStats((previous) => {
      if (previous.pul < cost) return {};
      const currentLevel = previous.upgrades[upgradeId] || 0;
      return {
        pul: previous.pul - cost,
        upgrades: { ...previous.upgrades, [upgradeId]: currentLevel + 1 },
      };
    });
  };

  // Tüketilebilir Satın Alma
  const handleBuyConsumable = (id: string, price: number) => {
    updateStats((previous) => {
      if (previous.pul < price) return {};
      return {
        pul: previous.pul - price,
        consumables: {
          ...previous.consumables,
          [id]: (previous.consumables[id] || 0) + 1,
        },
      };
    });
  };

  // İnci Satın Alma (Pul ile)
  const handleBuyPearlWithPul = (pulCost: number, pearlAmount: number) => {
    updateStats((previous) =>
      previous.pul < pulCost
        ? {}
        : {
            pul: previous.pul - pulCost,
            pearl: previous.pearl + pearlAmount,
          }
    );
  };

  // Günlük Görev Ödülü Talep Etme
  const handleClaimQuest = (questId: string, rewardPul: number, rewardPearl?: number) => {
    updateStats((previous) => {
      const quest = previous.quests.find((item) => item.id === questId);
      if (!quest || quest.isClaimed || quest.current < quest.target) return {};

      return {
        pul: previous.pul + rewardPul,
        pearl: previous.pearl + (rewardPearl || 0),
        quests: previous.quests.map((item) =>
          item.id === questId ? { ...item, isClaimed: true } : item
        ),
      };
    });
  };

  const currentLevelConfig = generateLevelConfig(currentLevelNumber);

  return (
    <MobileFrame>
      {/* 1. ANA MENÜ EKRANI */}
      {screen === 'menu' && (
        <MainMenu
          pul={stats.pul}
          pearl={stats.pearl}
          completedLevelCount={completedLevelCount}
          recommendedLevel={recommendedLevel}
          recommendedZoneName={recommendedZone.name}
          bestRunScore={stats.bestRunScore}
          totalRuns={stats.totalRuns}
          claimableQuestCount={claimableQuestCount}
          selectedCharacterId={stats.selectedCharacterId}
          unlockedCharacters={stats.unlockedCharacters}
          upgrades={stats.upgrades}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onStartGame={() => startGame(1)}
          onOpenLevelSelect={() => setActiveModal('level_select')}
          onOpenGarage={() => setActiveModal('garage')}
          onOpenUpgrades={() => setActiveModal('upgrades')}
          onOpenMarket={() => setActiveModal('market')}
          onOpenQuests={() => setActiveModal('quests')}
          onOpenSettings={() => setActiveModal('settings')}
        />
      )}

      {/* 2. OYUN ALANI (CANVAS & HUD) */}
      {screen === 'playing' && (
        <div
          className="relative w-full h-full flex items-center justify-center overflow-hidden touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <canvas
            ref={canvasRef}
            className="block h-full w-full select-none cursor-crosshair"
          />

          {/* OYUN İÇİ HUD */}
          <GameHUD
            score={hudData.score}
            stageScore={hudData.stageScore}
            targetScore={hudData.targetScore || currentLevelConfig.targetScore}
            levelNumber={hudData.levelNumber || currentLevelNumber}
            isEndlessMode={hudData.levelNumber === 999}
            tier={hudData.tier}
            xp={hudData.xp}
            targetXP={hudData.targetXP}
            combo={hudData.combo}
            multiplier={hudData.multiplier}
            isFrenzy={hudData.isFrenzy}
            frenzyMeter={hudData.frenzyMeter}
            frenzyLevel={hudData.frenzyLevel}
            timeLeft={hudData.timeLeft}
            livesRemaining={hudData.livesRemaining}
            respawnTimer={hudData.respawnTimer}
            edibleSpecies={hudData.edibleSpecies}
            characterName={hudData.characterName}
            evolutionFeastTimer={hudData.evolutionFeastTimer}
            hasShield={hudData.hasShield}
            activeAbilities={hudData.activeAbilities}
            canDash={hudData.canDash}
            dashCharges={hudData.dashCharges}
            dashMaxCharges={hudData.dashMaxCharges}
            dashCooldownTimer={hudData.dashCooldownTimer}
            dashCooldownMax={hudData.dashCooldownMax}
            bossHP={hudData.bossHP}
            bossMaxHP={hudData.bossMaxHP}
            bossName={hudData.bossName}
            onDash={() => gameEngineRef.current?.triggerDash()}
            onPause={() => {
              gameEngineRef.current?.pause();
              setActiveModal('pause');
            }}
          />
        </div>
      )}

      {/* MODALLAR */}

      {/* Üç can tükendiğinde kısa koşu özeti; etap aralarında modal yoktur. */}
      {activeModal === 'run_over' && runOver && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-xs overflow-hidden rounded-3xl border border-rose-400/30 bg-slate-900 shadow-2xl">
            <div className="bg-gradient-to-br from-rose-600/25 via-slate-900 to-cyan-900/30 px-5 pb-4 pt-6 text-center">
              <div className="text-4xl">🌊</div>
              <h2 className="mt-2 text-2xl font-black text-white">ÜÇ CAN TÜKENDİ</h2>
              <p className="mt-1 text-xs text-slate-400">Yeni koşu Etap 1'den başlayacak.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 px-5 py-4 text-center">
              <div className="rounded-2xl bg-slate-800/80 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-500">Skor</p>
                <p className="text-lg font-black text-cyan-300">{runOver.score.toLocaleString('tr-TR')}</p>
              </div>
              <div className="rounded-2xl bg-slate-800/80 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-500">Ulaşılan Etap</p>
                <p className="text-lg font-black text-amber-300">{runOver.stageReached === 999 ? 'Apeks' : runOver.stageReached}</p>
              </div>
              <div className="rounded-2xl bg-slate-800/80 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-500">En Büyük Boy</p>
                <p className="text-lg font-black text-emerald-300">Boy {runOver.maxTierReached}</p>
              </div>
              <div className="rounded-2xl bg-slate-800/80 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-500">Yenen Balık</p>
                <p className="text-lg font-black text-purple-300">{runOver.fishEaten}</p>
              </div>
            </div>
            <div className="space-y-2 px-5 pb-5">
              <button
                onClick={() => startGame(1)}
                className="w-full rounded-2xl bg-cyan-400 py-3 text-sm font-black text-slate-950 transition active:scale-95"
              >
                Hemen Baştan Başla
              </button>
              <button
                onClick={() => {
                  setActiveModal(null);
                  setScreen('menu');
                }}
                className="w-full rounded-2xl bg-slate-800 py-2.5 text-xs font-bold text-slate-300"
              >
                Ana Menü
              </button>
              <p className="text-center text-[9px] font-bold uppercase tracking-wider text-slate-600">
                3 saniye içinde otomatik başlayacak
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Duraklatma (Pause) Modalı */}
      {activeModal === 'pause' && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-3 text-center">
            <h2 className="text-xl font-extrabold text-white">DURAKLATILDI</h2>
            <p className="text-xs text-slate-400">Dalışına kaldığın yerden devam edebilirsin.</p>
            <button
              onClick={() => {
                setActiveModal(null);
                gameEngineRef.current?.resume();
              }}
              className="w-full py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-sm"
            >
              Devam Et
            </button>
            <button
              onClick={() => {
                setActiveModal(null);
                setScreen('menu');
              }}
              className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
            >
              Ana Menüye Dön
            </button>
          </div>
        </div>
      )}

      {/* Karakter Garajı Modalı */}
      {activeModal === 'garage' && (
        <GarageModal
          pul={stats.pul}
          selectedCharacterId={stats.selectedCharacterId}
          unlockedCharacters={stats.unlockedCharacters}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Yükseltmeler Modalı */}
      {activeModal === 'upgrades' && (
        <UpgradesModal
          pul={stats.pul}
          upgrades={stats.upgrades}
          onUpgrade={handleUpgrade}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Market Modalı */}
      {activeModal === 'market' && (
        <MarketModal
          pul={stats.pul}
          pearl={stats.pearl}
          consumables={stats.consumables}
          onBuyConsumable={handleBuyConsumable}
          onBuyPearlWithPul={handleBuyPearlWithPul}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Harita / Bölüm Seçimi Modalı */}
      {activeModal === 'level_select' && (
        <LevelSelectModal
          totalStars={totalStars}
          levelStars={stats.levelStars}
          recommendedLevel={recommendedLevel}
          endlessHighScore={stats.endlessHighScore}
          onSelectLevel={(num) => startGame(num)}
          onSelectEndless={() => startGame(999)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Günlük Görevler Modalı */}
      {activeModal === 'quests' && (
        <DailyQuestsModal
          quests={stats.quests}
          onClaimQuest={handleClaimQuest}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Ayarlar Modalı */}
      {activeModal === 'settings' && (
        <SettingsModal
          stats={stats}
          onUpdateStats={updateStats}
          onClose={() => setActiveModal(null)}
        />
      )}
    </MobileFrame>
  );
}

