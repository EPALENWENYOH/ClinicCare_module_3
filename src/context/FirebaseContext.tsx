import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  isUserBootstrappedAdmin,
  subscribeToSyncStatus,
  type SyncStatus,
  testConnection,
} from '../firebase/firebaseConfig';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdminUser: boolean;
  authError: string | null;
  syncStatus: SyncStatus;
  reportPendingWrites: (pending: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    hasPendingWrites: false,
    lastSyncedAt: null,
  });

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      },
      (err) => {
        setAuthError(err.message);
        setAuthReady(true);
      }
    );

    const unsubSync = subscribeToSyncStatus((next) => {
      setSyncStatus((prev) => ({
        isOnline: next.isOnline,
        hasPendingWrites: next.hasPendingWrites || prev.hasPendingWrites,
        lastSyncedAt: next.lastSyncedAt ?? prev.lastSyncedAt,
      }));
    });

    return () => {
      unsubAuth();
      unsubSync();
    };
  }, []);

  const reportPendingWrites = useCallback((pending: boolean) => {
    setSyncStatus((prev) =>
      prev.hasPendingWrites === pending
        ? prev
        : { ...prev, hasPendingWrites: pending }
    );
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Google Sign-In failed.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const isAdminUser = isUserBootstrappedAdmin(
    user?.email,
    user?.emailVerified
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdminUser,
        authError,
        syncStatus,
        reportPendingWrites,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used within FirebaseProvider');
  }
  return ctx;
}
