/**
 * Privileged CLI script to bootstrap or promote an Administrator account in Firebase.
 * Run with GOOGLE_APPLICATION_CREDENTIALS pointing to a Firebase service account JSON:
 *   npx ts-node src/scripts/seedAdmin.ts --email admin@institution.edu --password "StrongPassword123!" --name "Dr. Ananya Rao"
 */
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

async function main() {
  const email = getArg('--email');
  const password = getArg('--password');
  const fullName = getArg('--name') ?? 'PROCTORA Administrator';
  const department = getArg('--department') ?? 'Examination Cell';

  if (!email) {
    console.error('Usage: npx ts-node src/scripts/seedAdmin.ts --email <email> [--password <password>] [--name <fullName>]');
    process.exit(1);
  }

  let userRecord: admin.auth.UserRecord;
  try {
    userRecord = await admin.auth().getUserByEmail(email);
    console.log(`Found existing user: ${userRecord.uid}`);
    if (password) {
      userRecord = await admin.auth().updateUser(userRecord.uid, {
        password,
        displayName: fullName,
        emailVerified: true,
      });
      console.log(`Updated password for existing user: ${userRecord.uid}`);
    }
  } catch {
    if (!password) {
      console.error('User does not exist yet; --password is required to create the administrator account.');
      process.exit(1);
    }
    userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: true,
    });
    console.log(`Created new Firebase Auth user: ${userRecord.uid}`);
  }

  await admin.auth().setCustomUserClaims(userRecord.uid, { role: 'admin' });

  await admin.firestore().collection('users').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      fullName,
      email,
      studentId: 'ADMIN-001',
      department,
      role: 'admin',
      accountStatus: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await admin.firestore().collection('auditLogs').add({
    actorUid: 'cli-bootstrap',
    actorRole: 'system',
    action: 'ADMIN_BOOTSTRAPPED',
    targetType: 'user',
    targetId: userRecord.uid,
    metadata: { email },
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  console.log(`Successfully granted PROCTORA admin role to ${email} (${userRecord.uid}).`);
}

main().catch((err) => {
  console.error('Admin bootstrap failed:', err);
  process.exit(1);
});
