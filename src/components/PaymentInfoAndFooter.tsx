import { Check, Copy, Smartphone, Wallet } from 'lucide-react';
import { useState } from 'react';
import type { Pitch } from '../data/pitches';

interface PaymentInfoAndFooterProps {
  receiverNumber: string;
  pitches: Pitch[];
}

export function PaymentInfoAndFooter({ receiverNumber, pitches }: PaymentInfoAndFooterProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiverNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {/* Supported Electronic Payment Channels */}
      <section id="payments" className="bg-[#0C265C] text-white py-14 border-t border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                الدفع عبر إنستاباي وفودافون كاش
              </h2>
              <p className="text-sm sm:text-base text-blue-200">
                بعد اختيار مكانك في الميعاد وكتابة اسمك، حوّل نصيبك على الرقم الرسمي التالي ثم أكّد
                التحويل.
              </p>
            </div>

            <div className="inline-flex items-center gap-3 bg-[#08193D] border border-blue-500/60 rounded-xl px-4 py-2.5 self-start sm:self-auto">
              <span dir="ltr" className="font-mono-code text-lg font-extrabold text-white">
                {receiverNumber}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#103070] border border-blue-700/70 rounded-2xl p-6 space-y-2.5">
              <Smartphone className="w-6 h-6 text-blue-300" />
              <h3 className="font-display text-lg font-bold text-white">إنستاباي InstaPay</h3>
              <p className="text-sm text-blue-200 leading-relaxed tabular-nums">
                افتح تطبيق إنستاباي وحوّل على رقم الموبايل{' '}
                <span dir="ltr" className="font-mono-code font-bold text-white">
                  {receiverNumber}
                </span>{' '}
                ({pitches[0].pricePerPlayerEgp} ج.م لـ {pitches[0].name} أو{' '}
                {pitches[1].pricePerPlayerEgp} ج.م لـ {pitches[1].name}).
              </p>
            </div>

            <div className="bg-[#103070] border border-blue-700/70 rounded-2xl p-6 space-y-2.5">
              <Wallet className="w-6 h-6 text-blue-300" />
              <h3 className="font-display text-lg font-bold text-white">فودافون كاش Vodafone Cash</h3>
              <p className="text-sm text-blue-200 leading-relaxed">
                حوّل عبر فودافون كاش على الرقم{' '}
                <span dir="ltr" className="font-mono-code font-bold text-white">
                  {receiverNumber}
                </span>{' '}
                واكتب رقمك المحوَّل منه عند تسجيل اسمك في الميعاد.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#071636] text-blue-200 border-t border-blue-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span dir="ltr" className="font-display font-extrabold text-sm text-white">
              portsaid football
            </span>
            <span aria-hidden="true">·</span>
            <span>حجز ملاعب الخماسي في بورسعيد</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#pitches" className="hover:text-white transition-colors">
              الملاعب
            </a>
            <a href="#schedule" className="hover:text-white transition-colors">
              مواعيد الحجوزات
            </a>
            <a href="#my-bookings" className="hover:text-white transition-colors">
              حجوزاتي
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
