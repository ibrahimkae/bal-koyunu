import { ReactNode } from 'react';

interface MobileFrameProps {
  children: ReactNode;
}

/**
 * Oyun artık telefon maketi içinde değil, kullanılabilir viewport'un tamamında
 * çalışır. 100dvh mobil tarayıcı adres çubuğu değişimlerini de hesaba katar.
 */
export function MobileFrame({ children }: MobileFrameProps) {
  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 text-slate-100 select-none font-sans">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950">
        {children}
      </div>
    </main>
  );
}
