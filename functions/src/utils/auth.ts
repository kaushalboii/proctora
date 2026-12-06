import { HttpsError, CallableRequest } from 'firebase-functions/v2/https';
import { db, FieldValue, Timestamp } from './firebase';

export interface AuthContext {
  uid: string;
  email: string;
  role: 'admin' | 'student';
}

export async function requireAuth(request: CallableRequest): Promise<AuthContext> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required to access this resource.');
  }

  const uid = request.auth.uid;
  const userSnap = await db.collection('users').doc(uid).get();
  if (userSnap.exists) {
    const data = userSnap.data();
    if (data?.accountStatus && data.accountStatus !== 'active') {
      throw new HttpsError('permission-denied', 'Your account is currently inactive or suspended.');
    }
  }

  const tokenRole = request.auth.token.role === 'admin' ? 'admin' : 'student';
  return {
    uid,
    email: request.auth.token.email ?? '',
    role: tokenRole,
  };
}

export async function requireAdmin(request: CallableRequest): Promise<AuthContext> {
  const ctx = await requireAuth(request);
  if (ctx.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Administrator privileges are required.');
  }

  const userSnap = await db.collection('users').doc(ctx.uid).get();
  if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Administrator record verification failed.');
  }

  return ctx;
}

export async function enforceRateLimit(
  uid: string,
  action: string,
  maxRequestsPerMinute = 60
): Promise<void> {
  const nowMs = Date.now();
  const windowBucket = Math.floor(nowMs / 60000);
  const docId = `${uid}_${action}_${windowBucket}`;
  const ref = db.collection('_rateLimits').doc(docId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists ? (snap.data()?.count as number) ?? 0 : 0;
    if (current >= maxRequestsPerMinute) {
      throw new HttpsError(
        'resource-exhausted',
        'Too many requests. Please wait a moment before retrying.'
      );
    }
    tx.set(
      ref,
      {
        uid,
        action,
        count: current + 1,
        expiresAt: Timestamp.fromMillis(nowMs + 120000),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}
