import React from 'react';
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dna,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Waves,
} from 'lucide-react';
import { CHARACTERS, PERMANENT_UPGRADES } from '../utils/constants';
import { soundManager } from '../utils/audio';

interface MainMenuProps {
  pul: number;
  pearl: number;
  completedLevelCount: number;
  recommendedLevel: number;
  recommendedZoneName: string;
  bestRunScore: number;
  totalRuns: number;
  claimableQuestCount: number;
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
}

export function MainMenu({
  pul,
  pearl,
  completedLevelCount,
  recommendedLevel,
  recommendedZoneName,
  bestRunScore,
  totalRuns,
  claimableQuestCount,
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
}: MainMenuProps) {
  const currentCharacterIndex = CHARACTERS.findIndex(
    (character) => character.id === selectedCharacterId
  );
  const [previewIndex, setPreviewIndex] = React.useState(
    currentCharacterIndex >= 0 ? currentCharacterIndex : 0
  );

  React.useEffect(() => {
    const index = CHARACTERS.findIndex(
      (character) => character.id === selectedCharacterId
    );
    if (index >= 0) setPreviewIndex(index);
  }, [selectedCharacterId]);

  const previewCharacter = CHARACTERS[previewIndex] || CHARACTERS[0];
  const isPreviewUnlocked = unlockedCharacters.includes(previewCharacter.id);
  const isPreviewSelected = previewCharacter.id === selectedCharacterId;
  const campaignProgress = Math.min(100, Math.round((completedLevelCount / 120) * 100));

  const canAffordUpgrade = PERMANENT_UPGRADES.some((upgrade) => {
    const level = upgrades[upgrade.id] || 0;
    return level < upgrade.maxLevel && pul >= (upgrade.costCurve[level] || Number.MAX_VALUE);
  });

  const changePreview = (direction: -1 | 1) => {
    soundManager.playClick();
    const nextIndex =
      (previewIndex + direction + CHARACTERS.length) % CHARACTERS.length;
    setPreviewIndex(nextIndex);
  };

  const fishEmoji =
    previewCharacter.id === 'halil'
      ? '🐟'
      : previewCharacter.id === 'iso'
        ? '🐠'
        : previewCharacter.id === 'cetin'
          ? '🦈'
          : previewCharacter.id === 'capkin'
            ? '🐡'
            : previewCharacter.id === 'orhan'
              ? '🐋'
              : '🐟';

  return (
    <div className="menu-ocean relative h-full w-full overflow-y-auto overflow-x-hidden bg-[#03111f] text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute -right-20 bottom-32 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl" />
        <div className="ocean-rays absolute inset-x-0 top-0 h-72" />
        <span className="bubble bubble-one" />
        <span className="bubble bubble-two" />
        <span className="bubble bubble-three" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-2xl flex-col gap-3 px-[clamp(1rem,3vw,2rem)] pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:justify-center">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 shadow-lg shadow-cyan-950">
              <Waves className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.28em] text-cyan-300/70">
                Derin ziyafet
              </p>
              <h1 className="text-xl font-black leading-none tracking-tight text-white">
                BÜYÜK LOKMA
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="rounded-xl border border-slate-700/70 bg-slate-950/60 px-2.5 py-1.5 text-xs font-black text-cyan-300 backdrop-blur-md">
              🐟 {pul.toLocaleString('tr-TR')}
            </div>
            <div className="rounded-xl border border-purple-400/20 bg-purple-950/40 px-2 py-1.5 text-xs font-black text-purple-200 backdrop-blur-md">
              ✦ {pearl}
            </div>
            <button
              onClick={onOpenSettings}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/60 text-slate-300 transition hover:border-cyan-400/50 hover:text-white active:scale-95"
              aria-label="Ayarları aç"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        <section className="rounded-2xl border border-cyan-300/15 bg-slate-950/45 p-3 shadow-xl shadow-slate-950/30 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                <Target className="h-3.5 w-3.5" />
                Kesintisiz koşu rotası
              </div>
              <p className="truncate text-sm font-extrabold text-white">
                En iyi Etap {recommendedLevel} · {recommendedZoneName}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-amber-400/20 bg-amber-400/10 px-2.5 py-1.5 text-xs font-black text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              {bestRunScore.toLocaleString('tr-TR')}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                style={{ width: `${Math.max(2, campaignProgress)}%` }}
              />
            </div>
            <span className="text-[9px] font-bold text-slate-400">
              {completedLevelCount}/120
            </span>
          </div>
        </section>

        <section className="relative flex min-h-[250px] flex-1 flex-col items-center justify-center py-1">
          <button
            onClick={() => changePreview(-1)}
            className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/55 text-slate-200 backdrop-blur-md transition hover:bg-slate-800/80 active:scale-90"
            aria-label="Önceki karakter"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            onClick={() => changePreview(1)}
            className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/55 text-slate-200 backdrop-blur-md transition hover:bg-slate-800/80 active:scale-90"
            aria-label="Sonraki karakter"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="relative flex h-36 w-52 items-center justify-center sm:h-40">
            <div
              className="absolute h-28 w-40 rounded-[50%] opacity-25 blur-2xl"
              style={{ backgroundColor: previewCharacter.primaryColor }}
            />
            <div className="fish-float relative text-[92px] leading-none drop-shadow-[0_16px_18px_rgba(0,0,0,0.45)]">
              {fishEmoji}
            </div>
            {!isPreviewUnlocked && (
              <div className="absolute inset-x-7 inset-y-3 flex items-center justify-center rounded-[50%] border border-white/10 bg-slate-950/65 backdrop-blur-sm">
                <Lock className="h-9 w-9 text-slate-300" />
              </div>
            )}
          </div>

          <div className="mt-1 text-center">
            <div className="flex items-center justify-center gap-2">
              <h2 className="text-lg font-black text-white">{previewCharacter.name}</h2>
              {isPreviewSelected && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
              {previewCharacter.title}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" />
              {previewCharacter.perk}
            </p>
          </div>
        </section>

        <section className="space-y-2.5">
          {!isPreviewUnlocked ? (
            <button
              onClick={() =>
                pul >= previewCharacter.price
                  ? onUnlockCharacter(previewCharacter.id, previewCharacter.price)
                  : onOpenGarage()
              }
              className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black shadow-xl transition active:scale-[0.98] ${
                pul >= previewCharacter.price
                  ? 'bg-emerald-400 text-emerald-950 shadow-emerald-950/40'
                  : 'border border-slate-700 bg-slate-900/80 text-slate-400'
              }`}
            >
              <Lock className="h-4 w-4" />
              {previewCharacter.price.toLocaleString('tr-TR')} Pul ile Aç
            </button>
          ) : !isPreviewSelected ? (
            <button
              onClick={() => onSelectCharacter(previewCharacter.id)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-black text-slate-950 shadow-xl transition active:scale-[0.98]"
            >
              <Check className="h-4 w-4" /> Bu Balığı Seç
            </button>
          ) : (
            <button
              onClick={() => {
                soundManager.playClick();
                onStartGame();
              }}
              className="group relative flex w-full items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-4 py-3.5 text-left text-slate-950 shadow-xl shadow-cyan-950/60 transition hover:brightness-110 active:scale-[0.98]"
            >
              <span className="absolute inset-y-0 -left-16 w-14 skew-x-[-18deg] bg-white/30 transition-all duration-700 group-hover:left-[110%]" />
              <span>
                <span className="block text-[9px] font-black uppercase tracking-[0.18em] opacity-60">
                  3 can · kesintisiz büyüme
                </span>
                <span className="text-base font-black">Yeni Koşuya Baştan Başla</span>
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950 text-white shadow-lg">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
            </button>
          )}

          <div className="grid grid-cols-5 gap-1.5">
            <MenuAction icon={<Compass />} label="Harita" onClick={onOpenLevelSelect} />
            <MenuAction icon={<UserRound />} label="Garaj" onClick={onOpenGarage} />
            <MenuAction
              icon={<Dna />}
              label="Güçler"
              onClick={onOpenUpgrades}
              showDot={canAffordUpgrade}
            />
            <MenuAction icon={<ShoppingBag />} label="Market" onClick={onOpenMarket} />
            <MenuAction
              icon={<CalendarCheck />}
              label="Görev"
              onClick={onOpenQuests}
              badge={claimableQuestCount}
            />
          </div>
        </section>

        <div className="flex items-center justify-center gap-4 pb-0.5 text-[9px] font-bold text-slate-500">
          <span className="flex items-center gap-1">
            <Trophy className="h-3 w-3" /> En iyi {bestRunScore.toLocaleString('tr-TR')}
          </span>
          <span>•</span>
          <span>{totalRuns} koşu</span>
          <span>•</span>
          <span>Küçüğü ye, büyükten kaç</span>
        </div>
      </div>
    </div>
  );
}

function MenuAction({
  icon,
  label,
  onClick,
  showDot = false,
  badge = 0,
}: {
  icon: React.ReactElement;
  label: string;
  onClick: () => void;
  showDot?: boolean;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className="relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-slate-700/60 bg-slate-950/55 px-1 py-2.5 text-slate-300 backdrop-blur-md transition hover:border-cyan-400/40 hover:bg-slate-900 active:scale-95"
    >
      {showDot && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-slate-950" />}
      {badge > 0 && (
        <span className="absolute right-1.5 top-1 min-w-4 rounded-full bg-rose-500 px-1 text-[8px] font-black leading-4 text-white">
          {badge}
        </span>
      )}
      {React.cloneElement(icon, { className: 'h-4 w-4' })}
      <span className="truncate text-[9px] font-extrabold">{label}</span>
    </button>
  );
}
