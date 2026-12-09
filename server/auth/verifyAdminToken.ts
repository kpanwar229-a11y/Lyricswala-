import crypto from 'node:crypto';

const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'my-songs-lyrics').trim();
const OWNER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'kpanwar229@gmail.com').trim().toLowerCase();
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let certCache: CertCache | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && now < certCache.expiresAtMs) {
    return certCache.certs;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error('Could not fetch Google public signing certificates.');
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 60), 21600) : 3600;

  certCache = {
    certs,
    expiresAtMs: now + maxAgeSec * 1000,
  };
  return certs;
}

interface DecodedJwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface DecodedFirebasePayload {
  aud?: unknown;
  iss?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
}

export interface VerifiedUserClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export interface VerifiedAdminClaims {
  uid: string;
  email: string;
  name: string;
}

export type UserAuthResult =
  | { ok: true; user: VerifiedUserClaims }
  | { ok: false; status: 401; error: string };

export type AdminAuthResult =
  | { ok: true; admin: VerifiedAdminClaims }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Cryptographically verifies any Firebase Google Sign-In ID Token against Google's
 * official X.509 public keys.
 */
export async function verifyFirebaseUserAuthorizationHeader(
  authHeader: string | undefined
): Promise<UserAuthResult> {
  if (!authHeader) {
    return { ok: false, status: 401, error: 'Google sign-in is required.' };
  }

  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  const token = match?.[1];
  if (!token) {
    return { ok: false, status: 401, error: 'Invalid authentication token format.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Malformed ID token.' };
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  let header: DecodedJwtHeader;
  let payload: DecodedFirebasePayload;
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8')) as DecodedJwtHeader;
    payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as DecodedFirebasePayload;
  } catch {
    return { ok: false, status: 401, error: 'Could not decode authentication token.' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false, status: 401, error: 'Unsupported token algorithm.' };
  }

  let certs: Record<string, string>;
  try {
    certs = await getGooglePublicCerts();
  } catch {
    return { ok: false, status: 401, error: 'Unable to verify Google signature right now.' };
  }

  const pemCert = certs[header.kid];
  if (!pemCert) {
    return { ok: false, status: 401, error: 'Unrecognized Google signing key.' };
  }

  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signatureBytes = Buffer.from(encodedSignature, 'base64url');

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(signingInput);
    verifier.end();
    signatureValid = verifier.verify(pemCert, signatureBytes);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return { ok: false, status: 401, error: 'Invalid token signature.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== expectedIssuer ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return { ok: false, status: 401, error: 'Authentication token expired or invalid for this app.' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  const fallbackName = email ? email.split('@')[0] : 'User';

  return {
    ok: true,
    user: {
      uid: payload.sub,
      email,
      emailVerified,
      name:
        typeof payload.name === 'string' && payload.name.trim()
          ? payload.name.trim()
          : fallbackName,
    },
  };
}

/**
 * Cryptographically verifies a Firebase Google Sign-In ID Token and enforces
 * that the caller is the verified site owner.
 */
export async function verifyAdminAuthorizationHeader(
  authHeader: string | undefined
): Promise<AdminAuthResult> {
  const userResult = await verifyFirebaseUserAuthorizationHeader(authHeader);
  if (!userResult.ok) {
    return userResult;
  }

  if (!userResult.user.emailVerified || userResult.user.email !== OWNER_ADMIN_EMAIL) {
    return {
      ok: false,
      status: 403,
      error: 'Admin panel access is restricted exclusively to the website owner.',
    };
  }

  return {
    ok: true,
    admin: {
      uid: userResult.user.uid,
      email: userResult.user.email,
      name: userResult.user.name || 'Admin',
    },
  };
}
