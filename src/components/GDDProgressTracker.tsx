import React, { useState } from 'react';
import { X, CheckCircle2, Clock, Calendar, ShieldCheck, Target, ChevronRight } from 'lucide-react';

interface GDDProgressTrackerProps {
  onClose: () => void;
}

export function GDDProgressTracker({ onClose }: GDDProgressTrackerProps) {
  const [activeTab, setActiveTab] = useState<'sprints' | 'gdd_check' | 'roadmap'>('sprints');

  const milestones = [
    {
      id: 'M0',
      title: 'M0 – Pre-prod & Altyapı',
      duration: '2 Hafta',
      status: 'Tamamlandı',
      color: 'text-emerald-400',
      items: [
        'GDD v2.0 donuk sürüm & formül matematiği',
        'TypeScript tip tanımları & veri mimarisi',
        'Web Audio API dinamik su altı ses sentezleyici',
        'KVKK/GDPR uyumluluk standartları',
      ],
    },
    {
      id: 'M1',
      title: 'M1 – Prototip (Sprint 1.1 - 1.4)',
      duration: '4 Hafta',
      status: 'Canlı & Aktif',
      color: 'text-cyan-400',
      items: [
        'Sprint 1.1: Dokunmatik tek elle hareket & Lerp 0.12 takip',
        'Sprint 1.2: Tier 1-6 büyüme formülü (XP = 100 * s^1.35)',
        'Sprint 1.3: Av zinciri (12 tür) + Tehlikeler (Denizanası, balon balığı, olta)',
        'Sprint 1.4: Çift Dash + Emiş + İç playtest & vuruş hissi',
      ],
    },
    {
      id: 'M2',
      title: 'M2 – Vertical Slice',
      duration: '6 Hafta',
      status: 'Entegre Edildi',
      color: 'text-amber-400',
      items: [
        '8 Orijinal Türk Balık Karakteri Garajı',
        'Roguelite 3 yetenekten 1 seçim sistemi (10 yetenek)',
        'Balıkçı Tezgâhı & Kalıcı Yükseltme Ağacı (5 dal)',
        'Temiz Deniz çöp toplama sosyal sorumluluk mekaniği',
      ],
    },
    {
      id: 'M3',
      title: 'M3 – Alpha (120 Seviye & LiveOps)',
      duration: '8 Hafta',
      status: 'Hazırlıkta',
      color: 'text-purple-400',
      items: [
        '6 Bölge x 20 Bölüm = 120 Bölüm içerik akışı',
        'Sonsuz "Derin Dalış" Modu & Günlük 3 Görev',
        'Boss karşılaşmaları & Fener görüş maskesi',
      ],
    },
    {
      id: 'M4',
      title: 'M4 – Beta / Soft Launch (TR + PH)',
      duration: '4 Hafta',
      status: 'Planlandı',
      color: 'text-slate-400',
      items: [
        'Denge testleri & Rewarded reklam akışları',
        'Performans optimizasyonu (60 FPS, <200MB paket)',
      ],
    },
    {
      id: 'M5',
      title: 'M5 – Global Lansman (Android + iOS)',
      duration: '2 Hafta',
      status: 'Planlandı',
      color: 'text-slate-400',
      items: [
        'Store assetleri, ASO optimizasyonu & Global yayın',
      ],
    },
  ];

  return (
    <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex flex-col p-4 select-none">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-black text-cyan-400 flex items-center gap-1.5">
            <Target className="w-5 h-5" />
            <span>GDD v2.0 & Sprint Analiz Paneli</span>
          </h2>
          <p className="text-[11px] text-slate-400">Büyük Lokma Proje Takvimi ve Altyapı Denetimi</p>
        </div>

        <button
          id="btn-close-gdd-tracker"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sekmeler */}
      <div className="flex items-center gap-2 py-2 border-b border-slate-800 text-xs font-bold">
        <button
          onClick={() => setActiveTab('sprints')}
          className={`px-3 py-1.5 rounded-xl transition-all ${
            activeTab === 'sprints' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'
          }`}
        >
          Milestone & Sprintler
        </button>
        <button
          onClick={() => setActiveTab('gdd_check')}
          className={`px-3 py-1.5 rounded-xl transition-all ${
            activeTab === 'gdd_check' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'
          }`}
        >
          GDD Kapsam Doğrulama
        </button>
      </div>

      {/* İçerik */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 text-xs">
        {activeTab === 'sprints' && (
          <div className="space-y-3">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="bg-slate-900/90 rounded-2xl p-3.5 border border-slate-800 shadow-md flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-white">{m.title}</span>
                    <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                      {m.duration}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                      m.status === 'Tamamlandı'
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : m.status === 'Canlı & Aktif'
                        ? 'bg-cyan-950 border-cyan-500 text-cyan-300 animate-pulse'
                        : m.status === 'Entegre Edildi'
                        ? 'bg-amber-950 border-amber-500 text-amber-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="space-y-1 pt-1 border-t border-slate-800">
                  {m.items.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-slate-300 text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'gdd_check' && (
          <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3">
            <h3 className="font-extrabold text-cyan-300 text-sm">GDD v2.0 Formülleri ve Kuralları</h3>
            <div className="space-y-2 text-[11px] text-slate-300 leading-relaxed">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-amber-400">1. Büyüme & XP Formülü:</span>
                <p className="font-mono text-cyan-300 mt-0.5">XP(s) = 100 * s^1.35 (s = hedef tier)</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-amber-400">2. Combo & Frenzy:</span>
                <p className="font-mono text-cyan-300 mt-0.5">çarpan = 1 + min(4, floor(zincir / 4)) [x1 - x5]</p>
                <p className="text-slate-400 mt-0.5">x5 olunca 4 sn Frenzy (+%10 hız, x2 puan)</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-amber-400">3. Pul Kazancı:</span>
                <p className="font-mono text-cyan-300 mt-0.5">Pul = floor(skor / 100) * yıldızÇarpanı(1 / 1.25 / 1.5)</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-amber-400">4. Tehlike & Yırtıcı Yoğunluğu:</span>
                <p className="font-mono text-cyan-300 mt-0.5">predatorSayısı = 2 + floor(bölüm / 6)</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
