import React from 'react';
import { Pause, Zap, Shield, Flame, Trash2, Clock, Sparkles } from 'lucide-react';
import { FishTier, AbilityType } from '../types/game';
import { ABILITIES } from '../utils/constants';

interface GameHUDProps {
  score: number;
  targetScore: number;
  levelNumber?: number;
  isEndlessMode?: boolean;
  tier: FishTier;
  xp: number;
  targetXP: number;
  combo: number;
  multiplier: number;
  isFrenzy: boolean;
  timeLeft: number;
  trashCount: number;
  targetTrash: number;
  hasShield: boolean;
  activeAbilities: AbilityType[];
  canDash: boolean;
  dashCharges?: number;
  dashMaxCharges?: number;
  dashCooldownTimer?: number;
  dashCooldownMax?: number;
  bossHP?: number;
  bossMaxHP?: number;
  bossName?: string;
  onDash: () => void;
  onPause: () => void;
  onSuctionStart?: () => void;
  onSuctionEnd?: () => void;
}

export function GameHUD({
  score,
  targetScore,
  levelNumber,
  isEndlessMode = false,
  tier,
  xp,
  targetXP,
  combo,
  multiplier,
  isFrenzy,
  timeLeft,
  trashCount,
  targetTrash,
  hasShield,
  activeAbilities,
  canDash,
  dashCharges = 1,
  dashMaxCharges = 1,
  dashCooldownTimer = 0,
  dashCooldownMax = 2.2,
  bossHP,
  bossMaxHP,
  bossName,
  onDash,
  onPause,
}: GameHUDProps) {
  const xpPercent = Math.min(100, Math.round((xp / targetXP) * 100));
  const scorePercent = Math.min(100, Math.round((score / targetScore) * 100));

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3.5 z-20">
      {/* ÜST BAR (Skor, Süre, Pause, Tier Büyüme Barı) */}
      <div className="flex flex-col gap-2 pointer-events-auto">
        {/* Üst Bilgi Satırı */}
        <div className="flex items-center justify-between bg-slate-900/80 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-700/60 shadow-lg">
          {/* Pause Butonu ve Bölüm Etiketi */}
          <div className="flex items-center gap-2">
            <button
              id="btn-pause-game"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={onPause}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-slate-200 transition-all border border-slate-600/50"
              title="Duraklat"
            >
              <Pause className="w-4 h-4" />
            </button>
            {levelNumber && (
              <div className="px-2.5 py-1 rounded-xl bg-cyan-950/90 border border-cyan-500/50 text-cyan-300 font-extrabold text-xs shadow-sm">
                {isEndlessMode ? 'Sonsuz' : `Bölüm ${levelNumber}`}
              </div>
            )}
          </div>

          {/* Skor & Hedef */}
          <div className="flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-black text-cyan-400 tracking-tight">{score.toLocaleString()}</span>
              <span className="text-[10px] text-slate-400 font-medium">
                {isEndlessMode ? 'puan' : `/ ${targetScore.toLocaleString()}`}
              </span>
            </div>
            {!isEndlessMode && (
              <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${scorePercent}%` }}
                />
              </div>
            )}
          </div>

          {/* Süre & Çöp Sayaçları */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            {/* Çöp Sayacı */}
            {!isEndlessMode && (
              <div
                className={`flex items-center gap-1 px-2 py-1 rounded-xl border ${
                  trashCount >= targetTrash
                    ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
                title="Temizlenen Çöp"
              >
                <Trash2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {trashCount}/{targetTrash}
                </span>
              </div>
            )}

            {/* Süre */}
            <div
              className={`flex items-center gap-1 px-2 py-1 rounded-xl border ${
                !isEndlessMode && timeLeft <= 15
                  ? 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse'
                  : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{isEndlessMode ? '∞' : `${timeLeft}s`}</span>
            </div>
          </div>
        </div>

        {/* BOSS CAN ÇUBUĞU (BOSS BÖLÜMLERİ İÇİN) */}
        {bossHP !== undefined && bossMaxHP !== undefined && bossMaxHP > 0 && (
          <div className="bg-gradient-to-r from-red-950/90 via-rose-950/90 to-amber-950/90 backdrop-blur-md px-3 py-2 rounded-2xl border border-rose-500/80 shadow-2xl flex flex-col gap-1 animate-pulse">
            <div className="flex items-center justify-between text-xs font-black text-rose-300">
              <span className="flex items-center gap-1.5">
                <span className="text-base">👑</span>
                <span>{bossName || 'Bölge Boss Canavarı'}</span>
              </span>
              <span className="text-[11px] font-mono text-amber-300">
                {Math.max(0, bossHP)} / {bossMaxHP} HP
              </span>
            </div>
            <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-rose-500/50 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300 transition-all duration-300 shadow-md"
                style={{ width: `${Math.max(0, Math.min(100, (bossHP / bossMaxHP) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* TIER BÜYÜME VE XP ÇUBUĞU */}
        <div className="bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 flex items-center gap-2 shadow">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-950 border border-cyan-500/50 text-cyan-300 text-xs font-bold shrink-0">
            <span>Tier {tier}</span>
          </div>

          {/* XP Bar */}
          <div className="flex-1 flex flex-col gap-0.5">
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 transition-all duration-200 shadow-sm"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <span className="text-[10px] text-cyan-300 font-mono font-semibold shrink-0">
            {xpPercent}%
          </span>
        </div>

        {levelNumber === 1 && score === 0 && (
          <div className="self-center rounded-full border border-cyan-400/40 bg-slate-950/80 px-3 py-1.5 text-[10px] font-bold text-cyan-100 shadow-lg">
            Sürükle ve yüz • Küçük balıkları ye • Yeşil çöpleri topla
          </div>
        )}

        {/* COMBO & FRENZY GÖSTERGESİ */}
        {combo > 1 && (
          <div
            className={`self-start flex items-center gap-1.5 px-3 py-1 rounded-full border shadow-md transition-all duration-300 ${
              isFrenzy
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 border-amber-300 text-white animate-bounce'
                : 'bg-slate-900/90 border-amber-500/50 text-amber-300'
            }`}
          >
            <Flame className={`w-4 h-4 ${isFrenzy ? 'text-yellow-200 animate-spin' : 'text-amber-400'}`} />
            <span className="text-xs font-extrabold tracking-wide">
              {isFrenzy ? '🔥 FRENZY MODU' : `COMBO x${multiplier}`}
            </span>
            <span className="text-[10px] opacity-80 font-mono">({combo} Seri)</span>
          </div>
        )}
      </div>

      {/* ALT BAR (Aktif Yetenekler & Büyük DASH Butonu) */}
      <div className="flex items-end justify-between pointer-events-auto">
        {/* Aktif Roguelite Yetenek İkonları & Kalkan Rozeti */}
        <div className="flex flex-col gap-1.5">
          {hasShield && (
            <div className="flex items-center gap-1 bg-blue-950/90 border border-blue-400/60 px-2 py-1 rounded-xl text-blue-300 text-[11px] font-bold shadow-md animate-pulse">
              <Shield className="w-3.5 h-3.5 text-blue-400" />
              <span>Kalkan Aktif</span>
            </div>
          )}

          {activeAbilities.length > 0 && (
            <div className="flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/60">
              {activeAbilities.map((abId) => {
                const def = ABILITIES.find((a) => a.id === abId);
                if (!def) return null;
                return (
                  <div
                    key={abId}
                    className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-xs border border-slate-700 shadow-sm"
                    title={def.name}
                  >
                    <span>{def.icon}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SAĞ ALT: BAŞPARMAK İLE ERİŞİLEBİLİR BÜYÜK HIZLI BOOST / ATAK BUTONU */}
        <div className="relative flex flex-col items-center">
          <button
            id="btn-game-dash"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onDash}
            disabled={!canDash}
            className={`relative w-18 h-18 rounded-full flex flex-col items-center justify-center border-2 transition-all active:scale-90 shadow-2xl overflow-hidden ${
              canDash
                ? 'bg-gradient-to-tr from-amber-500 via-sky-500 to-cyan-400 border-white text-white shadow-cyan-500/50 hover:brightness-110 animate-pulse'
                : 'bg-slate-900/90 border-slate-700 text-slate-400'
            }`}
            title="Çift Tıkla veya Bas: Hızlı Atıl (Boost / Atak)"
          >
            {/* Soğuma Dolum Dairesi */}
            {!canDash && dashCooldownMax > 0 && (
              <div
                className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center font-mono font-bold text-xs text-cyan-300"
                style={{
                  clipPath: `inset(${(dashCooldownTimer / dashCooldownMax) * 100}% 0 0 0)`,
                }}
              >
                <span>{(dashCooldownTimer).toFixed(1)}s</span>
              </div>
            )}

            <Zap className={`w-7 h-7 fill-current ${canDash ? 'text-yellow-200' : 'text-slate-500'}`} />
            <span className="text-[10px] font-black tracking-wider uppercase">
              {canDash ? `ATAK ${dashCharges}/${dashMaxCharges}` : 'DOLUYOR'}
            </span>
          </button>
          <span className="text-[9px] text-cyan-200/90 font-medium mt-1 bg-slate-900/80 px-2 py-0.5 rounded-full border border-slate-700/50 shadow">
            Çift Tık / Boost
          </span>
        </div>
      </div>
    </div>
  );
}
