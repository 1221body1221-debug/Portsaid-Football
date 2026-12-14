import type { AppSettings } from '../types/booking';

export type PitchId = 'zeraeen_club' | 'saha_shatea_club';

export interface Pitch {
  id: PitchId;
  name: string;
  district: string;
  address: string;
  sizeLabel: string;
  maxPlayers: number;
  pricePerHourEgp: number;
  pricePerPlayerEgp: number;
  surface: string;
  imageUrl: string;
  lighting: string;
}

export const ADMIN_EMAIL = '1221body1221@gmail.com';
export const PAYMENT_RECEIVER_NUMBER = '01095549076';

export const DEFAULT_MATCH_HOURS = [18, 19, 20, 21, 22, 23] as const;
export const ALL_PUBLISHABLE_HOURS = [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1] as const;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  heroTitle: 'اختر الميعاد واكتب اسمك في الملعب',
  heroSubtitle:
    'ملاعبنا الخماسي في بورسعيد جاهزة يومياً في نادي الزراعيين ونادي الساحة الشاطئية. ادخل على المواعيد الفاضية وسجّل اسمك وادفع عبر إنستاباي أو فودافون كاش.',
  receiverNumber: PAYMENT_RECEIVER_NUMBER,
  zeraeenName: 'نادي الزراعيين',
  zeraeenAddress: 'ملعب خماسي · بحد أقصى 10 أفراد للميعاد',
  zeraeenPrice: 250,
  zeraeenMaxPlayers: 10,
  sahaName: 'نادي الساحة الشاطئية',
  sahaAddress: 'ملعب خماسي · بحد أقصى 12 فرد للميعاد',
  sahaPrice: 360,
  sahaMaxPlayers: 12,
};

export function buildPitchesFromSettings(settings: AppSettings): Pitch[] {
  const zPrice = Math.max(50, Math.round(settings.zeraeenPrice));
  const zMax = Math.max(6, Math.min(22, Math.round(settings.zeraeenMaxPlayers)));
  const sPrice = Math.max(50, Math.round(settings.sahaPrice));
  const sMax = Math.max(6, Math.min(22, Math.round(settings.sahaMaxPlayers)));

  return [
    {
      id: 'zeraeen_club',
      name: settings.zeraeenName,
      district: `بورسعيد · ${settings.zeraeenName}`,
      address: settings.zeraeenAddress,
      sizeLabel: `خماسي · ${zMax} أفراد فقط`,
      maxPlayers: zMax,
      pricePerHourEgp: zPrice,
      pricePerPlayerEgp: Math.round(zPrice / zMax),
      surface: 'نجيل صناعي خماسي',
      imageUrl: '/src/assets/images/pitch_sharq_five_1797252342245.jpg',
      lighting: 'إضاءة ليلية كاملة',
    },
    {
      id: 'saha_shatea_club',
      name: settings.sahaName,
      district: `بورسعيد · ${settings.sahaName}`,
      address: settings.sahaAddress,
      sizeLabel: `خماسي · ${sMax} فرد`,
      maxPlayers: sMax,
      pricePerHourEgp: sPrice,
      pricePerPlayerEgp: Math.round(sPrice / sMax),
      surface: 'نجيل صناعي خماسي',
      imageUrl: '/src/assets/images/pitch_portfouad_seven_1797252341659.jpg',
      lighting: 'كشافات LED ساحلية',
    },
  ];
}

export function formatHourShortArabic(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return '12:00 ص';
  if (normalized === 12) return '12:00 م';
  const period = normalized > 12 ? 'م' : 'ص';
  const hour12 = normalized > 12 ? normalized - 12 : normalized;
  return `${hour12}:00 ${period}`;
}

export function formatHourRangeArabic(hour: number): string {
  return `${formatHourShortArabic(hour)} — ${formatHourShortArabic(hour + 1)}`;
}

export const PORTSAID_PITCHES: Pitch[] = buildPitchesFromSettings(DEFAULT_APP_SETTINGS);
