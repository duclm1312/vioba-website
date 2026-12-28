'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { getAdminProfile } from '@/lib/admin-firestore';
import { getFirebaseAuth } from '@/lib/firebase-client';
import type { AdminUserDoc } from '@/types/cms';

interface AdminAuthContextValue {
  user: User | null;
  adminProfile: AdminUserDoc | null;
  loading: boolean;
  authError: string | null;
  permissionError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  clearErrors: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Auth settings.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  useEffect(() => {
    let auth;
    try {
      auth = getFirebaseAuth();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Firebase client configuration is missing.',
      );
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setAuthError(null);
      setPermissionError(null);

      if (!nextUser) {
        setUser(null);
        setAdminProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setUser(nextUser);

      try {
        const profile = await getAdminProfile(nextUser.uid);
        if (!profile) {
          setAdminProfile(null);
          setPermissionError(
            'Your account is signed in, but no matching admin record was found in Firestore collection "admins".',
          );
        } else {
          setAdminProfile(profile);
        }
      } catch (err) {
        setAdminProfile(null);
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';

        if (code === 'permission-denied') {
          setPermissionError(
            'Firestore denied access to admins/{uid}. Make sure firestore.rules is deployed to project vioba-org and your UID exists in the admins collection.',
          );
        } else {
          setPermissionError(
            err instanceof Error
              ? err.message
              : 'Failed to verify admin permissions in Firestore.',
          );
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      const message = 'Please enter a valid email address.';
      setAuthError(message);
      throw new Error(message);
    }

    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, trimmed);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      // Avoid revealing whether an email is registered in Firebase Auth
      if (code === 'auth/user-not-found') {
        return;
      }
      const message = formatAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setPermissionError(null);
    const auth = getFirebaseAuth();
    await signOut(auth);
  }, []);

  const clearErrors = useCallback(() => {
    setAuthError(null);
    setPermissionError(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        adminProfile,
        loading,
        authError,
        permissionError,
        signInWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        signOutUser,
        clearErrors,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider.');
  }
  return ctx;
}
