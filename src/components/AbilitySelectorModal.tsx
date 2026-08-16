import React, { useMemo } from 'react';
import { Sparkles, Zap, Award } from 'lucide-react';
import { AbilityType, FishTier } from '../types/game';
import { ABILITIES } from '../utils/constants';

interface AbilitySelectorModalProps {
  tier: FishTier;
  onSelect: (ability: AbilityType) => void;
}

export function AbilitySelectorModal({ tier, onSelect }: AbilitySelectorModalProps) {
  // Rastgele 3 farklı yetenek seç
  const choices = useMemo(() => {
    const shuffled = [...ABILITIES].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 3);
  }, [tier]);

  return (
    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-4 select-none">
      <div className="w-full max-w-sm bg-slate-900 border border-cyan-500/50 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 text-center animate-in fade-in zoom-in duration-200">
        {/* Başlık ve Rozet */}
        <div className="flex flex-col items-center gap-1">
          <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 px-3 py-1 rounded-full text-xs font-black shadow-md">
            <Sparkles className="w-3.5 h-3.5 fill-current" />
            <span>TIER {tier} BÜYÜME!</span>
          </div>
          <h2 className="text-xl font-extrabold text-white tracking-tight mt-1">
            Roguelite Yeteneği Seç
          </h2>
          <p className="text-xs text-slate-400">
            Bu dalışta sana güç katacak 3 yetenekten birini seç:
          </p>
        </div>

        {/* 3 Yetenek Kartı */}
        <div className="flex flex-col gap-2.5">
          {choices.map((ability) => (
            <button
              key={ability.id}
              id={`btn-ability-${ability.id}`}
              onClick={() => onSelect(ability.id)}
              className="flex items-start gap-3 p-3 bg-slate-800/90 hover:bg-slate-750 active:scale-[0.98] transition-all rounded-2xl border border-slate-700/80 hover:border-cyan-400 text-left group shadow-md"
            >
              {/* İkon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border border-white/10 shadow-inner group-hover:scale-105 transition-transform"
                style={{ backgroundColor: `${ability.color}22` }}
              >
                <span>{ability.icon}</span>
              </div>

              {/* Açıklama */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {ability.name}
                  </h3>
                  {ability.synergyName && (
                    <span className="text-[10px] bg-indigo-950 border border-indigo-500/40 text-indigo-300 px-1.5 py-0.5 rounded font-semibold">
                      Sinerji ✨
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-snug mt-0.5">
                  {ability.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
