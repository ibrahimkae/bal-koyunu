import React from 'react';
import { X, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import { PERMANENT_UPGRADES } from '../utils/constants';
import { soundManager } from '../utils/audio';

interface UpgradesModalProps {
  pul: number;
  upgrades: Record<string, number>;
  onUpgrade: (upgradeId: string, cost: number) => void;
  onClose: () => void;
}

export function UpgradesModal({ pul, upgrades, onUpgrade, onClose }: UpgradesModalProps) {
  return (
    <div className="panel-modal absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col p-4 select-none">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-amber-400 flex items-center gap-1.5">
            <span>🧬</span>
            <span>Yükseltme Ağacı</span>
          </h2>
          <p className="text-[11px] text-slate-400">Tüm balıklar için kalıcı pasif güçlendirmeler</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-900 border border-amber-500/40 px-2.5 py-1 rounded-xl text-amber-300 font-bold text-xs">
            <span>🐟</span>
            <span>{pul.toLocaleString()} Pul</span>
          </div>

          <button
            id="btn-close-upgrades"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Dal Kalıcı Yükseltme Listesi */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
        {PERMANENT_UPGRADES.map((upgrade) => {
          const currentLevel = upgrades[upgrade.id] || 0;
          const isMax = currentLevel >= upgrade.maxLevel;
          const nextCost = !isMax ? upgrade.costCurve[currentLevel] : 0;
          const canAfford = !isMax && pul >= nextCost;

          return (
            <div
              key={upgrade.id}
              className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-md flex flex-col gap-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-white">{upgrade.name}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">{upgrade.description}</p>
                  <span className="text-[11px] text-amber-400 font-semibold inline-block mt-1">
                    {upgrade.effectPerLevel}
                  </span>
                </div>

                {/* Yükseltme Butonu */}
                {isMax ? (
                  <span className="flex items-center gap-1 bg-emerald-950 border border-emerald-500 text-emerald-300 text-xs font-black px-2.5 py-1 rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    MAKS
                  </span>
                ) : (
                  <button
                    id={`btn-upgrade-${upgrade.id}`}
                    onClick={() => {
                      if (canAfford) {
                        onUpgrade(upgrade.id, nextCost);
                        soundManager.playTierUp();
                      }
                    }}
                    disabled={!canAfford}
                    className={`flex items-center gap-1 text-xs font-black px-3 py-1.5 rounded-xl transition-all ${
                      canAfford
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 active:scale-95 text-slate-950 shadow-md shadow-amber-500/20'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>{nextCost.toLocaleString()} Pul</span>
                  </button>
                )}
              </div>

              {/* 5 Seviye İlerleme Noktaları */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80">
                <span className="text-[10px] text-slate-400 font-medium">Sv. {currentLevel}/5</span>
                <div className="flex-1 grid grid-cols-5 gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-2 rounded-full transition-all ${
                        lvl <= currentLevel
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 shadow-sm'
                          : 'bg-slate-800 border border-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
