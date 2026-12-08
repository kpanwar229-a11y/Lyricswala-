/**
 * Security Rules Verification Specification for My Songs Lyrics (/songs/{songId})
 * Documents the 12 "Dirty Dozen" payloads expected to fail with PERMISSION_DENIED
 * and valid payloads expected to succeed under firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

const VALID_SONG_BASE = {
  ownerId: 'user_abc123',
  title: 'Raag Yaman Bandish',
  singer: 'Pandit Jasraj',
  category: 'Classical',
  hindiLyrics: 'एरी आली पिया बिन सखी',
  englishLyrics: 'Eri aali piya bin sakhi',
  musicalNotes: 'Ni Re Ga Ma# Pa Dha Ni Sa',
  isFavourite: false,
  createdAt: '<SERVER_TIMESTAMP>',
  updatedAt: '<SERVER_TIMESTAMP>',
};

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create',
    operation: 'create',
    path: '/songs/song_01',
    auth: null,
    payload: VALID_SONG_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/songs/song_02',
    auth: { uid: 'user_abc123', email_verified: false },
    payload: VALID_SONG_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/songs/song_03',
    auth: { uid: 'attacker_999', email_verified: true },
    payload: { ...VALID_SONG_BASE, ownerId: 'user_abc123' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow / Ghost Field Injection',
    operation: 'create',
    path: '/songs/song_04',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ...VALID_SONG_BASE, isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: `/songs/${'a'.repeat(200)}`,
    auth: { uid: 'user_abc123', email_verified: true },
    payload: VALID_SONG_BASE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid Category Enum',
    operation: 'create',
    path: '/songs/song_06',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ...VALID_SONG_BASE, category: 'UnknownInjectedGenre' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized Title Payload',
    operation: 'create',
    path: '/songs/song_07',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ...VALID_SONG_BASE, title: 'T'.repeat(250) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Empty Title Bypass',
    operation: 'create',
    path: '/songs/song_08',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ...VALID_SONG_BASE, title: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/songs/song_09',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ...VALID_SONG_BASE, createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable OwnerId Tampering on Update',
    operation: 'update',
    path: '/songs/song_existing',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { ownerId: 'other_user', updatedAt: '<SERVER_TIMESTAMP>' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on Allowed Key',
    operation: 'update',
    path: '/songs/song_existing',
    auth: { uid: 'user_abc123', email_verified: true },
    payload: { isFavourite: 'true-string', updatedAt: '<SERVER_TIMESTAMP>' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-User Read and Delete Attempt',
    operation: 'delete',
    path: '/songs/song_existing',
    auth: { uid: 'attacker_999', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
