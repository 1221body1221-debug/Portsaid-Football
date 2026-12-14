# Security Specification — portsaid football

## 1. Data Invariants
1. **Identity Isolation**: A `Booking` document under `/bookings/{bookingId}` can only be created, read, or cancelled by the authenticated user whose `request.auth.uid` matches `userId`.
2. **PII Isolation**: Player phone numbers (`playerPhone`) and names (`playerName`) live strictly in `/bookings/{bookingId}` and `/users/{userId}/private/info`, never in `/pitch_slots/{slotKey}`.
3. **Atomic Slot Locking**: A `Booking` creation must atomically create or rebook at least its primary `/pitch_slots/{slotKey}` document via `existsAfter` / `getAfter`, and a `/pitch_slots/{slotKey}` document cannot be created unless its document ID equals `pitchId + '_' + date + '_' + string(hour)` and its corresponding booking exists.
4. **No Double-Booking Overwrite**: An active `booked` slot in `/pitch_slots/{slotKey}` cannot be overwritten by another user; only a `cancelled` slot can be rebooked, or cancelled by its original `bookedByUid`.
5. **Terminal State Locking**: Once a booking reaches `status: 'cancelled'`, no subsequent update is permitted.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Spoofed User ID on Booking Create**: `{ "userId": "victim_uid", ... }` by `attacker_uid` -> `PERMISSION_DENIED`.
2. **Shadow Ghost Field on Booking Create**: Valid booking fields + `{ "isFreeAdmin": true }` -> `PERMISSION_DENIED`.
3. **Unverified Email on Write**: Verified check fails when `email_verified: false` -> `PERMISSION_DENIED`.
4. **Cross-User Booking Read (PII Leak)**: `attacker_uid` attempts `get(/bookings/victim_booking)` -> `PERMISSION_DENIED`.
5. **Unscoped List Query on Bookings**: Querying `/bookings` without `where('userId', '==', request.auth.uid)` -> `PERMISSION_DENIED`.
6. **Re-opening Cancelled Booking**: Updating a `cancelled` booking back to `confirmed` -> `PERMISSION_DENIED`.
7. **Price / Payment Tampering on Update**: Updating `totalPriceEgp` or `paymentStatus` during cancel -> `PERMISSION_DENIED`.
8. **Double-Booking Slot Hijack**: `attacker_uid` attempts `update` on an active `booked` slot in `/pitch_slots` -> `PERMISSION_DENIED`.
9. **Mismatched Slot Key Poisoning**: Creating `/pitch_slots/fake_key_123` whose ID does not match `pitchId_date_hour` -> `PERMISSION_DENIED`.
10. **1MB String Resource Exhaustion**: Injecting 2000-char string into `playerName` or `bookingId` -> `PERMISSION_DENIED`.
11. **Client-Spoofed Timestamp**: Creating booking with `createdAt` in the past instead of `request.time` -> `PERMISSION_DENIED`.
12. **Reading Another User's Private Info**: `attacker_uid` attempts `get(/users/victim_uid/private/info)` -> `PERMISSION_DENIED`.
