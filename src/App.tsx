import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MobileFrame } from './components/MobileFrame';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { AbilitySelectorModal } from './components/AbilitySelectorModal';
import { LevelResultModal } from './components/LevelResultModal';
import { GarageModal } from './components/GarageModal';
import { UpgradesModal } from './components/UpgradesModal';
import { MarketModal } from './components/MarketModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
import { SettingsModal } from './components/SettingsModal';
import { GDDProgressTracker } from './components/GDDProgressTracker';

import { GameEngine } from './game/GameEngine';
import { FishTier, AbilityType, LevelConfig, PlayerStats } from './types/game';
import { generateLevelConfig } from './utils/constants';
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
  | 'gdd_tracker'
  | 'tier_up'
  | 'result'
  | 'pause';

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(loadPlayerStats);
  const [screen, setScreen] = useState<ScreenState>('menu');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isDesktopFrame, setIsDesktopFrame] = useState(true);

  // Oyun Durumu
  const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
  const [gameSessionId, setGameSessionId] = useState(0);
  const [tierUpChoiceTier, setTierUpChoiceTier] = useState<FishTier>(2);
  const [levelResult, setLevelResult] = useState<{
    isVictory: boolean;
    score: number;
    stars: number;
    pulEarned: number;
    pearlEarned: number;
    trashCount: number;
    fishEaten: number;
    timeRemaining: number;
    isDamageless: boolean;
    reason?: string;
  } | null>(null);

  // HUD Canlı Verileri
  const [hudData, setHudData] = useState<{
    score: number;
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
  }>({
    score: 0,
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
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const lastTapRef = useRef<number>(0);

  // Kayıt senkronizasyonu
  const updateStats = useCallback((partial: Partial<PlayerStats>) => {
    setStats((prev) => {
      const next = { ...prev, ...partial };
      savePlayerStats(next);
      return next;
    });
  }, []);

  // Ses ayarlarını SoundManager ile senkronize et
  useEffect(() => {
    soundManager.setConfig(
      stats.soundEnabled,
      stats.musicEnabled,
      stats.soundVolume,
      stats.musicVolume
    );
  }, [stats.soundEnabled, stats.musicEnabled, stats.soundVolume, stats.musicVolume]);

  // Toplam Yıldız Sayısı
  const totalStars = (Object.values(stats.levelStars) as number[]).reduce(
    (acc, s) => acc + s,
    0
  );

  // Oyunu Başlat
  const startGame = useCallback(
    (levelNum: number = currentLevelNumber) => {
      setCurrentLevelNumber(levelNum);
      setGameSessionId((prev) => prev + 1);
      setScreen('playing');
      setActiveModal(null);
      setLevelResult(null);
    },
    [currentLevelNumber]
  );

  // Canvas Mount & GameEngine Başlatma
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;

    const levelConfig: LevelConfig = generateLevelConfig(currentLevelNumber);

    const engine = new GameEngine(canvasRef.current, levelConfig, stats, {
      onHUDUpdate: (data) => {
        setHudData(data);
      },
      onTierUpModal: (tier) => {
        setTierUpChoiceTier(tier);
        setActiveModal('tier_up');
      },
      onLevelAdvance: (info) => {
        const prevStars = stats.levelStars[info.levelNumber] || 0;
        const newStars = Math.max(prevStars, info.stars);

        const updatedQuests = stats.quests.map((q) => {
          if (q.type === 'collect_trash') {
            return { ...q, current: Math.min(q.target, q.current + info.trashCount) };
          }
          if (q.type === 'eat_fish') {
            return { ...q, current: Math.min(q.target, q.current + info.fishEaten) };
          }
          if (q.type === 'complete_level') {
            return { ...q, current: Math.min(q.target, q.current + 1) };
          }
          return q;
        });

        updateStats({
          pul: stats.pul + info.pulEarned,
          trashCollectedTotal: stats.trashCollectedTotal + info.trashCount,
          fishEatenTotal: stats.fishEatenTotal + info.fishEaten,
          levelStars: { ...stats.levelStars, [info.levelNumber]: newStars },
          quests: updatedQuests,
        });

        setCurrentLevelNumber(info.levelNumber + 1);
      },
      onLevelComplete: (result) => {
        // İstatistikleri ve kayıtları güncelle
        const prevStars = stats.levelStars[currentLevelNumber] || 0;
        const newStars = Math.max(prevStars, result.stars);

        // Günlük Görevler ilerlemesi
        const updatedQuests = stats.quests.map((q) => {
          if (q.type === 'collect_trash') {
            return { ...q, current: Math.min(q.target, q.current + result.trashCount) };
          }
          if (q.type === 'eat_fish') {
            return { ...q, current: Math.min(q.target, q.current + result.fishEaten) };
          }
          if (q.type === 'complete_level') {
            return { ...q, current: Math.min(q.target, q.current + 1) };
          }
          return q;
        });

        updateStats({
          pul: stats.pul + result.pulEarned,
          pearl: stats.pearl + result.pearlEarned,
          trashCollectedTotal: stats.trashCollectedTotal + result.trashCount,
          fishEatenTotal: stats.fishEatenTotal + result.fishEaten,
          levelStars: { ...stats.levelStars, [currentLevelNumber]: newStars },
          quests: updatedQuests,
        });

        setLevelResult({ ...result, isVictory: true });
        setActiveModal('result');
      },
      onGameOver: (reason, score, pulEarned, fishEaten, trashCount) => {
        // Ölünce de yediklerimiz kadar pul ve görev ilerlemesi kazanırız
        const updatedQuests = stats.quests.map((q) => {
          if (q.type === 'collect_trash') {
            return { ...q, current: Math.min(q.target, q.current + trashCount) };
          }
          if (q.type === 'eat_fish') {
            return { ...q, current: Math.min(q.target, q.current + fishEaten) };
          }
          return q;
        });

        updateStats({
          pul: stats.pul + pulEarned,
          trashCollectedTotal: stats.trashCollectedTotal + trashCount,
          fishEatenTotal: stats.fishEatenTotal + fishEaten,
          quests: updatedQuests,
        });

        setLevelResult({
          isVictory: false,
          score,
          stars: 0,
          pulEarned,
          pearlEarned: 0,
          trashCount,
          fishEaten,
          timeRemaining: 0,
          isDamageless: false,
          reason,
        });
        setActiveModal('result');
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
  const handlePointerDown = (e: React.PointerEvent) => {
    if (activeModal) return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      // Çift dokunma -> Dash
      gameEngineRef.current?.triggerDash();
    }
    lastTapRef.current = now;

    gameEngineRef.current?.setTargetPosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activeModal) return;
    gameEngineRef.current?.setTargetPosition(e.clientX, e.clientY);
  };

  // Roguelite Yetenek Seçimi
  const handleSelectAbility = (ability: AbilityType) => {
    setActiveModal(null);
    gameEngineRef.current?.addAbility(ability);
  };

  // Karakter Seçimi & Kilit Açma
  const handleSelectCharacter = (id: string) => {
    updateStats({ selectedCharacterId: id });
  };

  const handleUnlockCharacter = (id: string, price: number) => {
    if (stats.pul >= price) {
      updateStats({
        pul: stats.pul - price,
        unlockedCharacters: [...stats.unlockedCharacters, id],
        selectedCharacterId: id,
      });
    }
  };

  // Kalıcı Yükseltme
  const handleUpgrade = (upgradeId: string, cost: number) => {
    if (stats.pul >= cost) {
      const curLvl = stats.upgrades[upgradeId] || 0;
      updateStats({
        pul: stats.pul - cost,
        upgrades: { ...stats.upgrades, [upgradeId]: curLvl + 1 },
      });
    }
  };

  // Tüketilebilir Satın Alma
  const handleBuyConsumable = (id: string, price: number) => {
    if (stats.pul >= price) {
      const cur = stats.consumables[id] || 0;
      updateStats({
        pul: stats.pul - price,
        consumables: { ...stats.consumables, [id]: cur + 1 },
      });
    }
  };

  // İnci Satın Alma (Pul ile)
  const handleBuyPearlWithPul = (pulCost: number, pearlAmount: number) => {
    if (stats.pul >= pulCost) {
      updateStats({
        pul: stats.pul - pulCost,
        pearl: stats.pearl + pearlAmount,
      });
    }
  };

  // Günlük Görev Ödülü Talep Etme
  const handleClaimQuest = (questId: string, rewardPul: number, rewardPearl?: number) => {
    const updatedQuests = stats.quests.map((q) =>
      q.id === questId ? { ...q, isClaimed: true } : q
    );
    updateStats({
      pul: stats.pul + rewardPul,
      pearl: stats.pearl + (rewardPearl || 0),
      quests: updatedQuests,
    });
  };

  const currentLevelConfig = generateLevelConfig(currentLevelNumber);

  return (
    <MobileFrame
      isDesktopFrame={isDesktopFrame}
      onToggleFrame={() => setIsDesktopFrame(!isDesktopFrame)}
    >
      {/* 1. ANA MENÜ EKRANI */}
      {screen === 'menu' && (
        <MainMenu
          pul={stats.pul}
          pearl={stats.pearl}
          totalStars={totalStars}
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
          onOpenGDDTracker={() => setActiveModal('gdd_tracker')}
        />
      )}

      {/* 2. OYUN ALANI (CANVAS & HUD) */}
      {screen === 'playing' && (
        <div
          className="relative w-full h-full flex items-center justify-center overflow-hidden touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-cover select-none cursor-crosshair"
          />

          {/* OYUN İÇİ HUD */}
          <GameHUD
            score={hudData.score}
            targetScore={hudData.targetScore || currentLevelConfig.targetScore}
            levelNumber={hudData.levelNumber || currentLevelNumber}
            tier={hudData.tier}
            xp={hudData.xp}
            targetXP={hudData.targetXP}
            combo={hudData.combo}
            multiplier={hudData.multiplier}
            isFrenzy={hudData.isFrenzy}
            timeLeft={hudData.timeLeft}
            trashCount={hudData.trashCount}
            targetTrash={currentLevelConfig.trashCount}
            hasShield={hudData.hasShield}
            activeAbilities={hudData.activeAbilities}
            canDash={hudData.canDash}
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

      {/* Roguelite Yetenek Seçim Modalı */}
      {activeModal === 'tier_up' && (
        <AbilitySelectorModal
          tier={tierUpChoiceTier}
          onSelect={handleSelectAbility}
        />
      )}

      {/* Bölüm Sonuç Modalı */}
      {activeModal === 'result' && levelResult && (
        <LevelResultModal
          isVictory={levelResult.isVictory}
          score={levelResult.score}
          stars={levelResult.stars}
          pulEarned={levelResult.pulEarned}
          pearlEarned={levelResult.pearlEarned}
          trashCount={levelResult.trashCount}
          fishEaten={levelResult.fishEaten}
          timeRemaining={levelResult.timeRemaining}
          isDamageless={levelResult.isDamageless}
          reason={levelResult.reason}
          onNextLevel={() => startGame(currentLevelNumber + 1)}
          onRetry={() => startGame(currentLevelNumber)}
          onHome={() => {
            setActiveModal(null);
            setScreen('menu');
          }}
          onDoubleReward={() => {
            updateStats({ pul: stats.pul + levelResult.pulEarned });
          }}
        />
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

      {/* GDD v2.0 ve Sprint İlerleme Paneli */}
      {activeModal === 'gdd_tracker' && (
        <GDDProgressTracker onClose={() => setActiveModal(null)} />
      )}
    </MobileFrame>
  );
}

