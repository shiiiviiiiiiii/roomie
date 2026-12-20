import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, updateProfile, signOut, sendPasswordResetEmail,
} from 'firebase/auth';
import { api } from '../lib/api';
import { auth, googleProvider } from '../lib/firebase';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function friendlyAuthError(err) {
  const code = err && err.code ? err.code : '';
  if (code === 'auth/email-already-in-use') return 'An account with this email already exists';
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return 'Invalid email or password';
  }
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters';
  if (code === 'auth/invalid-email') return 'Enter a valid email address';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled';
  }
  if (code === 'auth/network-request-failed') return 'Network error — check your connection and try again';
  return (err && err.message) || 'Something went wrong';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the server profile (name, role, …) for the signed-in Firebase user.
  // The server provisions the users/{uid} document on the first call.
  const refreshProfile = useCallback(async () => {
    if (!auth || !auth.currentUser) { setUser(null); return null; }
    const { user: profile } = await api('/api/auth/me');
    setUser(profile);
    return profile;
  }, []);

  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) { setUser(null); setLoading(false); return; }
      refreshProfile().catch(() => setUser(null)).finally(() => setLoading(false));
    });
    return unsub;
  }, [refreshProfile]);

  const login = async (email, password) => {
    if (!auth) throw new Error('Sign-in is not configured yet');
    try {
      await signInWithEmailAndPassword(auth, String(email).trim(), password);
      return await refreshProfile();
    } catch (e) { throw new Error(friendlyAuthError(e)); }
  };

  const signup = async ({ name, email, password, phone, occupation, gender }) => {
    if (!auth) throw new Error('Sign-up is not configured yet');
    try {
      const cred = await createUserWithEmailAndPassword(auth, String(email).trim(), password);
      const displayName = String(name || '').trim();
      if (displayName) {
        await updateProfile(cred.user, { displayName });
        // Force a fresh ID token so the displayName claim reaches the server.
        await cred.user.getIdToken(true);
      }
      await refreshProfile(); // provisions the server profile doc
      const { user: profile } = await api('/api/auth/me', {
        method: 'PATCH',
        body: {
          name: displayName || undefined,
          phone: phone ? String(phone).trim() : null,
          occupation: occupation ? String(occupation).trim() : null,
          gender: gender ? String(gender).trim() : null,
        },
      });
      setUser(profile);
      return profile;
    } catch (e) { throw new Error(friendlyAuthError(e)); }
  };

  const loginWithGoogle = async () => {
    if (!auth) throw new Error('Google sign-in is not configured yet');
    try {
      await signInWithPopup(auth, googleProvider);
      return await refreshProfile();
    } catch (e) { throw new Error(friendlyAuthError(e)); }
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Sign-in is not configured yet');
    try { await sendPasswordResetEmail(auth, String(email).trim()); }
    catch (e) { throw new Error(friendlyAuthError(e)); }
  };

  const logout = async () => {
    if (auth) await signOut(auth);
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, login, signup, loginWithGoogle, resetPassword, logout, setUser, refreshProfile }}>
      {children}
    </AuthCtx.Provider>
  );
}
