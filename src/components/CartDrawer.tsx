import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, X } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  quantity: number;
  onUpdateQuantity: (next: number) => void;
}

const UNIT_PRICE = 85000;

export default function CartDrawer({
  isOpen,
  onClose,
  quantity,
  onUpdateQuantity,
}: CartDrawerProps) {
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const total = quantity * UNIT_PRICE;

  const handleCheckout = () => {
    if (quantity <= 0) return;
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-label="سبد خرید آبمیوه"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#05261a] border-r border-white/10 text-[#f8faf8] flex flex-col justify-between p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <h2 className="text-xl font-black text-white">سبد خرید آبمیوه</h2>
            <button
              type="button"
              onClick={handleResetAndClose}
              aria-label="بستن سبد خرید"
              className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-white/80 hover:text-white hover:border-white/40 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {submitted ? (
            <div className="mt-10 p-6 rounded-2xl bg-[#093827] border border-[#ff6b00]/40 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#ff6b00] mx-auto" />
              <h3 className="text-xl font-black text-white">سفارش شما ثبت شد</h3>
              <p className="text-sm text-emerald-100/80 leading-relaxed">
                {quantity.toLocaleString('fa-IR')} کارتن آبمیوه تازه آماده ارسال خنک به آدرس شما است.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onUpdateQuantity(0);
                  onClose();
                }}
                className="w-full py-3 px-6 rounded-full bg-[#ff6b00] hover:bg-[#ff7f24] text-[#111814] font-black text-sm transition-colors cursor-pointer"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          ) : quantity === 0 ? (
            <div className="mt-12 text-center space-y-5">
              <p className="text-base text-emerald-100/75 leading-relaxed">
                سبد خرید شما در حال حاضر خالی است.
              </p>
              <button
                type="button"
                onClick={() => onUpdateQuantity(1)}
                className="inline-flex items-center gap-2 py-3 px-6 rounded-full bg-[#ff6b00] hover:bg-[#ff7f24] text-[#111814] font-black text-sm transition-colors cursor-pointer"
              >
                <span>افزودن ۱ کارتن آبمیوه</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div className="p-4 rounded-2xl bg-[#083524] border border-white/10 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-white">آبمیوه پرتقال طبیعی</h3>
                  <p className="text-xs text-emerald-100/70">
                    ۱ لیتر خالص · پرس سرد بدون شکر افزوده
                  </p>
                  <p className="text-sm font-bold text-[#ffb36b] tabular-nums-fa pt-1">
                    {UNIT_PRICE.toLocaleString('fa-IR')} تومان
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-[#041f15] rounded-full p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(Math.max(0, quantity - 1))}
                    aria-label="کاهش تعداد"
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="min-w-6 text-center font-black text-sm tabular-nums-fa">
                    {quantity.toLocaleString('fa-IR')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(quantity + 1)}
                    aria-label="افزایش تعداد"
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {[1, 3, 6].map((pack) => (
                  <button
                    key={pack}
                    type="button"
                    onClick={() => onUpdateQuantity(pack)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      quantity === pack
                        ? 'bg-[#ff6b00] text-[#111814] border-[#ff6b00]'
                        : 'bg-transparent text-emerald-100/80 border-white/15 hover:border-white/35'
                    }`}
                  >
                    بسته {pack.toLocaleString('fa-IR')} عددی
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {!submitted && quantity > 0 && (
          <div className="pt-5 border-t border-white/10 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-emerald-100/75">جمع کل قابل پرداخت</span>
              <span className="text-lg font-black text-white tabular-nums-fa">
                {total.toLocaleString('fa-IR')} تومان
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full bg-[#ff6b00] hover:bg-[#ff7f24] text-[#111814] font-black text-base transition-colors cursor-pointer"
            >
              <span>تکمیل سفارش آبمیوه</span>
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
