import { ReactNode } from 'react';
import { Smartphone, Monitor } from 'lucide-react';

interface MobileFrameProps {
  children: ReactNode;
  isDesktopFrame: boolean;
  onToggleFrame: () => void;
}

export function MobileFrame({ children, isDesktopFrame, onToggleFrame }: MobileFrameProps) {
  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-0 md:p-4 select-none overflow-hidden font-sans">
      {/* Üst Masaüstü Çubuk Bilgisi (Yalnızca geniş ekranda görünür) */}
      <div className="hidden md:flex items-center justify-between w-full max-w-md mb-2 px-2 text-xs text-slate-400">
        <div className="flex items-center gap-1.5 font-medium text-cyan-400">
          <span>🐟 Büyük Lokma</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-400">v2.0 Mobil Arcade</span>
        </div>
        <button
          id="btn-toggle-frame"
          onClick={onToggleFrame}
          className="flex items-center gap-1 hover:text-white transition-colors bg-slate-800/80 px-2 py-1 rounded text-[11px]"
          title="Çerçeve Modunu Değiştir"
        >
          {isDesktopFrame ? <Smartphone className="w-3 h-3 text-cyan-400" /> : <Monitor className="w-3 h-3 text-cyan-400" />}
          <span>{isDesktopFrame ? 'Telefon Çerçevesi' : 'Tam Boyut'}</span>
        </button>
      </div>

      {/* Mobil Telefon Simülatörü Konteyneri */}
      <div
        className={`relative flex flex-col overflow-hidden transition-all duration-300 ${
          isDesktopFrame
            ? 'w-full h-[100dvh] md:max-w-[420px] md:h-[860px] md:max-h-[96vh] md:rounded-[42px] md:border-[10px] md:border-slate-800 md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] md:ring-1 md:ring-slate-700/50'
            : 'w-full h-[100dvh] max-w-md'
        } bg-slate-900`}
      >
        {/* Dynamic Island / Notch Simülasyonu (Telefon Çerçevesi Açıkken) */}
        {isDesktopFrame && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-50 hidden md:flex items-center justify-between px-2.5 pointer-events-none opacity-90">
            <div className="w-2 h-2 rounded-full bg-slate-800" />
            <div className="w-2.5 h-2.5 rounded-full bg-slate-900 ring-1 ring-cyan-900/40" />
          </div>
        )}

        {/* Oyun ve Arayüz İçeriği */}
        <div className="relative flex-1 w-full h-full overflow-hidden bg-slate-950 flex flex-col">
          {children}
        </div>

        {/* Mobil Home Bar Çizgisi */}
        {isDesktopFrame && (
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-600/60 rounded-full z-50 pointer-events-none hidden md:block" />
        )}
      </div>
    </div>
  );
}
