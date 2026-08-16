import React from 'react';
import { X, CheckCircle, Gift, Award, Trash2, Flame, Trophy } from 'lucide-react';
import { DailyQuest } from '../types/game';
import { soundManager } from '../utils/audio';

interface DailyQuestsModalProps {
  quests: DailyQuest[];
  onClaimQuest: (questId: string, pul: number, pearl?: number) => void;
  onClose: () => void;
}

export function DailyQuestsModal({ quests, onClaimQuest, onClose }: DailyQuestsModalProps) {
  return (
    <div className="panel-modal absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col p-4 select-none">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-emerald-400 flex items-center gap-1.5">
            <Gift className="w-5 h-5" />
            <span>Günlük Görevler</span>
          </h2>
          <p className="text-[11px] text-slate-400">Her gün yenilenen deniz koruma hedefleri</p>
        </div>

        <button
          id="btn-close-quests"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Görev Listesi */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
        {quests.map((quest) => {
          const isCompleted = quest.current >= quest.target;
          const progressPercent = Math.min(100, Math.round((quest.current / quest.target) * 100));

          return (
            <div
              key={quest.id}
              className={`p-3.5 rounded-2xl border transition-all ${
                quest.isClaimed
                  ? 'bg-slate-950/60 border-slate-800 opacity-60'
                  : isCompleted
                  ? 'bg-slate-900 border-emerald-500/80 shadow-md shadow-emerald-950/40'
                  : 'bg-slate-900/90 border-slate-700/80'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                    {quest.type === 'collect_trash' && <Trash2 className="w-4 h-4 text-emerald-400" />}
                    {quest.type === 'reach_combo' && <Flame className="w-4 h-4 text-amber-400" />}
                    {quest.type === 'eat_fish' && <Trophy className="w-4 h-4 text-cyan-400" />}
                    <span>{quest.title}</span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">{quest.description}</p>
                </div>

                {/* Ödül & Talep Butonu */}
                {quest.isClaimed ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-800 px-2 py-1 rounded-xl">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Alındı
                  </span>
                ) : isCompleted ? (
                  <button
                    id={`btn-claim-quest-${quest.id}`}
                    onClick={() => {
                      onClaimQuest(quest.id, quest.rewardPul, quest.rewardPearl);
                      soundManager.playVictory();
                    }}
                    className="flex items-center gap-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs px-3 py-1.5 rounded-xl active:scale-95 shadow-md shadow-emerald-500/20"
                  >
                    <span>Ödülü Al!</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2 py-1 rounded-xl">
                    <span>+{quest.rewardPul} Pul</span>
                  </div>
                )}
              </div>

              {/* İlerleme Çubuğu */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-mono font-semibold shrink-0">
                  {quest.current}/{quest.target}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
