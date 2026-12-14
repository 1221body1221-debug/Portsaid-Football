import type { User } from 'firebase/auth';
import { Check, CheckCircle2, Copy, ShieldCheck, Smartphone, UserCheck, Wallet, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { formatHourRangeArabic, type Pitch } from '../data/pitches';
import { adminAddPlayerToSpot, joinMatchSpot, SpotTakenError } from '../services/bookingService';
import type { PaymentMethod, RegistrationRecord, SpotPaymentMethod } from '../types/booking';

export interface SpotDraft {
  pitch: Pitch;
  date: string;
  hour: number;
  spotNumber: number;
}

interface PaymentModalProps {
  draft: SpotDraft | null;
  user: User | null;
  isAdmin: boolean;
  receiverNumber: string;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onRegistrationCreated: (reg: RegistrationRecord) => void;
}

export function PaymentModal({
  draft,
  user,
  isAdmin,
  receiverNumber,
  onClose,
  onSignIn,
  onRegistrationCreated,
}: PaymentModalProps) {
  const [adminDirectMode, setAdminDirectMode] = useState(false);
  const [adminPaymentType, setAdminPaymentType] = useState<SpotPaymentMethod>('cash_admin');

  const [playerName, setPlayerName] = useState('');
  const [playerPhone, setPlayerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('instapay');
  const [transferRef, setTransferRef] = useState('');
  const [copied, setCopied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedReg, setConfirmedReg] = useState<RegistrationRecord | null>(null);

  useEffect(() => {
    if (draft) {
      setErrorMsg(null);
      setConfirmedReg(null);
      setCopied(false);
      setAdminDirectMode(isAdmin);
      setPlayerName(isAdmin ? '' : user?.displayName || '');
    }
  }, [draft, isAdmin, user?.displayName]);

  if (!draft) return null;

  const handleCopyReceiver = async () => {
    try {
      await navigator.clipboard.writeText(receiverNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch {
      setErrorMsg('لم يكتمل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleAdminDirectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await adminAddPlayerToSpot(
        draft.pitch,
        draft.date,
        draft.hour,
        draft.spotNumber,
        playerName,
        adminPaymentType,
        user.uid,
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إضافة اللاعب.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);

    const cleanName = playerName.trim();
    const cleanPhone = playerPhone.trim();
    const cleanRef = transferRef.trim();

    if (cleanName.length < 2) {
      setErrorMsg('يرجى كتابة الاسم الذي سيظهر في قائمة الميعاد.');
      return;
    }
    if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
      setErrorMsg('رقم الموبايل يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.');
      return;
    }
    if (cleanRef.length < 3) {
      setErrorMsg('يرجى كتابة الرقم أو حساب إنستاباي الذي تم التحويل منه.');
      return;
    }

    setSubmitting(true);
    try {
      const reg = await joinMatchSpot({
        userId: user.uid,
        playerName: cleanName,
        playerPhone: cleanPhone,
        pitchId: draft.pitch.id,
        pitchName: draft.pitch.name,
        maxPlayers: draft.pitch.maxPlayers,
        pitchPriceEgp: draft.pitch.pricePerHourEgp,
        date: draft.date,
        hour: draft.hour,
        spotNumber: draft.spotNumber,
        amountEgp: draft.pitch.pricePerPlayerEgp,
        paymentMethod,
        transferRef: cleanRef,
        receiverNumber,
      });
      setConfirmedReg(reg);
      onRegistrationCreated(reg);
    } catch (err) {
      if (err instanceof SpotTakenError) {
        setErrorMsg(err.message);
      } else if (err instanceof Error) {
        setErrorMsg('تعذر تسجيل الاسم حالياً. يرجى التحقق من البيانات والمحاولة مجدداً.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040E24]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spot-modal-title"
    >
      <div className="w-full max-w-lg bg-[#0B2252] text-white border border-blue-600/60 rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-[#08193D] border-b border-blue-800/80 flex items-center justify-between gap-4">
          <div>
            <h3 id="spot-modal-title" className="font-display text-lg font-extrabold text-white">
              {confirmedReg ? 'تم تسجيل اسمك بنجاح' : 'تسجيل اسمك في الميعاد والدفع'}
            </h3>
            <p className="text-xs text-blue-200 tabular-nums">
              {draft.pitch.name} · مكان رقم #{draft.spotNumber} من {draft.pitch.maxPlayers}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-blue-200 hover:text-white hover:bg-blue-800/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedReg ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-4 bg-[#103070] border border-blue-500/50 rounded-xl p-4">
              <CheckCircle2 className="w-10 h-10 text-blue-300 shrink-0" />
              <div className="space-y-1">
                <div className="text-base font-bold text-white">
                  تم إدراج اسمك ({confirmedReg.playerName}) في الميعاد
                </div>
                <div className="text-xs text-blue-200">
                  يمكنك مراجعة تذكرتك في أي وقت من قسم حجوزاتي.
                </div>
              </div>
            </div>

            <div className="bg-[#08193D] border border-blue-800 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-blue-200">كود التسجيل</span>
                <span className="font-mono-code font-bold text-base text-white tracking-wider">
                  {confirmedReg.bookingCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-blue-200">الملعب والمكان</span>
                <span className="font-semibold text-white tabular-nums">
                  {confirmedReg.pitchName} (رقم #{confirmedReg.spotNumber})
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-blue-200">الموعد</span>
                <span className="font-semibold text-white tabular-nums">
                  {confirmedReg.date} · {formatHourRangeArabic(confirmedReg.hour)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-blue-200">وسيلة الدفع</span>
                <span className="font-semibold text-white">
                  {confirmedReg.paymentMethod === 'instapay' ? 'إنستاباي' : 'فودافون كاش'} (
                  {confirmedReg.receiverNumber})
                </span>
              </div>
              <div className="pt-3 border-t border-blue-800 flex items-center justify-between gap-4">
                <span className="font-bold text-blue-100">نصيب الفرد المدفوع</span>
                <span className="text-lg font-extrabold text-white tabular-nums">
                  {confirmedReg.amountEgp} ج.م
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer"
            >
              العودة إلى قائمة اللاعبين
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Slot Info Summary */}
            <div className="bg-[#102E6B] border border-blue-700/70 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                <div className="font-bold text-white tabular-nums">
                  {draft.date} · {formatHourRangeArabic(draft.hour)}
                </div>
                <div className="text-xs text-blue-200 tabular-nums">
                  إجمالي الملعب {draft.pitch.pricePerHourEgp} ج.م ÷ {draft.pitch.maxPlayers} أفراد
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-blue-200">قيمة المكان</div>
                <div className="text-xl font-extrabold text-white tabular-nums">
                  {draft.pitch.pricePerPlayerEgp} ج.م
                </div>
              </div>
            </div>

            {/* Admin Mode Switcher */}
            {user && isAdmin && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#08193D] border border-blue-700/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAdminDirectMode(true)}
                  className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    adminDirectMode ? 'bg-blue-600 text-white' : 'text-blue-200 hover:text-white'
                  }`}
                >
                  إضافة سريعة (إدارة)
                </button>
                <button
                  type="button"
                  onClick={() => setAdminDirectMode(false)}
                  className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    !adminDirectMode ? 'bg-blue-600 text-white' : 'text-blue-200 hover:text-white'
                  }`}
                >
                  نموذج اللاعب العادي
                </button>
              </div>
            )}

            {!user ? (
              <div className="bg-[#08193D] border border-blue-700/70 rounded-xl p-6 text-center space-y-4">
                <ShieldCheck className="w-10 h-10 text-blue-300 mx-auto" />
                <div className="space-y-1.5">
                  <h4 className="font-display text-base font-bold text-white">
                    سجّل دخولك لكتابة اسمك في الميعاد
                  </h4>
                  <p className="text-xs text-blue-200 leading-relaxed">
                    سجّل بحساب Google في خطوة واحدة لحفظ اسمك وإيصال الدفع وإمكانية الإلغاء لاحقاً.
                  </p>
                </div>
                {errorMsg && (
                  <p className="text-xs text-amber-200 bg-amber-950/50 border border-amber-700/50 rounded-lg p-2.5">
                    {errorMsg}
                  </p>
                )}
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                  className="w-full py-3 bg-white text-[#0A224E] hover:bg-blue-50 font-bold text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  {signingIn ? 'جاري تسجيل الدخول...' : 'المتابعة بحساب Google'}
                </button>
              </div>
            ) : adminDirectMode && isAdmin ? (
              <form onSubmit={handleAdminDirectSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="admin-direct-name" className="block text-xs font-semibold text-blue-100">
                    اسم اللاعب
                  </label>
                  <input
                    id="admin-direct-name"
                    type="text"
                    required
                    maxLength={40}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="اكتب اسم اللاعب هنا"
                    className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white placeholder:text-blue-300/50 focus:outline-none focus:border-blue-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="admin-pay-type" className="block text-xs font-semibold text-blue-100">
                    طريقة السداد
                  </label>
                  <select
                    id="admin-pay-type"
                    value={adminPaymentType}
                    onChange={(e) => setAdminPaymentType(e.target.value as SpotPaymentMethod)}
                    className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white focus:outline-none focus:border-blue-400"
                  >
                    <option value="cash_admin">إضافة مباشرة من الإدارة</option>
                    <option value="instapay">تم التحويل إنستاباي</option>
                    <option value="vodafone_cash">تم التحويل فودافون كاش</option>
                  </select>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/60 text-xs text-amber-100"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-white text-[#0A224E] hover:bg-blue-50 font-bold text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{submitting ? 'جاري الإضافة...' : 'إضافة الاسم مباشرة'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label htmlFor="spot-player-name" className="block text-xs font-semibold text-blue-100">
                      الاسم الذي سيظهر في القائمة
                    </label>
                    <input
                      id="spot-player-name"
                      type="text"
                      required
                      maxLength={40}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="اكتب اسمك هنا"
                      className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white placeholder:text-blue-300/50 focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="spot-player-phone" className="block text-xs font-semibold text-blue-100">
                      رقم الموبايل
                    </label>
                    <input
                      id="spot-player-phone"
                      type="tel"
                      dir="ltr"
                      required
                      maxLength={11}
                      value={playerPhone}
                      onChange={(e) => setPlayerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                      placeholder="01012345678"
                      className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white font-mono-code placeholder:text-blue-300/50 focus:outline-none focus:border-blue-400 text-left"
                    />
                  </div>
                </div>

                {/* Payment Method: InstaPay or Vodafone Cash ONLY */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-blue-100">
                    اختر وسيلة التحويل الإلكتروني
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('instapay')}
                      className={`p-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'instapay'
                          ? 'bg-blue-600 border-white text-white'
                          : 'bg-[#08193D] border-blue-800 text-blue-200 hover:bg-[#112D69]'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>إنستاباي InstaPay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('vodafone_cash')}
                      className={`p-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'vodafone_cash'
                          ? 'bg-blue-600 border-white text-white'
                          : 'bg-[#08193D] border-blue-800 text-blue-200 hover:bg-[#112D69]'
                      }`}
                    >
                      <Wallet className="w-4 h-4" />
                      <span>فودافون كاش</span>
                    </button>
                  </div>
                </div>

                {/* Fixed Receiver Number Box */}
                <div className="bg-[#08193D] border border-blue-600/60 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-blue-200">
                        {paymentMethod === 'instapay'
                          ? 'حوّل عبر إنستاباي على الرقم:'
                          : 'حوّل عبر فودافون كاش على الرقم:'}
                      </div>
                      <div
                        dir="ltr"
                        className="font-mono-code text-lg sm:text-xl font-extrabold text-white tracking-wider mt-0.5"
                      >
                        {receiverNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyReceiver()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'تم النسخ' : 'نسخ الرقم'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-blue-800/80">
                    <label htmlFor="transfer-ref" className="block text-xs text-blue-200">
                      {paymentMethod === 'instapay'
                        ? 'الرقم أو حساب إنستاباي المحوَّل منه'
                        : 'رقم فودافون كاش المحوَّل منه'}
                    </label>
                    <input
                      id="transfer-ref"
                      type="text"
                      dir="ltr"
                      required
                      maxLength={40}
                      value={transferRef}
                      onChange={(e) => setTransferRef(e.target.value)}
                      placeholder={paymentMethod === 'instapay' ? '010... أو name@instapay' : '010...'}
                      className="w-full px-3.5 py-2.5 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white font-mono-code placeholder:text-blue-300/40 focus:outline-none focus:border-blue-400 text-left"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/60 text-xs text-amber-100 leading-relaxed"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-60 tabular-nums"
                >
                  {submitting
                    ? 'جاري تسجيل اسمك وتأكيد الدفع...'
                    : `سجّل اسمك وأكد تحويل ${draft.pitch.pricePerPlayerEgp} ج.م`}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
