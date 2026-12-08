# Security Specification — My Songs Lyrics (Admin-Only Delete RBAC)

## 1. Data Invariants
1. **Shared Addition, Admin-Only Deletion**: Any authenticated, email-verified user can add songs (`allow create`) with `ownerId == request.auth.uid` and `visibility == 'public'`.
2. **Strict Admin Delete Gate**: ONLY the bootstrapped admin (`kpanwar229@gmail.com` with `email_verified == true`) or a user listed in `/admins/{uid}` can delete any song (`allow delete`). Non-admin users — even the song's creator — are denied deletion.
3. **Strict Schema & Bounds**: Every song write is validated by `isValidSong(incoming())` enforcing exact allowed keys (`hasAll` + `hasOnly`), string length limits, allowed category/raga enums, and `request.time` timestamps.
4. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` can never change on update.
5. **Protected Admin Roster**: `/admins/{adminId}` is never writable from any client SDK (`allow create, update, delete: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-Admin Delete Attempt**: Regular verified user attempts `delete` on their own song -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with `email == 'kpanwar229@gmail.com'` and `email_verified == false` attempts `delete` -> `PERMISSION_DENIED`.
3. **Self-Promotion to Admin**: Non-admin attempts `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User sets `ownerId` to another UID -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User adds `isAdmin: true` to song payload -> `PERMISSION_DENIED`.
6. **Oversized Document ID Poisoning**: Document ID > 128 chars or invalid chars -> `PERMISSION_DENIED`.
7. **Invalid Category Injection**: `category: "Hacked"` not in allowlist -> `PERMISSION_DENIED`.
8. **Invalid Raga/Genre Injection**: `ragaGenre: "Unknown"` -> `PERMISSION_DENIED`.
9. **Oversized Lyrics DoW Payload**: `hindiLyrics` > 20,000 chars -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: `createdAt` or `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
11. **Owner Hijack on Update**: Modifying `ownerId` during `update` -> `PERMISSION_DENIED`.
12. **Unauthenticated Write**: Anonymous/unauthenticated `create` or `delete` -> `PERMISSION_DENIED`.
