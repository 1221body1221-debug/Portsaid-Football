// Payload-First Security Test Specification for portsaid football Firestore Rules
// Verifies the Dirty Dozen adversarial payloads against the Eight Pillars.

export interface SecurityTestCase {
  id: string;
  description: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Spoofed userId on Booking create must be denied',
    collection: '/bookings/bk_spoof_1',
    operation: 'create',
    auth: { uid: 'attacker_uid', email_verified: true },
    payload: {
      userId: 'victim_uid',
      playerName: 'Attacker',
      playerPhone: '01012345678',
      pitchId: 'sharq_arena',
      pitchName: 'ملعب حي الشرق الخماسي',
      district: 'حي الشرق',
      date: '2026-12-15',
      startHour: 20,
      durationHours: 1,
      totalPriceEgp: 350,
      paymentMethod: 'card',
      paymentLast4: '4242',
      paymentStatus: 'paid',
      bookingCode: 'PSF-ABC123',
      status: 'confirmed',
      slotKeys: ['sharq_arena_2026-12-15_20'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Shadow ghost field on Booking create must be denied',
    collection: '/bookings/bk_ghost_1',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    payload: {
      userId: 'user_1',
      isFreeAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unverified email on Booking create must be denied',
    collection: '/bookings/bk_unverified_1',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Cross-user Booking get must be denied',
    collection: '/bookings/victim_booking_1',
    operation: 'get',
    auth: { uid: 'attacker_uid', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Unscoped Booking list without owner filter must be denied',
    collection: '/bookings',
    operation: 'list',
    auth: { uid: 'attacker_uid', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Re-opening a cancelled booking must be denied',
    collection: '/bookings/bk_cancelled_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Tampering with totalPriceEgp on Booking update must be denied',
    collection: '/bookings/bk_active_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { totalPriceEgp: 1, status: 'cancelled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Overwriting an active booked pitch_slot by another user must be denied',
    collection: '/pitch_slots/sharq_arena_2026-12-15_20',
    operation: 'update',
    auth: { uid: 'attacker_uid', email_verified: true },
    payload: { bookedByUid: 'attacker_uid', status: 'booked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Mismatched slotKey document ID must be denied',
    collection: '/pitch_slots/arbitrary_poison_key',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    payload: {
      pitchId: 'sharq_arena',
      date: '2026-12-15',
      hour: 20,
      bookingId: 'bk_1',
      bookedByUid: 'user_1',
      status: 'booked',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Oversized document ID must be denied by isValidId',
    collection: `/bookings/${'a'.repeat(200)}`,
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Booking delete must be denied to preserve audit history',
    collection: '/bookings/bk_active_1',
    operation: 'delete',
    auth: { uid: 'user_1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Cross-user read on private user info must be denied',
    collection: '/users/victim_uid/private/info',
    operation: 'get',
    auth: { uid: 'attacker_uid', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
