import { ArrowDown } from 'lucide-react';
import { useState } from 'react';
import type { Pitch } from '../data/pitches';
import type { AppSettings } from '../types/booking';

interface HeroSectionProps {
  settings: AppSettings;
  pitches: Pitch[];
  onStartBooking: () => void;
}

export function HeroSection({ settings, pitches, onStartBooking }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const firstPitch = pitches[0];
  const secondPitch = pitches[1];

  return (
    <section id="top" className="relative bg-[#07183B] text-white overflow-hidden">
      {/* Background Stadium Photography with Blue Scrim */}
      <div className="relative min-h-[450px] lg:min-h-[500px] flex items-center">
        {!imgFailed ? (
          <img
            src="/src/assets/images/hero_portsaid_stadium_1797252340633.jpg"
            alt="ملعب كرة قدم خماسي مضاء باللون الأزرق في بورسعيد"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#07183B] via-[#0F3170] to-[#1D4ED8]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#061533]/95 via-[#0A2357]/85 to-[#0B2660]/50"
        />

        <div className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-blue-200 tracking-wide">
              بورسعيد · ملاعب خماسي · حجز بالمكان
            </p>
            <h1
              className="font-display font-extrabold text-white leading-[1.15] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.2rem, 4vw, 3.5rem)' }}
            >
              {settings.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-xl">
              {settings.heroSubtitle}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartBooking}
                className="inline-flex items-center gap-3 px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-base rounded-xl transition-colors shadow-lg shadow-blue-950/50 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
              >
                <span>ادخل على المواعيد الفاضية</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Summary Strip Below Hero */}
      <div className="bg-[#0B2357] border-t border-b border-blue-700/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
              {firstPitch.name} · {firstPitch.pricePerHourEgp} ج.م
            </div>
            <div className="text-xs sm:text-sm text-blue-200 tabular-nums">
              ملعب خماسي · {firstPitch.maxPlayers} أفراد فقط ({firstPitch.pricePerPlayerEgp} ج.م
              للفرد)
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
              {secondPitch.name} · {secondPitch.pricePerHourEgp} ج.م
            </div>
            <div className="text-xs sm:text-sm text-blue-200 tabular-nums">
              ملعب خماسي · {secondPitch.maxPlayers} فرد ({secondPitch.pricePerPlayerEgp} ج.م للفرد)
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-lg sm:text-xl font-extrabold text-white">
              كتابة الاسم مباشرة
            </div>
            <div className="text-xs sm:text-sm text-blue-200">
              اضغط على أي مكان فاضي في الميعاد وسجّل اسمك
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-lg sm:text-xl font-extrabold text-white font-mono-code" dir="ltr">
              {settings.receiverNumber}
            </div>
            <div className="text-xs sm:text-sm text-blue-200">
              الدفع على إنستاباي أو فودافون كاش
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
