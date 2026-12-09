import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { isPermissionDeniedError, sanitizeCategory } from './songStorage';
import {
  SongSuggestion,
  SongSuggestionDraft,
  SUGGESTION_LIMITS,
  SUGGESTION_STATUSES,
  SuggestionStatus,
} from '../types/suggestion';

const SUGGESTIONS_COLLECTION = 'songSuggestions';

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  return Date.now();
}

function sanitizeStatus(value: unknown): SuggestionStatus {
  if (typeof value === 'string' && (SUGGESTION_STATUSES as readonly string[]).includes(value)) {
    return value as SuggestionStatus;
  }
  return 'pending';
}

export function sanitizeSuggestionDraft(draft: SongSuggestionDraft): SongSuggestionDraft {
  return {
    songName: draft.songName.trim().slice(0, SUGGESTION_LIMITS.SONG_NAME_MAX),
    category: sanitizeCategory(draft.category),
    singerOrNote: draft.singerOrNote.trim().slice(0, SUGGESTION_LIMITS.NOTE_MAX),
  };
}

export function validateSuggestionDraft(draft: SongSuggestionDraft, isHi: boolean): string | null {
  const cleanName = draft.songName.trim();
  if (cleanName.length < SUGGESTION_LIMITS.SONG_NAME_MIN) {
    return isHi ? 'कृपया गाने का नाम लिखें।' : 'Please enter a song name.';
  }
  if (cleanName.length > SUGGESTION_LIMITS.SONG_NAME_MAX) {
    return isHi
      ? `गाने का नाम अधिकतम ${SUGGESTION_LIMITS.SONG_NAME_MAX} अक्षरों का हो सकता है।`
      : `Song name must be ${SUGGESTION_LIMITS.SONG_NAME_MAX} characters or fewer.`;
  }
  if (draft.singerOrNote.trim().length > SUGGESTION_LIMITS.NOTE_MAX) {
    return isHi
      ? `अतिरिक्त नोट अधिकतम ${SUGGESTION_LIMITS.NOTE_MAX} अक्षरों का हो सकता है।`
      : `Extra note must be ${SUGGESTION_LIMITS.NOTE_MAX} characters or fewer.`;
  }
  return null;
}

export function subscribeFirestoreSuggestions(
  uid: string,
  isAdmin: boolean,
  onData: (items: SongSuggestion[]) => void,
  onPermissionFallback: () => void
): () => void {
  if (!uid) return () => {};

  const suggestionsQuery = isAdmin
    ? query(collection(db, SUGGESTIONS_COLLECTION), limit(200))
    : query(
        collection(db, SUGGESTIONS_COLLECTION),
        where('userId', '==', uid),
        limit(100)
      );

  return onSnapshot(
    suggestionsQuery,
    (snapshot) => {
      const items: SongSuggestion[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: typeof data.userId === 'string' ? data.userId : '',
          suggestedByName:
            typeof data.suggestedByName === 'string' && data.suggestedByName.trim()
              ? data.suggestedByName.trim()
              : 'User',
          songName: typeof data.songName === 'string' ? data.songName : '',
          category: sanitizeCategory(typeof data.category === 'string' ? data.category : ''),
          singerOrNote: typeof data.singerOrNote === 'string' ? data.singerOrNote : '',
          status: sanitizeStatus(data.status),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
          source: 'firestore',
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        onPermissionFallback();
        return;
      }
      onPermissionFallback();
    }
  );
}

export async function fetchServerSuggestions(user: User): Promise<SongSuggestion[]> {
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/suggestions', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { suggestions?: unknown[] };
    if (!Array.isArray(data.suggestions)) return [];
    const items: SongSuggestion[] = [];
    for (const raw of data.suggestions) {
      if (!raw || typeof raw !== 'object') continue;
      const rec = raw as Record<string, unknown>;
      if (typeof rec.id !== 'string' || typeof rec.songName !== 'string') continue;
      items.push({
        id: rec.id,
        userId: typeof rec.userId === 'string' ? rec.userId : '',
        suggestedByName:
          typeof rec.suggestedByName === 'string' && rec.suggestedByName.trim()
            ? rec.suggestedByName.trim()
            : 'User',
        songName: rec.songName,
        category: sanitizeCategory(typeof rec.category === 'string' ? rec.category : ''),
        singerOrNote: typeof rec.singerOrNote === 'string' ? rec.singerOrNote : '',
        status: sanitizeStatus(rec.status),
        createdAtMs: timestampToMs(rec.createdAtMs),
        updatedAtMs: timestampToMs(rec.updatedAtMs),
        source: 'server',
      });
    }
    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items;
  } catch {
    return [];
  }
}

export async function submitSongSuggestion(
  user: User,
  draft: SongSuggestionDraft
): Promise<SongSuggestion> {
  const clean = sanitizeSuggestionDraft(draft);
  const displayName = (
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    'User'
  ).slice(0, SUGGESTION_LIMITS.SUGGESTED_BY_NAME_MAX);

  try {
    const docRef = await addDoc(collection(db, SUGGESTIONS_COLLECTION), {
      userId: user.uid,
      suggestedByName: displayName,
      songName: clean.songName,
      category: clean.category,
      singerOrNote: clean.singerOrNote,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: docRef.id,
      userId: user.uid,
      suggestedByName: displayName,
      songName: clean.songName,
      category: clean.category,
      singerOrNote: clean.singerOrNote,
      status: 'pending',
      createdAtMs: now,
      updatedAtMs: now,
      source: 'firestore',
    };
  } catch (error) {
    if (!isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.CREATE, SUGGESTIONS_COLLECTION);
    }
    // Fallback to authenticated server store when manual Firestore rules haven't enabled /songSuggestions yet
    const idToken = await user.getIdToken();
    const res = await fetch('/api/suggestions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(clean),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Could not submit suggestion.');
    }
    const data = (await res.json()) as { suggestion: SongSuggestion };
    return {
      ...data.suggestion,
      source: 'server',
    };
  }
}

export async function updateSongSuggestionStatus(
  user: User,
  suggestion: SongSuggestion,
  status: SuggestionStatus
): Promise<void> {
  if (suggestion.source === 'firestore') {
    const path = `${SUGGESTIONS_COLLECTION}/${suggestion.id}`;
    try {
      await updateDoc(doc(db, SUGGESTIONS_COLLECTION, suggestion.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      if (!isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      throw error;
    }
  }

  const idToken = await user.getIdToken();
  const res = await fetch(`/api/suggestions/${encodeURIComponent(suggestion.id)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not update suggestion.');
  }
}

export async function deleteSongSuggestion(
  user: User,
  suggestion: SongSuggestion
): Promise<void> {
  if (suggestion.source === 'firestore') {
    const path = `${SUGGESTIONS_COLLECTION}/${suggestion.id}`;
    try {
      await deleteDoc(doc(db, SUGGESTIONS_COLLECTION, suggestion.id));
      return;
    } catch (error) {
      if (!isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      throw error;
    }
  }

  const idToken = await user.getIdToken();
  const res = await fetch(`/api/suggestions/${encodeURIComponent(suggestion.id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not delete suggestion.');
  }
}
