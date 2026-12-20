import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getFirebase, isFirebaseConfigured, withTimeout } from "../lib/firebase";
import { isDemoSession, setDemoSession } from "./demoSession";
import { notifyChange } from "./mallStore";

/*
 * Admin access.
 * - Real administrators sign in with Firebase Authentication (email and
 *   password). An account counts as an administrator only if a document with
 *   its uid exists in the `admins` collection; Firestore rules enforce the
 *   same check on every write (see firestore.rules).
 * - Visitors can open a demo session that works on a private local copy of
 *   the sample data and never touches Firestore.
 */

const AuthContext = createContext(null);

const DEMO_ADMIN = { kind: "demo", name: "Demo administrator", email: null };

const AUTH_ERRORS = {
  "auth/invalid-credential": "That email and password don't match an account.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes, then try again.",
  "auth/network-request-failed": "Couldn't reach the sign-in service. Check your connection.",
};

async function resolveAdmin(user) {
  const { db, firestore } = await getFirebase();
  const snap = await withTimeout(firestore.getDoc(firestore.doc(db, "admins", user.uid)));
  if (!snap.exists()) return null;
  const data = snap.data() || {};
  return {
    kind: "firebase",
    uid: user.uid,
    email: user.email,
    name: data.name || user.displayName || user.email,
  };
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() =>
    isDemoSession()
      ? { status: "signedIn", admin: DEMO_ADMIN }
      : { status: isFirebaseConfigured ? "loading" : "signedOut", admin: null }
  );

  useEffect(() => {
    if (!isFirebaseConfigured || isDemoSession()) return undefined;
    let unsubscribe = () => {};
    let cancelled = false;

    getFirebase()
      .then(({ auth, authSdk }) => {
        if (cancelled) return;
        unsubscribe = authSdk.onAuthStateChanged(auth, async (user) => {
          if (isDemoSession()) return;
          if (!user) {
            setState({ status: "signedOut", admin: null });
            return;
          }
          try {
            const admin = await resolveAdmin(user);
            if (admin) {
              setState({ status: "signedIn", admin });
            } else {
              await authSdk.signOut(auth);
              setState({ status: "signedOut", admin: null, denied: true });
            }
          } catch {
            setState({ status: "signedOut", admin: null });
          }
        });
      })
      .catch(() => setState({ status: "signedOut", admin: null }));

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { auth, authSdk } = await getFirebase();
    try {
      const credential = await authSdk.signInWithEmailAndPassword(auth, email, password);
      const admin = await resolveAdmin(credential.user);
      if (!admin) {
        await authSdk.signOut(auth);
        const error = new Error("This account isn't set up as a Vista Square administrator.");
        error.code = "not-admin";
        throw error;
      }
      setState({ status: "signedIn", admin });
      return admin;
    } catch (error) {
      if (error.code === "not-admin") throw error;
      throw new Error(AUTH_ERRORS[error.code] || "Sign-in failed. Please try again.");
    }
  }, []);

  const startDemo = useCallback(() => {
    setDemoSession(true);
    setState({ status: "signedIn", admin: DEMO_ADMIN });
    notifyChange();
  }, []);

  const signOut = useCallback(async () => {
    if (isDemoSession()) {
      setDemoSession(false);
      setState({ status: "signedOut", admin: null });
      notifyChange();
      return;
    }
    if (isFirebaseConfigured) {
      const { auth, authSdk } = await getFirebase();
      await authSdk.signOut(auth);
    }
    setState({ status: "signedOut", admin: null });
  }, []);

  const value = useMemo(
    () => ({ ...state, signIn, startDemo, signOut, canUseFirebaseAuth: isFirebaseConfigured }),
    [state, signIn, startDemo, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
}
