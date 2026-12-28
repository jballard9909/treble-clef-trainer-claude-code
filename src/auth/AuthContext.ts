import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../lib/models';

export interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  /** True for students, who have a session but no account. */
  isAnonymous: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Returns the current user, starting an account-free session if there isn't one. */
  ensureStudentSession: () => Promise<User>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return ctx;
}
