interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
}

export default function Header({ cartCount, onOpenCart }: HeaderProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-5 sm:px-10 py-4 sm:py-5 pointer-events-none">
      <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-6">
        {/* RTL Start (Right Side): Brand Mark strictly "آبمیوه" */}
        <button
          type="button"
          onClick={scrollToTop}
          className="pointer-events-auto text-2xl sm:text-[1.75rem] font-black tracking-tight text-[#f8faf8] hover:text-[#ffb36b] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff6b00]"
        >
          آبمیوه
        </button>

        {/* RTL End (Left Side): Pill Cart Button with Orange Counter Badge */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`مشاهده سبد خرید، ${cartCount.toLocaleString('fa-IR')} عدد`}
          className="pointer-events-auto inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/25 bg-[#05291c]/85 hover:border-[#ff6b00]/80 hover:bg-[#073625] text-[#f8faf8] text-sm font-bold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6b00]"
        >
          <span>سبد</span>
          <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-[#ff6b00] text-[#111814] text-xs font-black tabular-nums-fa">
            {cartCount.toLocaleString('fa-IR')}
          </span>
        </button>
      </div>
    </header>
  );
}
