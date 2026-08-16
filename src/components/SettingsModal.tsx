import React from 'react';
import { X, Volume2, VolumeX, Music, Smartphone, Eye, ShieldCheck } from 'lucide-react';
import { PlayerStats } from '../types/game';
import { soundManager } from '../utils/audio';

interface SettingsModalProps {
  stats: PlayerStats;
  onUpdateStats: (newStats: Partial<PlayerStats>) => void;
  onClose: () => void;
}

export function SettingsModal({ stats, onUpdateStats, onClose }: SettingsModalProps) {
  const handleSoundToggle = () => {
    const nextVal = !stats.soundEnabled;
    onUpdateStats({ soundEnabled: nextVal });
    soundManager.setConfig(nextVal, stats.musicEnabled, stats.soundVolume, stats.musicVolume);
  };

  const handleMusicToggle = () => {
    const nextVal = !stats.musicEnabled;
    onUpdateStats({ musicEnabled: nextVal });
    soundManager.setConfig(stats.soundEnabled, nextVal, stats.soundVolume, stats.musicVolume);
  };

  return (
    <div className="panel-modal absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col p-4 select-none">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-1.5">
            <span>⚙️</span>
            <span>Ayarlar & Erişilebilirlik</span>
          </h2>
          <p className="text-[11px] text-slate-400">Ses, kontroller ve gizlilik tercihleri</p>
        </div>

        <button
          id="btn-close-settings"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Ayar Listesi */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1 text-xs">
        {/* Ses & Müzik Grubu */}
        <div className="bg-slate-900/90 rounded-2xl p-3.5 border border-slate-800 flex flex-col gap-3">
          <h3 className="font-bold text-slate-300 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <span>Ses ve Müzik</span>
          </h3>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">Ses Efektleri (SFX)</span>
            <button
              id="btn-toggle-sfx"
              onClick={handleSoundToggle}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                stats.soundEnabled ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  stats.soundEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">Su Altı Ambiyans Müziği</span>
            <button
              id="btn-toggle-music"
              onClick={handleMusicToggle}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                stats.musicEnabled ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  stats.musicEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Haptik & Kontrol Grubu */}
        <div className="bg-slate-900/90 rounded-2xl p-3.5 border border-slate-800 flex flex-col gap-3">
          <h3 className="font-bold text-slate-300 flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-amber-400" />
            <span>Titreşim & Kontrol</span>
          </h3>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">Haptik Titreşim (Yeme/Dash)</span>
            <button
              id="btn-toggle-haptics"
              onClick={() => onUpdateStats({ hapticsEnabled: !stats.hapticsEnabled })}
              className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                stats.hapticsEnabled ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  stats.hapticsEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Erişilebilirlik & Renk Körlüğü */}
        <div className="bg-slate-900/90 rounded-2xl p-3.5 border border-slate-800 flex flex-col gap-3">
          <h3 className="font-bold text-slate-300 flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-purple-400" />
            <span>Renk Körlüğü Filtresi</span>
          </h3>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'none', label: 'Standart (Yok)' },
              { id: 'protanopia', label: 'Protanopi (Kırmızı)' },
              { id: 'deuteranopia', label: 'Deuteranopi (Yeşil)' },
              { id: 'tritanopia', label: 'Tritanopi (Mavi)' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => onUpdateStats({ accessibilityColorblind: f.id as any })}
                className={`p-2 rounded-xl text-left border transition-all ${
                  stats.accessibilityColorblind === f.id
                    ? 'bg-purple-950/80 border-purple-400 text-purple-200 font-bold'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* KVKK / GDPR & Güvenlik Bilgisi */}
        <div className="bg-slate-900/60 rounded-2xl p-3 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-300">KVKK & COPPA Uyumluluğu:</span>
            <p className="mt-0.5 leading-relaxed">
              Oyun tamamen yerel çevrimdışı çalışır. Çocuk gizliliği ve veri güvenliği standartlarına
              uygun olup kişisel veri toplanmaz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
