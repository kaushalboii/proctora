import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, useEmulators } from '@/services/firebase/config';
import { authService, LoginPayload, RegisterPayload } from '@/services/auth/authService';
import { UserProfile } from '@/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  backendMode: 'firebase' | 'emulator' | 'demo';
  login: (payload: LoginPayload) => Promise<UserProfile>;
  loginWithGoogle: (opts?: { rememberSession?: boolean; expectedRole?: 'admin' | 'student' }) => Promise<UserProfile>;
  registerStudent: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const backendMode: 'firebase' | 'emulator' | 'demo' = isFirebaseConfigured
    ? useEmulators
      ? 'emulator'
      : 'firebase'
    : 'demo';

  const loadFirebaseProfile = useCallback(async (uid: string, emailVerified: boolean) => {
    if (!db || !auth?.currentUser) return null;
    const tokenRes = await auth.currentUser.getIdTokenResult();
    const claimRole = tokenRes.claims.role === 'admin' ? 'admin' : 'student';
    let snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      if (claimRole === 'admin') return null;
      const email = auth.currentUser.email ?? '';
      const fallbackName = auth.currentUser.displayName || email.split('@')[0] || 'Student';
      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName: fallbackName,
        email,
        studentId: `STU-${uid.slice(0, 6).toUpperCase()}`,
        department: 'Computer Science',
        role: 'student',
        accountStatus: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
    }
    const data = snap.data();
    const role = claimRole === 'admin' && data.role === 'admin' ? 'admin' : 'student';
    return {
      uid,
      fullName: data.fullName,
      email: data.email,
      studentId: data.studentId,
      department: data.department,
      role,
      accountStatus: data.accountStatus,
      emailVerified,
      createdAt:
        typeof data.createdAt?.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString(),
      updatedAt:
        typeof data.updatedAt?.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : new Date().toISOString(),
    } as UserProfile;
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        try {
          const profile = await loadFirebaseProfile(fbUser.uid, fbUser.emailVerified);
          setUser(profile);
        } catch {
          setUser(null);
        } finally {
          setLoading(false);
        }
      });
      return () => unsub();
    }

    authService
      .getCurrentDemoUser()
      .then((demoUser) => setUser(demoUser))
      .finally(() => setLoading(false));
  }, [loadFirebaseProfile]);

  const login = useCallback(async (payload: LoginPayload) => {
    const profile = await authService.login(payload);
    setUser(profile);
    return profile;
  }, []);

  const loginWithGoogle = useCallback(
    async (opts?: { rememberSession?: boolean; expectedRole?: 'admin' | 'student' }) => {
      const profile = await authService.loginWithGoogle(opts);
      setUser(profile);
      return profile;
    },
    []
  );

  const registerStudent = useCallback(async (payload: RegisterPayload) => {
    const profile = await authService.registerStudent(payload);
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      const profile = await loadFirebaseProfile(
        auth.currentUser.uid,
        auth.currentUser.emailVerified
      );
      setUser(profile);
      return;
    }
    const demoUser = await authService.getCurrentDemoUser();
    setUser(demoUser);
  }, [loadFirebaseProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        backendMode,
        login,
        loginWithGoogle,
        registerStudent,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
