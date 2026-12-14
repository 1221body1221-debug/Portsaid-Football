import type { PitchId } from '../data/pitches';

export type PaymentMethod = 'instapay' | 'vodafone_cash';
export type SpotPaymentMethod = PaymentMethod | 'cash_admin';

export interface AppSettings {
  heroTitle: string;
  heroSubtitle: string;
  receiverNumber: string;
  zeraeenName: string;
  zeraeenAddress: string;
  zeraeenPrice: number;
  zeraeenMaxPlayers: number;
  sahaName: string;
  sahaAddress: string;
  sahaPrice: number;
  sahaMaxPlayers: number;
}

export interface MatchSlotRecord {
  id: string;
  pitchId: PitchId;
  pitchName: string;
  date: string;
  hour: number;
  maxPlayers: number;
  pitchPriceEgp: number;
  isOpen: boolean;
}

export interface SlotPlayerRecord {
  id: string;
  slotId: string;
  pitchId: PitchId;
  date: string;
  hour: number;
  spotNumber: number;
  playerName: string;
  userId: string;
  paymentMethod: SpotPaymentMethod;
}

export interface RegistrationRecord {
  id: string;
  userId: string;
  playerName: string;
  playerPhone: string;
  pitchId: PitchId;
  pitchName: string;
  date: string;
  hour: number;
  spotNumber: number;
  slotId: string;
  amountEgp: number;
  paymentMethod: PaymentMethod;
  transferRef: string;
  receiverNumber: string;
  bookingCode: string;
  status: 'confirmed' | 'cancelled';
  createdAtMs: number;
}

export interface JoinSpotInput {
  userId: string;
  playerName: string;
  playerPhone: string;
  pitchId: PitchId;
  pitchName: string;
  maxPlayers: number;
  pitchPriceEgp: number;
  date: string;
  hour: number;
  spotNumber: number;
  amountEgp: number;
  paymentMethod: PaymentMethod;
  transferRef: string;
  receiverNumber: string;
}
