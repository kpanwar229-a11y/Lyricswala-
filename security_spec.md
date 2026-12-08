# Security Specification — My Songs Lyrics

## 1. Data Invariants

1. **Ownership Isolation**: Every document in `/songs/{songId}` MUST contain an `ownerId` matching the authenticated, email-verified user's `request.auth.uid`. No user may read, list, update, or delete another user's song.
2. **Strict Schema Enforcement**: Every write (`create` and `update`) MUST pass `isValidSong(incoming())` enforcing exact allowed keys (`hasAll` + `hasOnly`), data types, enum allowlist for `category`, and explicit `.size()` upper bounds on all strings.
3. **Immutability**: `ownerId` and `createdAt` are immutable after creation.
4. **Temporal Integrity**: `createdAt` MUST equal `request.time` on create; `updatedAt` MUST equal `request.time` on both create and update.
5. **Path Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate `songId` via `isValidId(songId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. **Zero PII Storage**: No user PII documents are stored in Firestore; auth profile metadata stays solely in Firebase Auth client state.
7. **Default Deny**: All unmatched collections are denied by a top-level catch-all rule (`match /{document=**} { allow read, write: if false; }`).

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST evaluate to `PERMISSION_DENIED`:

1. **Unauthenticated Create**: Creating a song when `request.auth == null`.
2. **Unverified Email Write**: Creating or updating a song with `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Create**: Setting `ownerId: "victim-uid"` when `request.auth.uid == "attacker-uid"`.
4. **Shadow / Ghost Field Injection**: Including extra key `"isAdmin": true` or `"isVerified": true` on create or update.
5. **Path ID Poisoning**: Creating or getting `/songs/invalid..id$$$with<script>` or a 300-character document ID.
6. **Invalid Category Enum**: Setting `category: "HackedGenre"` outside the allowlisted categories.
7. **Oversized Title / Denial of Wallet**: Setting `title` to a 500-character string (`> 160` max) or `hindiLyrics` to `> 20000` chars.
8. **Empty Title Bypass**: Setting `title: ""` (`< 1` min length).
9. **Client Timestamp Forgery**: Providing a client-fabricated `createdAt` or `updatedAt` that does not match `request.time`.
10. **Immutable Field Tampering**: Updating `ownerId` or `createdAt` on an existing song.
11. **Value Poisoning on Allowed Key**: Updating `isFavourite` to `"yes"` (string instead of boolean) or `title` to `12345` (number).
12. **Cross-User Read / List / Delete**: Reading, querying without `ownerId == request.auth.uid`, updating, or deleting a song belonging to another user.
