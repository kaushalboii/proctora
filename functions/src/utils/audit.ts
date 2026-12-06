import { db, FieldValue } from './firebase';

export interface AuditLogInput {
  actorUid: string;
  actorRole: 'admin' | 'student' | 'system';
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(input: AuditLogInput): Promise<string> {
  const ref = db.collection('auditLogs').doc();
  await ref.set({
    logId: ref.id,
    actorUid: input.actorUid,
    actorRole: input.actorRole,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}
