import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_APP_SETTINGS, type Pitch, type PitchId } from '../data/pitches';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AppSettings,
  JoinSpotInput,
  MatchSlotRecord,
  RegistrationRecord,
  SpotPaymentMethod,
  SlotPlayerRecord,
} from '../types/booking';

export class SpotTakenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpotTakenError';
  }
}

export function buildSlotId(pitchId: PitchId, date: string, hour: number): string {
  return `${pitchId}_${date}_${hour}`;
}

function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `PSF-${suffix}`;
}

function generateRegId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `reg_${Date.now()}_${rand}`;
}

export function subscribeAppSettings(onSettings: (settings: AppSettings) => void): () => void {
  const path = 'app_settings/main';
  return onSnapshot(
    doc(db, 'app_settings', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onSettings(DEFAULT_APP_SETTINGS);
        return;
      }
      const d = snap.data();
      onSettings({
        heroTitle: String(d.heroTitle || DEFAULT_APP_SETTINGS.heroTitle),
        heroSubtitle: String(d.heroSubtitle || DEFAULT_APP_SETTINGS.heroSubtitle),
        receiverNumber: String(d.receiverNumber || DEFAULT_APP_SETTINGS.receiverNumber),
        zeraeenName: String(d.zeraeenName || DEFAULT_APP_SETTINGS.zeraeenName),
        zeraeenAddress: String(d.zeraeenAddress || DEFAULT_APP_SETTINGS.zeraeenAddress),
        zeraeenPrice: Number(d.zeraeenPrice) || DEFAULT_APP_SETTINGS.zeraeenPrice,
        zeraeenMaxPlayers: Number(d.zeraeenMaxPlayers) || DEFAULT_APP_SETTINGS.zeraeenMaxPlayers,
        sahaName: String(d.sahaName || DEFAULT_APP_SETTINGS.sahaName),
        sahaAddress: String(d.sahaAddress || DEFAULT_APP_SETTINGS.sahaAddress),
        sahaPrice: Number(d.sahaPrice) || DEFAULT_APP_SETTINGS.sahaPrice,
        sahaMaxPlayers: Number(d.sahaMaxPlayers) || DEFAULT_APP_SETTINGS.sahaMaxPlayers,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function saveAppSettings(settings: AppSettings, adminUid: string): Promise<void> {
  const path = 'app_settings/main';
  if (!/^01[0125][0-9]{8}$/.test(settings.receiverNumber.trim())) {
    throw new Error('رقم إنستاباي وفودافون كاش يجب أن يكون 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.');
  }
  try {
    await setDoc(doc(db, 'app_settings', 'main'), {
      heroTitle: settings.heroTitle.trim().slice(0, 120),
      heroSubtitle: settings.heroSubtitle.trim().slice(0, 300),
      receiverNumber: settings.receiverNumber.trim().slice(0, 15),
      zeraeenName: settings.zeraeenName.trim().slice(0, 80),
      zeraeenAddress: settings.zeraeenAddress.trim().slice(0, 120),
      zeraeenPrice: Math.max(50, Math.min(5000, Math.round(settings.zeraeenPrice))),
      zeraeenMaxPlayers: Math.max(6, Math.min(22, Math.round(settings.zeraeenMaxPlayers))),
      sahaName: settings.sahaName.trim().slice(0, 80),
      sahaAddress: settings.sahaAddress.trim().slice(0, 120),
      sahaPrice: Math.max(50, Math.min(5000, Math.round(settings.sahaPrice))),
      sahaMaxPlayers: Math.max(6, Math.min(22, Math.round(settings.sahaMaxPlayers))),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMatchSlotsForDate(
  date: string,
  onSlots: (slots: MatchSlotRecord[]) => void,
): () => void {
  const path = 'match_slots';
  const q = query(collection(db, path), where('date', '==', date), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: MatchSlotRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          pitchId: data.pitchId as PitchId,
          pitchName: String(data.pitchName),
          date: String(data.date),
          hour: Number(data.hour),
          maxPlayers: Number(data.maxPlayers),
          pitchPriceEgp: Number(data.pitchPriceEgp),
          isOpen: Boolean(data.isOpen),
        });
      });
      onSlots(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeSlotPlayers(
  slotId: string,
  onPlayers: (players: SlotPlayerRecord[]) => void,
): () => void {
  const path = `match_slots/${slotId}/players`;
  const q = query(
    collection(db, 'match_slots', slotId, 'players'),
    where('slotId', '==', slotId),
    limit(25),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const players: SlotPlayerRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        players.push({
          id: docSnap.id,
          slotId: String(data.slotId),
          pitchId: data.pitchId as PitchId,
          date: String(data.date),
          hour: Number(data.hour),
          spotNumber: Number(data.spotNumber),
          playerName: String(data.playerName),
          userId: String(data.userId),
          paymentMethod: (data.paymentMethod as SpotPaymentMethod) || 'instapay',
        });
      });
      onPlayers(players.sort((a, b) => a.spotNumber - b.spotNumber));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

function mapRegistrationDoc(docSnap: { id: string; data: () => Record<string, unknown> }): RegistrationRecord {
  const data = docSnap.data();
  const createdAtMs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
  return {
    id: docSnap.id,
    userId: String(data.userId),
    playerName: String(data.playerName),
    playerPhone: String(data.playerPhone),
    pitchId: data.pitchId as PitchId,
    pitchName: String(data.pitchName),
    date: String(data.date),
    hour: Number(data.hour),
    spotNumber: Number(data.spotNumber),
    slotId: String(data.slotId),
    amountEgp: Number(data.amountEgp),
    paymentMethod: data.paymentMethod === 'vodafone_cash' ? 'vodafone_cash' : 'instapay',
    transferRef: String(data.transferRef),
    receiverNumber: String(data.receiverNumber),
    bookingCode: String(data.bookingCode),
    status: data.status === 'cancelled' ? 'cancelled' : 'confirmed',
    createdAtMs,
  };
}

export async function fetchUserRegistrations(uid: string): Promise<RegistrationRecord[]> {
  const path = 'registrations';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items: RegistrationRecord[] = [];
    snap.forEach((docSnap) => items.push(mapRegistrationDoc(docSnap)));
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRegistrationsAdmin(): Promise<RegistrationRecord[]> {
  const path = 'registrations';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const items: RegistrationRecord[] = [];
    snap.forEach((docSnap) => items.push(mapRegistrationDoc(docSnap)));
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function joinMatchSpot(input: JoinSpotInput): Promise<RegistrationRecord> {
  const cleanName = input.playerName.trim().slice(0, 40);
  const cleanPhone = input.playerPhone.trim().slice(0, 15);
  const cleanRef = input.transferRef.trim().slice(0, 40);

  if (cleanName.length < 2) {
    throw new Error('يرجى كتابة الاسم الذي سيظهر في الميعاد (حرفان على الأقل).');
  }
  if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
    throw new Error('يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقماً.');
  }
  if (cleanRef.length < 3) {
    throw new Error('يرجى إدخال الرقم أو المرجع الذي تم التحويل منه.');
  }

  const slotId = buildSlotId(input.pitchId, input.date, input.hour);
  const spotId = String(input.spotNumber);

  let slotExists = false;
  try {
    const slotSnap = await getDoc(doc(db, 'match_slots', slotId));
    if (slotSnap.exists()) {
      slotExists = true;
      if (slotSnap.data().isOpen === false) {
        throw new SpotTakenError('هذا الميعاد مغلق حالياً من الإدارة.');
      }
    }
  } catch (error) {
    if (error instanceof SpotTakenError) throw error;
    handleFirestoreError(error, OperationType.GET, `match_slots/${slotId}`);
  }

  try {
    const spotSnap = await getDoc(doc(db, 'match_slots', slotId, 'players', spotId));
    if (spotSnap.exists()) {
      throw new SpotTakenError('هذا المكان تم تسجيل اسم لاعب فيه للتو، اختر مكاناً فاضياً آخر.');
    }
  } catch (error) {
    if (error instanceof SpotTakenError) throw error;
    handleFirestoreError(error, OperationType.GET, `match_slots/${slotId}/players/${spotId}`);
  }

  const regId = generateRegId();
  const bookingCode = generateBookingCode();
  const batch = writeBatch(db);

  if (!slotExists) {
    batch.set(doc(db, 'match_slots', slotId), {
      pitchId: input.pitchId,
      pitchName: input.pitchName,
      date: input.date,
      hour: input.hour,
      maxPlayers: input.maxPlayers,
      pitchPriceEgp: input.pitchPriceEgp,
      isOpen: true,
      createdBy: input.userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'match_slots', slotId, 'players', spotId), {
    slotId,
    pitchId: input.pitchId,
    date: input.date,
    hour: input.hour,
    spotNumber: input.spotNumber,
    playerName: cleanName,
    userId: input.userId,
    paymentMethod: input.paymentMethod,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'registrations', regId), {
    userId: input.userId,
    playerName: cleanName,
    playerPhone: cleanPhone,
    pitchId: input.pitchId,
    pitchName: input.pitchName,
    date: input.date,
    hour: input.hour,
    spotNumber: input.spotNumber,
    slotId,
    amountEgp: Math.round(input.amountEgp),
    paymentMethod: input.paymentMethod,
    transferRef: cleanRef,
    receiverNumber: input.receiverNumber,
    bookingCode,
    status: 'confirmed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `match_slots/${slotId}/players/${spotId}`);
  }

  return {
    id: regId,
    userId: input.userId,
    playerName: cleanName,
    playerPhone: cleanPhone,
    pitchId: input.pitchId,
    pitchName: input.pitchName,
    date: input.date,
    hour: input.hour,
    spotNumber: input.spotNumber,
    slotId,
    amountEgp: Math.round(input.amountEgp),
    paymentMethod: input.paymentMethod,
    transferRef: cleanRef,
    receiverNumber: input.receiverNumber,
    bookingCode,
    status: 'confirmed',
    createdAtMs: Date.now(),
  };
}

export async function adminAddPlayerToSpot(
  pitch: Pitch,
  date: string,
  hour: number,
  spotNumber: number,
  playerName: string,
  paymentMethod: SpotPaymentMethod,
  adminUid: string,
): Promise<void> {
  const cleanName = playerName.trim().slice(0, 40);
  if (cleanName.length < 2) {
    throw new Error('يرجى كتابة اسم اللاعب (حرفان على الأقل).');
  }

  const slotId = buildSlotId(pitch.id, date, hour);
  const spotId = String(spotNumber);
  const batch = writeBatch(db);

  const slotSnap = await getDoc(doc(db, 'match_slots', slotId));
  if (!slotSnap.exists()) {
    batch.set(doc(db, 'match_slots', slotId), {
      pitchId: pitch.id,
      pitchName: pitch.name,
      date,
      hour,
      maxPlayers: pitch.maxPlayers,
      pitchPriceEgp: pitch.pricePerHourEgp,
      isOpen: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'match_slots', slotId, 'players', spotId), {
    slotId,
    pitchId: pitch.id,
    date,
    hour,
    spotNumber,
    playerName: cleanName,
    userId: adminUid,
    paymentMethod,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `match_slots/${slotId}/players/${spotId}`);
  }
}

export async function adminUpdatePlayerName(
  slotId: string,
  spotNumber: number,
  nextName: string,
): Promise<void> {
  const cleanName = nextName.trim().slice(0, 40);
  if (cleanName.length < 2) {
    throw new Error('الاسم يجب أن يكون حرفين على الأقل.');
  }
  const path = `match_slots/${slotId}/players/${spotNumber}`;
  try {
    await updateDoc(doc(db, 'match_slots', slotId, 'players', String(spotNumber)), {
      playerName: cleanName,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelRegistration(reg: RegistrationRecord): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'registrations', reg.id), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'match_slots', reg.slotId, 'players', String(reg.spotNumber)));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${reg.id}`);
  }
}

export async function removePlayerSpot(slotId: string, spotNumber: number): Promise<void> {
  const path = `match_slots/${slotId}/players/${spotNumber}`;
  try {
    await deleteDoc(doc(db, 'match_slots', slotId, 'players', String(spotNumber)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSetSlotStatus(
  pitch: Pitch,
  date: string,
  hour: number,
  isOpen: boolean,
  adminUid: string,
): Promise<void> {
  const slotId = buildSlotId(pitch.id, date, hour);
  const slotRef = doc(db, 'match_slots', slotId);
  try {
    const snap = await getDoc(slotRef);
    if (snap.exists()) {
      await updateDoc(slotRef, {
        isOpen,
        pitchName: pitch.name,
        maxPlayers: pitch.maxPlayers,
        pitchPriceEgp: pitch.pricePerHourEgp,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(slotRef, {
        pitchId: pitch.id,
        pitchName: pitch.name,
        date,
        hour,
        maxPlayers: pitch.maxPlayers,
        pitchPriceEgp: pitch.pricePerHourEgp,
        isOpen,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `match_slots/${slotId}`);
  }
}
