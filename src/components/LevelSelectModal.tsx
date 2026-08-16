import React, { useState } from 'react';
import { X, Star, Lock, Play, Compass, Flame } from 'lucide-react';
import { ZONES } from '../utils/constants';
import { soundManager } from '../utils/audio';
import {
  getFirstLevelOfZone,
  getZoneForLevel,
  isLevelUnlocked,
} from '../utils/progression';

interface LevelSelectModalProps {
  totalStars: number;
  levelStars: Record<number, number>;
  recommendedLevel: number;
  endlessHighScore: number;
  onSelectLevel: (levelNumber: number) => void;
  onSelectEndless: () => void;
  onClose: () => void;
}

export function LevelSelectModal({
  totalStars,
  levelStars,
  recommendedLevel,
  endlessHighScore,
  onSelectLevel,
  onSelectEndless,
  onClose,
}: LevelSelectModalProps) {
  const [selectedZoneId, setSelectedZoneId] = useState(
    () => getZoneForLevel(recommendedLevel).id
  );
  const activeZone = ZONES.find((z) => z.id === selectedZoneId) || ZONES[0];
  const firstLevelInZone = getFirstLevelOfZone(activeZone.id);
  const isApexUnlocked = (levelStars[120] || 0) > 0;

  return (
    <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 p-4 select-none">
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-cyan-400 flex items-center gap-1.5">
            <Compass className="w-5 h-5" />
            <span>Deniz Haritası</span>
          </h2>
          <p className="text-[11px] text-slate-400">6 Bölge • 120 Etap • Kesintisiz Apeks</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-amber-950/80 border border-amber-500/40 px-2.5 py-1 rounded-xl text-amber-300 font-bold text-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{totalStars} Yıldız</span>
          </div>

          <button
            id="btn-close-levelselect"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sonsuz Mod Bannerı */}
      <div className="pt-2">
        <button
          id="btn-select-endless-mode"
          onClick={() => {
            if (!isApexUnlocked) return;
            onSelectEndless();
            soundManager.playTierUp();
          }}
          disabled={!isApexUnlocked}
          className={`w-full p-2.5 rounded-2xl border flex items-center justify-between active:scale-98 shadow-lg transition-all ${
            isApexUnlocked
              ? 'bg-gradient-to-r from-purple-900 via-indigo-900 to-blue-900 border-purple-400/50 hover:brightness-110 shadow-purple-950/50'
              : 'bg-slate-900 border-slate-700 opacity-60 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2 text-left">
            <span className="text-2xl">🌊</span>
            <div>
              <h3 className="text-xs font-black text-white flex items-center gap-1">
                <span>Apeks Okyanusu</span>
                <span className="text-[9px] bg-purple-500/30 text-purple-200 px-1.5 py-0.2 rounded">3 Can</span>
              </h3>
              <p className="text-[10px] text-purple-200/80">
                {isApexUnlocked
                  ? `Süresiz hayatta kal · Rekor ${endlessHighScore.toLocaleString('tr-TR')}`
                  : 'Etap 120’ye ulaşınca açılır'}
              </p>
            </div>
          </div>
          <Play className="w-4 h-4 fill-white text-white" />
        </button>
      </div>

      {/* 6 Bölge Yatay Sekmeleri */}
      <div className="flex items-center gap-1.5 py-2.5 overflow-x-auto scrollbar-none">
        {ZONES.map((zone) => {
          const isUnlocked = totalStars >= zone.requiredStars;
          const isSelected = selectedZoneId === zone.id;

          return (
            <button
              key={zone.id}
              id={`btn-zone-${zone.id}`}
              onClick={() => {
                if (isUnlocked) {
                  setSelectedZoneId(zone.id);
                  soundManager.playEat(zone.id);
                }
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition-all flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-cyan-600 border-cyan-400 text-white shadow-md'
                  : isUnlocked
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              {!isUnlocked && <Lock className="w-3 h-3 text-slate-600" />}
              <span>{zone.name}</span>
            </button>
          );
        })}
      </div>

      {/* Seçili Bölge Bilgi Kartı */}
      <div className="bg-slate-900/90 rounded-2xl p-2.5 border border-slate-800 mb-2 flex items-center justify-between text-xs">
        <div>
          <span className="font-bold text-white">{activeZone.name}</span>
          <p className="text-[10px] text-slate-400">{activeZone.mechanic}</p>
        </div>
        <span className="text-[10px] text-cyan-400 font-semibold bg-cyan-950/80 px-2 py-0.5 rounded-lg border border-cyan-500/30">
          {activeZone.musicMood}
        </span>
      </div>

      {/* Bölge İçi 20 Bölüm Izgarası (Grid) */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-4 gap-2.5 pb-2">
          {Array.from({ length: activeZone.levelsCount }, (_, i) => {
            const levelNum = firstLevelInZone + i;
            const stars = levelStars[levelNum] || 0;
            const isUnlocked = isLevelUnlocked(levelNum, levelStars, totalStars);
            const isRecommended = levelNum === recommendedLevel;
            const isBoss = i + 1 === activeZone.levelsCount;

            return (
              <button
                key={levelNum}
                id={`btn-level-${levelNum}`}
                onClick={() => {
                  if (isUnlocked) {
                    onSelectLevel(levelNum);
                    soundManager.playEat(1);
                  }
                }}
                disabled={!isUnlocked}
                className={`h-16 rounded-2xl border flex flex-col items-center justify-center relative transition-all active:scale-95 shadow-sm ${
                  isRecommended ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-950 ' : ''
                }${
                  isBoss
                    ? 'border-amber-500/80 bg-gradient-to-b from-amber-950/80 to-slate-900 text-amber-300'
                    : isUnlocked
                    ? 'border-slate-700 bg-slate-900 hover:border-cyan-400 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-600 cursor-not-allowed'
                }`}
              >
                {/* Boss İkonu */}
                {isBoss && (
                  <span className="absolute -top-1.5 right-1 text-[10px] bg-amber-500 text-slate-950 font-black px-1 rounded">
                    BOSS
                  </span>
                )}

                <span className="text-sm font-extrabold">{levelNum}</span>

                {/* Yıldızlar veya Kilit */}
                {isUnlocked ? (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-2.5 h-2.5 ${
                          s <= stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-600 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
