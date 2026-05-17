import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  clearDevUser,
  createDevUser,
  isDevAuthBypassEnabled,
  isRateLimitAuthError,
  loadDevUser,
  saveDevUser,
} from '../lib/devAuth';
import {
  setActivityStorageUser,
  syncActivitiesWithCloud,
} from '../storage/activityStorage';
import { discardSession } from '../services/recordingSession';
import { stopTracking } from '../services/locationTracking';

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  isDevBypass: boolean;
  sendMagicCode: (email: string) => Promise<void>;
  verifyMagicCode: (email: string, code: string) => Promise<void>;
  signInDev: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function bindUserData(user: User | null): Promise<void> {
  if (!user) {
    setActivityStorageUser(null);
    return;
  }
  setActivityStorageUser(user.id);
  try {
    await syncActivitiesWithCloud();
  } catch (e) {
    console.warn('[Run3D] cloud sync failed', e);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [devUser, setDevUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const devBypass = isDevAuthBypassEnabled();

  const applyDevUser = useCallback(async (user: User) => {
    setDevUser(user);
    await saveDevUser(user);
    await bindUserData(user);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const storedDev = devBypass ? await loadDevUser() : null;
        if (storedDev) {
          setDevUser(storedDev);
          setLoading(false);
          void bindUserData(storedDev);
          return;
        }

        if (!isSupabaseConfigured) {
          return;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[Run3D] getSession failed', error.message);
          return;
        }
        setSession(data.session);
        setLoading(false);
        void bindUserData(data.session?.user ?? null);
      } catch (e) {
        console.warn('[Run3D] auth init failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [devBypass]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void loadDevUser().then((stored) => {
        if (stored) return;
        setSession(nextSession);
        void bindUserData(nextSession?.user ?? null);
      });
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signInDev = useCallback(
    async (email: string) => {
      const user = createDevUser(email);
      await applyDevUser(user);
    },
    [applyDevUser],
  );

  const sendMagicCode = useCallback(
    async (email: string) => {
      const trimmed = email.trim().toLowerCase();
      if (!trimmed) throw new Error('Enter your email address.');

      if (devBypass) {
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { shouldCreateUser: true },
      });
      if (error) {
        if (isRateLimitAuthError(error.message)) {
          throw new Error(
            'Email rate limit hit. Use “Dev login” below or wait a few minutes.',
          );
        }
        throw new Error(error.message);
      }
    },
    [devBypass],
  );

  const verifyMagicCode = useCallback(
    async (email: string, code: string) => {
      const trimmedEmail = email.trim().toLowerCase();
      const token = code.trim().replace(/\s/g, '');
      if (!token) throw new Error('Enter the code from your email.');

      if (devBypass) {
        await signInDev(trimmedEmail);
        return;
      }

      const { error } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token,
        type: 'email',
      });
      if (error) throw new Error(error.message);
    },
    [devBypass, signInDev],
  );

  const signOut = useCallback(async () => {
    await stopTracking();
    await discardSession();
    setActivityStorageUser(null);

    if (devUser) {
      setDevUser(null);
      await clearDevUser();
      return;
    }

    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    setSession(null);
  }, [devUser]);

  const user = devUser ?? session?.user ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session: devUser ? null : session,
      loading,
      isConfigured: isSupabaseConfigured || devBypass,
      isDevBypass: devBypass,
      sendMagicCode,
      verifyMagicCode,
      signInDev,
      signOut,
    }),
    [
      user,
      devUser,
      session,
      loading,
      devBypass,
      sendMagicCode,
      verifyMagicCode,
      signInDev,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
