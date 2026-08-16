import React from 'react';
import { Pause, Zap, Shield, Flame, Clock, Heart, FishSymbol } from 'lucide-react';
import { FishTier, AbilityType } from '../types/game';
import { ABILITIES } from '../utils/constants';

interface GameHUDProps {
  score: number;
  stageScore?: number;
  targetScore: number;
  levelNumber?: number;
  isEndlessMode?: boolean;
  tier: FishTier;
  xp: number;
  targetXP: number;
  combo: number;
  multiplier: number;
  isFrenzy: boolean;
  frenzyMeter?: number;
  frenzyLevel?: 0 | 1 | 2;
  timeLeft: number;
  livesRemaining?: number;
  respawnTimer?: number;
  edibleSpecies?: string[];
  characterName?: string;
  evolutionFeastTimer?: number;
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
  stageScore = 0,
  targetScore,
  levelNumber,
  isEndlessMode = false,
  tier,
  xp,
  targetXP,
  combo,
  multiplier,
  isFrenzy,
  frenzyMeter = 0,
  frenzyLevel = 0,
  timeLeft,
  livesRemaining = 3,
  respawnTimer = 0,
  edibleSpecies = [],
  characterName = 'Oyuncu Balığı',
  evolutionFeastTimer = 0,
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
  const scorePercent = Math.min(100, Math.round((stageScore / targetScore) * 100));

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between px-[max(.75rem,env(safe-area-inset-left))] pb-[max(.75rem,env(safe-area-inset-bottom))] pt-[max(.75rem,env(safe-area-inset-top))] pointer-events-none">
      {respawnTimer > 0 && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/35 backdrop-blur-[2px]">
          <div className="rounded-3xl border border-rose-400/50 bg-slate-950/90 px-7 py-5 text-center shadow-2xl">
            <div className="text-4xl font-black text-white">{Math.max(1, Math.ceil(respawnTimer))}</div>
            <p className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-rose-300">
              Aynı yerden devam
            </p>
            <p className="mt-1 text-[10px] text-slate-400">{livesRemaining} can kaldı</p>
          </div>
        </div>
      )}

      {/* ÜST BAR (Skor, Süre, Pause, Tier Büyüme Barı) */}
      <div className="flex flex-col gap-2 pointer-events-auto">
        {/* Üst Bilgi Satırı */}
        <div className="flex items-center justify-between bg-slate-900/80 px-3 py-2 rounded-2xl border border-slate-700/60 shadow-lg">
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
                {isEndlessMode ? 'Apeks' : `Etap ${levelNumber}`}
              </div>
            )}
          </div>

          {/* Skor & Hedef */}
          <div className="flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-black text-cyan-400 tracking-tight">{score.toLocaleString()}</span>
              <span className="text-[10px] text-slate-400 font-medium">puan</span>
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

          {/* Üç Can & Hayatta Kalma Süresi */}
          <div className="flex flex-col items-end gap-1 text-[10px] font-bold">
            <div className="flex items-center gap-0.5 rounded-lg bg-rose-950/70 px-1.5 py-1 border border-rose-500/30">
              {[0, 1, 2].map((index) => (
                <Heart
                  key={index}
                  className={`h-3.5 w-3.5 ${
                    index < livesRemaining
                      ? 'fill-rose-500 text-rose-400'
                      : 'fill-slate-800 text-slate-600'
                  }`}
                />
              ))}
            </div>
            <span className="flex items-center gap-1 text-slate-300">
              <Clock className="h-3 w-3 text-amber-400" />
              {Math.floor(timeLeft / 60)}:{String(Math.floor(timeLeft % 60)).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* BOSS CAN ÇUBUĞU (BOSS BÖLÜMLERİ İÇİN) */}
        {bossHP !== undefined && bossMaxHP !== undefined && bossMaxHP > 0 && (
          <div className="bg-gradient-to-r from-red-950/90 via-rose-950/90 to-amber-950/90 px-3 py-2 rounded-2xl border border-rose-500/80 shadow-2xl flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-black text-rose-300">
              <span className="flex items-center gap-1.5">
                <span className="text-base">👑</span>
                <span>{bossName || 'Bölge Boss Canavarı'}</span>
              </span>
              <span className="text-[11px] font-mono text-amber-300">
                {Math.max(0, bossHP)} / {bossMaxHP} HP
              </span>
            </div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-200/80">
              Arkasına geç • Parlayan kuyruğu ısır
            </p>
            <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-rose-500/50 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300 transition-all duration-300 shadow-md"
                style={{ width: `${Math.max(0, Math.min(100, (bossHP / bossMaxHP) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* TIER BÜYÜME VE XP ÇUBUĞU */}
        <div className="bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-700/60 flex items-center gap-2 shadow">
          <div className="max-w-28 shrink-0 rounded-lg border border-cyan-500/50 bg-cyan-950 px-2 py-1 leading-none text-cyan-300">
            <span className="block truncate text-[8px] font-black uppercase tracking-wide text-cyan-200/70">
              {characterName}
            </span>
            <span className="mt-0.5 block text-[11px] font-black">Boy {tier}</span>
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

        {edibleSpecies.length > 0 && (
          <div className="hud-menu flex items-center gap-1.5 self-start rounded-full border border-emerald-400/30 bg-emerald-950/75 px-2.5 py-1 text-[9px] font-bold text-emerald-200 shadow-md">
            <FishSymbol className="h-3 w-3" />
            <span>Menü: {edibleSpecies.join(' • ')}</span>
          </div>
        )}

        {evolutionFeastTimer > 0 && (
          <div className="flex w-fit items-center gap-1.5 rounded-full border border-purple-300/50 bg-purple-950/85 px-2.5 py-1 text-[10px] font-black text-purple-100 shadow-lg shadow-purple-950/40">
            <span>⚡</span>
            <span>Denizanası avı</span>
            <span className="font-mono text-purple-300">
              {evolutionFeastTimer.toFixed(1)}s
            </span>
          </div>
        )}

        {levelNumber === 1 && score === 0 && (
          <div className="hud-onboarding self-center rounded-full border border-cyan-400/40 bg-slate-950/80 px-3 py-1.5 text-[10px] font-bold text-cyan-100 shadow-lg">
            Sürükle ve yüz • Küçük balıkları ye • Yeşil çöpleri topla
          </div>
        )}

        {/* FEEDING FRENZY GÖSTERGESİ */}
        {(combo > 1 || frenzyMeter > 0) && (
          <div className={`w-44 rounded-xl border px-2.5 py-1.5 shadow-md ${
            frenzyLevel === 2
              ? 'border-orange-300 bg-gradient-to-r from-rose-700/90 to-orange-600/90 text-white'
              : frenzyLevel === 1
                ? 'border-amber-400/70 bg-amber-950/85 text-amber-200'
                : 'border-slate-700 bg-slate-900/85 text-slate-300'
          }`}>
            <div className="mb-1 flex items-center justify-between text-[9px] font-black uppercase tracking-wide">
              <span className="flex items-center gap-1">
                <Flame className={`h-3 w-3 ${isFrenzy ? 'fill-current' : ''}`} />
                {frenzyLevel === 2 ? 'Double Frenzy' : frenzyLevel === 1 ? 'Feeding Frenzy' : 'Beslenme Zinciri'}
              </span>
              <span>x{multiplier} · {combo}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-150"
                style={{ width: `${Math.min(100, (frenzyMeter / 200) * 100)}%` }}
              />
            </div>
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
            <div className="flex items-center gap-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700/60">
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
                ? 'bg-gradient-to-tr from-amber-500 via-sky-500 to-cyan-400 border-white text-white shadow-cyan-500/50 hover:brightness-110'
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
