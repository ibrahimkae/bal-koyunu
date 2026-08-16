import React from 'react';
import { Play, Compass, ShoppingBag, Settings, Dna, FileText, Star, Sparkles, ChevronLeft, ChevronRight, Lock, Check } from 'lucide-react';
import { CHARACTERS, PERMANENT_UPGRADES } from '../utils/constants';
import { soundManager } from '../utils/audio';

interface MainMenuProps {
  pul: number;
  pearl: number;
  totalStars: number;
  selectedCharacterId: string;
  unlockedCharacters: string[];
  upgrades: Record<string, number>;
  onSelectCharacter: (id: string) => void;
  onUnlockCharacter: (id: string, price: number) => void;
  onStartGame: () => void;
  onOpenLevelSelect: () => void;
  onOpenGarage: () => void;
  onOpenUpgrades: () => void;
  onOpenMarket: () => void;
  onOpenQuests: () => void;
  onOpenSettings: () => void;
  onOpenGDDTracker: () => void;
}

export function MainMenu({
  pul,
  pearl,
  totalStars,
  selectedCharacterId,
  unlockedCharacters,
  upgrades,
  onSelectCharacter,
  onUnlockCharacter,
  onStartGame,
  onOpenLevelSelect,
  onOpenGarage,
  onOpenUpgrades,
  onOpenMarket,
  onOpenQuests,
  onOpenSettings,
  onOpenGDDTracker,
}: MainMenuProps) {
  const currentCharIndex = CHARACTERS.findIndex((c) => c.id === selectedCharacterId);
  const [previewIndex, setPreviewIndex] = React.useState<number>(
    currentCharIndex !== -1 ? currentCharIndex : 0
  );

  React.useEffect(() => {
    const idx = CHARACTERS.findIndex((c) => c.id === selectedCharacterId);
    if (idx !== -1) setPreviewIndex(idx);
  }, [selectedCharacterId]);

  const previewChar = CHARACTERS[previewIndex] || CHARACTERS[0];
  const isPreviewUnlocked = unlockedCharacters.includes(previewChar.id);
  const isPreviewSelected = previewChar.id === selectedCharacterId;

  const canAffordAnyUpgrade = PERMANENT_UPGRADES.some((upg) => {
    const curLevel = upgrades[upg.id] || 0;
    if (curLevel >= upg.maxLevel) return false;
    const cost = upg.costCurve[curLevel] || 99999;
    return pul >= cost;
  });

  const canAffordAnyCharacter = CHARACTERS.some((c) => {
    return !unlockedCharacters.includes(c.id) && pul >= c.price;
  });

  const handlePrevFish = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    const nextIdx = (previewIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
    setPreviewIndex(nextIdx);
    if (unlockedCharacters.includes(CHARACTERS[nextIdx].id)) {
      onSelectCharacter(CHARACTERS[nextIdx].id);
    }
  };

  const handleNextFish = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    const nextIdx = (previewIndex + 1) % CHARACTERS.length;
    setPreviewIndex(nextIdx);
    if (unlockedCharacters.includes(CHARACTERS[nextIdx].id)) {
      onSelectCharacter(CHARACTERS[nextIdx].id);
    }
  };

  return (
    <div className="relative flex-1 w-full h-full flex flex-col justify-between bg-slate-950 text-slate-100 overflow-hidden">
      {/* Background FX */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 blur-[100px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-teal-600/20 blur-[100px] rounded-full" />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between p-4">
        <button
          onClick={onOpenGDDTracker}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          title="Yol Haritası"
        >
          <FileText className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur border border-slate-800 px-3 py-1.5 rounded-full">
            <span className="text-sm">🐟</span>
            <span className="text-sm font-bold text-cyan-400">{pul.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur border border-slate-800 px-3 py-1.5 rounded-full">
            <span className="text-sm">✨</span>
            <span className="text-sm font-bold text-purple-400">{pearl}</span>
          </div>
          <button
            onClick={onOpenSettings}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Title & Fish Showcase */}
      <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-4 gap-6">
        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white drop-shadow-lg">
          BÜYÜK LOKMA
        </h1>

        {/* Fish Showcase */}
        <div className="relative flex items-center justify-center w-full max-w-sm">
          <button
            onClick={handlePrevFish}
            className="absolute left-0 z-20 w-12 h-12 flex items-center justify-center rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700 transition-transform active:scale-90"
          >
            <ChevronLeft className="w-6 h-6 text-slate-300" />
          </button>

          <div
            className="flex flex-col items-center justify-center z-10 w-48 h-48 sm:w-56 sm:h-56 rounded-full relative cursor-pointer group"
            onClick={!isPreviewUnlocked ? () => onOpenGarage() : undefined}
          >
            {/* Ambient glow behind fish */}
            <div className="absolute inset-0 rounded-full blur-2xl opacity-40 transition-colors" style={{ backgroundColor: previewChar.primaryColor }} />
            
            <div className="relative z-10 flex items-center justify-center transform transition-transform duration-300 group-hover:scale-105 group-active:scale-95 text-[100px] sm:text-[130px] filter drop-shadow-2xl" style={{ animation: 'float 4s ease-in-out infinite' }}>
              {previewChar.id === 'halil' ? '🐟' : previewChar.id === 'iso' ? '🐠' : previewChar.id === 'cetin' ? '🦈' : '🐡'}
            </div>

            {!isPreviewUnlocked && (
              <div className="absolute inset-0 z-20 rounded-full bg-slate-950/60 backdrop-blur-sm flex items-center justify-center">
                <Lock className="w-12 h-12 text-slate-400" />
              </div>
            )}
          </div>

          <button
            onClick={handleNextFish}
            className="absolute right-0 z-20 w-12 h-12 flex items-center justify-center rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700 transition-transform active:scale-90"
          >
            <ChevronRight className="w-6 h-6 text-slate-300" />
          </button>
        </div>

        {/* Fish Details */}
        <div className="flex flex-col items-center text-center gap-1.5 h-20">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white">{previewChar.name}</h2>
            {isPreviewSelected && (
              <div className="flex items-center gap-1 bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full text-xs font-bold border border-emerald-500/30">
                <Check className="w-3 h-3" />
              </div>
            )}
          </div>
          <p className="text-slate-400 text-sm">{previewChar.title}</p>
          <div className="flex items-center gap-1 text-emerald-400 text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            <span>{previewChar.perk}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full max-w-xs flex flex-col gap-3 mt-4">
          {!isPreviewUnlocked ? (
            pul >= previewChar.price ? (
              <button
                onClick={() => onUnlockCharacter(previewChar.id, previewChar.price)}
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{previewChar.price.toLocaleString()} Pul ile Aç</span>
              </button>
            ) : (
              <button
                onClick={onOpenGarage}
                className="w-full py-4 rounded-2xl bg-slate-800/80 text-slate-400 border border-slate-700 font-bold transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{previewChar.price.toLocaleString()} Pul (Yetersiz)</span>
              </button>
            )
          ) : !isPreviewSelected ? (
            <button
              onClick={() => onSelectCharacter(previewChar.id)}
              className="w-full py-4 rounded-2xl bg-slate-100 hover:bg-white text-slate-900 font-bold shadow-lg transition-transform active:scale-95"
            >
              Seç
            </button>
          ) : (
            <button
              onClick={() => {
                soundManager.playVictory();
                onStartGame();
              }}
              className="w-full py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-lg shadow-lg shadow-cyan-500/20 transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>DALIŞA BAŞLA</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Dock */}
      <div className="relative z-10 w-full p-6 pb-8">
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={onOpenLevelSelect}
            className="w-14 h-14 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
            title="Harita"
          >
            <Compass className="w-6 h-6" />
          </button>

          <button
            onClick={onOpenUpgrades}
            className="relative w-14 h-14 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-all"
            title="Yükseltmeler"
          >
            {canAffordAnyUpgrade && (
              <span className="absolute top-0 right-0 w-3 h-3 bg-amber-500 border-2 border-slate-900 rounded-full transform translate-x-1 -translate-y-1" />
            )}
            <Dna className="w-6 h-6" />
          </button>

          <button
            onClick={onOpenMarket}
            className="w-14 h-14 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-purple-400 hover:bg-slate-800 transition-all"
            title="Tezgâh"
          >
            <ShoppingBag className="w-6 h-6" />
          </button>
        </div>
      </div>
      
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
}


