import React from 'react';
import { X, ShoppingBag, Sparkles, Shield, Rocket, HeartHandshake, Check } from 'lucide-react';
import { CONSUMABLES } from '../utils/constants';
import { soundManager } from '../utils/audio';

interface MarketModalProps {
  pul: number;
  pearl: number;
  consumables: Record<string, number>;
  onBuyConsumable: (id: string, price: number) => void;
  onBuyPearlWithPul: (pulCost: number, pearlAmount: number) => void;
  onClose: () => void;
}

export function MarketModal({
  pul,
  pearl,
  consumables,
  onBuyConsumable,
  onBuyPearlWithPul,
  onClose,
}: MarketModalProps) {
  return (
    <div className="panel-modal absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col p-4 select-none">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-cyan-400 flex items-center gap-1.5">
            <ShoppingBag className="w-5 h-5" />
            <span>Balıkçı Tezgâhı</span>
          </h2>
          <p className="text-[11px] text-slate-400">Tüketilebilir dalış takviyeleri & inci kasası</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-900 border border-cyan-500/40 px-2 py-0.5 rounded-xl text-cyan-300 font-bold text-xs">
            <span>🐟</span>
            <span>{pul.toLocaleString()}</span>
          </div>

          <div className="flex items-center gap-1 bg-slate-900 border border-purple-500/40 px-2 py-0.5 rounded-xl text-purple-300 font-bold text-xs">
            <span>✨</span>
            <span>{pearl}</span>
          </div>

          <button
            id="btn-close-market"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Market İçerik Listesi */}
      <div className="flex-1 overflow-y-auto py-3 space-y-4 pr-1">
        {/* 1. Tüketilebilirler Bölümü */}
        <div>
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
            Dalış Takviyeleri (Tüketilebilir)
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            {CONSUMABLES.map((item) => {
              const currentCount = consumables[item.id] || 0;
              const canAfford = pul >= item.price;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 flex flex-col justify-between shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{item.icon}</span>
                      <span className="text-[10px] bg-slate-800 border border-slate-700 text-cyan-300 px-1.5 py-0.5 rounded-md font-bold">
                        Envanter: {currentCount}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-xs text-white mt-1.5">{item.name}</h4>
                    <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
                      {item.description}
                    </p>
                  </div>

                  <button
                    id={`btn-buy-consumable-${item.id}`}
                    onClick={() => {
                      if (canAfford) {
                        onBuyConsumable(item.id, item.price);
                        soundManager.playPearlCollect();
                      }
                    }}
                    disabled={!canAfford}
                    className={`mt-2.5 w-full py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 ${
                      canAfford
                        ? 'bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white shadow-md shadow-cyan-600/20'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <span>{item.price} Pul</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. İnci Dönüştürme Kasası */}
        <div>
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
            İnci Kasası (Oyun İçi Dönüştürme)
          </h3>

          <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-950/80 to-purple-950/80 border border-purple-500/40 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-900/60 border border-purple-400/40 flex items-center justify-center text-xl">
                <span>✨</span>
              </div>
              <div>
                <h4 className="font-black text-xs text-purple-200">5 İnci Paketi</h4>
                <p className="text-[10px] text-purple-300/80">Kozmetik ve özel skinler için</p>
              </div>
            </div>

            <button
              id="btn-buy-pearls"
              onClick={() => {
                if (pul >= 1000) {
                  onBuyPearlWithPul(1000, 5);
                  soundManager.playPearlCollect();
                }
              }}
              disabled={pul < 1000}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                pul >= 1000
                  ? 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white shadow-md shadow-purple-600/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              1.000 Pul
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
