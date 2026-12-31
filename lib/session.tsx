'use client';

import { attributionForSignup, rememberAccount } from '@/lib/attribution';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, IS_LIVE } from '@/lib/api';
import type { GradeCourse, PlanTier, UserProfile } from '@/types/birdBrains';

/**
 * Sign-in state.
 *
 * - Demo (no NEXT_PUBLIC_API_URL): nobody signs in, pages show the mock data.
 * - Live: Firebase email/password. The ID token is sent to the API on every call.
 * - NEXT_PUBLIC_AUTH_MODE=dev: for a locally running backend with BIRDBRAINS_AUTH=dev.
 *   Any email signs in, no password check. Never set this on a deployed site.
 */
const DEV_AUTH = process.env.NEXT_PUBLIC_AUTH_MODE === 'dev';
const DEV_KEY = 'birdbrains.devUid';
const DEMO_KEY = 'birdbrains.demo';

/** The old site-wide demo mode is retired (the sample views live on /how-it-works). Clear any leftover flag. */
function clearDemoFlag() {
  try {
    window.sessionStorage.removeItem(DEMO_KEY);
  } catch {
    /* storage blocked: nothing to clear */
  }
}

export interface NewProfile {
  role: 'student' | 'parent' | 'teacher';
  name: string;
  course?: GradeCourse;
  /** Students: "YYYY-MM". Checked once at sign-up and not kept. */
  birthMonth?: string;
  /** Ticked the Terms of Use box. */
  agreed: boolean;
}

interface SessionValue {
  /** True when this visitor uses the real API (a live build, not in demo mode). */
  live: boolean;
  /** Demo mode: sample data on a live build. Always true on a build with no API URL. */
  demo: boolean;
  setDemo: (on: boolean) => void;
  /** False until the first sign-in check has finished. */
  ready: boolean;
  signedIn: boolean;
  /** Null when signed out, or signed in but the profile has not been created yet. */
  profile: UserProfile | null;
  /** The student whose data the dashboards show: yourself, or the selected child. */
  activeStudentId: string | null;
  setActiveStudentId: (id: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  /** Email a link to set a new password. Resolves the same way whether or not the address has an account. */
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithMicrosoft: () => Promise<void>;
  signInWithSsoToken: (token: string) => Promise<void>;
  signUp: (email: string, password: string, profile: NewProfile) => Promise<void>;
  createProfile: (profile: NewProfile) => Promise<void>;
  linkChild: (code: string) => Promise<void>;
  /** Turn on a free month of Premium with a code. */
  startFreeMonth: (code: string) => Promise<void>;
  /** Parents: set up a child with no sign-in of their own, and show them on the dashboard. */
  addChild: (name: string, course: string) => Promise<void>;
  /** Testing accounts: switch view and plan without signing out. */
  setTesterView: (change: { role?: 'student' | 'parent' | 'teacher'; plan?: PlanTier }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Fetch the profile again (e.g. after Stripe Checkout changes the plan). */
  refreshProfile: () => Promise<void>;
  getToken: () => Promise<string>;
  /** Bumped after an upload finishes so dashboards refetch. */
  dataVersion: number;
  bumpData: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

async function firebaseAuth() {
  const [{ initializeApp, getApps }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  return { auth, instance: auth.getAuth(app) };
}

function friendlyAuthError(err: unknown): Error {
  const code = (err as { code?: string }).code ?? '';
  if (/invalid-credential|wrong-password|user-not-found/.test(code)) return new Error('Email or password is incorrect.');
  if (/email-already-in-use/.test(code)) return new Error('An account with that email already exists. Log in instead.');
  if (/weak-password/.test(code)) return new Error('Choose a password with at least 6 characters.');
  if (/invalid-email/.test(code)) return new Error('That email address does not look right.');
  if (/network-request-failed/.test(code)) return new Error('Could not connect. Check your internet and try again.');
  if (/too-many-requests/.test(code)) return new Error('Too many attempts. Wait a minute and try again.');
  return err instanceof Error ? err : new Error('Sign-in failed.');
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!IS_LIVE);
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [demoOn, setDemoOn] = useState(false);
  const devUid = useRef<string | null>(null);

  const getToken = useCallback(async () => {
    if (DEV_AUTH) {
      if (!devUid.current) throw new ApiError(401, 'Sign in required');
      return `dev:${devUid.current}`;
    }
    const { instance } = await firebaseAuth();
    if (!instance.currentUser) throw new ApiError(401, 'Sign in required');
    return instance.currentUser.getIdToken();
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      setProfile(await api.me(await getToken()));
    } catch (err) {
      // 403 = signed in, but no profile yet: the home page asks for the details.
      if (err instanceof ApiError && err.status === 403) setProfile(null);
      else throw err;
    }
  }, [getToken]);

  useEffect(() => {
    clearDemoFlag();
  }, []);

  useEffect(() => {
    if (profile) rememberAccount();
  }, [profile]);

  const setDemo = useCallback((on: boolean) => {
    setDemoOn(on);
    try {
      if (on) window.sessionStorage.setItem(DEMO_KEY, '1');
      else window.sessionStorage.removeItem(DEMO_KEY);
    } catch {
      /* storage blocked: demo lasts until reload */
    }
  }, []);

  useEffect(() => {
    if (!IS_LIVE) return;
    let unsubscribe = () => {};
    let cancelled = false;
    const settle = async (isSignedIn: boolean) => {
      if (cancelled) return;
      setSignedIn(isSignedIn);
      if (isSignedIn) await loadProfile().catch(() => setProfile(null));
      else setProfile(null);
      if (!cancelled) setReady(true);
    };
    // Signing in with a school LMS comes back as /#ssoToken=... (in the fragment, so
    // the token never reaches a server). Read it once and clear it from the address.
    const takeSsoToken = (): string | null => {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const token = hash.get('ssoToken');
      if (token) window.history.replaceState({}, '', window.location.pathname + window.location.search);
      return token;
    };
    if (DEV_AUTH) {
      const ssoToken = takeSsoToken();
      if (ssoToken && ssoToken.startsWith('dev:')) {
        devUid.current = ssoToken.slice(4);
        window.localStorage.setItem(DEV_KEY, devUid.current);
      } else {
        devUid.current = window.localStorage.getItem(DEV_KEY);
      }
      void settle(devUid.current !== null);
    } else {
      firebaseAuth()
        .then(async ({ auth, instance }) => {
          const ssoToken = takeSsoToken();
          if (ssoToken) await auth.signInWithCustomToken(instance, ssoToken).catch(() => {});
          unsubscribe = auth.onAuthStateChanged(instance, (user) => void settle(user !== null));
        })
        .catch(() => setReady(true));
    }
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadProfile]);

  const value = useMemo<SessionValue>(() => {
    const devSignIn = (email: string) => {
      devUid.current = email.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 64);
      window.localStorage.setItem(DEV_KEY, devUid.current);
      setSignedIn(true);
    };
    const createProfile = async (p: NewProfile) => {
      setProfile(await api.register(await getToken(), { ...p, attribution: attributionForSignup() }));
    };
    return {
      live: IS_LIVE && !demoOn,
      demo: !IS_LIVE || demoOn,
      setDemo,
      ready: ready || demoOn,
      signedIn,
      profile,
      activeStudentId: profile
        ? profile.role === 'student'
          ? (profile.studentId ?? null)
          : selectedChild && profile.childStudentIds.includes(selectedChild)
            ? selectedChild
            : (profile.childStudentIds[0] ?? null)
        : null,
      setActiveStudentId: setSelectedChild,
      signIn: async (email, password) => {
        if (DEV_AUTH) devSignIn(email);
        else {
          const { auth, instance } = await firebaseAuth();
          await auth.signInWithEmailAndPassword(instance, email, password).catch((e) => {
            throw friendlyAuthError(e);
          });
          setSignedIn(true);
        }
        await loadProfile();
      },
      resetPassword: async (email) => {
        if (DEV_AUTH) return;
        const { auth, instance } = await firebaseAuth();
        const codeOf = (e: unknown) => (e as { code?: string }).code ?? '';
        // Firebase's own page takes the new password, then offers a button back to the log-in form.
        await auth.sendPasswordResetEmail(instance, email, { url: `${window.location.origin}/dashboard#log-in` })
          // The button needs this domain on Firebase's authorized list. The email matters more than the button.
          .catch((e) => {
            if (/continue-uri/.test(codeOf(e))) return auth.sendPasswordResetEmail(instance, email);
            throw e;
          })
          .catch((e) => {
            // Never tell a stranger which addresses have accounts.
            if (!/user-not-found/.test(codeOf(e))) throw friendlyAuthError(e);
          });
      },
      signInWithGoogle: async () => {
        if (DEV_AUTH) devSignIn('google_sso_user');
        else {
          const { auth, instance } = await firebaseAuth();
          const provider = new auth.GoogleAuthProvider();
          // Always show Google's account chooser, so a second account (a sibling, a parent) can be picked
          // instead of silently reusing the account the phone is already signed in with.
          provider.setCustomParameters({ prompt: 'select_account' });
          await auth.signInWithPopup(instance, provider).catch((e) => {
            throw friendlyAuthError(e);
          });
          setSignedIn(true);
        }
        await loadProfile();
      },
      signInWithMicrosoft: async () => {
        if (DEV_AUTH) devSignIn('microsoft_sso_user');
        else {
          const { auth, instance } = await firebaseAuth();
          const provider = new auth.OAuthProvider('microsoft.com');
          provider.setCustomParameters({ prompt: 'select_account' }); // same: let a different account be chosen
          await auth.signInWithPopup(instance, provider).catch((e) => {
            throw friendlyAuthError(e);
          });
          setSignedIn(true);
        }
        await loadProfile();
      },
      signInWithSsoToken: async (token: string) => {
        if (DEV_AUTH) {
          devUid.current = token.startsWith('dev:') ? token.slice(4) : token;
          window.localStorage.setItem(DEV_KEY, devUid.current);
          setSignedIn(true);
        } else {
          const { auth, instance } = await firebaseAuth();
          await auth.signInWithCustomToken(instance, token).catch((e) => {
            throw friendlyAuthError(e);
          });
          setSignedIn(true);
        }
        await loadProfile();
      },
      signUp: async (email, password, p) => {
        if (DEV_AUTH) devSignIn(email);
        else {
          const { auth, instance } = await firebaseAuth();
          await auth.createUserWithEmailAndPassword(instance, email, password).catch((e) => {
            throw friendlyAuthError(e);
          });
          setSignedIn(true);
        }
        await createProfile(p);
      },
      createProfile,
      linkChild: async (code) => {
        setProfile(await api.linkChild(await getToken(), code));
      },
      startFreeMonth: async (code) => {
        setProfile(await api.startFreeMonth(await getToken(), code));
        setDataVersion((v) => v + 1); // the plan changed: dashboards refetch
      },
      addChild: async (name, course) => {
        const next = await api.addChild(await getToken(), name, course);
        setProfile(next);
        setSelectedChild(next.childStudentIds.at(-1) ?? null);
      },
      setTesterView: async (change) => {
        setProfile(await api.testerView(await getToken(), change));
        setDataVersion((v) => v + 1); // plan or role changed: dashboards refetch
      },
      refreshProfile: async () => {
        await loadProfile();
      },
      signOut: async () => {
        if (DEV_AUTH) {
          devUid.current = null;
          window.localStorage.removeItem(DEV_KEY);
        } else {
          const { auth, instance } = await firebaseAuth();
          await auth.signOut(instance);
        }
        setSignedIn(false);
        setProfile(null);
      },
      getToken,
      dataVersion,
      bumpData: () => setDataVersion((v) => v + 1),
    };
  }, [ready, signedIn, profile, selectedChild, dataVersion, getToken, loadProfile, demoOn, setDemo]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Everything inside sees sample data and no account, whoever is signed in. Used by the demo dashboard. */
export function DemoSessionProvider({ children }: { children: React.ReactNode }) {
  const outer = useSession();
  const value = useMemo<SessionValue>(
    () => ({ ...outer, live: false, demo: true, ready: true, signedIn: false, profile: null, activeStudentId: null }),
    [outer],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
