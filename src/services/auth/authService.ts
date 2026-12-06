import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions, isFirebaseConfigured, useCloudFunctions } from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import { UserProfile, UserRole } from '@/types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberSession?: boolean;
  expectedRole?: UserRole;
}

function mapFirebaseAuthError(err: unknown): Error {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return new Error('An account with this email address already exists.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error(
        'Invalid email address or password. If you previously signed in with Google for this email, use "Continue with Google" or reset your password via "Forgot password?".'
      );
    case 'auth/too-many-requests':
      return new Error('Too many failed attempts. Please try again later.');
    case 'auth/user-disabled':
      return new Error('This account has been deactivated. Contact an administrator.');
    case 'auth/weak-password':
      return new Error('Password does not meet security strength requirements.');
    case 'auth/popup-closed-by-user':
      return new Error('Google sign-in popup was closed before completing.');
    case 'auth/popup-blocked':
      return new Error('Popup was blocked by your browser. Please allow popups and try again.');
    case 'auth/operation-not-allowed':
      return new Error('Google Sign-In is not enabled yet in Firebase Console.');
    default:
      return err instanceof Error ? err : new Error('Authentication failed.');
  }
}

function normalizeTimestamp(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export const authService = {
  async registerStudent(payload: RegisterPayload): Promise<UserProfile> {
    if (isFirebaseConfigured && auth && db) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);

        if (useCloudFunctions && functions) {
          await updateProfile(cred.user, { displayName: payload.fullName }).catch(() => {});
          const initFn = httpsCallable(functions, 'initializeUserProfile');
          await initFn({
            fullName: payload.fullName,
            email: payload.email,
            studentId: payload.studentId,
            department: payload.department,
          });
          await cred.user.getIdToken(true);
        } else {
          // Free Spark Plan path: initialize student doc immediately (rules enforce role == 'student')
          await setDoc(doc(db, 'users', cred.user.uid), {
            uid: cred.user.uid,
            fullName: payload.fullName,
            email: payload.email,
            studentId: payload.studentId,
            department: payload.department,
            role: 'student',
            accountStatus: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await updateProfile(cred.user, { displayName: payload.fullName }).catch(() => {});
          await addDoc(collection(db, 'auditLogs'), {
            actorUid: cred.user.uid,
            actorRole: 'student',
            action: 'USER_PROFILE_INITIALIZED',
            targetType: 'user',
            targetId: cred.user.uid,
            metadata: { department: payload.department, studentId: payload.studentId },
            createdAt: serverTimestamp(),
          }).catch(() => {});
        }

        await sendEmailVerification(cred.user).catch(() => {});

        const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
        const d = userDoc.data() ?? {};
        return {
          uid: cred.user.uid,
          fullName: d.fullName ?? payload.fullName,
          email: d.email ?? payload.email,
          studentId: d.studentId ?? payload.studentId,
          department: d.department ?? payload.department,
          role: 'student',
          accountStatus: 'active',
          emailVerified: cred.user.emailVerified,
          createdAt: normalizeTimestamp(d.createdAt),
          updatedAt: normalizeTimestamp(d.updatedAt),
        };
      } catch (err) {
        throw mapFirebaseAuthError(err);
      }
    }

    // Demo Sandbox implementation
    const state = loadDemoState();
    const emailLower = payload.email.toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === emailLower)) {
      throw new Error('An account with this email address already exists.');
    }
    if (state.users.some((u) => u.studentId.toLowerCase() === payload.studentId.toLowerCase())) {
      throw new Error('This Student ID is already registered.');
    }

    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid: `student-${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      studentId: payload.studentId,
      department: payload.department,
      role: 'student',
      accountStatus: 'active',
      emailVerified: false,
      createdAt: now,
      updatedAt: now,
    };

    state.users.push(newProfile);
    state.passwords[payload.email] = payload.password;
    state.currentUserId = newProfile.uid;
    appendDemoAuditLog(state, {
      actorUid: newProfile.uid,
      actorRole: 'student',
      action: 'USER_PROFILE_INITIALIZED',
      targetType: 'user',
      targetId: newProfile.uid,
      metadata: { department: payload.department, studentId: payload.studentId },
    });
    saveDemoState(state);
    return newProfile;
  },

  async login(payload: LoginPayload): Promise<UserProfile> {
    if (isFirebaseConfigured && auth && db) {
      try {
        await setPersistence(
          auth,
          payload.rememberSession === false ? browserSessionPersistence : browserLocalPersistence
        );
        const cred = await signInWithEmailAndPassword(auth, payload.email, payload.password);
        const tokenRes = await cred.user.getIdTokenResult(true);
        const claimRole: UserRole = tokenRes.claims.role === 'admin' ? 'admin' : 'student';

        let userSnap = await getDoc(doc(db, 'users', cred.user.uid));
        if (!userSnap.exists()) {
          if (claimRole === 'admin') {
            await signOut(auth);
            throw new Error('Administrator Firestore profile missing. Run seed:admin.');
          }
          // Auto-initialize student profile for users created via Firebase Console
          const emailPrefix = (cred.user.email ?? 'student').split('@')[0];
          await setDoc(doc(db, 'users', cred.user.uid), {
            uid: cred.user.uid,
            fullName: cred.user.displayName || emailPrefix,
            email: cred.user.email ?? payload.email,
            studentId: `STU-${cred.user.uid.slice(0, 6).toUpperCase()}`,
            department: 'Computer Science',
            role: 'student',
            accountStatus: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          userSnap = await getDoc(doc(db, 'users', cred.user.uid));
        }

        const data = userSnap.data();
        if (!data) {
          await signOut(auth);
          throw new Error('User profile record not found.');
        }
        if (data.accountStatus !== 'active') {
          await signOut(auth);
          throw new Error('Your account is currently inactive or suspended.');
        }

        const verifiedRole: UserRole =
          claimRole === 'admin' && data.role === 'admin' ? 'admin' : 'student';

        if (payload.expectedRole === 'admin' && verifiedRole !== 'admin') {
          await signOut(auth);
          throw new Error('Unauthorized: Administrator privileges verified via backend claims are required.');
        }

        return {
          uid: cred.user.uid,
          fullName: data.fullName,
          email: data.email,
          studentId: data.studentId,
          department: data.department,
          role: verifiedRole,
          accountStatus: data.accountStatus,
          emailVerified: cred.user.emailVerified,
          createdAt: normalizeTimestamp(data.createdAt),
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      } catch (err) {
        throw mapFirebaseAuthError(err);
      }
    }

    // Demo Sandbox login
    const state = loadDemoState();
    const user = state.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (!user || state.passwords[user.email] !== payload.password) {
      throw new Error('Invalid email address or password.');
    }
    if (user.accountStatus !== 'active') {
      throw new Error('This account has been deactivated. Contact an administrator.');
    }
    if (payload.expectedRole === 'admin' && user.role !== 'admin') {
      throw new Error('Unauthorized: Administrator privileges are required for this portal.');
    }

    state.currentUserId = user.uid;
    saveDemoState(state);
    return user;
  },

  async loginWithGoogle(opts?: {
    rememberSession?: boolean;
    expectedRole?: UserRole;
  }): Promise<UserProfile> {
    if (isFirebaseConfigured && auth && db) {
      try {
        await setPersistence(
          auth,
          opts?.rememberSession === false ? browserSessionPersistence : browserLocalPersistence
        );
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const cred = await signInWithPopup(auth, provider);
        const tokenRes = await cred.user.getIdTokenResult(true);
        const claimRole: UserRole = tokenRes.claims.role === 'admin' ? 'admin' : 'student';

        let userSnap = await getDoc(doc(db, 'users', cred.user.uid));
        if (!userSnap.exists()) {
          if (claimRole === 'admin' || opts?.expectedRole === 'admin') {
            await signOut(auth);
            throw new Error(
              'Unauthorized: Administrator privileges verified via backend claims are required.'
            );
          }
          const email = cred.user.email ?? '';
          const emailPrefix = email.split('@')[0] || 'Student';
          await setDoc(doc(db, 'users', cred.user.uid), {
            uid: cred.user.uid,
            fullName: cred.user.displayName || emailPrefix,
            email,
            studentId: `STU-${cred.user.uid.slice(0, 6).toUpperCase()}`,
            department: 'Computer Science',
            role: 'student',
            accountStatus: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'auditLogs'), {
            actorUid: cred.user.uid,
            actorRole: 'student',
            action: 'USER_GOOGLE_REGISTERED',
            targetType: 'user',
            targetId: cred.user.uid,
            metadata: { email },
            createdAt: serverTimestamp(),
          }).catch(() => {});
          userSnap = await getDoc(doc(db, 'users', cred.user.uid));
        }

        const data = userSnap.data();
        if (!data) {
          await signOut(auth);
          throw new Error('User profile record not found.');
        }
        if (data.accountStatus !== 'active') {
          await signOut(auth);
          throw new Error('Your account is currently inactive or suspended.');
        }

        const verifiedRole: UserRole =
          claimRole === 'admin' && data.role === 'admin' ? 'admin' : 'student';

        if (opts?.expectedRole === 'admin' && verifiedRole !== 'admin') {
          await signOut(auth);
          throw new Error(
            'Unauthorized: Administrator privileges verified via backend claims are required.'
          );
        }

        return {
          uid: cred.user.uid,
          fullName: data.fullName,
          email: data.email,
          studentId: data.studentId,
          department: data.department,
          role: verifiedRole,
          accountStatus: data.accountStatus,
          emailVerified: cred.user.emailVerified,
          createdAt: normalizeTimestamp(data.createdAt),
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      } catch (err) {
        throw mapFirebaseAuthError(err);
      }
    }

    // Demo Sandbox fallback
    const state = loadDemoState();
    const targetRole = opts?.expectedRole ?? 'student';
    const user = state.users.find((u) => u.role === targetRole && u.accountStatus === 'active');
    if (!user) throw new Error('No active demo account available.');
    state.currentUserId = user.uid;
    saveDemoState(state);
    return user;
  },

  async logout(): Promise<void> {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      return;
    }
    const state = loadDemoState();
    state.currentUserId = null;
    saveDemoState(state);
  },

  async sendPasswordReset(email: string): Promise<void> {
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email);
        return;
      } catch (err) {
        throw mapFirebaseAuthError(err);
      }
    }
    const state = loadDemoState();
    const exists = state.users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!exists) {
      throw new Error('No account found with that email address.');
    }
  },

  async resendVerificationEmail(): Promise<void> {
    if (isFirebaseConfigured && auth?.currentUser) {
      await sendEmailVerification(auth.currentUser);
      return;
    }
    const state = loadDemoState();
    if (state.currentUserId) {
      const idx = state.users.findIndex((u) => u.uid === state.currentUserId);
      if (idx !== -1) {
        state.users[idx].emailVerified = true;
        saveDemoState(state);
      }
    }
  },

  async updateOwnProfile(uid: string, updates: { fullName: string; department: string }): Promise<UserProfile> {
    if (isFirebaseConfigured && auth?.currentUser && db) {
      await updateProfile(auth.currentUser, { displayName: updates.fullName });
      const ref = doc(db, 'users', uid);
      await updateDoc(ref, {
        fullName: updates.fullName,
        department: updates.department,
        updatedAt: serverTimestamp(),
      });
      const snap = await getDoc(ref);
      const data = snap.data()!;
      return {
        uid,
        fullName: data.fullName,
        email: data.email,
        studentId: data.studentId,
        department: data.department,
        role: data.role,
        accountStatus: data.accountStatus,
        emailVerified: auth.currentUser.emailVerified,
        createdAt: normalizeTimestamp(data.createdAt),
        updatedAt: normalizeTimestamp(data.updatedAt),
      };
    }

    const state = loadDemoState();
    const idx = state.users.findIndex((u) => u.uid === uid);
    if (idx === -1) throw new Error('User not found.');
    state.users[idx] = {
      ...state.users[idx],
      fullName: updates.fullName,
      department: updates.department,
      updatedAt: new Date().toISOString(),
    };
    saveDemoState(state);
    return state.users[idx];
  },

  async getCurrentDemoUser(): Promise<UserProfile | null> {
    const state = loadDemoState();
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.uid === state.currentUserId) ?? null;
  },
};
