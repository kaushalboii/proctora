import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { auth, db, FieldValue } from '../utils/firebase';
import { requireAuth, requireAdmin, enforceRateLimit } from '../utils/auth';
import { writeAuditLog } from '../utils/audit';

const initProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  studentId: z.string().trim().min(2).max(40),
  department: z.string().trim().min(2).max(80),
});

const assignRoleSchema = z.object({
  targetUid: z.string().trim().min(1),
  role: z.enum(['student', 'admin']),
});

const updateStatusSchema = z.object({
  targetUid: z.string().trim().min(1),
  accountStatus: z.enum(['active', 'inactive', 'suspended']),
});

export const initializeUserProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  await enforceRateLimit(uid, 'initializeUserProfile', 10);

  const parsed = initProfileSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid profile data.', parsed.error.flatten());
  }

  const { fullName, email, studentId, department } = parsed.data;
  const userRef = db.collection('users').doc(uid);
  const existing = await userRef.get();

  if (existing.exists) {
    return {
      ok: true,
      profile: existing.data(),
    };
  }

  // Enforce student role only on self-registration
  await auth.setCustomUserClaims(uid, { role: 'student' });

  const profileData = {
    uid,
    fullName,
    email,
    studentId,
    department,
    role: 'student',
    accountStatus: 'active',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await userRef.set(profileData);
  await writeAuditLog({
    actorUid: uid,
    actorRole: 'student',
    action: 'USER_PROFILE_INITIALIZED',
    targetType: 'user',
    targetId: uid,
    metadata: { department, studentId },
  });

  return { ok: true, uid, role: 'student' };
});

export const assignUserRole = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = assignRoleSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid role assignment payload.');
  }

  const { targetUid, role } = parsed.data;
  const targetRef = db.collection('users').doc(targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new HttpsError('not-found', 'Target user does not exist.');
  }

  await auth.setCustomUserClaims(targetUid, { role });
  await targetRef.update({
    role,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'USER_ROLE_ASSIGNED',
    targetType: 'user',
    targetId: targetUid,
    metadata: { newRole: role },
  });

  return { ok: true, targetUid, role };
});

export const updateAccountStatus = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = updateStatusSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid status payload.');
  }

  const { targetUid, accountStatus } = parsed.data;
  if (targetUid === adminCtx.uid && accountStatus !== 'active') {
    throw new HttpsError('failed-precondition', 'Administrators cannot deactivate their own account.');
  }

  const targetRef = db.collection('users').doc(targetUid);
  const snap = await targetRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'User account not found.');
  }

  await auth.updateUser(targetUid, { disabled: accountStatus !== 'active' });
  await targetRef.update({
    accountStatus,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'ACCOUNT_STATUS_UPDATED',
    targetType: 'user',
    targetId: targetUid,
    metadata: { accountStatus },
  });

  return { ok: true, targetUid, accountStatus };
});

export const verifyCallerRole = onCall(async (request) => {
  const ctx = await requireAuth(request);
  return { ok: true, uid: ctx.uid, role: ctx.role };
});
