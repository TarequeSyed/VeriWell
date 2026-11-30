import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInAnonymously,
  signInWithPopup,
  signInWithCredential,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from 'firebase/auth';
import { app } from './config';
import { isCapacitorNative, nativeGoogleSignInIdToken, nativeSignOut } from '@/lib/capacitorBridge';

// Unified user interface compatible with both live Firebase users and resilient offline/demo sessions
export interface AuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
  emailVerified?: boolean;
}

// Firebase Auth singleton
export const auth = getAuth(app);
try {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
} catch {}

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');
googleProvider.setCustomParameters({ prompt: 'select_account' });

const AUTH_USER_STORAGE_KEY = 'veriwell_auth_user';

export function getPersistedAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.uid && !parsed.isAnonymous) {
        return parsed;
      }
    }
  } catch {}
  return null;
}

export function persistAuthUser(user: AuthUser | User | null) {
  try {
    if (user && !user.isAnonymous) {
      const profile: AuthUser = {
        uid: user.uid,
        displayName: user.displayName || null,
        email: user.email || null,
        photoURL: user.photoURL || null,
        isAnonymous: false,
        emailVerified: user.emailVerified ?? false,
      };
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
  } catch {}
}

export function clearPersistedAuthUser() {
  try {
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    localStorage.removeItem('veriwell_view_mode');
  } catch {}
}

// In-memory & local-storage resilient demo session state
let localDemoUser: AuthUser | null = null;
const authSubscribers: Set<(user: AuthUser | null) => void> = new Set();

try {
  const cached = localStorage.getItem('veriwell_demo_session');
  if (cached) {
    localDemoUser = JSON.parse(cached);
  }
} catch {
  // Ignore local storage errors
}

function notifySubscribers(user: AuthUser | null) {
  authSubscribers.forEach((cb) => {
    try {
      cb(user);
    } catch (e) {
      console.warn('[VeriWell Auth] Subscriber notification error:', e);
    }
  });
}

export function setLocalDemoSession(user: AuthUser | null) {
  localDemoUser = user;
  try {
    if (user) {
      localStorage.setItem('veriwell_demo_session', JSON.stringify(user));
    } else {
      localStorage.removeItem('veriwell_demo_session');
    }
  } catch {}
  notifySubscribers(user);
}

/**
 * Ensure anonymous auth for baseline background sessions.
 * Gracefully activates a resilient local session if Firebase anonymous provider is not yet provisioned.
 * CRITICAL: Never overwrites an existing authenticated Google or Judge session!
 */
export async function ensureAnonymousAuth(): Promise<AuthUser> {
  if (auth.currentUser && !auth.currentUser.isAnonymous) return auth.currentUser;

  const persisted = getPersistedAuthUser();
  if (persisted && !persisted.isAnonymous) {
    return persisted;
  }

  // Wait for Firebase to finish reading persistent credentials from IndexedDB/localStorage
  if (typeof auth.authStateReady === 'function') {
    try {
      await auth.authStateReady();
      if (auth.currentUser) {
        if (!auth.currentUser.isAnonymous) {
          persistAuthUser(auth.currentUser);
        }
        return auth.currentUser;
      }
    } catch {}
  }

  if (auth.currentUser) return auth.currentUser;
  if (localDemoUser) return localDemoUser;

  try {
    const cred = await signInAnonymously(auth);
    setLocalDemoSession(null);
    return cred.user;
  } catch (err: any) {
    console.warn('[VeriWell Auth] Anonymous auth backend not provisioned (activating resilient session):', err);
    const fallbackUser: AuthUser = {
      uid: 'session-anon-' + Math.random().toString(36).substring(2, 9),
      displayName: 'Anonymous Guest',
      email: null,
      photoURL: null,
      isAnonymous: true,
      emailVerified: false,
    };
    setLocalDemoSession(fallbackUser);
    return fallbackUser;
  }
}

/**
 * Sign in using Google OAuth Popup
 */
export async function signInWithGoogle(): Promise<User> {
  try {
    let result;
    if (isCapacitorNative()) {
      const idToken = await nativeGoogleSignInIdToken();
      const credential = GoogleAuthProvider.credential(idToken);
      result = await signInWithCredential(auth, credential);
    } else {
      result = await signInWithPopup(auth, googleProvider);
    }
    // If displayName is missing, derive a clean display name from their Google email
    if (!result.user.displayName && result.user.email) {
      const emailPrefix = result.user.email.split('@')[0];
      const derivedName = emailPrefix
        .split(/[._-]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      try {
        await updateProfile(result.user, { displayName: derivedName });
      } catch {}
    }
    persistAuthUser(result.user);
    setLocalDemoSession(null);
    notifySubscribers(result.user);
    return result.user;
  } catch (err: any) {
    console.error('Google Sign-in Error:', err);
    throw err;
  }
}

/**
 * Check if an email matches the configured judge email in VITE_JUDGE_EMAIL.
 */
export function isAuthorizedJudgeEmail(email?: string | null): boolean {
  const allowed = (import.meta.env.VITE_JUDGE_EMAIL || '').trim().toLowerCase();
  if (!allowed || !email) return false;
  return email.trim().toLowerCase() === allowed;
}

/**
 * Authenticated Judge Sign-In using Firebase Email/Password Auth,
 * restricted strictly to the single judge email configured in VITE_JUDGE_EMAIL.
 */
export async function signInAsJudge(email: string, password: string): Promise<User> {
  const allowed = (import.meta.env.VITE_JUDGE_EMAIL || '').trim().toLowerCase();
  if (!allowed) {
    throw new Error('Judge Sign-In is not configured. Set VITE_JUDGE_EMAIL in .env.local.');
  }
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized !== allowed) {
    throw new Error('Unauthorized email. Only the designated hackathon judge account can sign in here.');
  }

  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (!isAuthorizedJudgeEmail(cred.user.email)) {
    await signOut(auth).catch(() => {});
    throw new Error('Unauthorized judge account.');
  }

  persistAuthUser(cred.user);
  setLocalDemoSession(null);
  notifySubscribers(cred.user);
  return cred.user;
}

/**
 * 1-Click Instant Demo Access for General Users / Patients
 * Attempts Firebase Anonymous Auth first; falls back seamlessly to a resilient Guest session
 * if backend provider is unprovisioned.
 */
export async function signInAsGuestDemo(): Promise<AuthUser> {
  try {
    let currentUser = auth.currentUser;
    if (!currentUser) {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
    }
    try {
      await updateProfile(currentUser, {
        displayName: 'Guest Patient (Demo)',
      });
    } catch {
      // Non-fatal if profile update fails on anon
    }
    setLocalDemoSession(null);
    return currentUser;
  } catch (err: any) {
    console.warn(
      '[VeriWell Auth] Firebase backend anonymous auth not yet enabled in Console. Activating resilient Guest Demo session:',
      err
    );
    const mockPatient: AuthUser = {
      uid: 'guest-patient-' + (auth.currentUser?.uid || 'patient-session'),
      displayName: 'Guest Patient (Demo)',
      email: null,
      photoURL: null,
      isAnonymous: true,
      emailVerified: false,
    };
    setLocalDemoSession(mockPatient);
    return mockPatient;
  }
}

/**
 * Sign out current user
 */
export async function signOutUser(): Promise<void> {
  clearPersistedAuthUser();
  setLocalDemoSession(null);
  try {
    if (isCapacitorNative()) {
      await nativeSignOut();
    }
    await signOut(auth);
  } catch {}
  notifySubscribers(null);
}

/**
 * Subscribe to auth changes (bridges both Firebase Auth and resilient Demo sessions)
 */
export function subscribeToAuth(callback: (user: AuthUser | null) => void): () => void {
  authSubscribers.add(callback);

  // Send current active state immediately (check memory, persisted profile, or demo user)
  const initialUser = auth.currentUser || getPersistedAuthUser() || localDemoUser;
  callback(initialUser);

  if (typeof auth.authStateReady === 'function') {
    auth.authStateReady().then(() => {
      if (auth.currentUser) {
        if (!auth.currentUser.isAnonymous) {
          persistAuthUser(auth.currentUser);
        }
        notifySubscribers(auth.currentUser);
      } else {
        const persisted = getPersistedAuthUser();
        if (persisted && !persisted.isAnonymous) {
          notifySubscribers(persisted);
        }
      }
    });
  }

  const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      if (!firebaseUser.isAnonymous) {
        persistAuthUser(firebaseUser);
      }
      setLocalDemoSession(null);
      notifySubscribers(firebaseUser);
    } else {
      const persisted = getPersistedAuthUser();
      if (persisted && !persisted.isAnonymous) {
        notifySubscribers(persisted);
      } else {
        notifySubscribers(localDemoUser);
      }
    }
  });

  return () => {
    authSubscribers.delete(callback);
    unsubscribe();
  };
}

/**
 * Get current user UID
 */
export function currentUid(): string | null {
  return auth.currentUser?.uid || localDemoUser?.uid || null;
}
