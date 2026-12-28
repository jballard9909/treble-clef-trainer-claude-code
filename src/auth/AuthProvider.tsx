import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/models';
import { signInLocalTeacher } from './localTeacher';
import { AuthContext, type AuthState } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Initial session + auth-change subscription. Subscribe and unsubscribe in the
  // same effect so StrictMode's double-invoke can't leak a listener.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const isAnonymous = session?.user?.is_anonymous ?? false;

  // Students have no profile row, so only look one up for Google users.
  const profileUserId = isAnonymous ? undefined : session?.user?.id;

  // Load the profile row for the current user. One delayed retry covers the race
  // where the sign-up trigger hasn't committed the row yet on first sign-in.
  useEffect(() => {
    const userId = profileUserId;
    let cancelled = false;

    async function load(attempt: number) {
      if (!userId) {
        setProfile(null);
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (cancelled) return;

      if (data) {
        setProfile(data);
      } else if (attempt === 0) {
        setTimeout(() => {
          if (!cancelled) void load(1);
        }, 1000);
      } else {
        setProfile(null);
      }
    }

    void load(0);

    return () => {
      cancelled = true;
    };
  }, [profileUserId]);

  const signIn = useCallback(async () => {
    if (import.meta.env.MODE === 'localdb') {
      await signInLocalTeacher();
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const ensureStudentSession = useCallback(async () => {
    const { data: existing } = await supabase.auth.getSession();
    if (existing.session) return existing.session.user;

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    if (!data.user) throw new Error('Anonymous sign-in returned no user');
    return data.user;
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isAnonymous,
      signIn,
      signOut,
      ensureStudentSession,
    }),
    [session, profile, loading, isAnonymous, signIn, signOut, ensureStudentSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
