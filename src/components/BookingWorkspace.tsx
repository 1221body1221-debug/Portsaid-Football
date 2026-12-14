import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  ALL_PUBLISHABLE_HOURS,
  DEFAULT_MATCH_HOURS,
  formatHourRangeArabic,
  formatHourShortArabic,
  type Pitch,
  type PitchId,
} from '../data/pitches';
import {
  adminSetSlotStatus,
  adminUpdatePlayerName,
  buildSlotId,
  removePlayerSpot,
  subscribeSlotPlayers,
} from '../services/bookingService';
import type { MatchSlotRecord, SlotPlayerRecord } from '../types/booking';

interface BookingWorkspaceProps {
  pitches: Pitch[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  selectedPitchId: PitchId;
  onSelectPitch: (pitchId: PitchId) => void;
  matchSlots: MatchSlotRecord[];
  slotsLoading: boolean;
  currentUserId: string | null;
  isAdmin: boolean;
  onSelectEmptySpot: (payload: {
    pitch: Pitch;
    date: string;
    hour: number;
    spotNumber: number;
  }) => void;
}

interface DayOption {
  iso: string;
  label: string;
  subLabel: string;
}

function getNext7Days(): DayOption[] {
  const days: DayOption[] = [];
  const weekdayFormatter = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' });
  const dateFormatter = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' });

  const base = new Date();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const label = i === 0 ? 'اليوم' : i === 1 ? 'غداً' : weekdayFormatter.format(d);
    days.push({
      iso,
      label,
      subLabel: dateFormatter.format(d),
    });
  }
  return days;
}

function PitchCardImage({ src, alt, title }: { src: string; alt: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full aspect-[4/3] bg-gradient-to-br from-[#0F2F6E] to-[#1D4ED8] flex flex-col items-center justify-center p-6 text-center text-white">
        <MapPin className="w-8 h-8 mb-2 text-blue-200" />
        <span className="font-display font-bold text-base">{title}</span>
      </div>
    );
  }

  return (
    <div className="w-full aspect-[4/3] bg-[#0D2B66] overflow-hidden">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function BookingWorkspace({
  pitches,
  selectedDate,
  onSelectDate,
  selectedPitchId,
  onSelectPitch,
  matchSlots,
  slotsLoading,
  currentUserId,
  isAdmin,
  onSelectEmptySpot,
}: BookingWorkspaceProps) {
  const dayOptions = useMemo(() => getNext7Days(), []);
  const activePitch = useMemo(
    () => pitches.find((p) => p.id === selectedPitchId) ?? pitches[0],
    [pitches, selectedPitchId],
  );

  const openHours = useMemo(() => {
    const slotMap = new Map<number, MatchSlotRecord>();
    for (const slot of matchSlots) {
      if (slot.pitchId === activePitch.id) {
        slotMap.set(slot.hour, slot);
      }
    }

    const hourSet = new Set<number>(DEFAULT_MATCH_HOURS);
    for (const slot of slotMap.values()) {
      if (slot.isOpen) {
        hourSet.add(slot.hour);
      }
    }

    const visible: number[] = [];
    for (const h of ALL_PUBLISHABLE_HOURS) {
      if (hourSet.has(h)) {
        const record = slotMap.get(h);
        if (!record || record.isOpen) {
          visible.push(h);
        }
      }
    }
    return visible;
  }, [matchSlots, activePitch.id]);

  const [selectedHour, setSelectedHour] = useState<number>(DEFAULT_MATCH_HOURS[2]);
  const [slotPlayers, setSlotPlayers] = useState<SlotPlayerRecord[]>([]);
  const [playersLoading, setPlayersLoading] = useState(true);
  const [adminHourToAdd, setAdminHourToAdd] = useState<number>(17);
  const [adminBusy, setAdminBusy] = useState(false);

  // Admin inline rename state
  const [editingSpot, setEditingSpot] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    if (openHours.length > 0 && !openHours.includes(selectedHour)) {
      setSelectedHour(openHours[0]);
    }
  }, [openHours, selectedHour]);

  const activeSlotId = buildSlotId(activePitch.id, selectedDate, selectedHour);

  useEffect(() => {
    setEditingSpot(null);
    if (openHours.length === 0) {
      setSlotPlayers([]);
      setPlayersLoading(false);
      return;
    }
    setPlayersLoading(true);
    const unsubscribe = subscribeSlotPlayers(activeSlotId, (players) => {
      setSlotPlayers(players);
      setPlayersLoading(false);
    });
    return unsubscribe;
  }, [activeSlotId, openHours.length]);

  const playersBySpot = useMemo(() => {
    const map = new Map<number, SlotPlayerRecord>();
    for (const p of slotPlayers) {
      map.set(p.spotNumber, p);
    }
    return map;
  }, [slotPlayers]);

  const spotNumbers = useMemo(
    () => Array.from({ length: activePitch.maxPlayers }, (_, idx) => idx + 1),
    [activePitch.maxPlayers],
  );

  const handleSelectPitchCard = (pitchId: PitchId) => {
    onSelectPitch(pitchId);
    document.getElementById('schedule')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAdminPublishHour = async () => {
    if (!currentUserId || !isAdmin) return;
    setAdminBusy(true);
    try {
      await adminSetSlotStatus(activePitch, selectedDate, adminHourToAdd, true, currentUserId);
      setSelectedHour(adminHourToAdd);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminCloseHour = async (hour: number) => {
    if (!currentUserId || !isAdmin) return;
    setAdminBusy(true);
    try {
      await adminSetSlotStatus(activePitch, selectedDate, hour, false, currentUserId);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleRemovePlayer = async (spotNumber: number) => {
    await removePlayerSpot(activeSlotId, spotNumber);
  };

  const handleSaveRename = async (spotNumber: number) => {
    if (!isAdmin) return;
    await adminUpdatePlayerName(activeSlotId, spotNumber, editingName);
    setEditingSpot(null);
    setEditingName('');
  };

  const activeDayLabel = dayOptions.find((d) => d.iso === selectedDate);
  const occupiedCount = slotPlayers.length;
  const remainingCount = Math.max(0, activePitch.maxPlayers - occupiedCount);

  return (
    <div className="bg-[#EBF3FF] text-slate-900">
      {/* Section 1: The Two 5-a-side Pitches */}
      <section id="pitches" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="space-y-2 mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A224E] [text-wrap:balance]">
            الملاعب الخماسي المتاحة في بورسعيد
          </h2>
          <p className="text-sm sm:text-base text-blue-950/75">
            اختر بين {pitches[0].name} ({pitches[0].maxPlayers} أفراد) أو {pitches[1].name} (
            {pitches[1].maxPlayers} فرد) ثم اكتب اسمك في الموعد المناسب.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pitches.map((pitch) => {
            const isSelected = pitch.id === activePitch.id;

            return (
              <article
                key={pitch.id}
                className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-200 flex flex-col ${
                  isSelected
                    ? 'border-[#1D4ED8] ring-2 ring-blue-500/30 shadow-md shadow-blue-900/10'
                    : 'border-blue-200 hover:border-blue-400 hover:-translate-y-0.5'
                }`}
              >
                <PitchCardImage
                  src={pitch.imageUrl}
                  alt={`${pitch.name} - ${pitch.sizeLabel}`}
                  title={pitch.name}
                />

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-blue-700 flex items-center gap-1.5 flex-wrap">
                      <span>{pitch.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pitch.sizeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pitch.surface}</span>
                    </div>

                    <h3 className="font-display text-xl font-extrabold text-[#0A224E] leading-snug">
                      {pitch.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600">{pitch.address}</p>

                    <div className="text-xs text-slate-500 pt-1">
                      {pitch.lighting} · {pitch.pricePerPlayerEgp} ج.م نصيب الفرد في الساعة
                    </div>
                  </div>

                  <div className="pt-4 border-t border-blue-100 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xl font-extrabold text-[#0D2B66] tabular-nums">
                        {pitch.pricePerHourEgp} ج.م
                        <span className="text-xs font-normal text-slate-500"> / ساعة كاملة</span>
                      </div>
                      <div className="text-xs font-semibold text-blue-700 tabular-nums">
                        الحد الأقصى: {pitch.maxPlayers} أفراد فقط
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectPitchCard(pitch.id)}
                      className={`px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-[#0A224E] text-white'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                      }`}
                    >
                      {isSelected ? 'معروض بالجدول' : 'ادخل على المواعيد'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Match Schedule & Numbered Player Roster */}
      <section id="schedule" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-[#0B2252] text-white rounded-2xl border border-blue-700/70 overflow-hidden shadow-xl shadow-blue-950/15">
          {/* Header & Pitch Switcher */}
          <div className="p-6 sm:p-8 border-b border-blue-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-blue-300 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>جدول المواعيد الفاضية — اكتب اسمك واحجز مكانك</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {activePitch.name}
              </h2>
              <p className="text-sm text-blue-200 tabular-nums">
                سعر الملعب {activePitch.pricePerHourEgp} ج.م · {activePitch.maxPlayers} أفراد فقط (
                {activePitch.pricePerPlayerEgp} ج.م للفرد)
              </p>
            </div>

            {/* Pitch Segmented Switcher */}
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-[#08193D] border border-blue-700/70 rounded-xl self-start">
              {pitches.map((p) => {
                const active = p.id === activePitch.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPitch(p.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-blue-200 hover:text-white hover:bg-[#102B63]'
                    }`}
                  >
                    {p.name} ({p.maxPlayers} نفر)
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7-Day Date Strip */}
          <div className="px-6 sm:px-8 py-4 bg-[#091C45] border-b border-blue-800/80 overflow-x-auto">
            <div className="flex items-center gap-2.5 min-w-max">
              {dayOptions.map((day) => {
                const active = day.iso === selectedDate;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => onSelectDate(day.iso)}
                    className={`px-4 py-2.5 rounded-xl border text-right transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-[#102B63] border-blue-800/80 text-blue-100 hover:bg-[#173B85]'
                    }`}
                  >
                    <div className="text-xs font-bold">{day.label}</div>
                    <div className="text-xs text-blue-200 tabular-nums">{day.subLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Admin Schedule Control (Only visible to Owner Email) */}
          {isAdmin && (
            <div className="px-6 sm:px-8 py-4 bg-[#0D2C6E] border-b border-blue-700/80 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-100">
                <Settings2 className="w-4 h-4 text-blue-300" />
                <span>إدارة المواعيد (نزل ميعاد جديد لـ {activePitch.name}):</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="اختر الساعة لنشرها"
                  value={adminHourToAdd}
                  onChange={(e) => setAdminHourToAdd(Number(e.target.value))}
                  className="px-3 py-2 bg-[#08193D] border border-blue-500/60 text-white text-xs sm:text-sm rounded-lg cursor-pointer"
                >
                  {ALL_PUBLISHABLE_HOURS.map((h) => (
                    <option key={h} value={h}>
                      الساعة {formatHourShortArabic(h)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={adminBusy}
                  onClick={() => void handleAdminPublishHour()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#0A224E] hover:bg-blue-50 text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>تنزيل الميعاد</span>
                </button>
              </div>
            </div>
          )}

          {/* Published Hours Selector */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-100">
                  <Clock className="w-4 h-4 text-blue-300" />
                  <span>
                    المواعيد المتاحة ليوم{' '}
                    <strong className="text-white">
                      {activeDayLabel
                        ? `${activeDayLabel.label} (${activeDayLabel.subLabel})`
                        : selectedDate}
                    </strong>
                  </span>
                </div>
                <span className="text-xs text-blue-200">
                  اختر الساعة لعرض قائمة الأسماء والأماكن الفاضية
                </span>
              </div>

              {slotsLoading ? (
                <div className="flex flex-wrap gap-2.5">
                  {DEFAULT_MATCH_HOURS.map((h) => (
                    <div
                      key={h}
                      className="h-11 w-28 rounded-xl bg-[#112E6B]/60 border border-blue-800/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : openHours.length === 0 ? (
                <div className="p-5 bg-[#08193D] border border-blue-800 rounded-xl text-sm text-blue-200">
                  لا توجد مواعيد منشورة لهذا اليوم حالياً.
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  {openHours.map((hour) => {
                    const active = hour === selectedHour;
                    return (
                      <div key={hour} className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedHour(hour)}
                          className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                            active
                              ? 'bg-blue-600 border-white text-white shadow-md'
                              : 'bg-[#123275] hover:bg-[#19439A] border-blue-600/50 text-blue-100'
                          }`}
                        >
                          {formatHourShortArabic(hour)}
                        </button>
                        {isAdmin && active && (
                          <button
                            type="button"
                            disabled={adminBusy}
                            onClick={() => void handleAdminCloseHour(hour)}
                            title="إغلاق هذا الميعاد"
                            className="p-2 rounded-lg bg-[#08193D] hover:bg-blue-950 text-blue-200 hover:text-white border border-blue-700/60 text-xs cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Numbered Spot Roster Grid */}
            {openHours.length > 0 && (
              <div className="pt-5 border-t border-blue-800/80 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-300" />
                      <span>قائمة لاعبي الساعة {formatHourRangeArabic(selectedHour)}</span>
                    </h3>
                    <p className="text-xs text-blue-200 tabular-nums">
                      المسجلين: <strong className="text-white">{occupiedCount}</strong> من{' '}
                      <strong className="text-white">{activePitch.maxPlayers}</strong> · الأماكن
                      الفاضية المتبقية:{' '}
                      <strong className="text-white">{remainingCount}</strong>
                    </p>
                  </div>

                  <div className="text-xs font-semibold text-blue-100 bg-[#102E6B] border border-blue-600/50 px-3.5 py-2 rounded-xl tabular-nums">
                    قيمة الاشتراك للفرد: {activePitch.pricePerPlayerEgp} ج.م
                  </div>
                </div>

                {playersLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {spotNumbers.map((num) => (
                      <div
                        key={num}
                        className="h-16 rounded-xl bg-[#112E6B]/60 border border-blue-800/60 animate-pulse"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {spotNumbers.map((spotNum) => {
                      const player = playersBySpot.get(spotNum);

                      if (player) {
                        const canRemove =
                          isAdmin || (currentUserId && player.userId === currentUserId);
                        const isEditing = isAdmin && editingSpot === spotNum;

                        return (
                          <div
                            key={spotNum}
                            className="px-4 py-3.5 rounded-xl bg-[#08193D] border border-blue-700/70 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                                {spotNum}
                              </span>

                              {isEditing ? (
                                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={editingName}
                                    onChange={(e) => setEditingName(e.target.value)}
                                    className="w-full px-2.5 py-1 bg-[#102B63] border border-blue-400 rounded-lg text-xs text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveRename(spotNum)}
                                    aria-label="حفظ الاسم"
                                    className="p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg cursor-pointer shrink-0"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSpot(null)}
                                    aria-label="إلغاء التعديل"
                                    className="p-1.5 bg-[#102B63] text-blue-200 rounded-lg cursor-pointer shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-white truncate">
                                    {player.playerName}
                                  </div>
                                  <div className="text-[11px] text-blue-300 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    <span>
                                      {player.paymentMethod === 'instapay'
                                        ? 'إنستاباي'
                                        : player.paymentMethod === 'vodafone_cash'
                                          ? 'فودافون كاش'
                                          : 'إضافة مباشرة (إدارة)'}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>

                            {!isEditing && (
                              <div className="flex items-center gap-1 shrink-0">
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSpot(spotNum);
                                      setEditingName(player.playerName);
                                    }}
                                    title="تعديل الاسم"
                                    className="p-1.5 text-blue-300 hover:text-white rounded-lg hover:bg-blue-900/60 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canRemove && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRemovePlayer(spotNum)}
                                    className="text-xs font-semibold text-blue-300 hover:text-white px-2 py-1 rounded-lg hover:bg-blue-900/60 transition-colors cursor-pointer"
                                  >
                                    حذف
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={spotNum}
                          type="button"
                          onClick={() =>
                            onSelectEmptySpot({
                              pitch: activePitch,
                              date: selectedDate,
                              hour: selectedHour,
                              spotNumber: spotNum,
                            })
                          }
                          className="px-4 py-3.5 rounded-xl bg-[#13357D] hover:bg-[#1D4ED8] border border-blue-500/50 hover:border-white text-right flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-[#0A224E] text-blue-200 group-hover:bg-white group-hover:text-[#0A224E] text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums transition-colors">
                              {spotNum}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white">مكان فاضي</div>
                              <div className="text-xs text-blue-200">
                                {isAdmin ? 'اضغط لإضافة اسم' : 'اضغط لكتابة اسمك'}
                              </div>
                            </div>
                          </div>

                          <UserPlus className="w-4 h-4 text-blue-200 group-hover:text-white shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
