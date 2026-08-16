import React from 'react';
import { X, Check, Lock, Zap, Gauge, Flame, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../utils/constants';
import { soundManager } from '../utils/audio';

interface GarageModalProps {
  pul: number;
  selectedCharacterId: string;
  unlockedCharacters: string[];
  onSelectCharacter: (id: string) => void;
  onUnlockCharacter: (id: string, price: number) => void;
  onClose: () => void;
}

export function GarageModal({
  pul,
  selectedCharacterId,
  unlockedCharacters,
  onSelectCharacter,
  onUnlockCharacter,
  onClose,
}: GarageModalProps) {
  return (
    <div className="panel-modal absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col p-4 select-none">
      {/* Üst Başlık Barı */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-cyan-400 flex items-center gap-1.5">
            <span>🐠</span>
            <span>Karakter Garajı</span>
          </h2>
          <p className="text-[11px] text-slate-400">Türkiye denizlerinin özgün balıkları</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Pul Bakiyesi */}
          <div className="flex items-center gap-1 bg-slate-900 border border-cyan-500/40 px-2.5 py-1 rounded-xl text-cyan-300 font-bold text-xs">
            <span>🐟</span>
            <span>{pul.toLocaleString()} Pul</span>
          </div>

          <button
            id="btn-close-garage"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Karakter Kartları Listesi */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
        {CHARACTERS.map((char) => {
          const isUnlocked = unlockedCharacters.includes(char.id);
          const isSelected = selectedCharacterId === char.id;
          const canAfford = pul >= char.price;

          return (
            <div
              key={char.id}
              className={`p-3.5 rounded-2xl border transition-all ${
                isSelected
                  ? 'bg-slate-900 border-cyan-400 ring-2 ring-cyan-500/30 shadow-lg shadow-cyan-950/50'
                  : isUnlocked
                  ? 'bg-slate-900/80 border-slate-700/80 hover:border-slate-600'
                  : 'bg-slate-950/60 border-slate-800/80 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Balık Görsel Avatarı */}
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 border relative shadow-inner"
                  style={{
                    backgroundColor: `${char.primaryColor}20`,
                    borderColor: char.primaryColor,
                  }}
                >
                  <span className="scale-125">🐟</span>
                  {!isUnlocked && (
                    <div className="absolute inset-0 bg-slate-950/70 rounded-2xl flex items-center justify-center">
                      <Lock className="w-4 h-4 text-amber-400" />
                    </div>
                  )}
                </div>

                {/* Karakter Bilgileri */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-white tracking-tight">{char.name}</h3>
                      <span className="text-[10px] text-cyan-400 font-semibold">{char.title}</span>
                    </div>

                    {/* Seçim / Kilit Butonu */}
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 bg-cyan-950 border border-cyan-400 text-cyan-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" />
                        Seçili
                      </span>
                    ) : isUnlocked ? (
                      <button
                        id={`btn-select-char-${char.id}`}
                        onClick={() => {
                          onSelectCharacter(char.id);
                          soundManager.playCombo(2);
                        }}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-1 rounded-xl border border-slate-600 transition-all active:scale-95"
                      >
                        Seç
                      </button>
                    ) : (
                      <button
                        id={`btn-unlock-char-${char.id}`}
                        onClick={() => {
                          if (canAfford) {
                            onUnlockCharacter(char.id, char.price);
                            soundManager.playPearlCollect();
                          }
                        }}
                        disabled={!canAfford}
                        className={`text-xs font-black px-2.5 py-1 rounded-xl transition-all flex items-center gap-1 ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 shadow-md shadow-amber-500/20'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        }`}
                      >
                        <span>{char.price.toLocaleString()} Pul</span>
                      </button>
                    )}
                  </div>

                  {/* Özel Perk */}
                  <p className="text-[11px] text-emerald-300 font-medium mt-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>{char.perk}</span>
                  </p>

                  {/* İstatistik Çubukları */}
                  <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-800 text-[10px]">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-0.5">
                          <Gauge className="w-2.5 h-2.5" /> Hız
                        </span>
                        <span>{char.speed}/5</span>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 rounded-full"
                          style={{ width: `${(char.speed / 5) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-0.5">
                          <Zap className="w-2.5 h-2.5" /> Dash
                        </span>
                        <span>{char.dash}/5</span>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${(char.dash / 5) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-0.5">
                          <Flame className="w-2.5 h-2.5" /> Combo
                        </span>
                        <span>{char.combo}/5</span>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose-400 rounded-full"
                          style={{ width: `${(char.combo / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
