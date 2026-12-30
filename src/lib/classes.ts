import type { Membership } from './models';
import { supabase } from './supabase';

export async function fetchMemberships(userId: string): Promise<Membership[]> {
  const { data, error } = await supabase
    .from('class_members')
    .select('class_id, display_name, classes(name)')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false });
  if (error) throw error;

  return data.map((row) => ({
    classId: row.class_id,
    className: row.classes.name,
    displayName: row.display_name,
  }));
}

// Older Supabase API versions sometimes reject a login token that was only just
// issued. The request is refused before it runs, so sending it again is safe.
const TOKEN_REJECTED = 'PGRST303';
const JOIN_RETRY_DELAYS_MS = [1000, 2000];

/** Joins the class and returns its id. Needs a session (see ensureStudentSession). */
export async function joinClassByCode(
  code: string,
  nickname: string,
): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    const { data, error, status } = await supabase.rpc('join_class', {
      p_code: code,
      p_nickname: nickname,
    });
    if (!error) return data;

    if (error.code !== TOKEN_REJECTED || attempt >= JOIN_RETRY_DELAYS_MS.length) {
      // joinErrorMessage needs the status, which isn't part of the error itself.
      throw Object.assign(error, { status });
    }
    console.warn('New login token rejected, retrying join', error);
    const delay = JOIN_RETRY_DELAYS_MS[attempt];
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

/** Turns a failed join into something a student can act on. */
export function joinErrorMessage(err: unknown): string {
  const { message, status } = (err ?? {}) as { message?: string; status?: number };
  switch (message) {
    case 'invalid_code':
      return "That code didn't match a class. Check it and try again!";
    case 'nickname_taken':
      return 'Someone in this class already has that nickname. Try another!';
    case 'invalid_nickname':
      return 'Pick a nickname between 1 and 20 characters.';
  }
  if (status === 429) {
    return 'Lots of people are joining right now. Wait a minute, then try again.';
  }
  // Supabase reports status 0 when the request never got a response.
  if (status === 0) {
    return "We couldn't join the class. Check your internet and try again.";
  }
  return 'Something went wrong on our end. Wait a few seconds and try again.';
}
