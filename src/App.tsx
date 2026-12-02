import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import Header from './components/Header';
import CalibrationDial from './components/CalibrationDial';
import LiquidPourCanvas from './components/LiquidPourCanvas';
import CartDrawer from './components/CartDrawer';
import CartonScene, { type SpoutProjection } from './three/CartonScene';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const spoutRef = useRef<SpoutProjection>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.54 : 600,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.42 : 340,
    visible: true,
    pourIntensity: 0,
  });
  const onSpoutUpdateRef = useRef<((data: SpoutProjection) => void) | null>(null);

  const [progress, setProgress] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [cartCount, setCartCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  onSpoutUpdateRef.current = (data: SpoutProjection) => {
    spoutRef.current = data;
  };

  useEffect(() => {
    let rafPending = false;

    const computeScrollProgress = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const totalScrollable = Math.max(1, stage.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, -rect.top);
      const next = clamp01(scrolled / totalScrollable);
      scrollProgressRef.current = next;

      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          setProgress(scrollProgressRef.current);
        });
      }
    };

    computeScrollProgress();
    window.addEventListener('scroll', computeScrollProgress, { passive: true });
    window.addEventListener('resize', computeScrollProgress, { passive: true });

    return () => {
      window.removeEventListener('scroll', computeScrollProgress);
      window.removeEventListener('resize', computeScrollProgress);
    };
  }, []);

  useEffect(() => {
    let ptrRaf = false;
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current = { x: nx, y: ny };

      if (!ptrRaf) {
        ptrRaf = true;
        requestAnimationFrame(() => {
          ptrRaf = false;
          setPointer(pointerRef.current);
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  const scrollToOrangeSection = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const targetY = stage.offsetTop + stage.offsetHeight - window.innerHeight;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleAddToCart = useCallback(() => {
    setCartCount((c) => c + 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  }, []);

  // Derived visual transitions from scroll progress
  const heroFadeOut = 1 - smoothstep(0.06, 0.24, progress);
  const heroShiftY = smoothstep(0.06, 0.24, progress) * -36;
  const scrollHintFade = 1 - smoothstep(0.01, 0.08, progress);

  // Section 2 (Orange Liquid Section) rises into view once liquid fills the viewport
  const orangeReveal = smoothstep(0.68, 0.85, progress);
  const orangeShiftY = (1 - orangeReveal) * 44;

  return (
    <div dir="rtl" className="min-h-screen bg-[#02140d] text-[#f8faf8] select-none sm:select-auto">
      <Header cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />

      {/* Unified Scroll-Driven Interactive Stage */}
      <main>
        <section
          ref={stageRef}
          aria-label="معرفی آبمیوه پرتقال طبیعی"
          className="relative h-[330vh] w-full"
        >
          <div
            className="sticky top-0 h-[100dvh] w-full overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 50% 56%, #0f563d 0%, #073323 48%, #02140d 100%)',
            }}
          >
            {/* Radial Calibration Ring / Compass Dial behind carton */}
            <CalibrationDial progress={progress} pointer={pointer} />

            {/* 3D WebGL Gable-Top Juice Carton ("آبمیوه") */}
            <CartonScene
              scrollProgressRef={scrollProgressRef}
              pointerRef={pointerRef}
              onSpoutUpdateRef={onSpoutUpdateRef}
            />

            {/* Section 1 — Hero Typography & Primary CTA (Upper Area) */}
            <div
              className="relative z-[25] flex flex-col items-center text-center px-5 pt-20 sm:pt-24 max-w-4xl mx-auto"
              style={{
                opacity: heroFadeOut,
                transform: `translate3d(0, ${heroShiftY}px, 0)`,
                pointerEvents: heroFadeOut > 0.15 ? 'auto' : 'none',
              }}
            >
              <h1 className="text-[clamp(2.15rem,5.2vw,4.35rem)] font-black leading-[1.15] tracking-tight text-white text-balance drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]">
                طعم خالص{' '}
                <span className="text-[#ff6b00]">پرتقال تازه</span>{' '}
                در آبمیوه
              </h1>

              <p className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg font-medium text-emerald-100/85 max-w-xl leading-relaxed">
                عصاره طبیعی پرتقال‌های آفتابی با پرس سرد روزانه؛ بدون یک قطره آب یا شکر افزوده.
              </p>

              <div className="mt-5 sm:mt-6">
                <button
                  type="button"
                  onClick={scrollToOrangeSection}
                  className="group inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-[#ff6b00] hover:bg-[#ff7f24] active:scale-[0.98] text-[#111814] font-black text-sm sm:text-base shadow-[0_12px_32px_rgba(255,107,0,0.34)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span>سفارش آبمیوه تازه</span>
                  <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:-translate-x-1" />
                </button>
              </div>
            </div>

            {/* Subtle Scroll Down Prompt in Hero */}
            <div
              className="pointer-events-none absolute bottom-5 inset-x-0 z-[25] flex justify-center"
              style={{ opacity: scrollHintFade }}
            >
              <button
                type="button"
                onClick={scrollToOrangeSection}
                className="pointer-events-auto inline-flex items-center gap-2 text-xs font-bold text-emerald-100/70 hover:text-white transition-colors cursor-pointer"
              >
                <span>برای ریختن آبمیوه اسکرول کنید</span>
                <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
              </button>
            </div>

            {/* Scroll-Driven Pouring Stream, Splashes, Ripples & Rising Orange Liquid Wave */}
            <LiquidPourCanvas
              scrollProgressRef={scrollProgressRef}
              spoutRef={spoutRef}
            />

            {/* Section 2 — Orange Liquid Section (Revealed over the full orange wave below the dark green wavy top border) */}
            <div
              className="absolute inset-0 z-40 flex flex-col items-center justify-center px-6 sm:px-10 pt-24 pb-10 text-center"
              style={{
                opacity: orangeReveal,
                transform: `translate3d(0, ${orangeShiftY}px, 0)`,
                pointerEvents: orangeReveal > 0.3 ? 'auto' : 'none',
              }}
            >
              <div className="max-w-4xl mx-auto flex flex-col items-center">
                <h2 className="text-[clamp(2.35rem,6vw,5.25rem)] font-black leading-[1.12] tracking-tight text-[#111814] text-balance">
                  فقط آبمیوه؛ بدون حتی یک قطره افزودنی
                </h2>

                <p className="mt-5 sm:mt-6 text-base sm:text-xl font-bold text-[#1e2621]/90 max-w-2xl leading-relaxed">
                  هر کارتن آبمیوه حاصل فشرده‌سازی سرد پرتقال‌های رسیده در همان روز است تا عطر طبیعی، پالپ تازه و تمام ویتامین‌های میوه مستقیماً به دست شما برسد.
                </p>

                <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-[#111814] hover:bg-[#1e2922] active:scale-[0.98] text-white font-black text-base sm:text-lg shadow-[0_14px_36px_rgba(17,24,20,0.28)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111814]"
                  >
                    <span>
                      {justAdded ? 'به سبد خرید اضافه شد' : 'افزودن آبمیوه به سبد'}
                    </span>
                    <ArrowLeft className="w-5 h-5 transition-transform duration-200 group-hover:-translate-x-1" />
                  </button>

                  {cartCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="inline-flex items-center gap-2 px-6 py-4 rounded-full border-2 border-[#111814]/35 hover:border-[#111814] text-[#111814] font-black text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>مشاهده سبد ({cartCount.toLocaleString('fa-IR')})</span>
                    </button>
                  )}
                </div>

                {/* Clean Unboxed Metadata Specs per Zero-Pill Discipline */}
                <div className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm font-extrabold text-[#111814]/80">
                  <span>۱۰۰٪ پرتقال طبیعی</span>
                  <span aria-hidden="true">·</span>
                  <span>۰ گرم شکر افزوده</span>
                  <span aria-hidden="true">·</span>
                  <span>پرس سرد روزانه</span>
                  <span aria-hidden="true">·</span>
                  <span>بسته‌بندی ۱ لیتری</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        quantity={cartCount}
        onUpdateQuantity={setCartCount}
      />
    </div>
  );
}
