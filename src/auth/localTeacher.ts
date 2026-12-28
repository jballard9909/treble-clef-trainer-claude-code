import { supabase } from '../lib/supabase';

/**
 * Local Supabase has no Google sign-in, so `npm run dev:local` uses a test
 * teacher from .env.localdb instead, created the first time it's needed.
 */
export async function signInLocalTeacher(): Promise<void> {
  const email = import.meta.env.VITE_LOCAL_TEACHER_EMAIL;
  const password = import.meta.env.VITE_LOCAL_TEACHER_PASSWORD;
  if (!email || !password) {
    throw new Error('Set VITE_LOCAL_TEACHER_EMAIL and VITE_LOCAL_TEACHER_PASSWORD in .env.localdb');
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return;

  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: 'Test Teacher' } },
  });
  if (signUpError) throw signUpError;
}
