import type { User } from 'firebase/auth';
import { CalendarCheck2, CheckCircle2, LogOut, XCircle } from 'lucide-react';
import { useState } from 'react';
import { formatHourRangeArabic } from '../data/pitches';
import type { RegistrationRecord } from '../types/booking';

interface MyBookingsSectionProps {
  user: User | null;
  registrations: RegistrationRecord[];
  loading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onCancelRegistration: (reg: RegistrationRecord) => Promise<void>;
}

export function MyBookingsSection({
  user,
  registrations,
  loading,
  onSignIn,
  onSignOut,
  onCancelRegistration,
}: MyBookingsSectionProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleConfirmCancel = async (reg: RegistrationRecord) => {
    setCancellingId(reg.id);
    try {
      await onCancelRegistration(reg);
      setConfirmCancelId(null);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section id="my-bookings" className="bg-[#DCEAFF] border-t border-blue-200 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A224E]">
              حجوزاتي وإيصالات الدفع
            </h2>
            <p className="text-sm text-blue-950/75">
              المواعيد التي سجّلت اسمك فيها مع تفاصيل التحويل على إنستاباي أو فودافون كاش.
            </p>
          </div>

          {user && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A224E] bg-white hover:bg-blue-50 border border-blue-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          )}
        </div>

        {!user ? (
          <div className="bg-white border border-blue-200 rounded-2xl p-8 text-center space-y-4">
            <CalendarCheck2 className="w-10 h-10 text-blue-700 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-[#0A224E]">
                سجّل الدخول لعرض مواعيدك المسجلة
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                ستجد هنا المواعيد التي سجّلت اسمك بها وأكواد التأكيد وتفاصيل الدفع.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-6 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
            >
              تسجيل الدخول بحساب Google
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 bg-white/70 border border-blue-200 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : registrations.length === 0 ? (
          <div className="bg-white border border-blue-200 rounded-2xl p-8 text-center space-y-2">
            <h3 className="font-display text-lg font-bold text-[#0A224E]">
              لم تسجل اسمك في أي ميعاد حتى الآن
            </h3>
            <p className="text-sm text-slate-600">
              اختر نادي الزراعيين أو الساحة الشاطئية بالأعلى واضغط على أي مكان فاضي لتسجيل اسمك.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {registrations.map((reg) => {
              const isConfirmed = reg.status === 'confirmed';
              const isConfirming = confirmCancelId === reg.id;
              const isBusy = cancellingId === reg.id;

              return (
                <article
                  key={reg.id}
                  className="bg-white border border-blue-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-blue-700 tabular-nums">
                          مكان #{reg.spotNumber} · كود{' '}
                          <span className="font-mono-code font-bold">{reg.bookingCode}</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0A224E] mt-0.5">
                          {reg.pitchName} — {reg.playerName}
                        </h3>
                      </div>

                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                          isConfirmed ? 'text-blue-700' : 'text-slate-500'
                        }`}
                      >
                        {isConfirmed ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>مسجّل</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>ملغي</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-blue-100 text-xs sm:text-sm">
                      <div>
                        <div className="text-slate-500 text-xs">التاريخ</div>
                        <div className="font-semibold text-slate-900 tabular-nums">{reg.date}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-xs">الموعد</div>
                        <div className="font-semibold text-slate-900 tabular-nums">
                          {formatHourRangeArabic(reg.hour)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-xs">قيمة المكان</div>
                        <div className="font-bold text-[#0D2B66] tabular-nums">
                          {reg.amountEgp} ج.م
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-xs">التحويل على {reg.receiverNumber}</div>
                        <div className="font-medium text-slate-800">
                          {reg.paymentMethod === 'instapay' ? 'إنستاباي' : 'فودافون كاش'} ·{' '}
                          <span className="font-mono-code text-xs">{reg.transferRef}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {isConfirmed && (
                    <div className="pt-3 border-t border-blue-100">
                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(reg.id)}
                          className="text-xs font-semibold text-blue-800 hover:text-blue-600 hover:underline underline-offset-4 cursor-pointer"
                        >
                          إلغاء تسجيلي وإتاحة المكان
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-blue-50 border border-blue-200 rounded-xl p-3">
                          <span className="text-xs font-medium text-[#0A224E]">
                            هل تريد حذف اسمك وإتاحة المكان؟
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleConfirmCancel(reg)}
                              className="px-3 py-1.5 bg-[#0A224E] hover:bg-[#133575] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {isBusy ? 'جاري الإلغاء...' : 'نعم، إلغاء'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(null)}
                              className="px-3 py-1.5 bg-white border border-blue-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-blue-50 cursor-pointer"
                            >
                              تراجع
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
