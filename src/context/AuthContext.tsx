import React, { createContext, useCallback, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, firebaseConfigError, isFirebaseConfigured } from '../lib/firebase';

export interface FirestoreUserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AuthContextValue {
  user: User | null;
  userProfile: FirestoreUserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  configError: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (patch: { fullName?: string; photoURL?: string }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled in Firebase Console (Authentication → Sign-in method).';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

async function fetchOrCreateUserDoc(firebaseUser: User): Promise<FirestoreUserProfile> {
  if (!db) {
    return {
      uid: firebaseUser.uid,
      fullName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'TaskFlow User',
      email: firebaseUser.email ?? '',
      photoURL: firebaseUser.photoURL ?? '',
      createdAt: null,
      updatedAt: null,
    };
  }

  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const data = snap.data() as Partial<FirestoreUserProfile>;
    return {
      uid: data.uid ?? firebaseUser.uid,
      fullName: data.fullName ?? firebaseUser.displayName ?? 'TaskFlow User',
      email: data.email ?? firebaseUser.email ?? '',
      photoURL: data.photoURL ?? firebaseUser.photoURL ?? '',
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  }

  const newProfile: FirestoreUserProfile = {
    uid: firebaseUser.uid,
    fullName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'TaskFlow User',
    email: firebaseUser.email ?? '',
    photoURL: firebaseUser.photoURL ?? '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, newProfile);
  return newProfile;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<FirestoreUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const profile = await fetchOrCreateUserDoc(firebaseUser);
          setUserProfile(profile);
        } catch (err) {
          console.error('[AuthContext] Failed to load Firestore user profile:', err);
          setUserProfile({
            uid: firebaseUser.uid,
            fullName: firebaseUser.displayName ?? 'TaskFlow User',
            email: firebaseUser.email ?? '',
            photoURL: firebaseUser.photoURL ?? '',
            createdAt: null,
            updatedAt: null,
          });
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const ensureConfigured = useCallback(() => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(firebaseConfigError ?? 'Firebase is not configured.');
    }
    return auth;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const firebaseAuth = ensureConfigured();
      try {
        await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [ensureConfigured],
  );

  const loginWithGoogle = useCallback(async () => {
    const firebaseAuth = ensureConfigured();
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(firebaseAuth, provider);
      const profile = await fetchOrCreateUserDoc(credential.user);
      setUserProfile(profile);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, [ensureConfigured]);

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const firebaseAuth = ensureConfigured();
      try {
        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim();
        const credential = await createUserWithEmailAndPassword(
          firebaseAuth,
          trimmedEmail,
          password,
        );

        await updateFirebaseAuthProfile(credential.user, {
          displayName: trimmedName,
        });

        const profilePayload: FirestoreUserProfile = {
          uid: credential.user.uid,
          fullName: trimmedName,
          email: trimmedEmail,
          photoURL: credential.user.photoURL ?? '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        if (db) {
          await setDoc(doc(db, 'users', credential.user.uid), profilePayload);
        }

        setUserProfile(profilePayload);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [ensureConfigured],
  );

  const logout = useCallback(async () => {
    const firebaseAuth = ensureConfigured();
    try {
      await signOut(firebaseAuth);
      setUser(null);
      setUserProfile(null);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, [ensureConfigured]);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      const firebaseAuth = ensureConfigured();
      try {
        await sendPasswordResetEmail(firebaseAuth, email.trim());
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [ensureConfigured],
  );

  const updateUserProfile = useCallback(
    async (patch: { fullName?: string; photoURL?: string }) => {
      const firebaseAuth = ensureConfigured();
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser) {
        throw new Error('You must be signed in to update your profile.');
      }

      const nextName = patch.fullName !== undefined ? patch.fullName.trim() : userProfile?.fullName ?? currentUser.displayName ?? '';
      const nextPhoto = patch.photoURL !== undefined ? patch.photoURL.trim() : userProfile?.photoURL ?? currentUser.photoURL ?? '';

      await updateFirebaseAuthProfile(currentUser, {
        displayName: nextName,
        photoURL: nextPhoto || null,
      });

      if (db) {
        const userRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userRef, {
          fullName: nextName,
          photoURL: nextPhoto,
          updatedAt: serverTimestamp(),
        });
      }

      setUserProfile((prev) => ({
        uid: currentUser.uid,
        fullName: nextName,
        email: prev?.email ?? currentUser.email ?? '',
        photoURL: nextPhoto,
        createdAt: prev?.createdAt ?? null,
        updatedAt: new Date().toISOString(),
      }));
    },
    [ensureConfigured, userProfile],
  );

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) return;
    const profile = await fetchOrCreateUserDoc(auth.currentUser);
    setUserProfile(profile);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth?.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        isConfigured: isFirebaseConfigured,
        configError: firebaseConfigError,
        login,
        loginWithGoogle,
        register,
        logout,
        sendPasswordReset,
        updateUserProfile,
        refreshProfile,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
