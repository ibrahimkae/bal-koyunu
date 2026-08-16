import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Star, RefreshCw, ArrowRight, Home, Video, Trash2, ShieldCheck, Award } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface LevelResultModalProps {
  isVictory: boolean;
  levelNumber: number;
  isEndlessMode?: boolean;
  hasNextLevel?: boolean;
  score: number;
  stars: number;
  pulEarned: number;
  pearlEarned: number;
  trashCount: number;
  fishEaten: number;
  timeRemaining: number;
  isDamageless: boolean;
  reason?: string;
  onNextLevel: () => void;
  onRetry: () => void;
  onHome: () => void;
  onDoubleReward: () => void;
}

export function LevelResultModal({
  isVictory,
  levelNumber,
  isEndlessMode = false,
  hasNextLevel = true,
  score,
  stars,
  pulEarned,
  pearlEarned,
  trashCount,
  fishEaten,
  timeRemaining,
  isDamageless,
  reason,
  onNextLevel,
  onRetry,
  onHome,
  onDoubleReward,
}: LevelResultModalProps) {
  const [hasDoubled, setHasDoubled] = useState(false);
  const [isWatchingAd, setIsWatchingAd] = useState(false);

  useEffect(() => {
    if (isVictory) {
      confetti({
        particleCount: stars === 3 ? 80 : 40,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [isVictory, stars]);

  const handleWatchAd = () => {
    setIsWatchingAd(true);
    setTimeout(() => {
      setIsWatchingAd(false);
      setHasDoubled(true);
      onDoubleReward();
      soundManager.playPearlCollect();
    }, 1800);
  };

  return (
    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-4 select-none">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 text-center animate-in fade-in zoom-in duration-200">
        {/* Durum Başlığı */}
        <div className="flex flex-col items-center gap-1">
          {isVictory ? (
            <>
              <span className="text-3xl">🎉</span>
              <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300">
                BÖLÜM {levelNumber} TAMAMLANDI!
              </h2>
              {/* 3 Yıldız */}
              <div className="flex items-center gap-2 my-1">
                {[1, 2, 3].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className={`w-7 h-7 transition-all duration-300 ${
                      starIdx <= stars
                        ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)] scale-110'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="text-3xl">💀</span>
              <h2 className="text-2xl font-black text-rose-500">
                {isEndlessMode ? 'DERİN DALIŞ SONA ERDİ' : 'DALIŞ BAŞARISIZ'}
              </h2>
              <p className="text-xs text-rose-300 bg-rose-950/50 px-3 py-1 rounded-xl border border-rose-800/50 mt-1">
                {reason || 'Avcı balıklara yem oldun!'}
              </p>
            </>
          )}
        </div>

        {/* İstatistik Dökümü */}
        <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700/60 flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Toplam Skor:</span>
            <span className="text-cyan-400 font-extrabold text-sm">{score.toLocaleString()}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Yenen Balık:</span>
            <span className="text-slate-200 font-bold">{fishEaten} adet</span>
          </div>

          {isVictory && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Kalan Süre:</span>
              <span className="font-bold text-amber-300">{timeRemaining} saniye</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Temizlenen Çöp:</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5" />
              {trashCount}
            </span>
          </div>

          {isDamageless && isVictory && (
            <div className="flex items-center justify-between bg-emerald-950/40 px-2 py-1 rounded-lg text-emerald-300">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Hasarsızlık Bonusu
              </span>
              <span className="font-bold">+200 Puan</span>
            </div>
          )}

          {/* Kazanılan Ödüller */}
          <div className="border-t border-slate-700/80 pt-2 flex items-center justify-around font-black text-sm">
            <div className="flex items-center gap-1 text-cyan-300">
              <span>🐟</span>
              <span>+{hasDoubled ? pulEarned * 2 : pulEarned} Pul</span>
            </div>
            {pearlEarned > 0 && (
              <div className="flex items-center gap-1 text-purple-300">
                <span>✨</span>
                <span>+{pearlEarned} İnci</span>
              </div>
            )}
          </div>
        </div>

        {/* Rewarded Reklam İle x2 Pul Teklifi (GDD 16. Monetizasyon) */}
        {isVictory && !hasDoubled && (
          <button
            id="btn-rewarded-double"
            onClick={handleWatchAd}
            disabled={isWatchingAd}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 active:scale-98 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all"
          >
            <Video className="w-4 h-4" />
            <span>{isWatchingAd ? 'Reklam Yükleniyor...' : 'Kısa Reklam İzle & x2 Pul Kazan! 🎁'}</span>
          </button>
        )}

        {/* Aksiyon Butonları */}
        <div className={`grid gap-2 mt-1 ${isVictory && hasNextLevel ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            id="btn-result-home"
            onClick={onHome}
            className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-[11px] font-bold border border-slate-700 transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Ana Menü</span>
          </button>

          <button
            id="btn-result-retry"
            onClick={onRetry}
            className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-[11px] font-bold border border-slate-700 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Tekrar</span>
          </button>

          {isVictory && hasNextLevel && (
            <button
              id="btn-result-next"
              onClick={onNextLevel}
              className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-2xl bg-gradient-to-tr from-cyan-600 to-sky-400 hover:brightness-110 active:scale-95 text-white text-[11px] font-black border border-cyan-400/50 shadow-md shadow-cyan-500/30 transition-all"
            >
              <ArrowRight className="w-4 h-4" />
              <span>Sonraki</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
