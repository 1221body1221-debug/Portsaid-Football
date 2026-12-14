import { CheckCircle2, RefreshCw, Save, Settings, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { DEFAULT_APP_SETTINGS, formatHourRangeArabic } from '../data/pitches';
import {
  cancelRegistration,
  fetchAllRegistrationsAdmin,
  saveAppSettings,
} from '../services/bookingService';
import type { AppSettings, RegistrationRecord } from '../types/booking';

interface AdminPanelProps {
  adminUid: string;
  settings: AppSettings;
  onRefreshTrigger?: number;
}

export function AdminPanel({ adminUid, settings, onRefreshTrigger }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'settings' | 'registrations'>('settings');
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [allRegs, setAllRegs] = useState<RegistrationRecord[]>([]);
  const [regsLoading, setRegsLoading] = useState(false);
  const [busyCancelId, setBusyCancelId] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const loadAllRegs = async () => {
    setRegsLoading(true);
    try {
      const items = await fetchAllRegistrationsAdmin();
      setAllRegs(items);
    } finally {
      setRegsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'registrations') {
      void loadAllRegs();
    }
  }, [activeTab, onRefreshTrigger]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    setSaving(true);
    try {
      await saveAppSettings(form, adminUid);
      setSaveMessage('تم حفظ تعديلاتك وتطبيقها على كل المستخدمين فوراً.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'تعذر حفظ التعديلات.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setForm(DEFAULT_APP_SETTINGS);
    setSaveMessage(null);
    setSaveError(null);
  };

  const handleAdminCancelReg = async (reg: RegistrationRecord) => {
    setBusyCancelId(reg.id);
    try {
      await cancelRegistration(reg);
      setAllRegs((prev) =>
        prev.map((item) => (item.id === reg.id ? { ...item, status: 'cancelled' } : item)),
      );
    } finally {
      setBusyCancelId(null);
    }
  };

  return (
    <section id="admin-panel" className="bg-[#091D47] text-white border-t border-b border-blue-700/70 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-blue-300 flex items-center gap-2">
              <Settings className="w-4 h-4" />
              <span>صلاحية المالك · لوحة تعديل التطبيق</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              تعديل بيانات الملاعب والأسعار والمشاركين
            </h2>
          </div>

          <div className="inline-flex items-center gap-1.5 p-1 bg-[#061433] border border-blue-700/70 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-blue-600 text-white'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              تعديل الملاعب والأسعار
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('registrations')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'registrations'
                  ? 'bg-blue-600 text-white'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              كل الحجوزات والتحويلات
            </button>
          </div>
        </div>

        {activeTab === 'settings' ? (
          <form
            onSubmit={handleSave}
            className="bg-[#0E285E] border border-blue-700/70 rounded-2xl p-6 space-y-6"
          >
            {/* Hero Texts & Payment Number */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-hero-title" className="block text-xs font-semibold text-blue-100">
                  عنوان الواجهة الرئيسية
                </label>
                <input
                  id="admin-hero-title"
                  type="text"
                  required
                  maxLength={120}
                  value={form.heroTitle}
                  onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white focus:outline-none focus:border-blue-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-receiver-num" className="block text-xs font-semibold text-blue-100">
                  رقم إنستاباي وفودافون كاش
                </label>
                <input
                  id="admin-receiver-num"
                  type="tel"
                  dir="ltr"
                  required
                  maxLength={11}
                  value={form.receiverNumber}
                  onChange={(e) =>
                    setForm({ ...form, receiverNumber: e.target.value.replace(/\D/g, '').slice(0, 11) })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white font-mono-code text-left focus:outline-none focus:border-blue-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-hero-sub" className="block text-xs font-semibold text-blue-100">
                  وصف التطبيق أسفل العنوان
                </label>
                <input
                  id="admin-hero-sub"
                  type="text"
                  required
                  maxLength={300}
                  value={form.heroSubtitle}
                  onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#08193D] border border-blue-700 rounded-xl text-sm text-white focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>

            {/* Two Pitches Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-blue-800/80">
              {/* Pitch 1: Zeraeen */}
              <div className="bg-[#08193D] border border-blue-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-white">إعدادات الملعب الأول</h3>
                <div className="space-y-1.5">
                  <label htmlFor="z-name" className="block text-xs text-blue-200">
                    اسم الملعب
                  </label>
                  <input
                    id="z-name"
                    type="text"
                    required
                    maxLength={80}
                    value={form.zeraeenName}
                    onChange={(e) => setForm({ ...form, zeraeenName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="z-addr" className="block text-xs text-blue-200">
                    وصف الملعب
                  </label>
                  <input
                    id="z-addr"
                    type="text"
                    required
                    maxLength={120}
                    value={form.zeraeenAddress}
                    onChange={(e) => setForm({ ...form, zeraeenAddress: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="z-price" className="block text-xs text-blue-200">
                      سعر الساعة (ج.م)
                    </label>
                    <input
                      id="z-price"
                      type="number"
                      min={50}
                      max={5000}
                      required
                      value={form.zeraeenPrice}
                      onChange={(e) => setForm({ ...form, zeraeenPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white tabular-nums focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="z-max" className="block text-xs text-blue-200">
                      عدد الأفراد (6 - 22)
                    </label>
                    <input
                      id="z-max"
                      type="number"
                      min={6}
                      max={22}
                      required
                      value={form.zeraeenMaxPlayers}
                      onChange={(e) =>
                        setForm({ ...form, zeraeenMaxPlayers: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white tabular-nums focus:outline-none focus:border-blue-400"
                    />
                  </div>
                </div>
              </div>

              {/* Pitch 2: Saha Shatea */}
              <div className="bg-[#08193D] border border-blue-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-white">إعدادات الملعب الثاني</h3>
                <div className="space-y-1.5">
                  <label htmlFor="s-name" className="block text-xs text-blue-200">
                    اسم الملعب
                  </label>
                  <input
                    id="s-name"
                    type="text"
                    required
                    maxLength={80}
                    value={form.sahaName}
                    onChange={(e) => setForm({ ...form, sahaName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-addr" className="block text-xs text-blue-200">
                    وصف الملعب
                  </label>
                  <input
                    id="s-addr"
                    type="text"
                    required
                    maxLength={120}
                    value={form.sahaAddress}
                    onChange={(e) => setForm({ ...form, sahaAddress: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="s-price" className="block text-xs text-blue-200">
                      سعر الساعة (ج.م)
                    </label>
                    <input
                      id="s-price"
                      type="number"
                      min={50}
                      max={5000}
                      required
                      value={form.sahaPrice}
                      onChange={(e) => setForm({ ...form, sahaPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white tabular-nums focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="s-max" className="block text-xs text-blue-200">
                      عدد الأفراد (6 - 22)
                    </label>
                    <input
                      id="s-max"
                      type="number"
                      min={6}
                      max={22}
                      required
                      value={form.sahaMaxPlayers}
                      onChange={(e) => setForm({ ...form, sahaMaxPlayers: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[#0E285E] border border-blue-700 rounded-lg text-sm text-white tabular-nums focus:outline-none focus:border-blue-400"
                    />
                  </div>
                </div>
              </div>
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/60 text-xs text-amber-100">
                {saveError}
              </div>
            )}
            {saveMessage && (
              <div className="p-3 rounded-xl bg-blue-900/70 border border-blue-400/60 text-xs text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-200 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-4 py-2.5 bg-[#08193D] hover:bg-blue-950 border border-blue-700 text-xs font-semibold text-blue-200 rounded-xl transition-colors cursor-pointer"
              >
                استرجاع الإعدادات الافتراضية
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-[#0A224E] hover:bg-blue-50 text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات في التطبيق'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-[#0E285E] border border-blue-700/70 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Users className="w-4 h-4 text-blue-300" />
                <span>سجل تسجيلات اللاعبين والتحويلات ({allRegs.length})</span>
              </div>
              <button
                type="button"
                onClick={() => void loadAllRegs()}
                disabled={regsLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#08193D] hover:bg-blue-950 border border-blue-700 text-xs font-semibold text-blue-100 rounded-lg cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${regsLoading ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>

            {regsLoading ? (
              <div className="h-32 bg-[#08193D]/60 rounded-xl animate-pulse" />
            ) : allRegs.length === 0 ? (
              <div className="p-6 text-center text-sm text-blue-200 bg-[#08193D] rounded-xl">
                لا توجد تسجيلات دفع إلكتروني مسجلة بعد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-blue-800 text-blue-200 text-xs">
                      <th className="pb-3 font-semibold">الكود</th>
                      <th className="pb-3 font-semibold">اللاعب والموبايل</th>
                      <th className="pb-3 font-semibold">الملعب والموعد</th>
                      <th className="pb-3 font-semibold">التحويل</th>
                      <th className="pb-3 font-semibold">الحالة</th>
                      <th className="pb-3 font-semibold">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-800/70">
                    {allRegs.map((reg) => (
                      <tr key={reg.id} className="text-white">
                        <td className="py-3 font-mono-code font-bold">{reg.bookingCode}</td>
                        <td className="py-3">
                          <div className="font-bold">{reg.playerName}</div>
                          <div dir="ltr" className="text-xs text-blue-200 font-mono-code text-right">
                            {reg.playerPhone}
                          </div>
                        </td>
                        <td className="py-3 tabular-nums">
                          <div>
                            {reg.pitchName} · مكان #{reg.spotNumber}
                          </div>
                          <div className="text-xs text-blue-200">
                            {reg.date} · {formatHourRangeArabic(reg.hour)}
                          </div>
                        </td>
                        <td className="py-3 tabular-nums">
                          <div className="font-bold">{reg.amountEgp} ج.م</div>
                          <div className="text-xs text-blue-200">
                            {reg.paymentMethod === 'instapay' ? 'إنستاباي' : 'فودافون كاش'} ·{' '}
                            <span className="font-mono-code">{reg.transferRef}</span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span
                            className={`text-xs font-bold ${
                              reg.status === 'confirmed' ? 'text-blue-200' : 'text-slate-400'
                            }`}
                          >
                            {reg.status === 'confirmed' ? 'مؤكد' : 'ملغي'}
                          </span>
                        </td>
                        <td className="py-3">
                          {reg.status === 'confirmed' && (
                            <button
                              type="button"
                              disabled={busyCancelId === reg.id}
                              onClick={() => void handleAdminCancelReg(reg)}
                              className="px-3 py-1.5 bg-[#08193D] hover:bg-blue-950 border border-blue-700 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                            >
                              {busyCancelId === reg.id ? 'جاري...' : 'إلغاء وتفريغ'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
