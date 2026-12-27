# Nomado Firestore Security Specification

## 1. Data Invariants
- Every saved trip lives at `/users/{userId}/savedTrips/{tripId}` where `userId == request.auth.uid`.
- No user can read, list, create, update, or delete another user's saved trips.
- Writes require an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
- `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
- Strict key allowlists prevent shadow fields; string lengths and numeric bounds match `firebase-blueprint.json`.

## 2. Adversarial Payloads Blocked
1. Unauthenticated read/list on `/users/u1/savedTrips` -> DENIED
2. Authenticated user `u2` reading `/users/u1/savedTrips/t1` -> DENIED
3. Authenticated user `u2` creating `/users/u1/savedTrips/t2` -> DENIED
4. Creating trip with spoofed `ownerId: "u2"` under `/users/u1` -> DENIED
5. Creating trip with unverified email token (`email_verified: false`) -> DENIED
6. Creating trip with shadow field `isAdmin: true` -> DENIED
7. Creating trip with invalid ID containing spaces/symbols -> DENIED
8. Creating trip with `tripTitle` longer than 120 chars -> DENIED
9. Creating trip with `days: 99` or `travellers: 0` -> DENIED
10. Updating `ownerId` or `createdAt` -> DENIED
11. Updating with client-forged `updatedAt` instead of `request.time` -> DENIED
12. Creating trip with invalid `travelStyle: "luxury"` -> DENIED
